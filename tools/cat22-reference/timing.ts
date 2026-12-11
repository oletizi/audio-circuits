// The C6 detector-timing measurement: pin 10 driven by a sine whose level steps at 2 s, pin 4
// read to 6 s, its per-cycle AC RMS envelope timed to 10% and 90% of the change.
//
// One transient per step. A sequence's "back" step is its own run from a settled away level
// (the away level held from 0 s to 2 s), not a continuation of the away run's final state.
// The pre-step level is checked with the approved settling rule on the two 20-cycle windows
// ending at the step; the post-step level on the two ending at the stop. Unsettled records
// are kept, flagged.
//
// Timing validity: a time is valid for a tolerance proposal only if its crossing is
// resolved, the record is preSettled and settled, and it is not resolutionLimited.
import type { VariantId } from "../../circuits/cat22/reference/format.ts"
import { referenceTransientDeck } from "../../circuits/cat22/reference/network.ts"
import type { Perturbation } from "../../circuits/cat22/reference/network.ts"
import { measureWindow } from "../../lib/sim/level-sweep.ts"
import { runTransient } from "../../lib/sim/transient.ts"
import type { TransientSettings, TransientTrace } from "../../lib/sim/transient.ts"
import { isObject } from "./job-log.ts"
import type { RecordSchema } from "./job-log.ts"
import { POINTS_PER_CYCLE, SAVE_MARGIN_STEPS, WINDOW_CYCLES, isSettled, windowRelativeChange } from "./settled.ts"

export const C6_STEP_AT_SECONDS = 2
export const C6_STOP_SECONDS = 6
const BASE_DBV = -50
// A resolved t90 - t10 under this many cycles is at the envelope's resolution limit.
const RESOLUTION_CYCLES = 3
// Slack, in cycles, when deciding whether a cycle lies wholly inside a span.
const EDGE_CYCLES = 1e-9
const THRESHOLDS = { t10: 0.1, t90: 0.9 } as const

export type Threshold = keyof typeof THRESHOLDS

export interface C6Sequence {
  readonly id: string
  readonly fromDbv: number
  readonly awayDbv: number
}

export const C6_SEQUENCES: readonly C6Sequence[] = [
  { id: "up10", fromDbv: BASE_DBV, awayDbv: BASE_DBV + 10 },
  { id: "up20", fromDbv: BASE_DBV, awayDbv: BASE_DBV + 20 },
  { id: "down10", fromDbv: BASE_DBV, awayDbv: BASE_DBV - 10 },
  { id: "down20", fromDbv: BASE_DBV, awayDbv: BASE_DBV - 20 },
]

export type StepDirection = "away" | "back"

export interface C6Step {
  readonly sequence: string
  readonly step: StepDirection
  readonly fromDbv: number
  readonly toDbv: number
}

export function c6Steps(): readonly C6Step[] {
  return C6_SEQUENCES.flatMap((s): C6Step[] => [
    { sequence: s.id, step: "away", fromDbv: s.fromDbv, toDbv: s.awayDbv },
    { sequence: s.id, step: "back", fromDbv: s.awayDbv, toDbv: s.fromDbv },
  ])
}

export function c6RecordKey(step: Pick<C6Step, "sequence" | "step">): string {
  return `${step.sequence}/${step.step}`
}

export interface Envelope {
  readonly t: readonly number[] // the cycle midpoints, s
  readonly rms: readonly number[] // the cycle's AC RMS, V
}

export type CrossingStatus = "resolved" | "instantaneous" | "multiple" | "none"

export interface Crossing {
  readonly status: CrossingStatus
  readonly seconds: number | null
}

export interface Thresholds {
  readonly t10: Crossing
  readonly t90: Crossing
}

export interface StepTimes {
  readonly raw: Thresholds
  readonly afterDrive: Thresholds
  readonly settled: boolean
  readonly resolutionLimited: boolean
}

export interface C6Record extends C6Step {
  readonly raw: Thresholds
  readonly afterDrive: Thresholds
  readonly preSettled: boolean
  readonly preRelativeChange: number
  readonly settled: boolean
  readonly relativeChange: number
  readonly resolutionLimited: boolean
  readonly finalRms: number
  readonly wallSeconds: number
}

function positiveFrequency(frequencyHz: number, label: string): void {
  if (!Number.isFinite(frequencyHz) || frequencyHz <= 0) {
    throw new Error(`${label}: frequencyHz must be finite and greater than zero, got ${frequencyHz}`)
  }
}

// The last index whose time is at or before t (time ascending, time[0] <= t).
function indexAtOrBefore(time: readonly number[], t: number): number {
  let lo = 0
  let hi = time.length - 1
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (time[mid] <= t) lo = mid
    else hi = mid - 1
  }
  return lo
}

// The per-cycle AC RMS of the trace, one value per whole cycle (cycles start at multiples of
// the period), each from a 64-point window.
export function envelope(trace: TransientTrace, frequencyHz: number): Envelope {
  positiveFrequency(frequencyHz, "envelope")
  const { time, volts } = trace
  if (time.length !== volts.length || time.length < 2) {
    throw new Error(`envelope: trace ${trace.node} has ${time.length} times and ${volts.length} volts`)
  }
  const period = 1 / frequencyHz
  const first = Math.ceil(time[0] * frequencyHz - EDGE_CYCLES)
  const end = Math.floor(time[time.length - 1] * frequencyHz + EDGE_CYCLES)
  if (end <= first) throw new Error(`envelope: trace ${trace.node} holds no whole cycle at ${frequencyHz} Hz`)
  const t: number[] = []
  const rms: number[] = []
  for (let k = first; k < end; k++) {
    const start = k * period
    const stop = (k + 1) * period
    const i0 = indexAtOrBefore(time, Math.max(start, time[0]))
    const i1 = Math.min(time.length - 1, indexAtOrBefore(time, stop) + 1)
    const window = measureWindow(time.slice(i0, i1 + 1), volts.slice(i0, i1 + 1), start, stop, POINTS_PER_CYCLE)
    t.push(start + period / 2)
    rms.push(window.acRms)
  }
  return { t, rms }
}

// One threshold over a progress sequence (0 at the reference value, 1 at the final value),
// sampled at `offsets` (seconds after the step). progress[0] is the first whole cycle after
// the step.
export function classifyCrossing(progress: readonly number[], offsets: readonly number[], threshold: number): Crossing {
  if (progress.length !== offsets.length || progress.length === 0) {
    throw new Error(`classifyCrossing: ${progress.length} progress values against ${offsets.length} offsets`)
  }
  if (progress[0] >= threshold) return { status: "instantaneous", seconds: null }
  const crossings: number[] = []
  for (let k = 1; k < progress.length; k++) {
    const before = progress[k - 1]
    const after = progress[k]
    if ((before >= threshold) === (after >= threshold)) continue
    crossings.push(offsets[k - 1] + ((threshold - before) / (after - before)) * (offsets[k] - offsets[k - 1]))
  }
  const firstCrossing = crossings[0]
  if (firstCrossing === undefined) return { status: "none", seconds: null }
  return { status: crossings.length === 1 ? "resolved" : "multiple", seconds: firstCrossing }
}

// The mean envelope value over the 20 whole cycles ending at endSeconds.
export function windowMean(env: Envelope, endSeconds: number, frequencyHz: number): number {
  const period = 1 / frequencyHz
  const slack = EDGE_CYCLES * period
  const values = env.rms.filter((_, i) => {
    const t = env.t[i]
    return t - period / 2 >= endSeconds - WINDOW_CYCLES * period - slack && t + period / 2 <= endSeconds + slack
  })
  if (values.length !== WINDOW_CYCLES) {
    throw new Error(`windowMean: the envelope holds ${values.length} whole cycles in the ${WINDOW_CYCLES}-cycle window `
      + `ending at ${endSeconds} s, at ${frequencyHz} Hz`)
  }
  return values.reduce((a, b) => a + b, 0) / values.length
}

// The approved settling rule on the two 20-cycle windows ending at endSeconds.
export function windowSettling(env: Envelope, endSeconds: number, frequencyHz: number): { relativeChange: number; settled: boolean } {
  const period = 1 / frequencyHz
  const earlier = windowMean(env, endSeconds - WINDOW_CYCLES * period, frequencyHz)
  const later = windowMean(env, endSeconds, frequencyHz)
  const relativeChange = windowRelativeChange(earlier, later)
  if (!Number.isFinite(relativeChange)) {
    throw new Error(`windowSettling: non-finite relative change (windows ${earlier} V and ${later} V) ending at ${endSeconds} s`)
  }
  return { relativeChange, settled: isSettled(relativeChange) }
}

function thresholds(values: readonly number[], offsets: readonly number[], from: number, to: number): Thresholds {
  const progress = values.map((v) => (v - from) / (to - from))
  return { t10: classifyCrossing(progress, offsets, THRESHOLDS.t10), t90: classifyCrossing(progress, offsets, THRESHOLDS.t90) }
}

// raw: 10% and 90% of the whole change from the pre-step value (the mean of the 20 cycles
// before the step) to the final value (the mean of the last 20 cycles). afterDrive: the same
// thresholds over the change from the first whole cycle after the step to the final value.
// Seconds are counted from the step in both.
export function stepTimes(env: Envelope, atSeconds: number, frequencyHz: number): StepTimes {
  positiveFrequency(frequencyHz, "stepTimes")
  if (env.t.length !== env.rms.length) throw new Error(`stepTimes: ${env.t.length} times against ${env.rms.length} values`)
  const period = 1 / frequencyHz
  const lastT = env.t[env.t.length - 1]
  if (lastT === undefined) throw new Error("stepTimes: empty envelope")
  const endSeconds = lastT + period / 2
  const post = env.t.flatMap((t, i) => (t - period / 2 >= atSeconds - EDGE_CYCLES * period ? [i] : []))
  if (post.length < 2 * WINDOW_CYCLES) {
    throw new Error(`stepTimes: ${post.length} whole cycles after the step at ${atSeconds} s; need ${2 * WINDOW_CYCLES}`)
  }
  const pre = windowMean(env, atSeconds, frequencyHz)
  const final = windowMean(env, endSeconds, frequencyHz)
  if (final === pre) {
    throw new Error(`stepTimes: no change to time (the pre-step and final envelope are both ${pre} V)`)
  }
  const values = post.map((i) => env.rms[i])
  const offsets = post.map((i) => env.t[i] - atSeconds)
  const firstAfter = values[0]
  if (firstAfter === final) {
    throw new Error(`stepTimes: no change to time after the drive step (the first cycle is already the final ${final} V)`)
  }
  const raw = thresholds(values, offsets, pre, final)
  const afterDrive = thresholds(values, offsets, firstAfter, final)
  const { t10, t90 } = raw
  const resolutionLimited = t10.status === "resolved" && t90.status === "resolved" && t10.seconds !== null
    && t90.seconds !== null && Math.abs(t90.seconds - t10.seconds) < RESOLUTION_CYCLES * period
  return { raw, afterDrive, settled: windowSettling(env, endSeconds, frequencyHz).settled, resolutionLimited }
}

export type TimedRecord = Pick<C6Record, "raw" | "preSettled" | "settled" | "resolutionLimited">

export type TimeValidity = { readonly valid: true; readonly seconds: number } | { readonly valid: false; readonly reason: string }

const STATUS_REASONS: Readonly<Record<Exclude<CrossingStatus, "resolved">, string>> = {
  instantaneous: "instantaneous (crossed in the first cycle: the direct-path drive change, not detector motion)",
  multiple: "multiple (crossed more than once: overshoot or ringing)",
  none: "none (never crossed before the stop)",
}

// The raw time at a threshold, when it is valid for a tolerance proposal.
export function validTime(record: TimedRecord, threshold: Threshold): TimeValidity {
  const crossing = record.raw[threshold]
  if (crossing.status !== "resolved") return { valid: false, reason: `${threshold} is ${STATUS_REASONS[crossing.status]}` }
  if (crossing.seconds === null) throw new Error(`validTime: a resolved ${threshold} has no seconds`)
  if (!record.preSettled) return { valid: false, reason: `${threshold}: the pre-step level did not settle` }
  if (!record.settled) return { valid: false, reason: `${threshold}: the post-step level did not settle` }
  if (record.resolutionLimited) return { valid: false, reason: `${threshold}: resolution-limited (t90 - t10 under ${RESOLUTION_CYCLES} cycles)` }
  return { valid: true, seconds: crossing.seconds }
}

export interface Spread {
  readonly value: number | null
  readonly reason: string | null
}

// The largest |perturbed - nominal| over the nominal time. Null, with the reason, when the
// nominal time is invalid or zero, or a perturbed time is invalid.
export function relativeSpread(nominal: TimedRecord, perturbed: readonly TimedRecord[], threshold: Threshold): Spread {
  if (perturbed.length === 0) throw new Error("relativeSpread: no perturbed records")
  const n = validTime(nominal, threshold)
  if (!n.valid) return { value: null, reason: `nominal ${n.reason}` }
  if (n.seconds === 0) return { value: null, reason: `nominal ${threshold} is zero` }
  let value = 0
  for (const [i, record] of perturbed.entries()) {
    const p = validTime(record, threshold)
    if (!p.valid) return { value: null, reason: `perturbed record ${i + 1} of ${perturbed.length}: ${p.reason}` }
    value = Math.max(value, Math.abs(p.seconds - n.seconds) / n.seconds)
  }
  return { value, reason: null }
}

const STATUSES: readonly string[] = ["resolved", "instantaneous", "multiple", "none"]

function isCrossing(value: unknown): value is Crossing {
  return isObject(value) && typeof value.status === "string" && STATUSES.includes(value.status)
    && (value.seconds === null || typeof value.seconds === "number")
}

function isThresholds(value: unknown): value is Thresholds {
  return isObject(value) && isCrossing(value.t10) && isCrossing(value.t90)
}

const RECORD_NUMBERS = ["fromDbv", "toDbv", "preRelativeChange", "relativeChange", "finalRms", "wallSeconds"] as const
const RECORD_BOOLEANS = ["preSettled", "settled", "resolutionLimited"] as const

function isC6Record(value: unknown): value is C6Record {
  return isObject(value) && typeof value.sequence === "string" && (value.step === "away" || value.step === "back")
    && isThresholds(value.raw) && isThresholds(value.afterDrive)
    && RECORD_NUMBERS.every((k) => typeof value[k] === "number")
    && RECORD_BOOLEANS.every((k) => typeof value[k] === "boolean")
}

// The C6 log's records: one per (sequence, step).
export const C6_RECORD_SCHEMA: RecordSchema<C6Record> = {
  noun: "step", keys: c6Steps().map(c6RecordKey), is: isC6Record, keyOf: c6RecordKey,
}

function wholeCycles(seconds: number, frequencyHz: number, label: string): void {
  const cycles = seconds * frequencyHz
  if (Math.abs(cycles - Math.round(cycles)) > 1e-6) {
    throw new Error(`measureStep: ${label} ${seconds} s is not a whole number of cycles at ${frequencyHz} Hz`)
  }
}

// The deck with a `.save` of only `nodes`, before its `.tran` line. Without it the engine
// keeps every vector of the deck (about 300) over the 4 s saved span: measured, 4.6 GB at
// 1 kHz, and a heap allocation failure at 5 kHz. With it, 0.6 and 0.75 GB, same values.
export function withSavedNodes(netlist: string, nodes: readonly string[]): string {
  const lines = netlist.split("\n")
  if (lines.some((l) => l.trim().toLowerCase().startsWith(".save"))) {
    throw new Error("withSavedNodes: the deck already has a .save line")
  }
  const tran = lines.flatMap((l, i) => (l.trim().toLowerCase().startsWith(".tran ") ? [i] : []))
  const at = tran[0]
  if (at === undefined || tran.length !== 1) {
    throw new Error(`withSavedNodes: the deck must hold exactly one .tran line, found ${tran.length}`)
  }
  return [...lines.slice(0, at), `.save ${nodes.map((n) => `v(${n})`).join(" ")}`, ...lines.slice(at)].join("\n")
}

// One C6 record: one transient from the step's starting level to its end level.
export async function measureStep(variant: VariantId, perturbation: Perturbation, frequencyHz: number,
  step: C6Step): Promise<C6Record> {
  positiveFrequency(frequencyHz, "measureStep")
  if (step.fromDbv === step.toDbv) throw new Error(`measureStep: no change to time (${c6RecordKey(step)} is ${step.fromDbv} dBV both sides)`)
  wholeCycles(C6_STEP_AT_SECONDS, frequencyHz, "the step time")
  wholeCycles(C6_STOP_SECONDS, frequencyHz, "the stop time")
  const started = Date.now()
  const period = 1 / frequencyHz
  const stepSeconds = period / POINTS_PER_CYCLE
  const settings: TransientSettings = {
    stepSeconds, stopSeconds: C6_STOP_SECONDS, maxStepSeconds: stepSeconds,
    saveFromSeconds: C6_STEP_AT_SECONDS - 2 * WINDOW_CYCLES * period - SAVE_MARGIN_STEPS * stepSeconds,
  }
  const peak = (dbv: number) => 10 ** (dbv / 20) * Math.SQRT2
  const deck = referenceTransientDeck(variant, perturbation, {
    kind: "steppedSine", amplitudeBefore: peak(step.fromDbv), amplitudeAfter: peak(step.toDbv),
    frequencyHz, atSeconds: C6_STEP_AT_SECONDS,
  }, settings)
  const nodes = [deck.outputNode]
  const [output] = await runTransient({ netlist: withSavedNodes(deck.netlist, nodes), nodes, settings })
  if (output === undefined) throw new Error("measureStep: the transient returned no pin 4 trace")
  const env = envelope(output, frequencyHz)
  const pre = windowSettling(env, C6_STEP_AT_SECONDS, frequencyHz)
  const post = windowSettling(env, C6_STOP_SECONDS, frequencyHz)
  const times = stepTimes(env, C6_STEP_AT_SECONDS, frequencyHz)
  return {
    ...step, raw: times.raw, afterDrive: times.afterDrive,
    preSettled: pre.settled, preRelativeChange: pre.relativeChange,
    settled: times.settled, relativeChange: post.relativeChange, resolutionLimited: times.resolutionLimited,
    finalRms: windowMean(env, C6_STOP_SECONDS, frequencyHz), wallSeconds: (Date.now() - started) / 1000,
  }
}
