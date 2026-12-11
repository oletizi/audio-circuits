import { describe, expect, test } from "bun:test"
import { CAT22_SUPPLIED } from "../../circuits/cat22/fitted-values.ts"
import { cat22Card } from "../../circuits/cat22/index.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import type { Network } from "../../lib/model/types.ts"
import { abs, argDeg, div, sub, sweepNets } from "../../circuits/cat22/reference/ac.ts"
import type { Complex, Sample } from "../../circuits/cat22/reference/ac.ts"
import { FITTED_ENV } from "./cat22-encoder-fitted-fixture.ts"

// The phase record (fitting plan, Task 6 Step 1): a small-signal AC run of the fitted encoder,
// mode "record", at the rest operating point (pin 10 at DC 0 V, AC 1 V, series 0 ohm; pin 4 at
// 1e12 ohm: cat22-encoder-fitted-fixture.ts FITTED_ENV), with the fitted FET from
// SPF321_SHUNT.spice. Configurations: bandsOff [] (stock) and [1, 2] (the studio trick,
// decision.md decisions 4 and 5).
//
// Recorded per frequency, per configuration:
// - rel: the direct path against the noise-reduction signal, arg(V(tp33) / V(pin 8)), with
//   |V(tp33)| and |V(pin 8)| per volt at pin 10;
// - pin 4: arg(V(pin 4)) and |V(pin 4)| per volt at pin 10.
// For the phase-tolerance argument in docs/cat22/reference-curve-proposal.md, also:
// - at pin 4, the correction contribution N = T - D, where T is pin 4 in the configuration
//   and D is pin 4 with bandsOff [1, 2, 3, 4] (decision 5's "off" rule on every band, which
//   leaves the direct path; held-out-g4.md uses the same definition of the direct path);
//   logged as |N| / |T| (dB) and arg(N / D);
// - delta: the phase error in the correction path whose error vector, 2 |N| sin(delta / 2),
//   could move |T| by the §9.7 provisional frequency-response figure of 0.5 dB at worst
//   alignment, up or down. Aligned against T the error vector moves |T| down, and -0.5 dB
//   needs the smaller vector (1 - 10^(-0.5/20) = 0.0559 against 10^(0.5/20) - 1 = 0.0593),
//   so the binding case is 2 |N| sin(delta / 2) = (1 - 10^(-0.5 / 20)) |T|. Above 180
//   degrees (no phase error can do it) it is logged as 180. A derived figure for the
//   proposal, not asserted.
//
// Frequencies: 20 Hz to 20 kHz at 10 points per decade, the base-ten third-octave series
// (20 x 10^(k / 10), k = 0..30): 3 points per octave with the octave taken as 10^0.3.
// Phases are unwrapped along the sweep from the principal value (-180, 180] at 20 Hz; a step
// of more than 180 degrees between adjacent points is taken as a wrap.
//
// Simulated; validation class Reconstruction agreement (models include Estimated inputs).
// Logged, not asserted against any tolerance (ruling R4): every figure finite and the
// expected count present.

const TIMEOUT_MS = 600_000
const POINTS = 31 // 20 Hz to 20 kHz, 10 per decade, both ends included
const CONFIGS: readonly (readonly BandNumber[])[] = [[], [1, 2]]
const ALL_OFF: readonly BandNumber[] = [1, 2, 3, 4]
const SWEEP = { pointsPerDecade: 10, startHz: 20, stopHz: 20_000 }
// §9.7 provisional frequency-response figure as an error-vector ratio: the smaller of the
// upward (10^(0.5/20) - 1) and downward (1 - 10^(-0.5/20)) cases, which is the downward one.
const EPS_05_DB = Math.min(10 ** (0.5 / 20) - 1, 1 - 10 ** (-0.5 / 20))

function netOf(network: Network, port: string): string {
  const n = network.ports[port]
  if (n === undefined) throw new Error(`fitted encoder has no port ${port}`)
  return n
}

function unwrapDeg(wrapped: readonly number[]): readonly number[] {
  const out: number[] = []
  for (const w of wrapped) {
    const prev = out[out.length - 1]
    if (prev === undefined) { out.push(w); continue }
    out.push(w - 360 * Math.round((w - prev) / 360))
  }
  return out
}

interface Swept {
  readonly samples: readonly Sample[]
  readonly pin8: string
  readonly pin4: string
}

async function sweep(bandsOff: readonly BandNumber[]): Promise<Swept> {
  const network = cat22Card({ supplied: CAT22_SUPPLIED, composition: "encoder", mode: "record", bandsOff })
  const pin8 = netOf(network, "pin_8")
  const pin4 = netOf(network, "pin_4")
  const samples = await sweepNets(network, FITTED_ENV, SWEEP, ["tp33", pin8, pin4])
  if (samples.length !== POINTS) throw new Error(`expected ${POINTS} sweep points, got ${samples.length}`)
  return { samples, pin8, pin4 }
}

let directRun: Promise<Swept> | undefined
function direct(): Promise<Swept> {
  directRun ??= sweep(ALL_OFF)
  return directRun
}

interface Row {
  readonly hz: number
  readonly relDeg: number
  readonly tp33: number
  readonly pin8: number
  readonly pin4Deg: number
  readonly pin4: number
  readonly nOverT: number
  readonly nVsDDeg: number
  readonly deltaDeg: number
}

function at<T>(values: readonly T[], i: number): T {
  const v = values[i]
  if (v === undefined) throw new Error(`no value at index ${i}`)
  return v
}

async function record(bandsOff: readonly BandNumber[]): Promise<readonly Row[]> {
  const { samples, pin8, pin4 } = await sweep(bandsOff)
  const d = await direct()
  const relDeg = unwrapDeg(samples.map((s) => argDeg(div(s.at("tp33"), s.at(pin8)))))
  const pin4Deg = unwrapDeg(samples.map((s) => argDeg(s.at(pin4))))
  const nContrib: readonly Complex[] = samples.map((s, i) => {
    const ds = at(d.samples, i)
    if (Math.abs(ds.hz - s.hz) > s.hz * 1e-9) throw new Error(`sweep points differ at ${s.hz} Hz`)
    return sub(s.at(pin4), ds.at(d.pin4))
  })
  const nVsDDeg = unwrapDeg(nContrib.map((n, i) => argDeg(div(n, at(d.samples, i).at(d.pin4)))))
  return samples.map((s, i) => {
    const t = abs(s.at(pin4))
    const n = abs(at(nContrib, i))
    const half = (EPS_05_DB * t) / (2 * n)
    return {
      hz: s.hz, relDeg: at(relDeg, i), tp33: abs(s.at("tp33")), pin8: abs(s.at(pin8)),
      pin4Deg: at(pin4Deg, i), pin4: t, nOverT: n / t, nVsDDeg: at(nVsDDeg, i),
      deltaDeg: half >= 1 ? 180 : (2 * Math.asin(half) * 180) / Math.PI,
    }
  })
}

const db = (v: number): string => (20 * Math.log10(v)).toFixed(2)

describe("phase record of the fitted encoder (mode record, small signal, logged)", () => {
  for (const bandsOff of CONFIGS) {
    test(`bandsOff [${bandsOff.join(", ")}]`, async () => {
      const rows = await record(bandsOff)
      console.log(`phase record bandsOff [${bandsOff.join(", ")}]\n` +
        "| Hz | tp33 / pin 8 phase (deg) | tp33 (dB) | pin 8 (dB) | pin 4 phase (deg) | pin 4 (dB) | " +
        "\\|N\\| / \\|T\\| (dB) | arg(N / D) (deg) | delta for 0.5 dB (deg) |\n" +
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n" +
        rows.map((r) => `| ${r.hz.toPrecision(3)} | ${r.relDeg.toFixed(2)} | ${db(r.tp33)} | ${db(r.pin8)} | ` +
          `${r.pin4Deg.toFixed(2)} | ${db(r.pin4)} | ${db(r.nOverT)} | ${r.nVsDDeg.toFixed(2)} | ` +
          `${r.deltaDeg.toFixed(2)} |`).join("\n"))
      const figures = rows.flatMap((r) =>
        [r.hz, r.relDeg, r.tp33, r.pin8, r.pin4Deg, r.pin4, r.nOverT, r.nVsDDeg, r.deltaDeg])
      expect(rows.length).toBe(POINTS)
      expect(figures.length).toBe(POINTS * 9)
      expect(figures.every(Number.isFinite)).toBe(true)
    }, TIMEOUT_MS)
  }
})

describe("unwrapDeg", () => {
  test("removes 360-degree steps and keeps the first value", () => {
    expect(unwrapDeg([170, -170, -150, 179])).toEqual([170, 190, 210, 179])
  })
})
