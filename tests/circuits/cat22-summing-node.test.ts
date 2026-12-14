import { describe, expect, test } from "bun:test"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { CAT22_MODEL_ADDITIONS } from "../../circuits/cat22/model-additions.ts"
import { abs, operatingPoint, sampleAt, sweepNets } from "../../circuits/cat22/reference/ac.ts"
import { summingEnvironment, summingNode } from "./cat22-summing-fixture.ts"

// SIMULATED, NOT ASSERTED (plan Task 7 Step 4): the lift figure for the full summing node, the
// common line with the addition stage on it. The figures are recorded in
// docs/cat22/transcription-simulated.md, "Lift at the full summing node".
//
// The network, its excitation and every modelling choice are stated in
// tests/circuits/cat22-summing-fixture.ts. The C531/C532 junction takes the card model's
// leakage resistors (CAT22_MODEL_ADDITIONS, "numerical stabilization"; U33).
const FREQUENCIES = [1000, 9000, 20_000]

async function lineGain(driven: BandNumber, present: readonly BandNumber[], hz: number): Promise<number> {
  const samples = await sweepNets(summingNode(driven, present, CAT22_MODEL_ADDITIONS),
    summingEnvironment(driven, present), { pointsPerDecade: 1, startHz: hz, stopHz: hz },
    ["summation_common_line"])
  return abs(sampleAt(samples, hz).at("summation_common_line"))
}

describe("summing node lift, Simulated (recorded, not asserted)", () => {
  test("operating point of the addition stage, stock card, band 3 driven", async () => {
    const op = await operatingPoint(summingNode(3, [1, 2, 3, 4], CAT22_MODEL_ADDITIONS),
      summingEnvironment(3, [1, 2, 3, 4]), ["summation_common_line", "tp59", "tp60", "tp58", "pin_l"])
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
