// The resumable detector-stages runs (plan docs/superpowers/plans/2026-12-13-cat22-detector-stages.md,
// Task 3): the four control-voltage runs again, each stop measured by measureDetectorStop, so each
// record is the control-voltage StopRecord plus every band's detector stages and replay traces.
//
// The walk is runStopJob's (control-voltage-jobs.ts): one transient per stop of stopSequence(1000),
// stopping after the first settled stop, `<log>.done` written when the walk ends, a resumed run
// skipping its recorded stops. Each log line is one record per stop, traces included.
//
// detectorStagesSchema requires exactly the DetectorStopRecord keys, every BandStageMeasure key
// and every StageTrace key, so a control-voltage log is refused here, as controlVoltageSchema
// refuses a detector-stages log.
import * as path from "node:path"
import {
  controlVoltageLogPath, hasExactKeys, hasStopRecordFields, isGainStageBand, planControlVoltageRuns,
  runStopJob, staleLogs, STOP_RECORD_KEYS, CONTROL_VOLTAGE_STOPS, stopKey,
} from "./control-voltage-jobs.ts"
import type { StopJobDeps } from "./control-voltage-jobs.ts"
import type { ControlVoltageRun } from "./control-voltage-measure.ts"
import { measureDetectorStop, STAGE_TRACE_CYCLES, STAGE_TRACE_POINTS_PER_CYCLE } from "./detector-stages-measure.ts"
import type { BandStageMeasure, DetectorStopRecord, StageName, StageTrace } from "./detector-stages-measure.ts"
import { assertMeasurementMatchesCommit, isObject, measurementManifest } from "./job-log.ts"
import type { RecordSchema } from "./job-log.ts"

export const DETECTOR_STAGES_OUT_DIR = path.resolve(import.meta.dir, "../../build/cat22-reference/detector-stages")

// The control-voltage runs: the zero-signal run, then -45, -40 and -30 dBV.
export function planDetectorStagesRuns(): readonly ControlVoltageRun[] {
  return planControlVoltageRuns()
}

// The control-voltage file name of the run, in DETECTOR_STAGES_OUT_DIR.
export function detectorStagesLogPath(run: ControlVoltageRun): string {
  return path.join(DETECTOR_STAGES_OUT_DIR, path.basename(controlVoltageLogPath(run)))
}

// Refuses a launch while any existing log carries another launch commit.
export function assertNoStaleDetectorStagesLogs(dir: string, launchCommit: string): void {
  const stale = staleLogs(dir, launchCommit)
  if (stale.length > 0) {
    throw new Error(`${stale.length} detector-stages log(s) carry a launch commit other than ${launchCommit}; `
      + `move them (and their .done markers) aside before launching:\n${stale.join("\n")}`)
  }
}

// --- The log ---

const STAGE_NAMES: readonly StageName[] = [
  "ampCollector", "splitterCollector", "splitterEmitter", "rectifier", "preIntegrator", "follower",
]
const STAGE_NUMBERS = [
  "ampCollectorMean", "ampLoadCurrentAmps", "ampCollectorCurrentAmps", "collectorBalanceResidualAmps",
  "splitterCollectorMean", "splitterEmitterMean",
  "rectifierMean", "rectifierMin", "rectifierMax", "preIntegratorMean", "preIntegratorMin", "preIntegratorMax",
  "followerMean", "followerMin", "followerMax",
] as const
const STAGE_NULLABLE = ["mixRms", "splitterCollectorRms", "splitterEmitterRms", "ampGainCollectorDb", "ampGainEmitterDb"] as const
const STAGE_KEYS: readonly string[] = ["band", ...STAGE_NUMBERS, ...STAGE_NULLABLE, "stageChange"]
const TRACE_KEYS: readonly string[] = ["band", "timebaseSeconds", "nodeMap", "volts"]
const RECORD_KEYS: readonly string[] = [...STOP_RECORD_KEYS, "stages", "traces"]
const TRACE_LENGTH = STAGE_TRACE_CYCLES * STAGE_TRACE_POINTS_PER_CYCLE

function isNumbers(value: unknown, length: number): boolean {
  return Array.isArray(value) && value.length === length && value.every((v) => typeof v === "number")
}

function isStage(value: unknown): value is BandStageMeasure {
  if (!isObject(value) || !hasExactKeys(value, STAGE_KEYS) || !isGainStageBand(value.band)) return false
  const change = value.stageChange
  return STAGE_NUMBERS.every((k) => typeof value[k] === "number")
    && STAGE_NULLABLE.every((k) => value[k] === null || typeof value[k] === "number")
    && isObject(change) && hasExactKeys(change, STAGE_NAMES) && STAGE_NAMES.every((k) => typeof change[k] === "number")
}

// The trace names are data (nodeMap's keys); volts carries exactly those names, each on the
// timebase of STAGE_TRACE_CYCLES cycles.
function isTrace(value: unknown): value is StageTrace {
  if (!isObject(value) || !hasExactKeys(value, TRACE_KEYS) || !isGainStageBand(value.band)) return false
  const { nodeMap, volts } = value
  if (!isNumbers(value.timebaseSeconds, TRACE_LENGTH) || !isObject(nodeMap) || !isObject(volts)) return false
  const names = Object.keys(nodeMap)
  return names.length > 0 && names.every((k) => typeof nodeMap[k] === "string")
    && hasExactKeys(volts, names) && names.every((k) => isNumbers(volts[k], TRACE_LENGTH))
}

function bandsOf(values: readonly unknown[]): readonly unknown[] {
  return values.map((v) => (isObject(v) ? v.band : undefined))
}

function sameBands(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i])
}

// Exactly the DetectorStopRecord keys; the stages and traces carry the record's bands, in order.
function isDetectorStopRecord(value: unknown): value is DetectorStopRecord {
  if (!isObject(value) || !hasExactKeys(value, RECORD_KEYS) || !hasStopRecordFields(value)) return false
  const { bands, stages, traces } = value
  if (!Array.isArray(bands) || !Array.isArray(stages) || !Array.isArray(traces)) return false
  return stages.every(isStage) && traces.every(isTrace)
    && sameBands(bandsOf(stages), bandsOf(bands)) && sameBands(bandsOf(traces), bandsOf(bands))
}

export function detectorStagesSchema(): RecordSchema<DetectorStopRecord> {
  return { noun: "stop", keys: CONTROL_VOLTAGE_STOPS.map(stopKey), is: isDetectorStopRecord, keyOf: (r) => stopKey(r.stopSeconds) }
}

export type DetectorStagesRunDeps = StopJobDeps<DetectorStopRecord>

export function detectorStagesJobDeps(run: ControlVoltageRun): DetectorStagesRunDeps {
  return {
    schema: detectorStagesSchema(),
    measure: measureDetectorStop,
    path: detectorStagesLogPath(run),
    manifest: measurementManifest,
    assertSource: assertMeasurementMatchesCommit,
  }
}

export async function runDetectorStagesJob(run: ControlVoltageRun, launchCommit: string, deps: DetectorStagesRunDeps): Promise<void> {
  return runStopJob(run, launchCommit, deps)
}
