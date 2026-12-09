import { expect, test } from "bun:test"
import * as fs from "node:fs"
import * as path from "node:path"
import { unitPins } from "../../lib/model/kinds.ts"
import { parseValue } from "../../lib/model/units.ts"
import { NOT_CARRIED, READ_REGIONS, UNREAD } from "../../circuits/cat22/sheet/exclusions.ts"
import { SHEET_CONTINUATIONS, SHEET_INVENTORY } from "../../circuits/cat22/sheet/inventory.ts"
import type { SheetBlock, SheetPart } from "../../circuits/cat22/sheet/types.ts"

// The sheet data read from src-loc-cat22-schematic (AOC441/3 Issue 4), checked against the
// designator inventory (which records no values) and against the values already recorded in
// docs/cat22 (coverage.md P1.01-P1.04 and P1.10).

const SHEET_DIR = path.join(import.meta.dir, "../../circuits/cat22/sheet")

function isSheetBlock(value: unknown): value is SheetBlock {
  if (typeof value !== "object" || value === null) return false
  return "block" in value && "parts" in value && "ports" in value && "testPoints" in value &&
    Array.isArray(value.parts) && Array.isArray(value.ports) && Array.isArray(value.testPoints)
}

// Every SheetBlock exported from any module under circuits/cat22/sheet/.
async function loadBlocks(): Promise<SheetBlock[]> {
  const blocks: SheetBlock[] = []
  for (const file of fs.readdirSync(SHEET_DIR).filter((f) => f.endsWith(".ts")).sort()) {
    const mod: Record<string, unknown> = await import(path.join(SHEET_DIR, file))
    for (const value of Object.values(mod)) if (isSheetBlock(value)) blocks.push(value)
  }
  return blocks
}

const BLOCKS = await loadBlocks()
const PARTS: SheetPart[] = BLOCKS.flatMap((b) => [...b.parts])

function part(designator: string): SheetPart {
  const found = PARTS.find((p) => p.designator === designator)
  if (found === undefined) throw new Error(`no sheet part ${designator}`)
  return found
}

function printed(designator: string): string {
  const value = part(designator).value
  if (!("printed" in value)) throw new Error(`${designator} has no printed value`)
  return value.printed
}

function duplicates(items: readonly string[]): string[] {
  const seen = new Set<string>()
  return items.filter((d) => (seen.has(d) ? true : (seen.add(d), false)))
}

test("the six blocks of this task are present", () => {
  const names = BLOCKS.map((b) => b.block)
  for (const name of ["input_stages", "filter_driver", "band1_filter", "band2_derivation",
    "band3_filter", "band4_filter"]) expect(names).toContain(name)
})

test("designators and roles are unique across blocks", () => {
  expect(duplicates(PARTS.map((p) => p.designator))).toEqual([])
  expect(duplicates(PARTS.map((p) => p.role))).toEqual([])
  for (const p of PARTS) expect(p.role).toMatch(/^[a-z][a-z0-9]*(_[a-z0-9]+)+$/)
})

test("every printed resistor or capacitor value parses", () => {
  for (const p of PARTS) {
    if (p.kind !== "resistor" && p.kind !== "capacitor") continue
    const value = p.value
    if (!("printed" in value)) continue
    // A bare capacitor number would parse as farads, so every capacitor value carries an
    // F-unit before it ever reaches parseValue.
    if (p.kind === "capacitor") expect(value.printed, p.designator).toMatch(/[pnuµ]F$/)
    expect(() => parseValue(value.printed), p.designator).not.toThrow()
  }
})

test("every part has a grid, source and evidence, and its kind's pins", () => {
  for (const p of PARTS) {
    expect(p.grid.length, p.designator).toBeGreaterThan(0)
    expect(p.source.length, p.designator).toBeGreaterThan(0)
    expect(p.evidence.length, p.designator).toBeGreaterThan(0)
    expect(Object.keys(p.pins).sort(), p.designator).toEqual([...unitPins(p.kind)].sort())
  }
})

test("single-pin nets are ports or test points", () => {
  const count = new Map<string, number>()
  for (const p of PARTS) for (const net of Object.values(p.pins)) count.set(net, (count.get(net) ?? 0) + 1)
  const exposed = new Set(BLOCKS.flatMap((b) => [...b.ports, ...b.testPoints]))
  const dangling = [...count].filter(([net, n]) => n === 1 && !exposed.has(net)).map(([net]) => net)
  expect(dangling).toEqual([])
})

test("the read regions of the inventory are carried exactly once", () => {
  const accounted = [
    ...PARTS.map((p) => p.designator),
    ...NOT_CARRIED.map((e) => e.designator),
    ...UNREAD.map((e) => e.designator),
  ]
  const inRead = SHEET_INVENTORY.filter((e) => READ_REGIONS.includes(e.region))
  for (const entry of inRead) {
    expect(accounted.filter((d) => d === entry.designator).length, entry.designator).toBe(1)
  }
  const inventory = new Set(SHEET_INVENTORY.map((e) => e.designator))
  expect(accounted.filter((d) => !inventory.has(d))).toEqual([])
  expect(duplicates(accounted)).toEqual([])
})

test("parts sit in the inventory's grid square", () => {
  for (const p of PARTS) {
    const entry = SHEET_INVENTORY.find((e) => e.designator === p.designator)
    expect(entry?.grid, p.designator).toBe(p.grid)
  }
})

test("every edge pin in a read region is a net in some block", () => {
  const nets = new Set(PARTS.flatMap((p) => Object.values(p.pins)))
  const pins = SHEET_CONTINUATIONS
    .filter((c) => READ_REGIONS.includes(c.region) && c.label.startsWith("pin "))
    .map((c) => `pin_${c.label.split(" ")[1].toLowerCase()}`)
  expect(pins.length).toBeGreaterThan(0)
  for (const pin of pins) expect(nets.has(pin), pin).toBe(true)
})

test("values agree with those already recorded", () => {
  const recorded: Record<string, string> = {
    R180: "301K", R181: "274K", C180: "0.01µF", C181: "4700pF", R182: "1K",
    R280: "2.21K", R287: "10K", R288: "10K", R282: "1.07K", R185: "2.2K", R186: "6.8K", R289: "6.8K",
    C380: "6800pF", C381: "6800pF", R382: "5.62K", R380: "11K", R381: "1K",
    C480: "2200pF", C481: "2200pF", R480: "12K", R481: "1K",
    R506: "1K", C503: "1500pF", R507: "6.65K", C504: "220pF", R510: "4.75K", R511: "4.22K",
    C505: "2700pF", C506: "390pF",
  }
  for (const [designator, value] of Object.entries(recorded)) expect(printed(designator), designator).toBe(value)
  const types: Record<string, string> = {
    Q180: "SPF321", Q181: "2N4058", Q182: "BC168", Q283: "BC168", Q380: "BC169", Q381: "2N4058",
    Q480: "BC169", Q481: "2N4058",
  }
  for (const [designator, type] of Object.entries(types)) expect(part(designator).type, designator).toBe(type)
})

test("R482 is Estimated and cites the '4 75K' print", () => {
  const r482 = part("R482")
  expect(r482.evidence).toBe("Estimated")
  expect(r482.note ?? "").toContain("4 75K")
})

test("R502 is unprinted; ADC 441's 22K is recorded only as the basis for an estimate", () => {
  // No copy of AOC441/3 prints a value for R502. ADC 441 (src-361-manual-jl11201 p. 75)
  // prints 22K, but a different drawing is not evidence for P1 (plan Task 3 step 4 (a),
  // as corrected), so the part stays unprinted, read off the LoC sheet.
  const r502 = part("R502")
  expect(r502.value).toEqual({ unprinted: true })
  expect(r502.source).toContain("src-loc-cat22-schematic")
  expect(r502.note ?? "").toContain("22K")
  expect(r502.note ?? "").toContain("p. 75")
  expect(r502.note ?? "").toContain("Estimated")
})

test("bare capacitor prints carry µF explicitly and keep the print in the note", () => {
  // Controller ruling: the brief's "C180 0.01" is satisfied by the normalised "0.01µF".
  expect(printed("C180")).toBe("0.01µF")
  expect(part("C180").note ?? "").toContain('"0.01"')
  expect(printed("C500")).toBe("0.047µF")
  expect(part("C500").note ?? "").toContain('"0.047"')
})
