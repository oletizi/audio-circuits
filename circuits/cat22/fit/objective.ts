// The Cat. 35 fit's arithmetic: residuals, the weighted cost, the printed-range pass check
// (operator decision 4) and the feasibility-first candidate ranking.
import type { Cat35Condition, Cat35Range, Cat35Test } from "./cat35.ts"
import type { BandNumber } from "../index.ts"

export interface Cat35Measure {
  readonly band: BandNumber
  readonly condition: Cat35Condition
  readonly inputRms: number
  readonly outputAcRms: number
  readonly outputDc: number
  readonly controlDc: number
}

type Tests = Readonly<Record<Cat35Condition, Cat35Test>>

export const CONTROL_DC_SCALE_V = 0.2 // a fitting weight, not an acceptance figure
export const FEASIBILITY_WEIGHT = 100 // a fitting weight on bandViolation, not an acceptance figure

// Log-symmetric about sqrt(low*high); exactly -1 at low and +1 at high.
export function acResidual(value: number, range: Cat35Range): number {
  const mid = Math.sqrt(range.low * range.high)
  if (value >= mid) return Math.log(value / mid) / Math.log(range.high / mid)
  return -Math.log(mid / value) / Math.log(mid / range.low)
}

// Linear about the midpoint; exactly -1 at low and +1 at high.
export function dcResidual(value: number, range: Cat35Range): number {
  const mid = (range.low + range.high) / 2
  if (value >= mid) return (value - mid) / (range.high - mid)
  return -(mid - value) / (mid - range.low)
}

function testFor(m: Cat35Measure, tests: Tests): Cat35Test {
  const t = tests[m.condition]
  if (t === undefined) throw new Error(`no Cat. 35 test for condition ${m.condition}`)
  return t
}

function finite(m: Cat35Measure): boolean {
  return Number.isFinite(m.outputAcRms) && Number.isFinite(m.outputDc) && Number.isFinite(m.controlDc)
}

export function bandCost(measures: readonly Cat35Measure[], tests: Tests): number {
  let sum = 0
  for (const m of measures) {
    if (!finite(m) || m.outputAcRms <= 0) return Infinity
    const t = testFor(m, tests)
    sum += acResidual(m.outputAcRms, t.outputAcRms) ** 2
    sum += dcResidual(m.outputDc, t.outputDc) ** 2
    sum += ((m.controlDc - t.controlDc) / CONTROL_DC_SCALE_V) ** 2
  }
  const total = sum + FEASIBILITY_WEIGHT * bandViolation(measures, tests)
  return Number.isFinite(total) ? total : Infinity
}

// Operator decision 4: AC output and output DC inside the printed ranges; control DC is not tested.
export function withinPrintedRanges(m: Cat35Measure, test: Cat35Test): boolean {
  return m.outputAcRms >= test.outputAcRms.low && m.outputAcRms <= test.outputAcRms.high &&
    m.outputDc >= test.outputDc.low && m.outputDc <= test.outputDc.high
}

// Sum of max(0, |r| - 1)^2 over the AC and output-DC residuals: 0 iff every condition is
// within its printed ranges. A non-finite or non-positive measure gives +Infinity.
export function bandViolation(measures: readonly Cat35Measure[], tests: Tests): number {
  let sum = 0
  for (const m of measures) {
    if (!Number.isFinite(m.outputAcRms) || !Number.isFinite(m.outputDc) || m.outputAcRms <= 0) return Infinity
    const t = testFor(m, tests)
    sum += Math.max(0, Math.abs(acResidual(m.outputAcRms, t.outputAcRms)) - 1) ** 2
    sum += Math.max(0, Math.abs(dcResidual(m.outputDc, t.outputDc)) - 1) ** 2
  }
  return sum
}

export function bandFeasible(measures: readonly Cat35Measure[], tests: Tests): boolean {
  return bandViolation(measures, tests) === 0
}

export interface RankedCandidate { readonly feasible: boolean; readonly violation: number; readonly cost: number }

// Negative when a ranks before b: feasible first, then lower violation, then lower cost.
export function compareCandidates(a: RankedCandidate, b: RankedCandidate): number {
  if (a.feasible !== b.feasible) return a.feasible ? -1 : 1
  if (a.violation !== b.violation) return a.violation < b.violation ? -1 : 1
  if (a.cost !== b.cost) return a.cost < b.cost ? -1 : 1
  return 0
}

// Throws naming any value not strictly inside (low, high) (NaN, zero, negative and
// out-of-range included) and any value within 1% (log) of a bound.
export function assertInterior(values: Readonly<Record<string, number>>, low: number, high: number): void {
  const margin = Math.log(1.01)
  const bad = Object.entries(values).filter(([, v]) =>
    !(v > low && v < high) || Math.abs(Math.log(v / low)) < margin || Math.abs(Math.log(v / high)) < margin)
  if (bad.length > 0) {
    throw new Error(`value(s) not strictly inside (${low}, ${high}) or within 1% of a bound: ${bad.map(([k, v]) => `${k}=${v}`).join(", ")}`)
  }
}
