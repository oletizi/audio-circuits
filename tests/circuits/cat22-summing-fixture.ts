// The full summing node of the CAT22 card, test-only: the common line with the addition
// stage on it (Q530's input, C530, C531/C532 to the clipper node and R537 back to Q531's
// collector; SUMMATION in circuits/cat22/sheet/summation-and-outputs.ts) and the Rn09 of each
// band present. Used by tests/circuits/cat22-summing-node.test.ts (the lift figure) and
// tests/circuits/cat22-model-additions.test.ts (the sensitivity record).
//
// Excitation as the lift check (cat22-card.test.ts): one band's emitter net driven at 1 V AC,
// the other three held by ideal sources, so the inactive paths have zero output impedance, as
// the derivation assumes (modification.md, lift row). The compressors' real output impedance
// is not included: the compressors are open at their outputs here, so this is the summing
// node alone. The lifted case removes R109 and R209 and their sources.
//
// Modelling choices, each stated:
// - DC: every compressor output is held at 6.8 V, the dc voltage the 360 manual gives for
//   Q105-Q405 e (pins B, H, L, R; src-360-manual p. 61) [ed-360-manual]. Without it Q530,
//   whose base is the common line, would be cut off. The held outputs are ideal DC sources at
//   6.8 V (AC ground). The driven output is fed by the deck's AC source (DC 0) through a test
//   bias tee: 1 F in series (0.16 milliohm at 1 kHz) and 1e9 ohm from the 6.8 V source.
// - Rail: rail_18v at 18 V (pin 13, the +18 V line, p. 60). Pin 8 is left open (S1 and what it
//   feeds are not on the card). D530 (tone switch) is not in this network: with the tone off
//   it is reverse-biased.
// - Devices: Q530, Q531 BC168 (BC414B stand-in); D531, D532 1N914 (docs/cat22/devices.md).
// - The common line is read at high impedance (1e12 ohm).
// - The junction of C532 and C531 has no DC path of its own; it takes the card model's
//   leakage resistors across C531 and C532 (model additions, "numerical stabilization",
//   circuits/cat22/model-additions.ts; U33), whichever set the caller passes. This replaces
//   the earlier test-only 1e9 ohm from the junction to ground.
import { mixResistor } from "../../circuits/cat22/blocks/compressors.ts"
import { buildBlock } from "../../circuits/cat22/build.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { additionsWithin, applyModelAdditions } from "../../circuits/cat22/model-additions.ts"
import type { ModelAddition } from "../../circuits/cat22/model-additions.ts"
import { SUMMATION } from "../../circuits/cat22/sheet/summation-and-outputs.ts"
import type { SheetBlock } from "../../circuits/cat22/sheet/types.ts"
import { circuit } from "../../lib/model/builder.ts"
import type { Network } from "../../lib/model/types.ts"
import type { OperatingPointEnvironment } from "../../lib/sim/netlist.ts"

export const OUTPUT_NET: Readonly<Record<BandNumber, string>> = { 1: "pin_b", 2: "pin_h", 3: "pin_l", 4: "pin_r" }
const OUTPUT_DC = 6.8

export function summingNode(driven: BandNumber, present: readonly BandNumber[],
  additions: readonly ModelAddition[]): Network {
  const block: SheetBlock = {
    block: "summing_node", parts: [...present.map(mixResistor), ...SUMMATION.parts], testPoints: [],
    ports: [...present.map((n) => OUTPUT_NET[n]), ...SUMMATION.ports],
  }
  const b = circuit()
  for (const c of buildBlock(block).components) b.add(c)
  b.capacitor("test_bias_tee_c", "1", { a: "test_drive", b: OUTPUT_NET[driven] })
  b.resistor("test_bias_tee_r", "1e9", { a: "test_bias", b: OUTPUT_NET[driven] })
  b.port("drive", "test_drive")
  b.port("bias", "test_bias")
  for (const n of present) if (n !== driven) b.port(`band${n}_out`, OUTPUT_NET[n])
  b.port("line", "summation_common_line")
  b.port("pin_8", "pin_8")
  b.port("rail_18v", "rail_18v")
  b.port("ground", "gnd")
  return applyModelAdditions(b.done(), additionsWithin(additions, SUMMATION))
}

export function summingEnvironment(driven: BandNumber, present: readonly BandNumber[]): OperatingPointEnvironment {
  return {
    source: { port: "drive", amplitude: 1, seriesOhms: 0 },
    load: { port: "line", ohms: 1e12 },
    supplies: [
      { port: "rail_18v", volts: 18 },
      { port: "bias", volts: OUTPUT_DC },
      ...present.filter((n) => n !== driven).map((n) => ({ port: `band${n}_out`, volts: OUTPUT_DC })),
    ],
    groundPort: "ground",
  }
}
