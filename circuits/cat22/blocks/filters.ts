// The CAT22 card's input stages, filter driver and four band filters as one network, from
// the sheet data of circuits/cat22/sheet/io-and-filters.ts (src-loc-cat22-schematic,
// AOC441/3 Issue 4). Carried: every part of the regions input_stages, filter_driver,
// band1_filter, band2_derivation, band3_filter and band4_filter. Not carried: the power
// supply (the rails are ports, driven by whoever simulates this), the compressors the band
// outputs feed, and whatever the mode switches put on pin 9 (left with only R524 and C520).
//
// R502 has no value printed on AOC441/3 and must be supplied (docs/cat22/transcription.md,
// "R502 (U6)"); buildBlock throws without it.
import { circuit } from "../../../lib/model/builder.ts"
import type { Network } from "../../../lib/model/types.ts"
import { buildBlock, joinBlocks } from "../build.ts"
import type { SuppliedValues } from "../build.ts"
import type { SheetBlock } from "../sheet/types.ts"
import {
  BAND1_FILTER, BAND2_DERIVATION, BAND3_FILTER, BAND4_FILTER, FILTER_DRIVER, INPUT_STAGES,
} from "../sheet/io-and-filters.ts"

export const FILTER_BLOCKS: readonly SheetBlock[] = [INPUT_STAGES, FILTER_DRIVER, BAND1_FILTER, BAND2_DERIVATION, BAND3_FILTER, BAND4_FILTER]

// Ports: the card input, the four band outputs, the rails and ground, and three probe
// points the transcription checks read (the input low-pass output, the filter-driver
// output that feeds every band, and the input of the input two-pole stage).
const PORTS: Readonly<Record<string, string>> = {
  input: "pin_10", // "Input", the card's audio input (R500, C500)
  band1_out: "tp78", // Q182 emitter, R186 top
  band2_out: "tp51", // Q283 emitter
  band3_out: "tp32", // Q381 emitter
  band4_out: "tp14", // Q481 emitter
  input_out: "tp34", // Q503 emitter: the input low-pass output
  filter_driver_out: "tp33",
  two_pole_in: "input_stages_follower_out", // Q502 emitter, R510's input end
  rail_18v: "rail_18v",
  rail_10v: "rail_10v",
  ground: "gnd", // the port key resolveNetwork requires (lib/model/net-preference.ts)
}

export function cat22Filters(supplied: Partial<SuppliedValues>): Network {
  const built = buildBlock(joinBlocks("filters", FILTER_BLOCKS), supplied)
  const b = circuit()
  for (const component of built.components) b.add(component)
  for (const [port, n] of Object.entries(PORTS)) b.port(port, n)
  return b.done()
}
