/**
 * Final review I1 to I3, M7 and M10: a board a set lists is selected by the set, not alone; a
 * member's BOM.md defers to the set that chose its picks; the offline comparison leaves out what the
 * last live check struck, and says so when that is not recorded. Everything runs against an
 * in-memory filesystem and fake supplier clients; every price and stock figure is invented.
 */
import { test, expect } from "bun:test"
import path from "node:path"
import { selectBoard, selectSet } from "../../tools/bom/select.ts"
import { runBom } from "../../tools/bom/run.ts"
import { runBomSet } from "../../tools/bom/run-set.ts"
import { MOUSER_STOCKING, SEARCH_GUARANTEE } from "../../tools/bom/render-selection.ts"
import type { CatalogEntry } from "../../tools/bom/catalog.ts"
import type { SupplierClients } from "../../tools/suppliers/refresh.ts"
import {
  bomJson, boardFs, declarationIn, DEMO_LINE_KEY, demoDeps, fittingResistor, LEGACY_LIVE_CHECK, LIVE_CHECK, mouser,
  rulePick, TODAY,
} from "./run-fixture.ts"
import { memberDir, memberFiles, resistorKey, SET_ROOT, setDeps, setJson } from "./set-fixture.ts"
import { fakeClient, offer } from "./supplier-fakes.ts"

const DIR = "/repo/boards/demo"
const SET_DIR = path.join(SET_ROOT, "demo-set")
const PART = fittingResistor().id

/** A 100k part cheaper than `fittingResistor()`: 0.05 against 0.10 (both invented). */
function cheaperResistor(): CatalogEntry {
  return {
    ...fittingResistor(), id: "resistor-100k-cheap", mpn: "CHEAP-100K",
    sources: [mouser({ sku: "603-CHEAP-100K", breaks: [{ quantity: 1, unitPrice: 0.05 }] })],
  }
}

function catalogOf(...entries: readonly CatalogEntry[]): ReadonlyMap<string, CatalogEntry> {
  return new Map(entries.map((entry) => [entry.id, entry]))
}

function mouserWith(stock: (sku: string) => number, lookups: string[] = []): SupplierClients {
  return { Mouser: { kind: "ready", client: fakeClient("Mouser", lookups, (sku) => offer({ sku, stock: stock(sku) })) } }
}

test("I1: select in a board a set beside it lists refuses, names the set, and looks nothing up", async () => {
  const fs = boardFs(DIR, bomJson(), { [path.join(SET_DIR, "bom-set.json")]: setJson(["demo"]) })
  const lookups: string[] = []
  const before = new Map(fs.files)
  const run = selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalogOf(fittingResistor())), clients: mouserWith(() => 1000, lookups) })
  await expect(run).rejects.toThrow(/select refused: demo is a member of the set in boards\/demo-set[\s\S]*Run make select in boards\/demo-set[\s\S]*Nothing was written/)
  expect(lookups).toEqual([])
  expect(fs.files).toEqual(before)
})

test("I1: a board whose bom.json says a set chose its picks refuses alone too, even with no set beside it", async () => {
  const fs = boardFs(DIR, bomJson({}, { chosenFor: "elsewhere/the-set" }))
  const run = selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalogOf(fittingResistor())), clients: mouserWith(() => 1000) })
  await expect(run).rejects.toThrow(/demo is a member of the set in elsewhere\/the-set/)
})

test("I1: a set beside the board that does not list it does not stop the board's own select", async () => {
  const fs = boardFs(DIR, bomJson(), { [path.join(SET_DIR, "bom-set.json")]: setJson(["other-board"]) })
  const result = await selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalogOf(fittingResistor())), clients: mouserWith(() => 1000) })
  expect(result.written).toContain("boards/demo/bom.json")
})

async function selectedSet() {
  const fs = boardFs(DIR, bomJson(), {
    [path.join(SET_DIR, "bom-set.json")]: setJson(["board-a", "board-b"], 1, false),
    ...memberFiles("board-a", { lines: {} }), ...memberFiles("board-b", { lines: {} }),
  })
  const deps = setDeps(fs, { "board-a": { resistors: 2 }, "board-b": { resistors: 1 } })
  await selectSet(SET_DIR, { ...deps, clients: mouserWith(() => 1000) })
  return { fs, deps }
}

test("I2: a member's BOM.md says its parts were chosen for the set's order, with no guarantee or split figure of its own", async () => {
  const { fs } = await selectedSet()
  const page = fs.files.get(path.join(memberDir("board-a"), "BOM.md")) ?? ""
  expect(page).toContain("This board's parts were chosen for the order in boards/demo-set, at that set's quantities")
  expect(page).toContain("The search ran on the order in boards/demo-set; that set's BOM.md states what it guarantees.")
  expect(page).not.toContain(SEARCH_GUARANTEE)
  expect(page).not.toContain("If every line could go to either site")
  expect(page).toContain("Withheld until the order is placed from boards/demo-set")
  expect(fs.files.has(path.join(memberDir("board-a"), "mouser-upload.csv"))).toBe(false)
  // The set's own page keeps the guarantee and the split figure.
  const setPage = fs.files.get(path.join(SET_DIR, "BOM.md")) ?? ""
  expect(setPage).toContain(SEARCH_GUARANTEE)
  expect(setPage).toContain("If every line could go to either site")
})

test("I2: a member's make bom prints no cheaper-parts figure or live check of its own, and points at the set", async () => {
  const { fs } = await selectedSet()
  const result = await runBom(declarationIn(memberDir("board-a")), setDeps(fs, { "board-a": { resistors: 2 }, "board-b": { resistors: 1 } }))
  expect(result.output).toContain("parts chosen for the order in boards/demo-set")
  expect(result.output).not.toContain("cheaper qualifying parts")
  expect(result.output).not.toContain("cheaper-part comparison not run")
  expect(result.output).not.toContain("no live check yet")
})

test("I2: a chosenFor naming a set that no longer lists the board refuses", async () => {
  const fs = boardFs(DIR, bomJson({}, { chosenFor: "boards/demo-set" }), { [path.join(SET_DIR, "bom-set.json")]: setJson(["other-board"]) })
  await expect(runBom(declarationIn(DIR), demoDeps(fs, catalogOf(fittingResistor()))))
    .rejects.toThrow(/chosenFor says the picks were chosen for the order in boards\/demo-set, but that set no longer lists this board/)
})

test("I3: after a strike, make bom reports no cheaper line, and names what the live check struck", async () => {
  const fs = boardFs(DIR, bomJson())
  const deps = demoDeps(fs, catalogOf(fittingResistor(), cheaperResistor()))
  await selectBoard(declarationIn(DIR), { ...deps, clients: mouserWith((sku) => (sku === "603-CHEAP-100K" ? 0 : 1000)) })
  const result = await runBom(declarationIn(DIR), deps)
  expect(result.output).not.toContain("cheaper qualifying parts now in the catalog")
  expect(result.output).toContain("it struck 1 source(s), left out of the cheaper-part comparison until the next select: resistor-100k-cheap at Mouser")
  const page = fs.files.get(`${DIR}/BOM.md`) ?? ""
  expect(page).toContain("| resistor-100k-cheap | Mouser | Mouser stock 0 is below the buy quantity 2 for 603-CHEAP-100K |")
  // The split figure leaves the struck source out too: nothing cheaper to split to.
  expect(page).toContain("| USD | 0.20 USD | 0.20 USD | none |")
})

test("I3: a live check that does not record its strikes says so, and the comparison and split figure are not run", async () => {
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: rulePick(PART) }, { liveCheck: LEGACY_LIVE_CHECK }))
  const result = await runBom(declarationIn(DIR), demoDeps(fs, catalogOf(fittingResistor(), cheaperResistor())))
  expect(result.output).toContain(`last live check: ${TODAY} (Mouser); which sources it struck is not recorded (run make select to record them)`)
  expect(result.output).toContain("cheaper-part comparison not run: the 2026-09-30 live check did not record which sources it struck")
  expect(result.output).not.toContain("cheaper qualifying parts now in the catalog")
  expect(fs.files.get(`${DIR}/BOM.md`)).toContain("Saving if every line could go to either site not computed: the 2026-09-30 live check did not record")
})

test("I3: the same, for a set's page", async () => {
  const fs = boardFs(DIR, bomJson(), {
    [path.join(SET_DIR, "bom-set.json")]: JSON.stringify({ ...JSON.parse(setJson(["board-a"], 1, false)), liveCheck: LEGACY_LIVE_CHECK }),
    ...memberFiles("board-a"),
  })
  const result = await runBomSet(SET_DIR, setDeps(fs, { "board-a": { resistors: 1 } }))
  expect(result.output).toContain("which sources it struck is not recorded (run make select to record them)")
  expect(fs.files.get(path.join(SET_DIR, "BOM.md"))).toContain("Saving if every line could go to either site not computed: the 2026-09-30 live check")
})

test("M7: the Live check section says Mouser's regularly-stocked is inferred from current stock", async () => {
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: rulePick(PART) }, { liveCheck: LIVE_CHECK }))
  await runBom(declarationIn(DIR), demoDeps(fs, catalogOf(fittingResistor())))
  expect(fs.files.get(`${DIR}/BOM.md`)).toContain(MOUSER_STOCKING)
  expect(MOUSER_STOCKING).toContain("inferred from current stock")
})

test("M10: select writes no selected date on an extra naming its own part; one with a requirement gets one", async () => {
  const fixed = { part: PART, quantity: 1, why: "a spare" }
  const fs = boardFs(DIR, bomJson({}, { extras: [fixed] }))
  await selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalogOf(fittingResistor())), clients: mouserWith(() => 1000) })
  const extras = JSON.parse(fs.files.get(`${DIR}/bom.json`) ?? "{}").extras
  expect(extras).toEqual([{ ...fixed, site: "Mouser" }])
  expect(resistorKey()).toContain("[control]")
})
