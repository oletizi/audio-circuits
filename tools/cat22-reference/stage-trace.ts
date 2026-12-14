// The synchronized replay traces of the detector-stages runs (plan
// docs/superpowers/plans/2026-12-13-cat22-detector-stages.md, operator decision 2): the last
// STAGE_TRACE_CYCLES cycles before the stop, resampled by linear interpolation onto one uniform
// timebase of STAGE_TRACE_POINTS_PER_CYCLE points per cycle whose last sample is the stop.
import { CV_FREQUENCY_HZ } from "./control-voltage-measure.ts"
import { POINTS_PER_CYCLE } from "./settled.ts"

export const STAGE_TRACE_CYCLES = 20
export const STAGE_TRACE_POINTS_PER_CYCLE = POINTS_PER_CYCLE

// Relative slack on the trace's ends, as validateTrace allows a run's last sample to fall short
// of the stop by 1e-9 of it.
const EDGE_RELATIVE_TOLERANCE = 1e-9

// The timebase ending at the stop (rounded to a whole cycle, as the control-voltage window is):
// sample k of N at stop - (N - 1 - k) / (f * points per cycle).
export function stageTraceTimebase(stopSeconds: number): readonly number[] {
  const period = 1 / CV_FREQUENCY_HZ
  const end = Math.round(stopSeconds * CV_FREQUENCY_HZ) * period
  const step = period / STAGE_TRACE_POINTS_PER_CYCLE
  const n = STAGE_TRACE_CYCLES * STAGE_TRACE_POINTS_PER_CYCLE
  return Array.from({ length: n }, (_, k) => end - (n - 1 - k) * step)
}

// Pure. `volts` linearly interpolated at each of `at` (ascending). Throws, naming `what`, when
// an instant lies outside the saved trace by more than the edge tolerance, when the bracketing
// timestamps are not strictly increasing (duplicate or reversed), or when a resampled value is
// not finite.
export function resampleTrace(time: readonly number[], volts: readonly number[], at: readonly number[],
  what: string): readonly number[] {
  if (time.length !== volts.length || time.length < 2) {
    throw new Error(`${what}: need matching time and volts of at least 2 samples, got ${time.length} and ${volts.length}`)
  }
  for (let k = 1; k < time.length; k++) {
    if (!(time[k] > time[k - 1])) {
      throw new Error(`${what}: saved timestamps not strictly increasing at sample ${k} (${time[k - 1]} then ${time[k]} s)`)
    }
  }
  const first = time[0]
  const last = time[time.length - 1]
  const out: number[] = []
  let i = 0
  for (const t of at) {
    const slack = EDGE_RELATIVE_TOLERANCE * Math.abs(t)
    if (t < first - slack || t > last + slack) {
      throw new Error(`${what}: instant ${t} s is outside the saved trace (${first} to ${last} s)`)
    }
    const c = Math.min(Math.max(t, first), last)
    while (i < time.length - 2 && time[i + 1] < c) i++
    const t0 = time[i]
    const t1 = time[i + 1]
    const f = (c - t0) / (t1 - t0)
    const v = volts[i] + f * (volts[i + 1] - volts[i])
    if (!Number.isFinite(v)) throw new Error(`${what}: non-finite resampled value ${v} at ${t} s`)
    out.push(v)
  }
  return out
}
