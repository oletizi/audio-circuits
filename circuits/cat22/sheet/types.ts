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
  // A transistor's polarity as read off its symbol, carried where it has to be checked
  // against a model supplied later: a transistor with no type printed (?M9-1).
  readonly polarity?: "npn" | "pnp"
  readonly tolerance?: string // as printed by the sheet's tolerance key, e.g. "1%"
  // Electrolytic capacitors are printed "<µF>/<V>" (e.g. "10/16"); the value carries the
  // capacitance ("10µF") and this field the working voltage as printed ("16V"). A resistor
  // printed with a power rating (R601 "1/2W") carries it here as printed.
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

// How a documented calibration target is measured: what is applied, what is read, and the
// analysis a simulated check of it needs. Read from the manual that states the target.
export interface R583Check {
  readonly stimulus: string // what is applied, where, at what level and frequency
  readonly measured: string // what is read on pin 2, with what instrument and load
  readonly quantity: "dc" | "ac-rms" | "ac-peak" | "unknown"
  readonly stages: readonly string[] // roles of the stages between stimulus and pin 2
  readonly analysis: "op" | "ac" | "tran" // the analysis the convention needs
}
