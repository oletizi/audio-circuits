/**
 * `bom select` (spec sections 5 and 6; Settled 1): choose by rule, check stock live, recompute on a
 * shortfall, then write bom.json's picks and regenerate BOM.md and the upload files. Everything runs
 * against an in-memory filesystem and fake supplier clients; no test touches the network, and every
 * price and stock figure is invented for the tests.
 */
import { test, expect } from "bun:test"
import path from "node:path"
import { selectBoard, selectSet } from "../../tools/bom/select.ts"
import type { CatalogEntry } from "../../tools/bom/catalog.ts"
import type { SupplierClients } from "../../tools/suppliers/refresh.ts"
import {
  bomJson, boardFs, declarationIn, DEMO_LINE_KEY, demoDeps, fittingResistor, mouser, TODAY,
} from "./run-fixture.ts"
import { memberDir, memberFiles, resistorKey, SET_ROOT, setDeps, setJson } from "./set-fixture.ts"
import { fakeClient, offer } from "./supplier-fakes.ts"

const DIR = "/repo/boards/demo"
const BOM_JSON = `${DIR}/bom.json`
const BOM_MD = `${DIR}/BOM.md`
const MOUSER_CSV = `${DIR}/mouser-upload.csv`

/** A second 100k part, cheaper than `fittingResistor()`: 0.05 against 0.10 (both invented). */
function cheaperResistor(): CatalogEntry {
  return {
    ...fittingResistor(), id: "resistor-100k-cheap", mpn: "CHEAP-100K",
    sources: [mouser({ sku: "603-CHEAP-100K", breaks: [{ quantity: 1, unitPrice: 0.05 }] })],
  }
}

function catalogOf(...entries: readonly CatalogEntry[]): ReadonlyMap<string, CatalogEntry> {
  return new Map(entries.map((entry) => [entry.id, entry]))
}

/** Mouser answering every lookup with `stock(sku)` in stock, recording the skus asked for. */
function mouserWith(stock: (sku: string) => number, lookups: string[] = []): SupplierClients {
  return { Mouser: { kind: "ready", client: fakeClient("Mouser", lookups, (sku) => offer({ sku, stock: stock(sku) })) } }
}

function bomOf(fs: ReturnType<typeof boardFs>): Record<string, unknown> {
  return JSON.parse(fs.files.get(BOM_JSON) ?? "{}")
}

test("a stock shortfall recomputes the whole plan: the upload file carries the new pick, and BOM.md totals the buys written", async () => {
  const lookups: string[] = []
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: "an-old-string-pick" }))
  const deps = { ...demoDeps(fs, catalogOf(fittingResistor(), cheaperResistor())), clients: mouserWith((sku) => (sku === "603-CHEAP-100K" ? 0 : 1000), lookups) }
  const result = await selectBoard(declarationIn(DIR), deps)
  expect([...result.struck]).toEqual(["resistor-100k-cheap@Mouser"])
  expect(lookups).toEqual(["603-CHEAP-100K", "603-MFR-25FBF52-100K"])
  const bom = bomOf(fs)
  expect(bom["lines"]).toEqual({ [DEMO_LINE_KEY]: { part: "resistor-100k-metal-film-0207", site: "Mouser", by: "rule", selected: TODAY } })
  // The struck source is recorded with the check, so make bom's offline comparison leaves it out (I3).
  expect(bom["liveCheck"]).toEqual({
    date: TODAY, sites: ["Mouser"],
    struck: [{ entry: "resistor-100k-cheap", site: "Mouser", reason: "Mouser stock 0 is below the buy quantity 2 for 603-CHEAP-100K" }],
  })
  expect(bom["chosenFor"]).toBeUndefined()
  // need 1, cover ceil(1 x 1.1) = 2, at 0.10.
  expect(fs.files.get(MOUSER_CSV)).toContain("603-MFR-25FBF52-100K,MFR-25FBF52-100K,2,demo: R1")
  expect(fs.files.get(BOM_MD)).toContain("| Mouser | USD | 0.20 |")
  expect(result.plan.cost.totalMicros).toBe(200_000)
  expect(result.written).toEqual(["boards/demo/bom.json", "boards/demo/BOM.md", "boards/demo/mouser-upload.csv"])
})

test("Review Focus 4: a client whose lookupSku throws writes neither picks nor upload files, naming the supplier", async () => {
  const fs = boardFs(DIR, bomJson())
  const refusing: SupplierClients = {
    Mouser: { kind: "ready", client: fakeClient("Mouser", [], () => { throw new Error("request failed (HTTP 403): Forbidden") }) },
  }
  const run = selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalogOf(fittingResistor())), clients: refusing })
  await expect(run).rejects.toThrow(/Mouser refused the lookup of 603-MFR-25FBF52-100K[\s\S]*HTTP 403[\s\S]*Nothing was written: no picks and no upload files/)
  expect(fs.writes).toEqual([])
})

test("Review Focus 4: clients that could not be built write nothing, and say so", async () => {
  const fs = boardFs(DIR, bomJson())
  const clients: SupplierClients = { Mouser: { kind: "missing-credentials", message: "no Mouser key file" } }
  await expect(selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalogOf(fittingResistor())), clients }))
    .rejects.toThrow(/Mouser: no supplier client \(no Mouser key file\)[\s\S]*Nothing was written: no picks and no upload files/)
  expect(fs.writes).toEqual([])
})

test("a line with no qualifying candidate refuses select, naming the line and why, and writes nothing", async () => {
  const fs = boardFs(DIR, bomJson())
  const run = selectBoard(declarationIn(DIR), { ...demoDeps(fs, new Map()), clients: mouserWith(() => 1000) })
  await expect(run).rejects.toThrow(new RegExp(`demo\\|${DEMO_LINE_KEY.replace(/[[\]]/g, "\\$&")}[\\s\\S]*no qualifying part at`))
  expect(fs.writes).toEqual([])
})

test("a pin is honoured as the line's only candidate, and kept as a pin", async () => {
  const pin = { part: "resistor-100k-metal-film-0207", site: "Mouser", by: "pin", why: "the owner holds a reel" }
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: pin }))
  await selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalogOf(fittingResistor(), cheaperResistor())), clients: mouserWith(() => 1000) })
  expect(bomOf(fs)["lines"]).toEqual({ [DEMO_LINE_KEY]: pin })
})

test("Review Focus 3: a pin that no longer fits refuses select with the pin's why; the search never replaces it", async () => {
  const pin = { part: "resistor-100k-metal-film-0207", site: "Mouser", by: "pin", why: "the owner holds a reel" }
  const misfit = { ...fittingResistor(), specs: { ...fittingResistor().specs, ohms: 47_000 } }
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: pin }))
  await expect(selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalogOf(misfit, cheaperResistor())), clients: mouserWith(() => 1000) }))
    .rejects.toThrow(/pinned because: the owner holds a reel\) no longer fits the line \(ohms: needed 100000, found 47000\)/)
  expect(fs.writes).toEqual([])
})

test("an extra with a requirement is selected like a line (a DIP-8 socket)", async () => {
  // Invented prices: the DIP-8 sockets at 0.30 and 0.20; a DIP-14 at 0.10 does not meet the requirement.
  const socket = (id: string, pins: number, unitPrice: number, sku: string): CatalogEntry => ({
    id, kind: "accessory", description: id, specs: { pins, rowSpacingMm: 7.62, pitchMm: 2.54 }, parameters: {}, evidence: [],
    why: "test fixture", stock: false, sources: [mouser({ sku, breaks: [{ quantity: 1, unitPrice }] })],
  })
  const requirement = { kind: "accessory", specs: { pins: 8, rowSpacingMm: 7.62, pitchMm: 2.54 }, why: "a DIP-8 socket" }
  const fs = boardFs(DIR, bomJson({}, { extras: [{ quantity: 1, why: "under U1", requirement }] }))
  const catalog = catalogOf(fittingResistor(), socket("socket-dip8-a", 8, 0.3, "S-A"), socket("socket-dip8-b", 8, 0.2, "S-B"), socket("socket-dip14", 14, 0.1, "S-C"))
  await selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalog), clients: mouserWith(() => 1000) })
  expect(bomOf(fs)["extras"]).toEqual([
    { quantity: 1, why: "under U1", requirement, part: "socket-dip8-b", site: "Mouser", selected: TODAY },
  ])
  expect(fs.files.get(MOUSER_CSV)).toContain("S-B,")
})

test("a set writes picks into every member's bom.json and its own liveCheck into bom-set.json", async () => {
  const setDir = path.join(SET_ROOT, "demo-set")
  const fs = boardFs(DIR, bomJson(), {
    [path.join(setDir, "bom-set.json")]: setJson(["board-a", "board-b"], 1, false),
    ...memberFiles("board-a", { lines: {} }), ...memberFiles("board-b", { lines: {}, liveCheck: { date: "2026-01-01", sites: ["Mouser"] } }),
  })
  const deps = { ...setDeps(fs, { "board-a": { resistors: 2 }, "board-b": { resistors: 1 } }), clients: mouserWith(() => 1000) }
  const result = await selectSet(setDir, deps)
  const pick = { part: fittingResistor().id, site: "Mouser", by: "rule", selected: TODAY }
  for (const name of ["board-a", "board-b"]) {
    const member = JSON.parse(fs.files.get(path.join(memberDir(name), "bom.json")) ?? "{}")
    expect(member.lines).toEqual({ [resistorKey()]: pick })
    expect(member.liveCheck).toBeUndefined()
    expect(member.chosenFor).toBe("boards/demo-set")
  }
  expect(JSON.parse(fs.files.get(path.join(setDir, "bom-set.json")) ?? "{}").liveCheck).toEqual({ date: "2026-09-30", sites: ["Mouser"], struck: [] })
  // need 3 across the set, cover ceil(3 x 1.1) = 4.
  expect(fs.files.get(path.join(setDir, "mouser-upload.csv"))).toContain('603-MFR-25FBF52-100K,MFR-25FBF52-100K,4,"board-a: R1, R2; board-b: R1"')
  expect(result.written).toContain("boards/demo-set/bom-set.json")
  expect(result.written).toContain("boards/board-a/BOM.md")
})
