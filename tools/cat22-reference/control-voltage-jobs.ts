// The resumable runs of the control-voltage investigation (Task 3): the zero-signal run and the
// driven runs at -45, -40 and -30 dBV, each one transient per stop of stopSequence(1000).
//
// A run's log (job-log.ts) holds the header { launchCommit, manifest, job } with job = the run
// ({ kind: "zero-signal" } or { kind: "driven", inputDbv }), then one StopRecord per stop. The run
// stops after the first settled stop (stopVerdict), which is kept. `<log>.done` is written when
// the stops are exhausted or a settled stop is recorded. A resumed run skips the recorded stops,
// and if the last recorded stop is settled it measures nothing more and only writes `.done`.
//
// runStopJob is that walk over any record type extending StopRecord, given its schema and its
// measurement; the detector-stages runs (detector-stages-jobs.ts) use it with DetectorStopRecord.
// Each schema requires exactly its record's keys, so neither job reads the other's log.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import * as path from "node:path"
import { CV_DRIVEN_LEVELS_DBV, measureControlVoltageStop, stopVerdict } from "./control-voltage-measure.ts"
import type { BandStopMeasure, ControlVoltageRun, StopRecord } from "./control-voltage-measure.ts"
import type { GainStageBand } from "./gain-stage-deck.ts"
import {
  assertMeasurementMatchesCommit, isObject, manifestDifference, measurementManifest, readLog,
} from "./job-log.ts"
import type { JobManifest, RecordSchema } from "./job-log.ts"
import { stopSequence } from "./settled.ts"

export const CONTROL_VOLTAGE_OUT_DIR = path.resolve(import.meta.dir, "../../build/cat22-reference/control-voltage")

export const CONTROL_VOLTAGE_STOPS: readonly number[] = stopSequence(1000)

// The zero-signal run, then -45, -40 and -30 dBV.
export function planControlVoltageRuns(): readonly ControlVoltageRun[] {
  return [{ kind: "zero-signal" }, ...CV_DRIVEN_LEVELS_DBV.map((inputDbv): ControlVoltageRun => ({ kind: "driven", inputDbv }))]
}

export function controlVoltageLogPath(run: ControlVoltageRun): string {
  const name = run.kind === "zero-signal" ? "zero-signal" : `minus${Math.abs(run.inputDbv)}dbv`
  return path.join(CONTROL_VOLTAGE_OUT_DIR, `${name}.jsonl`)
}

// --- The launch check: one launch commit across every log ---

const LOG_NAME = /\.jsonl$/

// The logs in `dir` whose header carries a launch commit other than `launchCommit`. A log without
// a readable header line throws, naming it.
export function staleLogs(dir: string, launchCommit: string): readonly string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((name) => LOG_NAME.test(name)).sort().flatMap((name) => {
    const file = path.join(dir, name)
    const text = readFileSync(file, "utf8")
    const newline = text.indexOf("\n")
    let header: unknown
    try {
      if (newline < 0) throw new Error("no complete line")
      header = JSON.parse(text.slice(0, newline))
    } catch {
      throw new Error(`${file}: no readable header line; a process killed while writing it leaves this, so delete the log`)
    }
    if (!isObject(header) || typeof header.launchCommit !== "string") throw new Error(`${file}: line 1 is not a log header`)
    return header.launchCommit === launchCommit ? [] : [file]
  })
}

// Refuses a launch while any existing log carries another launch commit.
export function assertNoStaleLogs(dir: string, launchCommit: string): void {
  const stale = staleLogs(dir, launchCommit)
  if (stale.length > 0) {
    throw new Error(`${stale.length} control-voltage log(s) carry a launch commit other than ${launchCommit}; `
      + `move them (and their .done markers) aside before launching:\n${stale.join("\n")}`)
  }
}

// --- The log ---

const BAND_NUMBERS = ["controlMean", "controlMeanEarlier", "controlMin", "controlMax"] as const
const BAND_NULLABLE = ["compressorInputRms", "compressorOutputRms"] as const
const BAND_KEYS: readonly string[] = ["band", ...BAND_NUMBERS, ...BAND_NULLABLE]
const RECORD_NULLABLE = ["pin10Rms", "pin4Rms", "pin4GainDb", "c3RelativeChange", "c3RuleGainDb"] as const
export const STOP_RECORD_KEYS: readonly string[] = ["stopSeconds", "bands", ...RECORD_NULLABLE]

// True when `value` carries exactly `keys`, no more and no fewer.
export function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(value)
  return own.length === keys.length && keys.every((k) => Object.hasOwn(value, k))
}

export function isGainStageBand(value: unknown): value is GainStageBand {
  return value === 1 || value === 2 || value === 3 || value === 4
}

function isBand(value: unknown): value is BandStopMeasure {
  return isObject(value) && hasExactKeys(value, BAND_KEYS) && isGainStageBand(value.band)
    && BAND_NUMBERS.every((k) => typeof value[k] === "number")
    && BAND_NULLABLE.every((k) => value[k] === null || typeof value[k] === "number")
}

// The StopRecord fields of `value`, which may carry more keys (a detector-stages record does).
export function hasStopRecordFields(value: Record<string, unknown>): boolean {
  return typeof value.stopSeconds === "number"
    && Array.isArray(value.bands) && value.bands.length > 0 && value.bands.every(isBand)
    && RECORD_NULLABLE.every((k) => value[k] === null || typeof value[k] === "number")
}

// Exactly the StopRecord keys: a detector-stages record (with `stages` and `traces`) is refused.
function isStopRecord(value: unknown): value is StopRecord {
  return isObject(value) && hasExactKeys(value, STOP_RECORD_KEYS) && hasStopRecordFields(value)
}

export function stopKey(stopSeconds: number): string {
  return String(stopSeconds)
}

export function controlVoltageSchema(): RecordSchema<StopRecord> {
  return { noun: "stop", keys: CONTROL_VOLTAGE_STOPS.map(stopKey), is: isStopRecord, keyOf: (r) => stopKey(r.stopSeconds) }
}

export type StopMeasureFn<R extends StopRecord> = (run: ControlVoltageRun, stopSeconds: number) => Promise<R>

export type ControlVoltageMeasureFn = StopMeasureFn<StopRecord>

// A stop-walk job over records of type R: the log's schema and the per-stop measurement.
export interface StopJobDeps<R extends StopRecord> {
  readonly schema: RecordSchema<R>
  readonly measure: StopMeasureFn<R>
  readonly path: string
  readonly manifest: () => JobManifest
  // Throws unless the measurement files equal those of the given launch commit.
  readonly assertSource: (launchCommit: string) => void
}

// The control-voltage job's deps; its schema is always controlVoltageSchema().
export type ControlVoltageRunDeps = Omit<StopJobDeps<StopRecord>, "schema">

export function controlVoltageJobDeps(run: ControlVoltageRun): ControlVoltageRunDeps {
  return {
    measure: measureControlVoltageStop,
    path: controlVoltageLogPath(run),
    manifest: measurementManifest,
    assertSource: assertMeasurementMatchesCommit,
  }
}

function sameRun(logged: Record<string, unknown>, run: ControlVoltageRun): boolean {
  if (logged.kind !== run.kind) return false
  return run.kind === "zero-signal" ? Object.keys(logged).length === 1 : logged.inputDbv === run.inputDbv && Object.keys(logged).length === 2
}

// The stops a log already holds, and whether the last is settled. Throws if a record sits after a
// settled stop: the run never measures past one.
function recorded(file: string, run: ControlVoltageRun, records: readonly StopRecord[]): { done: ReadonlySet<number>; settled: boolean } {
  const first = records.findIndex((r) => stopVerdict(run, r).settled)
  if (first >= 0 && first < records.length - 1) {
    const after = records[first + 1]
    throw new Error(`${file}: stop ${after?.stopSeconds} s is recorded after the settled stop ${records[first]?.stopSeconds} s; the run stops at the first`)
  }
  return { done: new Set(records.map((r) => r.stopSeconds)), settled: first >= 0 }
}

function writeDone(file: string): void {
  writeFileSync(`${file}.done`, `${new Date().toISOString()}\n`)
}

export async function runControlVoltageJob(run: ControlVoltageRun, launchCommit: string, deps: ControlVoltageRunDeps): Promise<void> {
  return runStopJob(run, launchCommit, { ...deps, schema: controlVoltageSchema() })
}

// Walks CONTROL_VOLTAGE_STOPS for `run`, appending one deps.schema record per stop to deps.path
// and stopping after the first settled stop (see the file comment).
export async function runStopJob<R extends StopRecord>(run: ControlVoltageRun, launchCommit: string, deps: StopJobDeps<R>): Promise<void> {
  const schema = deps.schema
  const manifest = deps.manifest()
  let done: ReadonlySet<number> = new Set()
  let sourceCommit = launchCommit
  if (existsSync(deps.path)) {
    const log = readLog(deps.path, schema)
    sourceCommit = log.launchCommit
    if (!sameRun(log.job, run)) throw new Error(`${deps.path}: job mismatch, the log is for ${JSON.stringify(log.job)}`)
    const difference = manifestDifference(log.manifest, manifest)
    if (difference !== null) throw new Error(`manifest mismatch in ${deps.path}: ${difference}`)
    const state = recorded(deps.path, run, log.records)
    if (state.settled) return writeDone(deps.path)
    done = state.done
  } else {
    deps.assertSource(sourceCommit)
    mkdirSync(path.dirname(deps.path), { recursive: true })
    writeFileSync(deps.path, `${JSON.stringify({ launchCommit, manifest, job: run })}\n`)
  }
  for (const stopSeconds of CONTROL_VOLTAGE_STOPS) {
    if (done.has(stopSeconds)) continue
    deps.assertSource(sourceCommit)
    const record = await deps.measure(run, stopSeconds)
    const line = JSON.stringify(record)
    // Checked as the reader will see it: a non-finite number is written as null.
    const written: unknown = JSON.parse(line)
    if (!schema.is(written) || schema.keyOf(written) !== stopKey(stopSeconds)) {
      throw new Error(`${deps.path}: the record for stop ${stopSeconds} s is one the log reader would refuse `
        + `(a non-finite or missing value, or the wrong key); not appended: ${line.slice(0, 500)}`)
    }
    appendFileSync(deps.path, `${line}\n`)
    if (stopVerdict(run, record).settled) break
  }
  writeDone(deps.path)
}
