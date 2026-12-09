import { describe, expect, test } from "bun:test"
import { mixResistor } from "../../circuits/cat22/blocks/compressors.ts"
import { buildBlock } from "../../circuits/cat22/build.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { SUMMATION } from "../../circuits/cat22/sheet/summation-and-outputs.ts"
import type { SheetBlock } from "../../circuits/cat22/sheet/types.ts"
import { circuit } from "../../lib/model/builder.ts"
import type { Network } from "../../lib/model/types.ts"
import type { OperatingPointEnvironment } from "../../lib/sim/netlist.ts"
import { abs, operatingPoint, sampleAt, sweepNets } from "./cat22-ac.ts"

// SIMULATED, NOT ASSERTED (plan Task 7 Step 4): the lift figure for the full summing node, the
// common line with the addition stage on it (Q530's input, C530, C531/C532 to the clipper node
// and R537 back to Q531's collector; SUMMATION in sheet/summation-and-outputs.ts). The figures
// are recorded in docs/cat22/transcription-simulated.md, "Lift at the full summing node".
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
// - The junction of C532 and C531 gets a 1e9 ohm DC path to ground (see summingNode).
const OUTPUT_NET: Readonly<Record<BandNumber, string>> = { 1: "pin_b", 2: "pin_h", 3: "pin_l", 4: "pin_r" }
const OUTPUT_DC = 6.8
const FREQUENCIES = [1000, 9000, 20_000]

function summingNode(driven: BandNumber, present: readonly BandNumber[]): Network {
  const block: SheetBlock = {
    block: "summing_node", parts: [...present.map(mixResistor), ...SUMMATION.parts], testPoints: [],
    ports: [...present.map((n) => OUTPUT_NET[n]), ...SUMMATION.ports],
  }
  const b = circuit()
  for (const c of buildBlock(block).components) b.add(c)
  b.capacitor("test_bias_tee_c", "1", { a: "test_drive", b: OUTPUT_NET[driven] })
  b.resistor("test_bias_tee_r", "1e9", { a: "test_bias", b: OUTPUT_NET[driven] })
  // C532 and C531 are in series with nothing else on their junction, which then has no DC
  // path and makes the operating point singular. Test-only: 1e9 ohm to ground there, a
  // stand-in for leakage, about 6e7 times the 10 uF reactance at 1 kHz.
  b.resistor("test_coupling_mid_dc_path_r", "1e9", { a: "summation_clipper_coupling_mid", b: "gnd" })
  b.port("drive", "test_drive")
  b.port("bias", "test_bias")
  for (const n of present) if (n !== driven) b.port(`band${n}_out`, OUTPUT_NET[n])
  b.port("line", "summation_common_line")
  b.port("pin_8", "pin_8")
  b.port("rail_18v", "rail_18v")
  b.port("ground", "gnd")
  return b.done()
}

function environment(driven: BandNumber, present: readonly BandNumber[]): OperatingPointEnvironment {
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

async function lineGain(driven: BandNumber, present: readonly BandNumber[], hz: number): Promise<number> {
  const samples = await sweepNets(summingNode(driven, present), environment(driven, present),
    { pointsPerDecade: 1, startHz: hz, stopHz: hz }, ["summation_common_line"])
  return abs(sampleAt(samples, hz).at("summation_common_line"))
}

describe("summing node lift, Simulated (recorded, not asserted)", () => {
  test("operating point of the addition stage, stock card, band 3 driven", async () => {
    const op = await operatingPoint(summingNode(3, [1, 2, 3, 4]), environment(3, [1, 2, 3, 4]),
      ["summation_common_line", "tp59", "tp60", "tp58", "pin_l"])
    console.log(`summing node DC: line ${op.get("summation_common_line")?.toFixed(3)} V, tp59 (Q530 e) ` +
      `${op.get("tp59")?.toFixed(3)} V, tp60 (Q531 c) ${op.get("tp60")?.toFixed(3)} V, tp58 ` +
      `${op.get("tp58")?.toFixed(3)} V, pin L ${op.get("pin_l")?.toFixed(3)} V`)
    for (const v of op.values()) expect(Number.isFinite(v)).toBe(true)
  })

  for (const band of [3, 4] as const) {
    test(`band ${band} at 1, 9 and 20 kHz`, async () => {
      for (const hz of FREQUENCIES) {
        const stock = await lineGain(band, [1, 2, 3, 4], hz)
        const lifted = await lineGain(band, [3, 4], hz)
        const rise = 20 * Math.log10(lifted / stock)
        console.log(`summing node band ${band} ${hz} Hz: stock ${stock.toFixed(5)}, lifted ${lifted.toFixed(5)}, ` +
          `rise ${rise.toFixed(3)} dB`)
        expect(Number.isFinite(rise)).toBe(true)
      }
    })
  }
})
