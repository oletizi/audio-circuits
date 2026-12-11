// The small-signal reference curves C1 (pin 4 response and phase), C2 (relative phase) and
// C5 (maximum enhancement, derived from C1), as fixture series, plus the C5 check against C3.
// Simulated; validation class Reconstruction agreement.
import { abs, argDeg, div, sub } from "../../circuits/cat22/reference/ac.ts"
import type { Complex, Sample } from "../../circuits/cat22/reference/ac.ts"
import { validateFixture } from "../../circuits/cat22/reference/format.ts"
import type { Cell, Fixture, FixtureSeries, Tolerance, VariantId } from "../../circuits/cat22/reference/format.ts"
import { acSamples, NOMINAL, referenceNetwork, VARIANTS } from "../../circuits/cat22/reference/network.ts"
import type { Perturbation } from "../../circuits/cat22/reference/network.ts"

// The §9.7 provisional frequency-response figure (0.5 dB) as an error-vector ratio: the smaller
// of the upward (10^(0.5/20) - 1) and downward (1 - 10^(-0.5/20)) cases, the downward one.
const EPS_05_DB = Math.min(10 ** (0.5 / 20) - 1, 1 - 10 ** (-0.5 / 20))

// Phases are unwrapped along the sweep from the principal value at the first point; a step of
// more than 180 degrees between adjacent points is taken as a wrap.
export function unwrapDeg(wrapped: readonly number[]): readonly number[] {
  const out: number[] = []
  for (const w of wrapped) {
    const prev = out[out.length - 1]
    if (prev === undefined) { out.push(w); continue }
    out.push(w - 360 * Math.round((w - prev) / 360))
  }
  return out
}

const dB = (v: number): number => 20 * Math.log10(v)

function at<T>(values: readonly T[], i: number, what: string): T {
  const v = values[i]
  if (v === undefined) throw new Error(`${what}: no value at index ${i}`)
  return v
}

function portNet(variant: VariantId, perturbation: Perturbation, port: string): string {
  const net = referenceNetwork(variant, perturbation).ports[port]
  if (net === undefined) throw new Error(`reference network ${variant} has no port ${port}`)
  return net
}

// One AC sweep per variant, perturbation and net list on the fixture grid, kept for reuse.
const sweepCache = new Map<string, Promise<readonly Sample[]>>()

function sweep(variant: VariantId, perturbation: Perturbation, nets: readonly string[]): Promise<readonly Sample[]> {
  const key = `${variant}|${perturbation.id}|${nets.join(",")}`
  const hit = sweepCache.get(key)
  if (hit !== undefined) return hit
  const run = acSamples(variant, perturbation, nets)
  sweepCache.set(key, run)
  return run
}

function pin4Of(variant: VariantId, perturbation: Perturbation): Promise<readonly Sample[]> {
  return sweep(variant, perturbation, [portNet(variant, perturbation, "pin_4")])
}

export async function c1Series(variant: VariantId): Promise<FixtureSeries> {
  const pin4 = portNet(variant, NOMINAL, "pin_4")
  const samples = await pin4Of(variant, NOMINAL)
  const phase = unwrapDeg(samples.map((s) => argDeg(s.at(pin4))))
  return {
    variant, coordinates: {}, label: VARIANTS[variant].label,
    internalCorrectnessOnly: VARIANTS[variant].internalCorrectnessOnly,
    columns: ["hz", "magnitudeDb", "phaseDeg"],
    rows: samples.map((s, i): Cell[] => [s.hz, dB(abs(s.at(pin4))), at(phase, i, "c1 phase")]),
  }
}

export async function c2Series(
  variant: "stock" | "studio-trick", perturbation: Perturbation,
): Promise<FixtureSeries> {
  const tp33 = "tp33"
  const pin8 = portNet(variant, perturbation, "pin_8")
  const pin4 = portNet(variant, perturbation, "pin_4")
  const samples = await sweep(variant, perturbation, [tp33, pin8, pin4])
  const dPin4 = portNet("direct-path", perturbation, "pin_4")
  const direct = await sweep("direct-path", perturbation, [dPin4])
  if (direct.length !== samples.length) throw new Error("c2: direct-path sweep length differs")
  const relDeg = unwrapDeg(samples.map((s) => argDeg(div(s.at(tp33), s.at(pin8)))))
  const nContrib: readonly Complex[] = samples.map((s, i) => {
    const d = at(direct, i, "c2 direct")
    if (Math.abs(d.hz - s.hz) > s.hz * 1e-9) throw new Error(`c2: sweep points differ at ${s.hz} Hz`)
    return sub(s.at(pin4), d.at(dPin4))
  })
  const nVsD = unwrapDeg(nContrib.map((n, i) => argDeg(div(n, at(direct, i, "c2 direct").at(dPin4)))))
  return {
    variant, coordinates: {}, label: VARIANTS[variant].label,
    internalCorrectnessOnly: VARIANTS[variant].internalCorrectnessOnly,
    columns: ["hz", "relDeg", "argNOverDDeg", "nOverTDb", "deltaDeg"],
    rows: samples.map((s, i): Cell[] => {
      const t = abs(s.at(pin4))
      const n = abs(at(nContrib, i, "c2 N"))
      const half = (EPS_05_DB * t) / (2 * n)
      return [
        s.hz, at(relDeg, i, "c2 rel"), at(nVsD, i, "c2 arg(N/D)"), dB(n / t),
        half >= 1 ? 180 : (2 * Math.asin(half) * 180) / Math.PI,
      ]
    }),
  }
}

// Boost (dB) against frequency: pin 4 of the variant over pin 4 of the direct path.
export async function c5Series(variant: VariantId): Promise<FixtureSeries> {
  const pin4 = portNet(variant, NOMINAL, "pin_4")
  const dPin4 = portNet("direct-path", NOMINAL, "pin_4")
  const samples = await pin4Of(variant, NOMINAL)
  const direct = await pin4Of("direct-path", NOMINAL)
  if (direct.length !== samples.length) throw new Error("c5: direct-path sweep length differs")
  return {
    variant, coordinates: {}, label: VARIANTS[variant].label,
    internalCorrectnessOnly: VARIANTS[variant].internalCorrectnessOnly,
    columns: ["hz", "boostDb"],
    rows: samples.map((s, i): Cell[] => [
      s.hz, dB(abs(s.at(pin4))) - dB(abs(at(direct, i, "c5 direct").at(dPin4))),
    ]),
  }
}

// The approved tolerances (plan Global Constraints; reference-curve-proposal.md section 2).
const FREQ_RESPONSE: Tolerance = {
  quantity: "Frequency response, pin 4 / pin 10 magnitude", plusMinus: 0.5, unit: "dB",
  appliesTo: "all grid points, 20 Hz to the 20 kHz grid point inclusive; stock, studio trick, and the direct-path variant", status: "approved",
  note: "Reconstruction agreement; not fidelity to hardware.",
}

export const C1_TOLERANCES: readonly Tolerance[] = [
  FREQ_RESPONSE,
  {
    quantity: "Pin 4 own phase", plusMinus: null, unit: "deg", appliesTo: "all variants",
    status: "approved",
    note: "No tolerance: a phase common to both paths does not change the sum; the criterion is the relative phase (C2).",
  },
]

export const C2_TOLERANCES: readonly Tolerance[] = [
  {
    quantity: "Relative phase (rel, and arg(N / D) at pin 4)", plusMinus: 3, unit: "deg",
    appliesTo: "stock; all grid points, 20 Hz to the 20 kHz grid point inclusive", status: "approved", note: "Small signal.",
  },
  {
    quantity: "Relative phase (rel, and arg(N / D) at pin 4)", plusMinus: 2, unit: "deg",
    appliesTo: "studio trick; grid points from 251.785 Hz (labelled 252 Hz) to the 20 kHz grid point inclusive", status: "approved",
    note: "None at or below 200 Hz, where no phase error can move |T| by 0.5 dB. Small signal.",
  },
]

export const C5_TOLERANCES: readonly Tolerance[] = [
  {
    quantity: "Maximum enhancement (boost at the lowest level)", plusMinus: 0.5, unit: "dB",
    appliesTo: "all of C5; stock and studio trick", status: "approved",
    note: "Reconstruction agreement.",
  },
]

function interpolateLog(hz: readonly number[], values: readonly number[], at_: number): number {
  const last = hz.length - 1
  if (at_ < at(hz, 0, "interp") || at_ > at(hz, last, "interp")) {
    throw new Error(`c5 check: ${at_} Hz is outside C5's ${hz[0]}-${hz[last]} Hz`)
  }
  for (let i = 0; i < last; i++) {
    const lo = at(hz, i, "interp")
    const hi = at(hz, i + 1, "interp")
    if (at_ >= lo && at_ <= hi) {
      const w = (Math.log(at_) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))
      return at(values, i, "interp") * (1 - w) + at(values, i + 1, "interp") * w
    }
  }
  throw new Error(`c5 check: no interval holds ${at_} Hz`)
}

function column(series: FixtureSeries, name: string): number {
  const i = series.columns.indexOf(name)
  if (i < 0) throw new Error(`series ${series.variant} has no column ${name}`)
  return i
}

function numberCell(row: readonly Cell[], i: number, what: string): number {
  const v = row[i]
  if (typeof v !== "number") throw new Error(`${what}: expected a number`)
  return v
}

export const C3_LOWEST_DBV = { from: -60, to: -50 }

// The note for one C5 series: the largest |C5 - C3 boost| over C3's lowest 10 dB at every C3
// frequency, with C5 interpolated in log frequency, over the rows with boostValid true. The
// invalid rows are counted and listed. C3's frequencies are taken from its series coordinates.
export function c5CheckNote(c5: FixtureSeries, c3: Fixture): string {
  if (c3.curve !== "C3") throw new Error(`c5 check: expected a C3 fixture, got ${c3.curve}`)
  const hzCol = column(c5, "hz")
  const boostCol = column(c5, "boostDb")
  const c5Hz = c5.rows.map((r) => numberCell(r, hzCol, "c5 hz"))
  const c5Boost = c5.rows.map((r) => numberCell(r, boostCol, "c5 boost"))
  const series = c3.series.filter((s) => s.variant === c5.variant)
  if (series.length === 0) throw new Error(`c5 check: C3 has no series for ${c5.variant}`)
  let worst = { diff: -1, hz: 0, dbv: 0 }
  let compared = 0
  const skipped: string[] = []
  for (const s of series) {
    const hz = s.coordinates.frequencyHz
    if (hz === undefined) throw new Error("c5 check: a C3 series has no frequencyHz coordinate")
    const levelCol = column(s, "inputDbv")
    const boostC3 = column(s, "boostDb")
    const validCol = column(s, "boostValid")
    const modelled = interpolateLog(c5Hz, c5Boost, hz)
    for (const row of s.rows) {
      const dbv = numberCell(row, levelCol, "C3 inputDbv")
      if (dbv < C3_LOWEST_DBV.from || dbv > C3_LOWEST_DBV.to) continue
      if (row[validCol] !== true) { skipped.push(`${hz} Hz at ${dbv} dBV`); continue }
      const diff = Math.abs(modelled - numberCell(row, boostC3, "C3 boostDb"))
      compared++
      if (diff > worst.diff) worst = { diff, hz, dbv }
    }
  }
  if (compared === 0) throw new Error(`c5 check: no valid C3 rows to compare for ${c5.variant}`)
  const skippedText = skipped.length === 0
    ? "no rows skipped as invalid"
    : `${skipped.length} rows skipped as invalid (boostValid false): ${skipped.join("; ")}`
  return `C5 against C3 boost over C3's lowest 10 dB (${C3_LOWEST_DBV.from} to ${C3_LOWEST_DBV.to} dBV), `
    + `${series.length} frequencies, C5 interpolated in log frequency, ${c5.variant}: largest difference `
    + `${worst.diff.toFixed(3)} dB (${worst.hz} Hz, ${worst.dbv} dBV); ${compared} rows compared; ${skippedText}.`
}

// Reads a written C3 fixture (validated) for the C5 check.
export function readC3Fixture(path: string, text: string): Fixture {
  const fixture = validateFixture(JSON.parse(text))
  if (fixture.curve !== "C3") throw new Error(`${path} is a ${fixture.curve} fixture, not C3`)
  return fixture
}
