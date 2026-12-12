// Compositions of the CAT22 card model (cat22Card, index.ts): which carried blocks are
// joined, how the rails are supplied, and the record-mode link. The operator's route (b) for
// U31 (docs/cat22/unresolved-card-model.md).
//
// - "stock": every carried block (build.ts, CARD_BLOCKS), unchanged. The mode switches are
//   off the card, so the stock card keeps S1 open: its mode is "none".
// - "encoder": the stock card less the line amplifier, the power supply and the meter
//   amplifier, which are off the noise-reduction path. Every rail net the power supply drove
//   stays a port, driven by whoever simulates the card, at CAT22_ENCODER_RAILS. The input is
//   pin 10 and the output pin 4 (Output 2, the record-mode addition).
//
// The record-mode link: S1, drawn outside the card, routes the NR signal on pin 8 to pin 7 in
// record (sheet/exclusions.ts, the mode switches; src-360-manual pp. 39-40) [ed-360-manual].
// It is modelled as an ideal closed contact: pin_7 is merged into pin_8, the way
// resolveNetwork (lib/model/control-state.ts) merges the two nets of a closed switch contact.
// No part is added; both pin ports name the merged net.
import { circuit } from "../../lib/model/builder.ts"
import type { Component, Connection, Network, Unit } from "../../lib/model/types.ts"
import { LINE_AMPLIFIER, POWER_SUPPLY } from "./sheet/line-and-power.ts"
import { METER_AMPLIFIER } from "./sheet/summation-and-outputs.ts"
import type { EvidenceClass, SheetBlock } from "./sheet/types.ts"

export type Cat22Composition = "stock" | "encoder"
export type Cat22Mode = "record"

const COMPOSITIONS: readonly Cat22Composition[] = ["stock", "encoder"]
const MODES: readonly (Cat22Mode | "none")[] = ["record", "none"]

export interface EncoderRail {
  readonly volts: number
  readonly evidence: EvidenceClass
  readonly source: string
}

const SHEET = "src-loc-cat22-schematic cat22-aoc441-3-i4, power supply rail label"
const DC_TABLE = "cross-reference: the 360 manual's DC voltage table lists this line (src-360-manual p. 60) [ed-360-manual]"

// The nominal voltage of each rail the power supply drives, from the sheet's own labels at the
// stabilizer's outputs (inventory.ts, power_supply continuations, LoC G9-G12). The labels are
// nominal: the manual's DC table gives measured windows around them, which this table does
// not use.
export const CAT22_ENCODER_RAILS: Readonly<Record<string, EncoderRail>> = {
  rail_18v: { volts: 18, evidence: "Documented", source: `${SHEET} "18v to other circuits" (G12), pin 13; ${DC_TABLE}` },
  rail_10v: { volts: 10, evidence: "Documented", source: `${SHEET} "10v" (G11), test point 15; ${DC_TABLE}` },
  rail_9v1: { volts: 9.1, evidence: "Documented", source: `${SHEET} "9.1v" (G11), test point 84; ${DC_TABLE}` },
  rail_3v8: { volts: 3.8, evidence: "Documented", source: `${SHEET} "3.8v" (G10), test point 18; ${DC_TABLE}` },
  rail_3v2: { volts: 3.2, evidence: "Documented", source: `${SHEET} "3.2v" (G9), test point 37; ${DC_TABLE}` },
}

// The blocks the encoder leaves out, and why (U31).
export const ENCODER_OMITTED: readonly SheetBlock[] = [LINE_AMPLIFIER, POWER_SUPPLY, METER_AMPLIFIER]

export function checkCompositionOptions(composition: string, mode: string): void {
  if (!COMPOSITIONS.some((c) => c === composition)) {
    throw new Error(`cat22Card: unknown composition "${composition}" (known: ${COMPOSITIONS.join(", ")})`)
  }
  if (!MODES.some((m) => m === mode)) {
    throw new Error(`cat22Card: unknown mode "${mode}" (known: ${MODES.join(", ")})`)
  }
  if (composition === "stock" && mode !== "none") {
    throw new Error(`cat22Card: the stock composition keeps its external mode switch S1 open; mode "${mode}" ` +
      'needs the "encoder" composition')
  }
}

// The blocks of a composition, from the stock card's blocks.
export function compositionBlocks(composition: Cat22Composition, stock: readonly SheetBlock[]): readonly SheetBlock[] {
  if (composition === "stock") return stock
  const omitted = new Set(ENCODER_OMITTED.map((b) => b.block))
  const kept = stock.filter((b) => !omitted.has(b.block))
  if (kept.length !== stock.length - omitted.size) {
    throw new Error(`cat22Card: the encoder omits ${[...omitted].join(", ")}, but the stock card does not carry each once`)
  }
  checkEncoderRails(kept)
  return kept
}

// Every rail net the kept blocks use must be one the power supply drove and must have a
// labelled voltage; a rail with none throws rather than taking a guessed value.
function checkEncoderRails(kept: readonly SheetBlock[]): void {
  const supplyRails = new Set(POWER_SUPPLY.ports.filter((n) => n.startsWith("rail_")))
  const used = new Set(kept.flatMap((b) => b.parts.flatMap((p) => Object.values(p.pins))).values())
  for (const n of used) {
    if (!n.startsWith("rail_")) continue
    if (!supplyRails.has(n)) throw new Error(`cat22Card encoder: rail ${n} is not one the power supply drives`)
    if (!Object.prototype.hasOwnProperty.call(CAT22_ENCODER_RAILS, n)) {
      throw new Error(`cat22Card encoder: rail ${n} has no labelled voltage in CAT22_ENCODER_RAILS`)
    }
  }
  for (const n of Object.keys(CAT22_ENCODER_RAILS)) {
    if (!used.has(n)) throw new Error(`CAT22_ENCODER_RAILS names ${n}, which no block of the encoder uses`)
  }
}

function rename(c: Connection, from: string, to: string): Connection {
  return c.kind === "net" && c.net === from ? { kind: "net", net: to } : c
}

function renamePins(pins: Readonly<Record<string, Connection>>, from: string, to: string): Record<string, Connection> {
  return Object.fromEntries(Object.entries(pins).map(([pin, c]) => [pin, rename(c, from, to)]))
}

// `network` with net `from` merged into net `into`: every pin and port on `from` moves.
export function mergeNets(network: Network, from: string, into: string): Network {
  const nets = new Set(network.components.flatMap((c) => c.units.flatMap((u) => Object.values(u.pins)))
    .flatMap((p) => (p.kind === "net" ? [p.net] : [])))
  for (const n of [from, into]) {
    if (!nets.has(n)) throw new Error(`cannot merge ${from} into ${into}: no component is on ${n}`)
  }
  const components: Component[] = network.components.map((c) => ({
    ...c,
    pins: renamePins(c.pins, from, into),
    units: c.units.map((u): Unit => ({ ...u, pins: renamePins(u.pins, from, into) })),
  }))
  const b = circuit()
  for (const c of components) b.add(c)
  for (const [port, n] of Object.entries(network.ports)) b.port(port, n === from ? into : n)
  return b.done()
}

// S1 in record: pin 8 (the NR signal) joined to pin 7 (the record mode input).
export function recordLink(network: Network): Network {
  return mergeNets(network, "pin_7", "pin_8")
}
