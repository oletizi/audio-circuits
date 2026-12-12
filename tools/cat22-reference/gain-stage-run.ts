// The finished gain-stage run, loaded and checked for the fixture writer (plan
// docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md, Task 7).
//
// loadGainStageRun refuses, naming the file:
// - a missing range file, log or `.done` marker, or a log for another job;
// - two launch commits anywhere across the four range files and every log;
// - a range file or log whose manifest differs from the current measurement manifest, so the
//   writer's own AC solves (the baseline small-signal gain) run the run's model;
// - a range file whose limiter knee differs from the current one;
// - a log whose levels are not the planned walk: -60 dBV upward in 5 dB steps with no gap, ending
//   at the first limiter-active level or at -10 dBV (operator decision 3).
import { existsSync, readFileSync } from "node:fs"
import * as path from "node:path"
import { GAIN_STAGE_BANDS } from "./gain-stage-deck.ts"
import { GAIN_STAGE_LEVELS_DBV, gainStageLogPath, gainStageSchema, planGainStageJobs } from "./gain-stage-jobs.ts"
import type { GainStageJob, GainStageRecord } from "./gain-stage-jobs.ts"
import { limiterKneeVolts, rangeFilePath, readBandRange } from "./gain-stage-range.ts"
import type { BandRange } from "./gain-stage-range.ts"
import { isObject, manifestDifference, measurementManifest, readLog } from "./job-log.ts"
import type { JobManifest } from "./job-log.ts"

export interface LoadedGainStageJob {
  readonly job: GainStageJob
  readonly file: string
  // In level order, -60 dBV upward.
  readonly records: readonly GainStageRecord[]
}

export interface GainStageRun {
  readonly launchCommit: string
  readonly kneeVolts: number
  readonly ranges: readonly BandRange[]
  readonly jobs: readonly LoadedGainStageJob[]
}

function isManifest(value: unknown): value is JobManifest {
  if (!isObject(value) || !isObject(value.files) || !isObject(value.runtime)) return false
  return typeof value.runtime.engine === "string" && typeof value.runtime.bun === "string"
    && Object.values(value.files).every((h) => typeof h === "string")
}

// The fields of a range file that parseBandRange does not return: its manifest and knee.
function rangeExtras(file: string): { manifest: JobManifest; kneeVolts: number } {
  const raw: unknown = JSON.parse(readFileSync(file, "utf8"))
  if (!isObject(raw) || !isManifest(raw.manifest)) throw new Error(`${file}: no measurement manifest`)
  if (typeof raw.limiterKneeVolts !== "number" || !Number.isFinite(raw.limiterKneeVolts)) {
    throw new Error(`${file}: no finite limiterKneeVolts`)
  }
  return { manifest: raw.manifest, kneeVolts: raw.limiterKneeVolts }
}

function describe(job: GainStageJob): string {
  return `band ${job.band}, ${job.frequencyHz} Hz, ${job.controlVolts} V`
}

function sameJob(logged: Record<string, unknown>, job: GainStageJob): boolean {
  return logged.band === job.band && logged.frequencyHz === job.frequencyHz && logged.controlVolts === job.controlVolts
}

// The records in level order, refused unless they are the planned walk (decision 3).
export function plannedWalk(file: string, records: readonly GainStageRecord[]): readonly GainStageRecord[] {
  const sorted = [...records].sort((a, b) => a.level - b.level)
  sorted.forEach((r, i) => {
    const want = GAIN_STAGE_LEVELS_DBV[i]
    if (r.level !== want) throw new Error(`${file}: level ${r.level} recorded where the walk plans ${String(want)} dBV`)
    if (r.point.limiterActive && i !== sorted.length - 1) {
      throw new Error(`${file}: level ${r.level} is limiter-active but the walk continues past it`)
    }
  })
  const last = sorted[sorted.length - 1]
  if (last === undefined) throw new Error(`${file}: no level recorded`)
  if (!last.point.limiterActive && sorted.length !== GAIN_STAGE_LEVELS_DBV.length) {
    throw new Error(`${file}: the walk ends at ${last.level} dBV without a limiter-active level; levels are missing`)
  }
  return sorted
}

function loadJob(dir: string, job: GainStageJob): { loaded: LoadedGainStageJob; commit: string; manifest: JobManifest } {
  const file = path.join(dir, path.basename(gainStageLogPath(job)))
  if (!existsSync(file)) throw new Error(`${file}: log missing for job ${describe(job)}`)
  if (!existsSync(`${file}.done`)) throw new Error(`${file}: no .done marker; job ${describe(job)} did not finish`)
  const log = readLog(file, gainStageSchema())
  if (!sameJob(log.job, job)) throw new Error(`${file}: the log is for ${JSON.stringify(log.job)}, not ${describe(job)}`)
  return { loaded: { job, file, records: plannedWalk(file, log.records) }, commit: log.launchCommit, manifest: log.manifest }
}

// The run in `dir`: the four range files and the log of every planned job, all at one launch
// commit and at the current measurement manifest.
export function loadGainStageRun(dir: string): GainStageRun {
  const ranges = GAIN_STAGE_BANDS.map((band) => readBandRange(dir, band))
  const sources: { file: string; commit: string; manifest: JobManifest }[] = ranges.map((r) => {
    const file = rangeFilePath(dir, r.band)
    return { file, commit: r.launchCommit, manifest: rangeExtras(file).manifest }
  })
  const jobs = planGainStageJobs(ranges).map((job) => {
    const { loaded, commit, manifest } = loadJob(dir, job)
    sources.push({ file: loaded.file, commit, manifest })
    return loaded
  })
  const [first] = sources
  if (first === undefined) throw new Error(`loadGainStageRun: nothing loaded from ${dir}`)
  for (const s of sources) {
    if (s.commit !== first.commit) {
      throw new Error(`the gain-stage run in ${dir} has two launch commits: ${first.commit} (${first.file}) and ${s.commit} (${s.file})`)
    }
  }
  const current = measurementManifest()
  for (const s of sources) {
    const difference = manifestDifference(s.manifest, current)
    if (difference !== null) throw new Error(`${s.file}: manifest differs from the current measurement files, ${difference}`)
  }
  const kneeVolts = limiterKneeVolts()
  for (const r of ranges) {
    const file = rangeFilePath(dir, r.band)
    const logged = rangeExtras(file).kneeVolts
    if (logged !== kneeVolts) throw new Error(`${file}: limiter knee ${logged} V, but the current knee is ${kneeVolts} V`)
  }
  return { launchCommit: first.commit, kneeVolts, ranges, jobs }
}
