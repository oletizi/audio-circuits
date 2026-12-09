// Types for the part-by-part reading of the Dolby Cat. 22 card drawing,
// src-loc-cat22-schematic (AOC441/3, issue log ending at Issue 4). The reading itself, with
// what was hard to read and why, is recorded in docs/cat22/transcription.md.
import type { ComponentKind } from "../../../lib/model/types.ts"

// The evidence classes of docs/cat22/README.md.
export type EvidenceClass = "Documented" | "Derived" | "Measured" | "Simulated" | "Estimated"

export type SheetValue =
  | { readonly printed: string }
  | { readonly aot: true } // adjusted on test: no value by design
  | { readonly unprinted: true } // drawn, no value printed and none found elsewhere

export interface SheetPart {
  readonly designator: string // as printed, e.g. "R180"
  readonly role: string // semantic snake_case id, unique across the card
  readonly kind: ComponentKind
  readonly value: SheetValue // resistors, capacitors
  readonly type?: string // transistors, diodes: type as printed
  readonly tolerance?: string // as printed by the sheet's tolerance key, e.g. "1%"
  // Electrolytic capacitors are printed "<µF>/<V>" (e.g. "10/16"); the value carries the
  // capacitance ("10µF") and this field the working voltage as printed ("16V").
  readonly rating?: string
  readonly pins: Readonly<Record<string, string>> // pin -> sheet net name
  readonly grid: string // grid square, e.g. "L14"
  readonly evidence: EvidenceClass
  readonly source: string // e.g. "src-loc-cat22-schematic cat22-aoc441-3-i4"
  readonly note?: string
}

export interface SheetBlock {
  readonly block: string // e.g. "band1_filter"
  readonly parts: readonly SheetPart[]
  readonly ports: readonly string[] // sheet nets the block exposes
  readonly testPoints: readonly string[] // nets that are test points (may be single-pin)
}
