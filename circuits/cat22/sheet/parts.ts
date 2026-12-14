// Constructors for parts read off the Dolby Cat. 22 card drawing, src-loc-cat22-schematic
// (AOC441/3, issue log ending at Issue 4). Shared by the sheet modules; the conventions they
// encode are described in docs/cat22/transcription.md, "Conventions in the data".
import { SHEET_INVENTORY } from "./inventory.ts"
import type { SheetPart } from "./types.ts"

export const LOC = "src-loc-cat22-schematic cat22-aoc441-3-i4"

const GRID = new Map(SHEET_INVENTORY.map((e) => [e.designator, e.grid]))

// The inventory's skew-corrected grid square for a designator (inventory.ts).
export function gridOf(designator: string): string {
  const grid = GRID.get(designator)
  if (grid === undefined) throw new Error(`no inventory grid square for ${designator}`)
  return grid
}

// The same part with a reading note appended to any note it already carries.
export function noted(part: SheetPart, note: string): SheetPart {
  return { ...part, note: part.note === undefined ? note : `${part.note} ${note}` }
}

export type Pins = Readonly<Record<string, string>>

function tol(tolerance: string | undefined): { tolerance?: string } {
  return tolerance === undefined ? {} : { tolerance }
}

// A part read off the LoC sheet as printed (Documented).
export function res(designator: string, role: string, value: string, grid: string, a: string,
  b: string, tolerance?: string): SheetPart {
  return { designator, role, kind: "resistor", value: { printed: value }, pins: { a, b }, grid,
    evidence: "Documented", source: LOC, ...tol(tolerance) }
}

export function cap(designator: string, role: string, value: string, grid: string, a: string,
  b: string, tolerance?: string): SheetPart {
  return { designator, role, kind: "capacitor", value: { printed: value }, pins: { a, b }, grid,
    evidence: "Documented", source: LOC, ...tol(tolerance) }
}

// A capacitor printed as a bare number. On this sheet picofarad values print "pF" and
// microfarad values print bare (e.g. C802 "0.01", C807 "0.1"), so a bare print is µF; the
// value carries the explicit unit and the note the print.
export function capMicro(designator: string, role: string, print: string, grid: string, a: string,
  b: string, tolerance?: string): SheetPart {
  if (!/^\d*\.?\d+$/.test(print)) throw new Error(`bare capacitor print expected: ${designator} ${print}`)
  return { ...cap(designator, role, `${print}µF`, grid, a, b, tolerance),
    note: `printed "${print}" (bare print = µF on this sheet; pF values print "pF")` }
}

// Electrolytic printed "<µF>/<V>" (e.g. "10/16", "2.2/16", "33/6.4"): pin a is the + plate
// as drawn.
export function elec(designator: string, role: string, print: string, grid: string, plus: string,
  minus: string): SheetPart {
  const match = /^(?<uf>\d+(?:\.\d+)?)\/(?<volts>\d+(?:\.\d+)?)$/.exec(print)
  if (match?.groups === undefined) throw new Error(`electrolytic print not "<µF>/<V>": ${designator} ${print}`)
  const { uf, volts } = match.groups
  return { designator, role, kind: "capacitor", value: { printed: `${uf}µF` }, rating: `${volts}V`,
    pins: { a: plus, b: minus }, grid, evidence: "Documented", source: LOC,
    note: `printed "${print}"; pin a is the + plate as drawn` }
}

export function bjt(designator: string, role: string, type: string, grid: string, pins: Pins): SheetPart {
  return { designator, role, kind: "bjt", value: { printed: type }, type, pins, grid,
    evidence: "Documented", source: LOC }
}

// N-channel JFET (gate arrow inward). The symbol is drawn symmetric; drain and source are
// named by the circuit's sense, which the caller states in `note`.
export function jfet(designator: string, role: string, type: string, grid: string,
  pins: { readonly drain: string; readonly gate: string; readonly source: string },
  note: string): SheetPart {
  return { designator, role, kind: "jfet", value: { printed: type }, type, pins, grid,
    evidence: "Documented", source: LOC, note }
}

export function diode(designator: string, role: string, type: string, grid: string, anode: string,
  cathode: string): SheetPart {
  return { designator, role, kind: "diode", value: { printed: type }, type,
    pins: { anode, cathode }, grid, evidence: "Documented", source: LOC }
}

// A resistor printed "AOT" (adjusted on test): no value by design. The topology is read
// off the sheet, so the part is Documented; any value supplied later is not.
export function aot(designator: string, role: string, grid: string, a: string, b: string): SheetPart {
  return { designator, role, kind: "resistor", value: { aot: true }, pins: { a, b }, grid,
    evidence: "Documented", source: LOC, note: 'printed "AOT" (adjusted on test): no value by design' }
}
