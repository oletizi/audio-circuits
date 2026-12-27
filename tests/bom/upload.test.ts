/**
 * Tests for tools/bom/upload.ts: the Digi-Key and Mouser upload files a board or a set
 * writes beside its BOM.md, the "Upload files" section of BOM.md, and the `check` hooks
 * that fail on a stale upload file (Task 5 of the plan "Parts lists for every board").
 */
import { test, expect } from "bun:test"
import path from "node:path"
import type { BoardBom } from "../../tools/bom/board-bom.ts"
import { planBuys, type BuyItem } from "../../tools/bom/bulk.ts"
import type { CatalogEntry, Source } from "../../tools/bom/catalog.ts"
import { checkBoardBom, runBom } from "../../tools/bom/run.ts"
import { checkBomSet, runBomSet } from "../../tools/bom/run-set.ts"
import {
  COMPLETE, CUSTOMER_REFERENCE_LIMIT, csvField, customerReference, renderUploadNote, uploadFiles,
} from "../../tools/bom/upload.ts"
import { deriveNeeds } from "../../tools/bom/needs.ts"
import { boardCircuitFrom } from "../../tools/perfboard/board-circuit.ts"
import { bomJson, declarationIn, demoDeps, demoNetwork, fittingResistor, memoryFs } from "./run-fixture.ts"
import { memberFiles, SET_ROOT, setDeps, setJson } from "./set-fixture.ts"

const PURCHASING: BoardBom["purchasing"] = {
  mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 0.15, maxStockOverage: 0.5,
}

function source(supplier: string, sku: string | undefined, minimum = 1, unitPrice = 0.1): Source {
  const base = {
    supplier, url: `https://example.com/${supplier}`, currency: "USD",
    breaks: [{ quantity: minimum, unitPrice }], checked: "2026-12-01", use: "standard" as const,
  }
  return sku === undefined ? base : { ...base, sku }
}

function entry(id: string, mpn: string, sources: readonly Source[]): CatalogEntry {
  return {
    id, kind: "resistor", description: id, manufacturer: "Maker", mpn,
    specs: {}, parameters: {}, evidence: [], why: "test fixture", stock: false, sources,
  }
}

function item(id: string, label: string, catalogEntry: CatalogEntry, need: number): BuyItem {
  return { id, key: id, label, entry: catalogEntry, need, spares: true }
}

const BOTH = entry("both-part", "MPN-BOTH", [source("Digi-Key", "DK-1-ND"), source("Mouser", "603-MPN-BOTH")])
const MOUSER_ONLY = entry("mouser-part", "MPN-M", [source("Mouser", "71-MPN-M", 10)])

function csvRows(text: string): readonly string[] {
  return text.split("\n").filter((line) => line !== "")
}

test("each supplier file lists every item it carries at the plan's quantity", () => {
  const items = [item("a", "board: R1, R2, R3", BOTH, 3), item("b", "board: R4", MOUSER_ONLY, 1)]
  const plan = planBuys(items, PURCHASING)
  const files = uploadFiles(items, plan)
  expect([...files.keys()]).toEqual(["digikey-upload.csv", "mouser-upload.csv"])

  const digikey = csvRows(files.get("digikey-upload.csv") ?? "")
  expect(digikey[0]).toBe("Digi-Key Part Number,Manufacturer Part Number,Quantity 1,Customer Reference")
  // need 3, cover ceil(3 x 1.1) = 4.
  expect(plan.buy("a", 0).quantity).toBe(4)
  expect(digikey.slice(1)).toEqual(['DK-1-ND,MPN-BOTH,4,"board: R1, R2, R3"'])

  const mouser = csvRows(files.get("mouser-upload.csv") ?? "")
  expect(mouser[0]).toBe("Mouser Part Number,Manufacturer Part Number,Quantity,Customer Reference")
  // The Mouser-only part's minimum order is 10, so the plan buys 10, never the cover of 2.
  expect(plan.buy("b", 0).quantity).toBe(10)
  expect(mouser.slice(1)).toEqual(['603-MPN-BOTH,MPN-BOTH,4,"board: R1, R2, R3"', "71-MPN-M,MPN-M,10,board: R4"])
})

test("each file carries its own supplier's quantity when the two sources' breaks differ", () => {
  const split = entry("split-part", "MPN-S", [
    source("Digi-Key", "DK-S-ND", 1, 0.1), source("Mouser", "71-MPN-S", 10, 0.05),
  ])
  const items = [item("a", "board: R1", split, 1)]
  const plan = planBuys(items, PURCHASING)
  // Cover ceil(1 x 1.1) = 2: Digi-Key sells 2; Mouser's minimum order is 10.
  expect(plan.buy("a", 0).quantity).toBe(2)
  expect(plan.buy("a", 1).quantity).toBe(10)
  const files = uploadFiles(items, plan)
  expect(csvRows(files.get("digikey-upload.csv") ?? "")[1]).toBe("DK-S-ND,MPN-S,2,board: R1")
  expect(csvRows(files.get("mouser-upload.csv") ?? "")[1]).toBe("71-MPN-S,MPN-S,10,board: R1")
})

test("an item only at Mouser is absent from the Digi-Key file and named in BOM.md as not carried there", () => {
  const items = [item("a", "board: R1", BOTH, 1), item("b", "board: R4", MOUSER_ONLY, 1)]
  const plan = planBuys(items, PURCHASING)
  expect(uploadFiles(items, plan).get("digikey-upload.csv")).not.toContain("MPN-M")
  const note = renderUploadNote(items, plan, COMPLETE).join("\n")
  expect(note).toContain("## Upload files")
  expect(note).toContain("| Digi-Key | digikey-upload.csv | 1 | 0.20 USD | board: R4 (mouser-part) |")
  expect(note).toContain("| Mouser | mouser-upload.csv | 2 | 1.20 USD | - |")
  expect(note).toMatch(/check the column mapping on the upload screen/i)
})

test("a supplier with no source writes no file, and BOM.md says so", () => {
  const items = [item("b", "board: R4", MOUSER_ONLY, 1)]
  const plan = planBuys(items, PURCHASING)
  expect([...uploadFiles(items, plan).keys()]).toEqual(["mouser-upload.csv"])
  expect(renderUploadNote(items, plan, COMPLETE).join("\n")).toContain("| Digi-Key | none: no item has a Digi-Key source |")

  const elsewhere = [item("c", "board: R9", entry("shop-part", "X", [source("PedalPCB", "PP-1")]), 1)]
  const nowhere = planBuys(elsewhere, PURCHASING)
  expect(uploadFiles(elsewhere, nowhere).size).toBe(0)
  expect(renderUploadNote(elsewhere, nowhere, COMPLETE).join("\n")).toContain("| Mouser | none: no item has a Mouser source |")
})

test("a source with no sku refuses", () => {
  const noSku = entry("no-sku-part", "MPN-N", [source("Mouser", undefined)])
  const items = [item("a", "board: R1", noSku, 1)]
  expect(() => uploadFiles(items, planBuys(items, PURCHASING))).toThrow(/"no-sku-part".*Mouser.*sku/s)
})

test("two sources at one supplier refuse rather than pick", () => {
  const twice = entry("twice-part", "MPN-T", [source("Mouser", "71-A"), source("Mouser", "71-B")])
  const items = [item("a", "board: R1", twice, 1)]
  const plan = planBuys(items, PURCHASING)
  expect(() => uploadFiles(items, plan)).toThrow(/"twice-part".*two Mouser sources/s)
  expect(() => renderUploadNote(items, plan, COMPLETE)).toThrow(/two Mouser sources/)
})

test("csv fields with commas, quotes or line breaks are quoted, quotes doubled", () => {
  expect(csvField("R1")).toBe("R1")
  expect(csvField("R1, R2")).toBe('"R1, R2"')
  expect(csvField('say "hi"')).toBe('"say ""hi"""')
  expect(csvField("a\nb")).toBe('"a\nb"')
})

test("a customer reference within the limit is written verbatim", () => {
  const fits = "a".repeat(CUSTOMER_REFERENCE_LIMIT)
  expect(customerReference(fits)).toBe(fits)
  expect(customerReference("board: R1, R2")).toBe("board: R1, R2")
})

test("a longer customer reference is cut at a word, marked, and never over the limit", () => {
  const long = "board-a: R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, R11; board-b: R1, R2"
  const reference = customerReference(long)
  expect(reference).toBe("board-a: R1, R2, R3, R4, R5, R6 ... see BOM.md")
  expect(reference.length).toBeLessThanOrEqual(CUSTOMER_REFERENCE_LIMIT)
  const unbroken = "x".repeat(200)
  expect(customerReference(unbroken)).toBe(`${"x".repeat(CUSTOMER_REFERENCE_LIMIT - 15)} ... see BOM.md`)
  expect(customerReference(unbroken).length).toBe(CUSTOMER_REFERENCE_LIMIT)
})

test("the upload file carries the capped reference, and BOM.md says the full list is in BOM.md", () => {
  const long = `board: DIP-8 socket under U3; ${"the owner approved this reason at length ".repeat(20)}`
  const items = [item("a", long, BOTH, 1)]
  const plan = planBuys(items, PURCHASING)
  const row = csvRows(uploadFiles(items, plan).get("mouser-upload.csv") ?? "")[1]
  expect(row).toBe(`603-MPN-BOTH,MPN-BOTH,2,${customerReference(long)}`)
  expect(customerReference(long).length).toBeLessThanOrEqual(CUSTOMER_REFERENCE_LIMIT)
  expect(renderUploadNote(items, plan, COMPLETE).join("\n"))
    .toContain(`longer than ${CUSTOMER_REFERENCE_LIMIT} characters is cut and ends "... see BOM.md"`)
})

const DIR = "/repo/boards/demo"

function catalog(): ReadonlyMap<string, CatalogEntry> {
  return new Map([[fittingResistor().id, fittingResistor()]])
}

function chosenBomJson(): string {
  const circuit = boardCircuitFrom(demoNetwork(), { bias_resistor: "R1" }, {})
  const [line] = deriveNeeds(circuit, 9, new Map([["bias_resistor", 0.001]]))
  if (line === undefined) throw new Error("fixture derived no line")
  return bomJson({ [line.key]: fittingResistor().id })
}

test("a customer reference names the boards and designators", async () => {
  const fs = memoryFs({ [path.join(DIR, "bom.json")]: chosenBomJson() })
  await runBom(declarationIn(DIR), demoDeps(fs, catalog()))
  const mouser = path.join(DIR, "mouser-upload.csv")
  expect(fs.writes).toEqual([path.join(DIR, "BOM.md"), mouser])
  expect(csvRows(fs.files.get(mouser) ?? "")[1]).toBe("603-MFR-25FBF52-100K,MFR-25FBF52-100K,2,demo: R1")
  expect(fs.files.get(path.join(DIR, "BOM.md"))).toContain("| Mouser | mouser-upload.csv | 1 | 0.20 USD | - |")

  const setDir = path.join(SET_ROOT, "demo-set")
  const setFs = memoryFs({
    [path.join(setDir, "bom-set.json")]: setJson(["board-a", "board-b"]),
    ...memberFiles("board-a"), ...memberFiles("board-b"),
  })
  await runBomSet(setDir, setDeps(setFs, { "board-a": { resistors: 2 }, "board-b": { resistors: 1 } }))
  const setCsv = csvRows(setFs.files.get(path.join(setDir, "mouser-upload.csv")) ?? "")
  expect(setCsv[1]).toBe('603-MFR-25FBF52-100K,MFR-25FBF52-100K,4,"board-a: R1, R2; board-b: R1"')
})

test("check reports a stale upload file", async () => {
  const fs = memoryFs({ [path.join(DIR, "bom.json")]: chosenBomJson() })
  const deps = demoDeps(fs, catalog())
  await runBom(declarationIn(DIR), deps)
  expect(await checkBoardBom(declarationIn(DIR), deps)).toEqual({ applies: true, ok: true, report: "" })

  const mouser = path.join(DIR, "mouser-upload.csv")
  fs.files.set(mouser, "stale\n")
  const stale = await checkBoardBom(declarationIn(DIR), deps)
  expect(stale.applies && stale.ok).toBe(false)
  expect(stale.applies && stale.report).toContain(`${mouser} is out of date`)

  fs.files.delete(mouser)
  fs.files.set(path.join(DIR, "digikey-upload.csv"), "left over\n")
  const wrong = await checkBoardBom(declarationIn(DIR), deps)
  expect(wrong.applies && wrong.report).toContain(`${mouser} is missing`)
  expect(wrong.applies && wrong.report).toContain(`${path.join(DIR, "digikey-upload.csv")} should not exist`)

  await runBom(declarationIn(DIR), deps)
  expect(fs.files.has(path.join(DIR, "digikey-upload.csv"))).toBe(false)
})

test("the set check reports a stale BOM.md or upload file and passes a fresh one", async () => {
  const setDir = path.join(SET_ROOT, "demo-set")
  const fs = memoryFs({
    [path.join(setDir, "bom-set.json")]: setJson(["board-a"]), ...memberFiles("board-a"),
  })
  const deps = setDeps(fs, { "board-a": { resistors: 2 } })
  await runBomSet(setDir, deps)
  expect(await checkBomSet(setDir, deps)).toEqual({ ok: true, report: "" })

  fs.files.set(path.join(setDir, "mouser-upload.csv"), "stale\n")
  fs.files.set(path.join(setDir, "BOM.md"), "stale\n")
  const result = await checkBomSet(setDir, deps)
  expect(result.ok).toBe(false)
  expect(result.report).toContain(`${path.join(setDir, "mouser-upload.csv")} is out of date`)
  expect(result.report).toContain(`${path.join(setDir, "BOM.md")} is out of date`)
})

test("an incomplete board writes no upload file, removes old ones, and says why; a complete one writes them", async () => {
  const digikey = path.join(DIR, "digikey-upload.csv")
  const mouser = path.join(DIR, "mouser-upload.csv")
  const fs = memoryFs({ [path.join(DIR, "bom.json")]: bomJson(), [mouser]: "an old order\n" })
  const deps = demoDeps(fs, catalog())
  const result = await runBom(declarationIn(DIR), deps)
  expect(fs.writes).toEqual([path.join(DIR, "BOM.md")])
  expect(fs.removes).toEqual([mouser])
  const why = "1 line(s) with no part chosen"
  expect(result.output).toContain(`Upload files withheld until the list is complete: ${why}.`)
  const markdown = fs.files.get(path.join(DIR, "BOM.md")) ?? ""
  expect(markdown).toContain("## Upload files")
  expect(markdown).toContain(`Withheld until the list is complete: ${why}.`)
  expect(markdown).not.toContain("digikey-upload.csv |")

  fs.files.set(digikey, "left over\n")
  const stale = await checkBoardBom(declarationIn(DIR), deps)
  expect(stale.applies && stale.report).toContain(`${digikey} should not exist`)

  fs.files.set(path.join(DIR, "bom.json"), chosenBomJson())
  await runBom(declarationIn(DIR), deps)
  expect(fs.files.has(mouser)).toBe(true)
  expect(fs.files.has(digikey)).toBe(false)
})

test("a set with an incomplete member writes no upload file and names the member", async () => {
  const setDir = path.join(SET_ROOT, "demo-set")
  const fs = memoryFs({
    [path.join(setDir, "bom-set.json")]: setJson(["board-a", "board-b"]),
    ...memberFiles("board-a"), ...memberFiles("board-b", { lines: {} }),
  })
  const result = await runBomSet(setDir, setDeps(fs, { "board-a": { resistors: 1 }, "board-b": { resistors: 1 } }))
  expect(fs.writes).toEqual([path.join(setDir, "BOM.md")])
  expect(result.output).toContain("Upload files withheld until every member is complete: board-b is incomplete.")
  expect(fs.files.get(path.join(setDir, "BOM.md"))).toContain(
    "Withheld until every member is complete: board-b is incomplete.",
  )
})
