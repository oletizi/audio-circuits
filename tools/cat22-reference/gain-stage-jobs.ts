// The job plan of the gain-stage sweep, and its resumable job runner (plan
// docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md, Task 5; operator decisions 3-5,
// Review Focus 4 and 5).
//
// One job is one (band, frequency, control voltage). Its log (job-log.ts) holds the header
// { launchCommit, manifest, job } and one record { level, point } per level, run upward from
// -60 dBV in 5 dB steps to -10 dBV. The run stops after the first limiter-active level, which is
// kept (decision 3). `<log>.done` is written when the levels are exhausted or a limiter-active
// level is recorded. A resumed run skips the recorded levels, and if a recorded level is
// limiter-active it measures nothing more and only writes `.done`.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import * as path from "node:path"
import { GAIN_STAGE_BANDS, gainStageBaseline } from "./gain-stage-deck.ts"
import type { Baseline, GainStageBand } from "./gain-stage-deck.ts"
import { settledForcedPoint } from "./gain-stage-measure.ts"
import type { GainStagePoint } from "./gain-stage-measure.ts"
import { limiterKneeVolts, rangeFilePath, readBandRange } from "./gain-stage-range.ts"
import type { BandRange } from "./gain-stage-range.ts"
import {
  assertMeasurementMatchesCommit, isObject, levelKey, manifestDifference, measurementManifest, readLog,
} from "./job-log.ts"
import type { JobManifest, RecordSchema } from "./job-log.ts"

export interface GainStageJob {
  readonly band: GainStageBand
  readonly frequencyHz: number
  readonly controlVolts: number
}

export interface GainStageRecord {
  readonly level: number // dBV at the stimulus node
  readonly point: GainStagePoint
}

export const GAIN_STAGE_OUT_DIR = path.resolve(import.meta.dir, "../../build/cat22-reference/gain-stage")

// Decision 3: -60 to -10 dBV in 5 dB steps.
export const GAIN_STAGE_LEVELS_DBV: readonly number[] = Array.from({ length: 11 }, (_, k) => -60 + 5 * k)

// Decision 4, in run order per band.
export const GAIN_STAGE_FREQUENCIES_HZ: Readonly<Record<GainStageBand, readonly number[]>> = {
  1: [100, 1000],
  2: [1000],
  3: [5000, 1000],
  4: [15000, 1000],
}

// Every band's frequencies over every point of its range (the baseline included). Throws unless
// `ranges` holds exactly one range per band.
export function planGainStageJobs(ranges: readonly BandRange[]): readonly GainStageJob[] {
  const jobs: GainStageJob[] = []
  for (const band of GAIN_STAGE_BANDS) {
    const found = ranges.filter((r) => r.band === band)
    const [range] = found
    if (found.length !== 1 || range === undefined) throw new Error(`planGainStageJobs: expected one range for band ${band}, got ${found.length}`)
    if (range.points.length === 0) throw new Error(`planGainStageJobs: the range of band ${band} has no points`)
    for (const frequencyHz of GAIN_STAGE_FREQUENCIES_HZ[band]) {
      for (const p of range.points) jobs.push({ band, frequencyHz, controlVolts: p.controlVolts })
    }
  }
  return jobs
}

export function gainStageLogPath(job: GainStageJob): string {
  return path.join(GAIN_STAGE_OUT_DIR, `b${job.band}-${job.frequencyHz}-${job.controlVolts.toFixed(3)}.jsonl`)
}

// --- The launch checks: one launch commit across the range files and every log ---

// The four range files in `dir`, each written at `launchCommit`. A range file from another commit
// throws, naming it: Task 7 builds the fixture from one launch commit only.
export function launchRanges(dir: string, launchCommit: string): readonly BandRange[] {
  return GAIN_STAGE_BANDS.map((band) => {
    const range = readBandRange(dir, band)
    if (range.launchCommit !== launchCommit) {
      throw new Error(`${rangeFilePath(dir, band)} was written at ${range.launchCommit}, not the launch commit ${launchCommit}; `
        + `re-run find-gain-stage-range.ts --band ${band} at the launch commit`)
    }
    return range
  })
}

const LOG_NAME = /^b\d+-.+\.jsonl$/

// The gain-stage logs in `dir` whose header carries a launch commit other than `launchCommit`.
// A log without a readable header line throws, naming it.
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
    throw new Error(`${stale.length} gain-stage log(s) carry a launch commit other than ${launchCommit}; `
      + `move them (and their .done markers) aside before launching:\n${stale.join("\n")}`)
  }
}

// --- The log ---

const POINT_NUMBERS = [
  "inputRms", "outputRms", "gainDb", "relativeChange", "stopSeconds", "limiterPeakVolts", "limiterSwingVolts",
  "achievedControlVolts",
] as const

function isGainStageRecord(value: unknown): value is GainStageRecord {
  if (!isObject(value) || typeof value.level !== "number" || !isObject(value.point)) return false
  const point = value.point
  return typeof point.settled === "boolean" && typeof point.limiterActive === "boolean"
    && typeof point.limiterAbsoluteActive === "boolean" && POINT_NUMBERS.every((k) => typeof point[k] === "number")
}

export function gainStageSchema(): RecordSchema<GainStageRecord> {
  return { noun: "level", keys: GAIN_STAGE_LEVELS_DBV.map(levelKey), is: isGainStageRecord, keyOf: (r) => levelKey(r.level) }
}

export type GainStageMeasureFn = (job: GainStageJob, rmsVolts: number) => Promise<GainStagePoint>

export interface GainStageRunDeps {
  readonly measure: GainStageMeasureFn
  readonly path: string
  readonly manifest: () => JobManifest
  // Throws unless the measurement files equal those of the given launch commit.
  readonly assertSource: (launchCommit: string) => void
}

// The real measure: the band's baseline and the limiter knee, computed once per process, then a
// settled forced point per level.
export function gainStageJobDeps(job: GainStageJob): GainStageRunDeps {
  let baseline: Promise<Baseline> | undefined
  const kneeVolts = limiterKneeVolts()
  return {
    measure: async (j, rmsVolts) => {
      if (j.band !== job.band) throw new Error(`gainStageJobDeps: built for band ${job.band}, asked for band ${j.band}`)
      baseline ??= gainStageBaseline(j.band)
      return settledForcedPoint(j.band, await baseline, j.controlVolts, j.frequencyHz, rmsVolts, kneeVolts)
    },
    path: gainStageLogPath(job),
    manifest: measurementManifest,
    assertSource: assertMeasurementMatchesCommit,
  }
}

function sameJob(logged: Record<string, unknown>, job: GainStageJob): boolean {
  return logged.band === job.band && logged.frequencyHz === job.frequencyHz && logged.controlVolts === job.controlVolts
}

// The levels a log already holds, and whether one of them is limiter-active. Throws if a record
// sits above a limiter-active level: the run never measures past one.
function recorded(file: string, records: readonly GainStageRecord[]): { done: ReadonlySet<number>; limited: boolean } {
  const limit = records.filter((r) => r.point.limiterActive).map((r) => r.level)
  const lowest = limit.length === 0 ? undefined : Math.min(...limit)
  if (lowest !== undefined) {
    const above = records.find((r) => r.level > lowest)
    if (above !== undefined) {
      throw new Error(`${file}: level ${above.level} is recorded above the limiter-active level ${lowest}; the run stops at the first`)
    }
  }
  return { done: new Set(records.map((r) => r.level)), limited: lowest !== undefined }
}

function writeDone(file: string): void {
  writeFileSync(`${file}.done`, `${new Date().toISOString()}\n`)
}

export async function runGainStageJob(job: GainStageJob, launchCommit: string, deps: GainStageRunDeps): Promise<void> {
  const schema = gainStageSchema()
  const manifest = deps.manifest()
  let done: ReadonlySet<number> = new Set()
  let sourceCommit = launchCommit
  if (existsSync(deps.path)) {
    const log = readLog(deps.path, schema)
    sourceCommit = log.launchCommit
    if (!sameJob(log.job, job)) throw new Error(`${deps.path}: job mismatch, the log is for ${JSON.stringify(log.job)}`)
    const difference = manifestDifference(log.manifest, manifest)
    if (difference !== null) throw new Error(`manifest mismatch in ${deps.path}: ${difference}`)
    const state = recorded(deps.path, log.records)
    if (state.limited) return writeDone(deps.path)
    done = state.done
  } else {
    deps.assertSource(sourceCommit)
    mkdirSync(path.dirname(deps.path), { recursive: true })
    writeFileSync(deps.path, `${JSON.stringify({ launchCommit, manifest, job })}\n`)
  }
  for (const level of GAIN_STAGE_LEVELS_DBV) {
    if (done.has(level)) continue
    deps.assertSource(sourceCommit)
    const record: GainStageRecord = { level, point: await deps.measure(job, 10 ** (level / 20)) }
    const line = JSON.stringify(record)
    // Checked as the reader will see it: a non-finite number is written as null.
    const written: unknown = JSON.parse(line)
    if (!schema.is(written) || schema.keyOf(written) !== levelKey(level)) {
      throw new Error(`${deps.path}: the record for level ${level} is one the log reader would refuse `
        + `(a non-finite or missing value, or the wrong key); not appended: ${line.slice(0, 500)}`)
    }
    appendFileSync(deps.path, `${line}\n`)
    if (record.point.limiterActive) break
  }
  writeDone(deps.path)
}
