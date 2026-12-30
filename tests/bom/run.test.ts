import { test, expect, spyOn } from "bun:test"
import { checkBoardBom, runBom, STALE_PRICE_DAYS } from "../../tools/bom/run.ts"
import { localDate } from "../../tools/bom/local-date.ts"
import type { CatalogEntry } from "../../tools/bom/catalog.ts"
import {
  bomJson, boardFs, declarationIn, DEMO_CONDITIONS, DEMO_LINE_KEY, demoDeps, demoModule, fittingResistor, LIVE_CHECK,
  memoryFs, mouser, rulePick,
} from "./run-fixture.ts"

const DIR = "/repo/boards/demo"
const BOM_JSON = `${DIR}/bom.json`
const BOM_MD = `${DIR}/BOM.md`
const PART = "resistor-100k-metal-film-0207"

function catalogOf(...entries: readonly CatalogEntry[]): ReadonlyMap<string, CatalogEntry> {
  return new Map(entries.map((entry) => [entry.id, entry]))
}

function catalogWith(checked?: string) {
  return catalogOf(fittingResistor(checked))
}

test("the staleness limit is 45 days", () => {
  expect(STALE_PRICE_DAYS).toBe(45)
})

test("a complete, live-checked board exits 0, writes BOM.md and the upload file, and reads the catalog from <repo>/parts", async () => {
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: rulePick(PART) }, { liveCheck: LIVE_CHECK }))
  const deps = demoDeps(fs, catalogWith())
  const result = await runBom(declarationIn(DIR), deps)
  expect(result.exitCode).toBe(0)
  expect(fs.writes).toEqual([BOM_MD, `${DIR}/mouser-upload.csv`])
  expect(fs.files.get(BOM_MD)).toContain("# demo bill of materials")
  expect(fs.files.get(BOM_MD)).toContain("Yageo MFR-25FBF52-100K")
  expect(deps.catalogDirs).toEqual(["/repo/parts"])
  expect(result.output).toContain("Supply 9 V; no controls.")
  expect(result.output).toContain("The parts list matches the circuit")
  expect(result.output).toContain("last live check: 2026-09-30 (Mouser)")
})

test("without a live check no upload file is written, and the output says why", async () => {
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: rulePick(PART) }))
  const result = await runBom(declarationIn(DIR), demoDeps(fs, catalogWith()))
  expect(result.exitCode).toBe(0)
  expect(fs.writes).toEqual([BOM_MD])
  expect(result.output).toContain("no live check yet")
  expect(result.output).toContain("Upload files withheld until make select has run its live stock check")
})

test("make bom is offline and never writes bom.json: no supplier client is touched", async () => {
  const touched: string[] = []
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: rulePick(PART) }, { liveCheck: LIVE_CHECK }))
  const clients = {
    Mouser: { kind: "ready", client: { lookupSku: async (sku: string) => { touched.push(sku); throw new Error("network") } } },
  }
  const deps = { ...demoDeps(fs, catalogWith()), clients }
  // Any network call at all - through a client or straight to fetch - fails the run and the test.
  const refuse = async (): Promise<Response> => {
    throw new Error("make bom touched the network")
  }
  // `fetch.preconnect` is read (not called) so the spy keeps the shape of the real global fetch; the
  // no-direct-calls scan permits it because a property read is not a call.
  const network = spyOn(globalThis, "fetch").mockImplementation(Object.assign(refuse, { preconnect: fetch.preconnect }))
  let calls: number
  try {
    await runBom(declarationIn(DIR), deps)
  } finally {
    calls = network.mock.calls.length
    network.mockRestore()
  }
  expect(calls).toBe(0)
  expect(fs.writes).not.toContain(BOM_JSON)
  expect(touched).toEqual([])
})

test("an unpicked line exits 1 and still writes BOM.md, naming make select", async () => {
  const fs = boardFs(DIR, bomJson())
  const result = await runBom(declarationIn(DIR), demoDeps(fs))
  expect(result.exitCode).toBe(1)
  expect(result.output).toContain("1 line(s) with no part picked - run make select")
  expect(result.output).toContain(DEMO_LINE_KEY)
  expect(fs.writes).toEqual([BOM_MD])
  expect(fs.files.get(BOM_MD)).toContain("not chosen")
})

test("the old string form of a line is refused, naming make select, and nothing is written", async () => {
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: PART }))
  await expect(runBom(declarationIn(DIR), demoDeps(fs, catalogWith()))).rejects.toThrow(/old string form[\s\S]*make select/)
  expect(fs.writes).toEqual([])
})

test("Review Focus 3: a pin whose entry no longer fits refuses under make bom with the pin's why; nothing replaces it", async () => {
  const misfit = { ...fittingResistor(), specs: { ...fittingResistor().specs, ohms: 47_000 } }
  const other = { ...fittingResistor(), id: "resistor-100k-other" }
  const pin = { part: PART, site: "Mouser", by: "pin", why: "the owner holds a reel of these" }
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: pin }, { liveCheck: LIVE_CHECK }))
  const deps = demoDeps(fs, catalogOf(misfit, other))
  const result = await runBom(declarationIn(DIR), deps)
  expect(result.exitCode).toBe(1)
  expect(result.output).toContain(`${DEMO_LINE_KEY}: "${PART}" at Mouser, pinned because: the owner holds a reel of these`)
  expect(result.output).toContain("ohms: needed 100000, found 47000")
  expect(fs.writes).toEqual([BOM_MD])
  expect(JSON.parse(fs.files.get(BOM_JSON) ?? "{}").lines[DEMO_LINE_KEY]).toEqual(pin)
  const check = await checkBoardBom(declarationIn(DIR), deps)
  expect(check.applies && !check.ok).toBe(true)
  expect(check.applies ? check.report : "").toContain("pinned because: the owner holds a reel of these")
})

test("a pick whose source no longer qualifies on status is unmet, naming the status", async () => {
  const obsolete = { ...fittingResistor(), sources: [mouser({ status: { lifecycle: "obsolete", stocking: "non-stocked", seen: "2026-09-01", text: "Obsolete" } })] }
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: rulePick(PART) }, { liveCheck: LIVE_CHECK }))
  const result = await runBom(declarationIn(DIR), demoDeps(fs, catalogOf(obsolete)))
  expect(result.exitCode).toBe(1)
  expect(result.output).toContain("obsolete/non-stocked")
  expect(fs.writes).toEqual([BOM_MD])
})

test("make bom reports cheaper qualifying parts now in the catalog, and changes nothing", async () => {
  // Prices invented: the recorded part at 0.10, a newer fitting part at 0.01.
  const cheaper = { ...fittingResistor(), id: "resistor-100k-cheap", sources: [mouser({ breaks: [{ quantity: 1, unitPrice: 0.01 }] })] }
  const text = bomJson({ [DEMO_LINE_KEY]: rulePick(PART) }, { liveCheck: LIVE_CHECK })
  const fs = boardFs(DIR, text)
  const result = await runBom(declarationIn(DIR), demoDeps(fs, catalogOf(fittingResistor(), cheaper)))
  expect(result.output).toContain("cheaper qualifying parts now in the catalog: 1 lines (run make select)")
  expect(fs.files.get(BOM_JSON)).toBe(text)
})

test("stale prices are listed but do not make an otherwise complete board fail", async () => {
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: rulePick(PART) }))
  const result = await runBom(declarationIn(DIR), demoDeps(fs, catalogWith("2026-01-02")))
  expect(result.exitCode).toBe(0)
  expect(result.output).toContain("checked 2026-01-02")
})

test("a board with no bom.json is refused, naming the file and its minimal content", async () => {
  const fs = memoryFs({})
  await expect(runBom(declarationIn(DIR), demoDeps(fs))).rejects.toThrow(BOM_JSON)
  await expect(runBom(declarationIn(DIR), demoDeps(fs))).rejects.toThrow(/"purchasing"/)
  await expect(runBom(declarationIn(DIR), demoDeps(fs))).rejects.toThrow(/"lines": \{\}/)
  await expect(runBom(declarationIn(DIR), demoDeps(fs))).rejects.toThrow(/"extras": \[\]/)
  expect(fs.writes).toEqual([])
})

test("requirements with no review record refuse before anything is written", async () => {
  const fs = memoryFs({ [BOM_JSON]: bomJson() })
  await expect(runBom(declarationIn(DIR), demoDeps(fs))).rejects.toThrow(/boards\/demo\/requirements-review\.json: no requirements review record/)
  expect(fs.writes).toEqual([])
})

test("bom.json and catalog files are never written, whatever the outcome", async () => {
  const fs = boardFs(DIR, bomJson({ "a line the circuit lost": rulePick("no-such-part") }))
  await runBom(declarationIn(DIR), demoDeps(fs))
  expect(fs.writes).toEqual([BOM_MD])
})

test("localDate formats the local calendar date as YYYY-MM-DD", () => {
  expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05")
})

test("check: a board without bom.json is untouched", async () => {
  const fs = memoryFs({})
  const result = await checkBoardBom(declarationIn(DIR), demoDeps(fs))
  expect(result.applies).toBe(false)
  expect(fs.writes).toEqual([])
})

test("check: an incomplete but current BOM.md passes, prints the live-check line, and nothing is written", async () => {
  const fs = boardFs(DIR, bomJson())
  await runBom(declarationIn(DIR), demoDeps(fs))
  const written = fs.writes.length
  const result = await checkBoardBom(declarationIn(DIR), demoDeps(fs, new Map()))
  expect(result).toEqual({
    applies: true, ok: true, report: "",
    notes: ["no live check yet", "cheaper-part comparison not run: the list is incomplete (see above)."],
  })
  expect(fs.writes.length).toBe(written)
})

test("check: stale prices do not fail check", async () => {
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: rulePick(PART) }))
  const catalog = catalogWith("2026-01-02")
  await runBom(declarationIn(DIR), demoDeps(fs, catalog))
  const result = await checkBoardBom(declarationIn(DIR), demoDeps(fs, catalog))
  expect(result.applies && result.ok).toBe(true)
})

test("check: a BOM.md that differs from the rendering fails, naming make bom", async () => {
  const fs = boardFs(DIR, bomJson(), { [BOM_MD]: "an old list\n" })
  const result = await checkBoardBom(declarationIn(DIR), demoDeps(fs))
  expect(result.applies && !result.ok).toBe(true)
  expect(result.applies ? result.report : "").toContain("make bom")
  expect(fs.files.get(BOM_MD)).toBe("an old list\n")
})

test("check: a missing BOM.md fails, naming make bom", async () => {
  const fs = boardFs(DIR, bomJson())
  const result = await checkBoardBom(declarationIn(DIR), demoDeps(fs))
  expect(result.applies && !result.ok).toBe(true)
  expect(result.applies ? result.report : "").toContain("make bom")
  expect(fs.writes).toEqual([])
})

test("check: a pick that no longer meets its line fails, naming the field", async () => {
  const misfit = { ...fittingResistor(), specs: { ...fittingResistor().specs, ohms: 47_000 } }
  const catalog = catalogOf(misfit)
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: rulePick(misfit.id) }))
  await runBom(declarationIn(DIR), demoDeps(fs, catalog))
  const result = await checkBoardBom(declarationIn(DIR), demoDeps(fs, catalog))
  expect(result.applies && !result.ok).toBe(true)
  expect(result.applies ? result.report : "").toContain("ohms")
})

/** A board whose perfboard.json names a `bomConditions` module beside its circuit. */
function besideTheCircuit(conditionsModule: Readonly<Record<string, unknown>>, circuitHasConditions = false) {
  const declaration = { ...declarationIn(DIR), bomConditionsPath: `${DIR}/bom-conditions.ts` }
  const fs = boardFs(DIR, bomJson())
  const imported: string[] = []
  const { bomConditions: _own, bomRequirements: _requirements, ...circuitOnly } = demoModule()
  const deps = {
    ...demoDeps(fs),
    importModule: async () => (circuitHasConditions ? demoModule() : circuitOnly),
    importConditionsModule: async (file: string) => {
      imported.push(file)
      return conditionsModule
    },
  }
  return { declaration, deps, imported }
}

test("a bomConditions path in perfboard.json is read instead of the circuit module, requirements with it", async () => {
  const beside = { ...DEMO_CONDITIONS, description: "Supply 9 V, declared beside the circuit." }
  const { bomRequirements } = demoModule()
  const { declaration, deps, imported } = besideTheCircuit({ bomConditions: () => beside, bomRequirements })
  const result = await runBom(declaration, deps)
  expect(imported).toEqual([`${DIR}/bom-conditions.ts`])
  expect(result.output).toContain("Supply 9 V, declared beside the circuit.")
})

test("a bomConditions module with no export refuses, naming that module rather than the circuit", async () => {
  const { declaration, deps } = besideTheCircuit({})
  await expect(runBom(declaration, deps)).rejects.toThrow(`${DIR}/bom-conditions.ts: no "bomConditions" export`)
})

test("conditions in both the circuit module and a declared bomConditions module refuse: two sources for one fact", async () => {
  const { declaration, deps } = besideTheCircuit({ bomConditions: () => DEMO_CONDITIONS }, true)
  await expect(runBom(declaration, deps)).rejects.toThrow(/both/)
  await expect(runBom(declaration, deps)).rejects.toThrow(`${DIR}/bom-conditions.ts`)
})

test("an allowance that cannot mean anything for its line refuses, naming the board's bom.json", async () => {
  const fs = boardFs(DIR, bomJson(
    { [DEMO_LINE_KEY]: rulePick(PART) },
    { allowances: { [DEMO_LINE_KEY]: { diameterMm: 9, why: "measured on demo.kicad_pcb" } } },
  ))
  await expect(runBom(declarationIn(DIR), demoDeps(fs, catalogWith())))
    .rejects.toThrow(`${BOM_JSON}: allowances["${DEMO_LINE_KEY}"] is for a footprint of kind axial-resistor`)
  expect(fs.writes).toEqual([])
})

test("M8: a bom.json select has not written is refused, naming each line select would itself refuse and why", async () => {
  const fs = boardFs(DIR, bomJson({ [DEMO_LINE_KEY]: "an-old-string-pick" }))
  const run = runBom(declarationIn(DIR), demoDeps(fs, new Map()))
  await expect(run).rejects.toThrow(/is the old string form[\s\S]*make select will refuse this board too, until each of these 1 line\(s\) has a qualifying part/)
  await expect(runBom(declarationIn(DIR), demoDeps(fs, new Map()))).rejects.toThrow(/- demo\|resistor 100K .*: no qualifying part/)
  // With a qualifying part in the catalog, select would not refuse, so the refusal says only "run make select".
  const message = await runBom(declarationIn(DIR), demoDeps(fs, catalogOf(fittingResistor()))).then(
    () => "no refusal", (error: unknown) => (error instanceof Error ? error.message : String(error)),
  )
  expect(message).toContain("is the old string form")
  expect(message).not.toContain("make select will refuse this board too")
})
