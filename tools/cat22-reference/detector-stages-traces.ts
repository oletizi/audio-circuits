// The replay-traces file of the detector-stages fixture (plan
// docs/superpowers/plans/2026-12-13-cat22-detector-stages.md, decision 2): one entry per band and
// run, from the run's chosen stop, carrying its run identity (run, input level, stop, launch
// commit), its timebase, its node map (trace name -> net) and the resampled volts. It is not a
// curve fixture; it carries the detector-stages fixture's provenance.
//
// Every entry's node map carries exactly TRACE_NAMES, the names measureDetectorStop gives
// (detector-stages-measure.ts); detectorStagesSchema does not pin them, so they are checked here.
import * as fs from "node:fs"
import { DIAGNOSTIC_CLASS, validateFixture, validateProvenance, writeFixture } from "../../circuits/cat22/reference/format.ts"
import type { Fixture, Provenance } from "../../circuits/cat22/reference/format.ts"
import { CONTROL_VOLTAGE_STOPS, isGainStageBand } from "./control-voltage-jobs.ts"
import { CV_DRIVEN_LEVELS_DBV, CV_FREQUENCY_HZ } from "./control-voltage-measure.ts"
import type { StageTrace } from "./detector-stages-measure.ts"
import { GAIN_STAGE_BANDS } from "./gain-stage-deck.ts"
import type { GainStageBand } from "./gain-stage-deck.ts"
import { isObject } from "./job-log.ts"
import { STAGE_TRACE_CYCLES, STAGE_TRACE_POINTS_PER_CYCLE } from "./stage-trace.ts"

export const TRACES_FORMAT = "cat22-detector-stages-traces"

export const TRACE_NAMES: readonly string[] = [
  "compressorInput", "compressorOutput", "mix", "splitterCollector", "splitterEmitter",
  "rectifier", "preIntegrator", "follower", "control",
]

const TRACE_LENGTH = STAGE_TRACE_CYCLES * STAGE_TRACE_POINTS_PER_CYCLE

export interface TraceEntry {
  readonly band: GainStageBand
  readonly run: "zero-signal" | "driven"
  readonly inputDbv: number | null
  readonly stopSeconds: number
  readonly settled: boolean
  readonly launchCommit: string
  readonly timebaseSeconds: readonly number[]
  readonly nodeMap: Readonly<Record<string, string>>
  readonly volts: Readonly<Record<string, readonly number[]>>
}

export interface DetectorStagesTraces {
  readonly format: typeof TRACES_FORMAT
  readonly curve: "detector-stages"
  readonly provenance: Provenance
  readonly notes: readonly string[]
  readonly traces: readonly TraceEntry[]
}

function describeEntry(band: number, inputDbv: number | null): string {
  return `band ${band}, ${inputDbv === null ? "the zero-signal run" : `the ${inputDbv} dBV run`}`
}

// Throws, naming `where` and each missing or extra name, unless `names` are exactly TRACE_NAMES.
export function assertTraceNames(names: readonly string[], where: string): void {
  const missing = TRACE_NAMES.filter((n) => !names.includes(n))
  const extra = names.filter((n) => !TRACE_NAMES.includes(n))
  if (missing.length > 0 || extra.length > 0) {
    const parts = [...missing.map((n) => `missing ${n}`), ...extra.map((n) => `extra ${n}`)]
    throw new Error(`${where}: trace names are not [${TRACE_NAMES.join(", ")}]: ${parts.join(", ")}`)
  }
}

// One entry from a logged StageTrace, its names checked.
export function traceEntry(t: StageTrace, run: { readonly inputDbv: number | null; readonly stopSeconds: number;
  readonly settled: boolean; readonly launchCommit: string }, file: string): TraceEntry {
  assertTraceNames(Object.keys(t.nodeMap), `${file}: ${describeEntry(t.band, run.inputDbv)}`)
  return {
    band: t.band, run: run.inputDbv === null ? "zero-signal" : "driven", inputDbv: run.inputDbv,
    stopSeconds: run.stopSeconds, settled: run.settled, launchCommit: run.launchCommit,
    timebaseSeconds: t.timebaseSeconds, nodeMap: t.nodeMap, volts: t.volts,
  }
}

// --- Validation ---

function fail(at: string, why: string): never {
  throw new Error(`detector-stages traces: ${at}: ${why}`)
}

function numbers(value: unknown, at: string): readonly number[] {
  if (!Array.isArray(value) || value.length !== TRACE_LENGTH) fail(at, `expected ${TRACE_LENGTH} numbers`)
  const out: number[] = []
  for (const v of value) {
    if (typeof v !== "number" || !Number.isFinite(v)) fail(at, `non-finite or non-number value ${JSON.stringify(v)}`)
    out.push(v)
  }
  return out
}

const ENTRY_KEYS = ["band", "run", "inputDbv", "stopSeconds", "settled", "launchCommit", "timebaseSeconds", "nodeMap", "volts"]

function validateEntry(value: unknown, i: number, launchCommit: string): TraceEntry {
  const at = `traces[${i}]`
  if (!isObject(value)) fail(at, "expected an object")
  const keys = Object.keys(value)
  if (keys.length !== ENTRY_KEYS.length || !ENTRY_KEYS.every((k) => keys.includes(k))) {
    fail(at, `keys [${keys.join(", ")}] are not [${ENTRY_KEYS.join(", ")}]`)
  }
  const { band, run, inputDbv, stopSeconds, settled, nodeMap, volts } = value
  if (!isGainStageBand(band)) fail(`${at}.band`, `not a band: ${JSON.stringify(band)}`)
  const level = CV_DRIVEN_LEVELS_DBV.find((l) => l === inputDbv)
  if (run === "zero-signal" ? inputDbv !== null : run !== "driven" || level === undefined) {
    fail(at, `run ${JSON.stringify(run)} with inputDbv ${JSON.stringify(inputDbv)} is not a planned run`)
  }
  const stop = CONTROL_VOLTAGE_STOPS.find((s) => s === stopSeconds)
  if (stop === undefined) fail(`${at}.stopSeconds`, `not a planned stop: ${JSON.stringify(stopSeconds)}`)
  if (typeof settled !== "boolean") fail(`${at}.settled`, "expected a boolean")
  if (value.launchCommit !== launchCommit) fail(`${at}.launchCommit`, `is not provenance.measurementCommit ${launchCommit}`)
  if (!isObject(nodeMap) || !isObject(volts)) fail(at, "nodeMap and volts must be objects")
  const where = describeEntry(band, level ?? null)
  assertTraceNames(Object.keys(nodeMap), `${at} (${where}) nodeMap`)
  assertTraceNames(Object.keys(volts), `${at} (${where}) volts`)
  const map: Record<string, string> = {}
  const v: Record<string, readonly number[]> = {}
  for (const name of TRACE_NAMES) {
    const net = nodeMap[name]
    if (typeof net !== "string") fail(`${at}.nodeMap.${name}`, "expected a net name")
    map[name] = net
    v[name] = numbers(volts[name], `${at}.volts.${name}`)
  }
  const timebaseSeconds = numbers(value.timebaseSeconds, `${at}.timebaseSeconds`)
  assertTimebase(timebaseSeconds, stop, `${at}.timebaseSeconds`)
  return {
    band, run: level === undefined ? "zero-signal" : "driven", inputDbv: level ?? null, stopSeconds: stop, settled,
    launchCommit, timebaseSeconds, nodeMap: map, volts: v,
  }
}

// One period over STAGE_TRACE_POINTS_PER_CYCLE, the replay timebase's step.
const TRACE_STEP_SECONDS = 1 / CV_FREQUENCY_HZ / STAGE_TRACE_POINTS_PER_CYCLE
// Spacing tolerance, relative to the step: stageTraceTimebase computes each sample from the stop
// (stop - j * step), so the spacing carries only float rounding of the samples. At the 4 s stop
// that is at most about 2.4e-11 of the step; 1e-9 of the step (about 1.6e-14 s) leaves a margin of
// about 40 and still refuses any real resampling error.
const SPACING_RELATIVE_TOLERANCE = 1e-9

// Refuses a timebase whose spacing is not uniform at TRACE_STEP_SECONDS, or whose last sample is
// not exactly the stop (stageTraceTimebase gives the stop itself for every planned stop).
function assertTimebase(t: readonly number[], stopSeconds: number, at: string): void {
  for (let k = 1; k < t.length; k++) {
    const step = (t[k] ?? NaN) - (t[k - 1] ?? NaN)
    if (!(Math.abs(step - TRACE_STEP_SECONDS) <= SPACING_RELATIVE_TOLERANCE * TRACE_STEP_SECONDS)) {
      fail(at, `spacing ${step} s at sample ${k} is not one period / ${STAGE_TRACE_POINTS_PER_CYCLE} (${TRACE_STEP_SECONDS} s)`)
    }
  }
  const last = t[t.length - 1]
  if (last !== stopSeconds) fail(at, `last sample ${last} s is not the stop ${stopSeconds} s`)
}

// The traces file, refused unless every band carries the four runs once each.
export function validateDetectorStagesTraces(value: unknown): DetectorStagesTraces {
  if (!isObject(value)) fail("file", "expected an object")
  if (value.format !== TRACES_FORMAT) fail("format", `expected "${TRACES_FORMAT}", got ${JSON.stringify(value.format)}`)
  if (value.curve !== "detector-stages") fail("curve", `expected "detector-stages", got ${JSON.stringify(value.curve)}`)
  const provenance = validateProvenance(value.provenance, "provenance")
  if (provenance.validationClass !== DIAGNOSTIC_CLASS) fail("provenance.validationClass", `expected "${DIAGNOSTIC_CLASS}"`)
  const { notes, traces } = value
  if (!Array.isArray(notes) || !notes.every((n): n is string => typeof n === "string")) fail("notes", "expected strings")
  if (!Array.isArray(traces)) fail("traces", "expected an array")
  const entries = traces.map((t, i) => validateEntry(t, i, provenance.measurementCommit))
  const seen = new Set<string>()
  for (const e of entries) {
    const key = describeEntry(e.band, e.inputDbv)
    if (seen.has(key)) fail("traces", `${key}, appears twice`)
    seen.add(key)
  }
  const want = GAIN_STAGE_BANDS.flatMap((b) => [describeEntry(b, null), ...CV_DRIVEN_LEVELS_DBV.map((l) => describeEntry(b, l))])
  const absent = want.filter((k) => !seen.has(k))
  if (absent.length > 0) fail("traces", `missing ${absent.join("; ")}`)
  return { format: TRACES_FORMAT, curve: "detector-stages", provenance, notes, traces: entries }
}

// Validates the fixture and the traces, both as they will be read back, before writing either:
// a refusal leaves neither file written.
export function writeDetectorStagesFiles(fixtureFile: string, tracesFile: string, fixture: Fixture,
  traces: DetectorStagesTraces): void {
  const validFixture = validateFixture(JSON.parse(JSON.stringify(fixture)))
  const validTraces = validateDetectorStagesTraces(JSON.parse(JSON.stringify(traces)))
  if (validTraces.provenance.measurementCommit !== validFixture.provenance.measurementCommit) {
    throw new Error("detector-stages traces: provenance.measurementCommit differs from the fixture's")
  }
  writeFixture(fixtureFile, validFixture)
  fs.writeFileSync(tracesFile, `${JSON.stringify(validTraces)}\n`)
}
