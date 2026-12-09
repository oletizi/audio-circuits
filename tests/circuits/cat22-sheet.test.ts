import { expect, test } from "bun:test"
import * as fs from "node:fs"
import * as path from "node:path"
import { unitPins } from "../../lib/model/kinds.ts"
import { parseValue } from "../../lib/model/units.ts"
import { AOT_DESIGNATORS, COMPRESSORS } from "../../circuits/cat22/sheet/compressors.ts"
import {
  NOT_CARRIED, PIN_ALIASES, READ_REGIONS, SUPPLIED_DESIGNATORS, UNCARRIED_PINS, UNREAD,
} from "../../circuits/cat22/sheet/exclusions.ts"
import { SHEET_CONTINUATIONS, SHEET_INVENTORY } from "../../circuits/cat22/sheet/inventory.ts"
import { R583_CHECK } from "../../circuits/cat22/sheet/summation-and-outputs.ts"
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
  // A pin drawn on a node that already has a name (PIN_ALIASES) must have that net; a pin
  // that reaches only parts in NOT_CARRIED (UNCARRIED_PINS) is exempt. Neither list may
  // name a pin that is itself a net, or a pin the sheet does not draw.
  const nets = new Set(PARTS.flatMap((p) => Object.values(p.pins)))
  const pins = SHEET_CONTINUATIONS
    .filter((c) => READ_REGIONS.includes(c.region) && c.label.startsWith("pin "))
    .map((c) => `pin_${c.label.split(" ")[1].toLowerCase()}`)
  expect(pins.length).toBeGreaterThan(0)
  const uncarried = new Set(UNCARRIED_PINS.map((u) => u.pin))
  for (const pin of pins) {
    const alias = PIN_ALIASES.find((a) => a.pin === pin)
    if (alias !== undefined) expect(nets.has(alias.net), `${pin} -> ${alias.net}`).toBe(true)
    else if (!uncarried.has(pin)) expect(nets.has(pin), pin).toBe(true)
  }
  for (const pin of [...PIN_ALIASES.map((a) => a.pin), ...uncarried]) {
    expect(pins, pin).toContain(pin)
    expect(nets.has(pin), pin).toBe(false)
  }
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

// ---- Compressors (Task 4) ----

const BANDS = [1, 2, 3, 4] as const

// Rn01..Rn40 for band n is R<n>01..R<n>40: "Rn09" in band 3 is R309.
function inBand(band: number, generic: string): string {
  const match = /^([A-Z]+)n(\d\d)$/.exec(generic)
  if (match === null) throw new Error(`not a generic designator: ${generic}`)
  return `${match[1]}${band}${match[2]}`
}

// The four vocabulary blocks of patents.md, plus summation for the mixing resistor Rn09.
const STAGES = ["gain_element", "detector", "rectifier", "limiter", "summation"]

function genericRole(role: string): string {
  return role.replace(/^compressor_band[1-4]_/, "compressor_band_")
}

test("the four compressor blocks are present, in band order", () => {
  expect(COMPRESSORS.map((b) => b.block)).toEqual([
    "compressor_band1", "compressor_band2", "compressor_band3", "compressor_band4",
  ])
  for (const name of ["compressor_band1", "compressor_band2", "compressor_band3", "compressor_band4"]) {
    expect(READ_REGIONS).toContain(name)
  }
})

test("the four compressors have the same roles once the band digit is removed", () => {
  // The sheet draws them with the same parts in the same places (coverage.md P1.05), with
  // one recorded exception: no C103 is drawn in band 1 (bands 2-4 have Cn03 across Rn15;
  // inventory.ts, manuals.md "Compressors").
  const roles = COMPRESSORS.map((b) => new Set(b.parts.map((p) => genericRole(p.role))))
  const cn03 = COMPRESSORS[1].parts.find((p) => p.designator === "C203")
  expect(cn03).toBeDefined()
  const band1WithCn03 = new Set([...roles[0], genericRole(cn03?.role ?? "")])
  expect(COMPRESSORS[0].parts.some((p) => p.designator === "C103")).toBe(false)
  for (const set of roles.slice(1)) expect([...set].sort()).toEqual([...band1WithCn03].sort())
  for (const [i, block] of COMPRESSORS.entries()) {
    for (const p of block.parts) expect(p.role.startsWith(`compressor_band${i + 1}_`), p.designator).toBe(true)
  }
})

test("every compressor part is assigned to a vocabulary block (U3)", () => {
  for (const block of COMPRESSORS) {
    for (const p of block.parts) {
      const rest = p.role.replace(/^compressor_band[1-4]_/, "")
      expect(STAGES.some((s) => rest.startsWith(`${s}_`)), p.role).toBe(true)
    }
  }
})

test("compressor values agree with those already recorded", () => {
  const perBand: Record<string, readonly [string, string, string, string]> = {
    Rn06: ["10K", "10K", "10K", "10K"],
    Rn08: ["47K", "10K", "47K", "47K"],
    Rn35: ["560K", "560K", "270K", "270K"],
    Rn36: ["20K", "20K", "10K", "10K"],
    Rn37: ["20K", "20K", "10K", "10K"],
    Rn38: ["47K", "47K", "47K", "47K"],
    Rn39: ["150K", "150K", "150K", "150K"],
    Rn40: ["47K", "47K", "47K", "47K"],
    Rn09: ["11.0K", "11.3K", "8.87K", "9.53K"],
    Cn04: ["10µF", "10µF", "10µF", "10µF"],
    Cn05: ["10µF", "10µF", "10µF", "10µF"],
  }
  for (const [generic, values] of Object.entries(perBand)) {
    for (const band of BANDS) {
      const designator = inBand(band, generic)
      expect(printed(designator), designator).toBe(values[band - 1])
    }
  }
  for (const band of BANDS) {
    for (const generic of ["Dn00", "Dn01"]) {
      expect(part(inBand(band, generic)).type, inBand(band, generic)).toBe("1N914")
    }
    for (const generic of ["Qn01", "Qn02"]) {
      const fet = part(inBand(band, generic))
      expect(fet.kind, fet.designator).toBe("jfet")
      expect(fet.type, fet.designator).toBe("SPF321")
    }
  }
})

test("every compressor AOT part has no value; R317 is among them", () => {
  const expected = BANDS.flatMap((band) => ["Rn01", "Rn02", "Rn11", "Rn12", "Rn17"].map((g) => inBand(band, g)))
  for (const designator of expected) {
    expect(part(designator).value, designator).toEqual({ aot: true })
    expect(part(designator).source, designator).toContain("src-loc-cat22-schematic")
  }
  expect(part("R317").value).toEqual({ aot: true })
  expect(AOT_DESIGNATORS).toContain("R317")
})

test("AOT_DESIGNATORS is the set of AOT parts across all sheet blocks, in sheet order", () => {
  const aotParts = PARTS.filter((p) => "aot" in p.value).map((p) => p.designator)
  const listed: string[] = [...AOT_DESIGNATORS]
  expect([...listed].sort()).toEqual([...aotParts].sort())
  expect(duplicates(listed)).toEqual([])
  const order = (d: string): number => Number(d.replace(/^\D+/, ""))
  expect(listed).toEqual([...listed].sort((a, b) => order(a) - order(b)))
})

// ---- Summation, outputs, meter amplifier, tone switch, power supply (Task 5) ----

function netsOf(designator: string): string[] {
  return Object.values(part(designator).pins)
}

test("the blocks of the summation and outputs are present", () => {
  const names = BLOCKS.map((b) => b.block)
  for (const name of ["summation", "tone_switch", "output2_amplifier", "line_amplifier",
    "meter_amplifier"]) expect(names).toContain(name)
})

test("summation values agree with those already recorded", () => {
  // modification.md, "Nets"; manuals.md: C530 1500pF, R537 47K, D531/D532 1N914.
  expect(printed("C530")).toBe("1500pF")
  expect(printed("R537")).toBe("47K")
  expect(part("D531").type).toBe("1N914")
  expect(part("D532").type).toBe("1N914")
})

test("R537 runs from the clipper node to Q531's collector (U11)", () => {
  const q531 = part("Q531")
  expect(netsOf("R537").sort()).toEqual(["tp58", q531.pins.collector].sort())
  // tp58 is the clipper node that C531 couples to the summing line.
  expect(netsOf("C531")).toContain("tp58")
})

test("R583 is AOT", () => {
  expect(part("R583").value).toEqual({ aot: true })
  expect(part("R583").source).toContain("src-loc-cat22-schematic")
  expect(AOT_DESIGNATORS).toContain("R583")
})

test("no designator in NOT_CARRIED is in a sheet block", () => {
  const carried = new Set(PARTS.map((p) => p.designator))
  expect(NOT_CARRIED.length).toBeGreaterThan(0)
  for (const e of NOT_CARRIED) {
    expect(carried.has(e.designator), e.designator).toBe(false)
    expect(e.reason.length, e.designator).toBeGreaterThan(0)
  }
})

test("the inventory check covers every region of the sheet", () => {
  const regions = [...new Set(SHEET_INVENTORY.map((e) => e.region))].sort()
  expect([...READ_REGIONS].sort()).toEqual(regions)
  expect(duplicates([...READ_REGIONS])).toEqual([])
})

test("the oscillator is not carried, except the tone switch's control line", () => {
  const tone = BLOCKS.find((b) => b.block === "tone_switch")
  expect(tone).toBeDefined()
  expect(tone?.parts.map((p) => p.designator)).toContain("D530")
  const toneParts = new Set(tone?.parts.map((p) => p.designator))
  const notCarried = new Set(NOT_CARRIED.map((e) => e.designator))
  for (const e of SHEET_INVENTORY.filter((i) => i.region === "oscillator")) {
    expect(toneParts.has(e.designator) || notCarried.has(e.designator), e.designator).toBe(true)
  }
  for (const d of ["C802", "C803", "?G4-1"]) expect(notCarried.has(d), d).toBe(true)
})

test("SUPPLIED_DESIGNATORS is the set of aot and unprinted parts across all blocks", () => {
  const supplied = PARTS.filter((p) => "aot" in p.value || "unprinted" in p.value).map((p) => p.designator)
  const listed: string[] = [...SUPPLIED_DESIGNATORS]
  expect([...listed].sort()).toEqual([...supplied].sort())
  expect(duplicates(listed)).toEqual([])
  for (const d of [...AOT_DESIGNATORS, "R502", "R583"]) expect(listed, d).toContain(d)
})

test("R583_CHECK records the measurement convention and its stages exist", () => {
  expect(R583_CHECK.stimulus.length).toBeGreaterThan(0)
  expect(R583_CHECK.measured).toContain("pin 2")
  expect(["dc", "ac-rms", "ac-peak", "unknown"]).toContain(R583_CHECK.quantity)
  expect(["op", "ac", "tran"]).toContain(R583_CHECK.analysis)
  const roles = new Set(PARTS.map((p) => p.role))
  expect(R583_CHECK.stages.length).toBeGreaterThan(0)
  for (const role of R583_CHECK.stages) expect(roles.has(role), role).toBe(true)
  expect(R583_CHECK.stages).toContain(part("R583").role)
})
