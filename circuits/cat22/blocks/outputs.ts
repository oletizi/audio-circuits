// The CAT22 card's output-side blocks, from the sheet data of
// circuits/cat22/sheet/summation-and-outputs.ts and line-and-power.ts
// (src-loc-cat22-schematic, AOC441/3 Issue 4): the Output 2 amplifier (record-mode
// addition), the meter amplifier, the independent line amplifier and the power supply
// stabilizer that makes every rail.
//
// The meter amplifier needs R583 (AOT) and ?M9-1 (no type printed) from SuppliedValues;
// buildBlock throws without them.
import { circuit } from "../../../lib/model/builder.ts"
import type { Network } from "../../../lib/model/types.ts"
import { buildBlock } from "../build.ts"
import type { SuppliedValues } from "../build.ts"
import { LINE_AMPLIFIER, POWER_SUPPLY } from "../sheet/line-and-power.ts"
import { METER_AMPLIFIER, OUTPUT2_AMPLIFIER } from "../sheet/summation-and-outputs.ts"
import type { SheetBlock } from "../sheet/types.ts"

export const OUTPUT_BLOCKS: readonly SheetBlock[] = [OUTPUT2_AMPLIFIER, METER_AMPLIFIER, LINE_AMPLIFIER, POWER_SUPPLY]

// Ports of the meter amplifier alone: its input, the manual's reference point (test point
// 33, the filter driver output), its output on pin 2, and the rails it uses, which the power
// supply makes on the card and whoever simulates this block alone must drive.
const METER_PORTS: Readonly<Record<string, string>> = {
  reference_point: "tp33",
  meter_out: "pin_2",
  rail_18v: "rail_18v",
  rail_10v: "rail_10v",
  ground: "gnd", // the port key resolveNetwork requires (lib/model/net-preference.ts)
}

export function cat22MeterAmplifier(supplied: Partial<SuppliedValues>): Network {
  const built = buildBlock(METER_AMPLIFIER, supplied)
  const b = circuit()
  for (const component of built.components) b.add(component)
  for (const [port, n] of Object.entries(METER_PORTS)) b.port(port, n)
  return b.done()
}
