// The sensitivity records of the reference curves (plan Task 7): (a) C6 timing at the seven
// perturbations, (b) C2 phase at the seven perturbations. Pure: the callers load the logs and
// run the sweeps. Only valid times count toward a timing spread (writerValidTime in
// c6-curve.ts: timing.ts's "Timing validity" plus the partner rule); every excluded time is
// listed with its reason. Simulated.
import type { Cell, FixtureSeries, VariantId } from "../../circuits/cat22/reference/format.ts"
import { writerValidTime } from "./c6-curve.ts"
import { relativeSpread } from "./timing.ts"
import type { C6Record, CrossingStatus, MeasureName, Threshold } from "./timing.ts"

export const NOMINAL_ID = "nominal"
const MEASURES: readonly MeasureName[] = ["raw", "afterDrive"]
const THRESHOLDS: readonly Threshold[] = ["t10", "t90"]

export interface TimingJob {
  readonly variant: VariantId
  readonly frequencyHz: number
  readonly perturbation: string
  readonly records: readonly C6Record[]
}

export interface TimeEntry {
  readonly variant: VariantId
  readonly frequencyHz: number
  readonly sequence: string
  readonly step: string
  readonly perturbation: string
  readonly measure: MeasureName
  readonly threshold: Threshold
  readonly status: CrossingStatus
  readonly crossingSeconds: number | null // the crossing as classified, valid or not
  readonly validSeconds: number | null // the same, only where valid
  readonly exclusion: string | null
}

export interface Exclusion {
  readonly perturbation: string
  readonly reason: string
}

export interface SpreadEntry {
  readonly variant: VariantId
  readonly frequencyHz: number
  readonly sequence: string
  readonly step: string
  readonly measure: MeasureName
  readonly threshold: Threshold
  readonly nominalSeconds: number | null
  readonly perturbedValid: number
  readonly perturbedTotal: number
  // relativeSpread over the valid perturbed times: max |perturbed - nominal| / nominal.
  readonly spread: number | null
  // The perturbation whose time sets `spread`; null where the spread is undefined.
  readonly spreadPerturbation: string | null
  // (largest - smallest) / nominal over the nominal and the valid perturbed times.
  readonly range: number | null
  readonly reason: string | null
  readonly excluded: readonly Exclusion[]
}

export interface MeasureSummary {
  readonly measure: MeasureName
  readonly label: string
  readonly times: number
  readonly valid: number
  // The valid times in cycles of the step's frequency after the step; null when none is valid.
  readonly validCyclesAfterStep: { readonly min: number; readonly max: number } | null
  readonly excluded: number
  readonly exclusionsByReason: Readonly<Record<string, number>>
  readonly spreadsComputed: number
  readonly spreadsUndefined: number
  readonly largestSpread: { readonly value: number; readonly at: string } | null
  readonly largestRange: { readonly value: number; readonly at: string } | null
}

export interface TimingSensitivity {
  readonly times: readonly TimeEntry[]
  readonly spreads: readonly SpreadEntry[]
  readonly summary: readonly MeasureSummary[]
}

const MEASURE_LABELS: Readonly<Record<MeasureName, string>> = {
  raw: "raw (reference measurement: times the drive step)",
  afterDrive: "afterDrive (C6's timing basis, by operator decision)",
}

function groupKey(j: Pick<TimingJob, "variant" | "frequencyHz">): string {
  return `${j.variant} ${j.frequencyHz} Hz`
}

function stepKey(r: Pick<C6Record, "sequence" | "step">): string {
  return `${r.sequence}/${r.step}`
}

// The reason with its "<measure> <threshold>" label taken off, to tally by cause.
export function cause(reason: string, measure: MeasureName, threshold: Threshold): string {
  const label = `${measure} ${threshold}`
  const rest = reason.startsWith(label) ? reason.slice(label.length) : reason
  return rest.replace(/^(: | is )/, "")
}

function recordFor(job: TimingJob, key: string): C6Record {
  const r = job.records.find((x) => stepKey(x) === key)
  if (r === undefined) throw new Error(`timing sensitivity: ${groupKey(job)} ${job.perturbation} has no step ${key}`)
  return r
}

function timeEntries(jobs: readonly TimingJob[]): TimeEntry[] {
  const out: TimeEntry[] = []
  for (const job of jobs) {
    for (const r of job.records) {
      for (const measure of MEASURES) {
        for (const threshold of THRESHOLDS) {
          const v = writerValidTime(r, measure, threshold, job.frequencyHz)
          const crossing = r[measure][threshold]
          out.push({
            variant: job.variant, frequencyHz: job.frequencyHz, sequence: r.sequence, step: r.step,
            perturbation: job.perturbation, measure, threshold, status: crossing.status,
            crossingSeconds: crossing.seconds, validSeconds: v.valid ? v.seconds : null, exclusion: v.valid ? null : v.reason,
          })
        }
      }
    }
  }
  return out
}

// One spread: the nominal against `perturbed` (nominal excluded) at one step, measure and
// threshold, over the valid times only.
export function spreadEntry(nominal: TimingJob, perturbed: readonly TimingJob[], key: string, measure: MeasureName,
  threshold: Threshold): SpreadEntry {
  const hz = nominal.frequencyHz
  const n = recordFor(nominal, key)
  const nv = writerValidTime(n, measure, threshold, hz)
  const excluded: Exclusion[] = []
  const valid: { readonly perturbation: string; readonly record: C6Record; readonly seconds: number }[] = []
  for (const p of perturbed) {
    const r = recordFor(p, key)
    const v = writerValidTime(r, measure, threshold, hz)
    if (v.valid) valid.push({ perturbation: p.perturbation, record: r, seconds: v.seconds })
    else excluded.push({ perturbation: p.perturbation, reason: v.reason })
  }
  if (!nv.valid) excluded.unshift({ perturbation: NOMINAL_ID, reason: nv.reason })
  const base = {
    variant: nominal.variant, frequencyHz: nominal.frequencyHz, sequence: n.sequence, step: n.step, measure, threshold,
    nominalSeconds: nv.valid ? nv.seconds : null, perturbedValid: valid.length, perturbedTotal: perturbed.length, excluded,
  }
  const none = { spread: null, spreadPerturbation: null, range: null }
  if (!nv.valid) return { ...base, ...none, reason: `nominal ${nv.reason}` }
  if (valid.length === 0) return { ...base, ...none, reason: "no valid perturbed time" }
  const s = relativeSpread(n, valid.map((v) => v.record), measure, threshold)
  if (s.value === null) return { ...base, ...none, reason: s.reason }
  const top = valid.reduce((a, b) => (Math.abs(b.seconds - nv.seconds) > Math.abs(a.seconds - nv.seconds) ? b : a))
  const seconds = [nv.seconds, ...valid.map((v) => v.seconds)]
  const range = (Math.max(...seconds) - Math.min(...seconds)) / nv.seconds
  return { ...base, spread: s.value, spreadPerturbation: top.perturbation, range, reason: null }
}

function largest(spreads: readonly SpreadEntry[], pick: (s: SpreadEntry) => number | null): MeasureSummary["largestSpread"] {
  let best: { value: number; at: string } | null = null
  for (const s of spreads) {
    const v = pick(s)
    if (v === null) continue
    if (best === null || v > best.value) {
      best = { value: v, at: `${s.variant} ${s.frequencyHz} Hz ${s.sequence}/${s.step} ${s.threshold}` }
    }
  }
  return best
}

function summarize(measure: MeasureName, times: readonly TimeEntry[], spreads: readonly SpreadEntry[]): MeasureSummary {
  const mine = times.filter((t) => t.measure === measure)
  const byReason: Record<string, number> = {}
  for (const t of mine) {
    if (t.exclusion === null) continue
    const c = cause(t.exclusion, t.measure, t.threshold)
    byReason[c] = (byReason[c] ?? 0) + 1
  }
  const ms = spreads.filter((s) => s.measure === measure)
  const computed = ms.filter((s) => s.spread !== null)
  const top = largest(ms, (s) => s.spread)
  const cycles = mine.flatMap((t) => (t.validSeconds === null ? [] : [t.validSeconds * t.frequencyHz]))
  return {
    measure, label: MEASURE_LABELS[measure], times: mine.length,
    valid: cycles.length,
    validCyclesAfterStep: cycles.length === 0 ? null : { min: Math.min(...cycles), max: Math.max(...cycles) },
    excluded: mine.filter((t) => t.exclusion !== null).length, exclusionsByReason: byReason,
    spreadsComputed: computed.length, spreadsUndefined: ms.length - computed.length,
    largestSpread: top, largestRange: largest(ms, (s) => s.range),
  }
}

// `perturbationIds` is every perturbation expected for each (variant, frequency), nominal
// included; a missing or unexpected one throws.
export interface TimingGroup {
  readonly nominal: TimingJob
  readonly perturbed: readonly TimingJob[] // nominal excluded
}

// The jobs by (variant, frequency). `perturbationIds` is every perturbation expected for each,
// nominal included; a missing or unexpected one throws.
export function groupTimingJobs(jobs: readonly TimingJob[], perturbationIds: readonly string[]): readonly TimingGroup[] {
  if (!perturbationIds.includes(NOMINAL_ID)) throw new Error("timing sensitivity: the perturbations must include nominal")
  const groups = new Map<string, TimingJob[]>()
  for (const j of jobs) {
    const list = groups.get(groupKey(j)) ?? []
    list.push(j)
    groups.set(groupKey(j), list)
  }
  if (groups.size === 0) throw new Error("timing sensitivity: no jobs")
  const want = [...perturbationIds].sort()
  return [...groups].map(([key, list]) => {
    const ids = list.map((j) => j.perturbation).sort()
    if (ids.length !== want.length || ids.some((id, i) => id !== want[i])) {
      throw new Error(`timing sensitivity: ${key} has perturbations [${ids.join(", ")}], expected [${want.join(", ")}]`)
    }
    const nominal = list.find((j) => j.perturbation === NOMINAL_ID)
    if (nominal === undefined) throw new Error(`timing sensitivity: ${key} has no nominal job`)
    return { nominal, perturbed: list.filter((j) => j.perturbation !== NOMINAL_ID) }
  })
}

export function stepKeys(group: TimingGroup): readonly string[] {
  return group.nominal.records.map(stepKey)
}

export function timingSensitivity(jobs: readonly TimingJob[], perturbationIds: readonly string[]): TimingSensitivity {
  const spreads: SpreadEntry[] = []
  for (const g of groupTimingJobs(jobs, perturbationIds)) {
    for (const key of stepKeys(g)) {
      for (const measure of MEASURES) {
        for (const threshold of THRESHOLDS) spreads.push(spreadEntry(g.nominal, g.perturbed, key, measure, threshold))
      }
    }
  }
  const times = timeEntries(jobs)
  return { times, spreads, summary: MEASURES.map((m) => summarize(m, times, spreads)) }
}

// --- (b) phase ---

export interface PhaseChange {
  readonly value: number
  readonly perturbation: string
  readonly hz: number
}

export interface PhaseVariantSensitivity {
  readonly variant: VariantId
  readonly fromHz: number // the lowest frequency the maxima range over
  readonly toleranceDeg: number
  readonly relDeg: PhaseChange // largest |perturbed - nominal|, wrapped to (-180, 180]
  readonly argNOverDDeg: PhaseChange
  readonly perPerturbation: readonly { readonly perturbation: string; readonly relDeg: PhaseChange; readonly argNOverDDeg: PhaseChange }[]
  readonly deltaDegMinimum: {
    readonly nominal: number
    readonly perPerturbation: readonly { readonly perturbation: string; readonly minimum: number; readonly change: number }[]
    readonly largestChange: { readonly value: number; readonly perturbation: string }
  }
  readonly exceedsTolerance: boolean // relDeg or argNOverDDeg change above toleranceDeg
}

export function wrapDeg(d: number): number {
  const w = d - 360 * Math.round(d / 360)
  return w === -180 ? 180 : w
}

function col(s: FixtureSeries, name: string): number {
  const i = s.columns.indexOf(name)
  if (i < 0) throw new Error(`phase sensitivity: series ${s.variant} has no column ${name}`)
  return i
}

function num(row: readonly Cell[], i: number, what: string): number {
  const v = row[i]
  if (typeof v !== "number") throw new Error(`phase sensitivity: ${what} is not a number`)
  return v
}

function largestChange(nominal: FixtureSeries, perturbed: ReadonlyMap<string, FixtureSeries>, name: string,
  fromHz: number): PhaseChange {
  const hzCol = col(nominal, "hz")
  const c = col(nominal, name)
  let best: PhaseChange | null = null
  for (const [id, s] of perturbed) {
    if (s.rows.length !== nominal.rows.length) throw new Error(`phase sensitivity: ${id} has ${s.rows.length} rows, nominal ${nominal.rows.length}`)
    for (const [i, row] of nominal.rows.entries()) {
      const hz = num(row, hzCol, "hz")
      const prow = s.rows[i]
      if (prow === undefined || Math.abs(num(prow, col(s, "hz"), "hz") - hz) > hz * 1e-9) {
        throw new Error(`phase sensitivity: ${id} differs from nominal in frequency at row ${i}`)
      }
      if (hz < fromHz) continue
      const d = Math.abs(wrapDeg(num(prow, col(s, name), name) - num(row, c, name)))
      if (best === null || d > best.value) best = { value: d, perturbation: id, hz }
    }
  }
  if (best === null) throw new Error(`phase sensitivity: no ${name} compared for ${nominal.variant} from ${fromHz} Hz`)
  return best
}

function minimum(s: FixtureSeries, name: string, fromHz: number): number {
  const hzCol = col(s, "hz")
  const c = col(s, name)
  const values = s.rows.filter((r) => num(r, hzCol, "hz") >= fromHz).map((r) => num(r, c, name))
  if (values.length === 0) throw new Error(`phase sensitivity: no ${name} from ${fromHz} Hz`)
  return Math.min(...values)
}

// The C2 changes of one variant at the perturbations against nominal, over frequencies from
// `fromHz` up. `perturbed` excludes nominal.
export function phaseSensitivity(nominal: FixtureSeries, perturbed: ReadonlyMap<string, FixtureSeries>, fromHz: number,
  toleranceDeg: number): PhaseVariantSensitivity {
  if (perturbed.size === 0) throw new Error("phase sensitivity: no perturbed series")
  const relDeg = largestChange(nominal, perturbed, "relDeg", fromHz)
  const argNOverDDeg = largestChange(nominal, perturbed, "argNOverDDeg", fromHz)
  const nominalMin = minimum(nominal, "deltaDeg", fromHz)
  const per = [...perturbed].map(([perturbation, s]) => {
    const m = minimum(s, "deltaDeg", fromHz)
    return { perturbation, minimum: m, change: m - nominalMin }
  })
  const top = per.reduce((a, b) => (Math.abs(b.change) > Math.abs(a.change) ? b : a))
  const perPerturbation = [...perturbed].map(([perturbation, s]) => {
    const one = new Map([[perturbation, s]])
    return {
      perturbation, relDeg: largestChange(nominal, one, "relDeg", fromHz),
      argNOverDDeg: largestChange(nominal, one, "argNOverDDeg", fromHz),
    }
  })
  return {
    variant: nominal.variant, fromHz, toleranceDeg, relDeg, argNOverDDeg, perPerturbation,
    deltaDegMinimum: { nominal: nominalMin, perPerturbation: per, largestChange: { value: top.change, perturbation: top.perturbation } },
    exceedsTolerance: relDeg.value > toleranceDeg || argNOverDDeg.value > toleranceDeg,
  }
}
