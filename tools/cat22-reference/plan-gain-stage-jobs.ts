// Prints the unfinished gain-stage jobs, one per line, as run-gain-stage-job.ts arguments (read
// by run-gain-stage-all.sh). The control voltages are the range files' points,
// build/cat22-reference/gain-stage/range-band<n>.json (find-gain-stage-range.ts); a missing or
// malformed range file throws, naming it.
import { existsSync, readFileSync } from "node:fs"
import * as path from "node:path"
import { GAIN_STAGE_BANDS } from "./gain-stage-deck.ts"
import type { Baseline, GainStageBand } from "./gain-stage-deck.ts"
import { GAIN_STAGE_OUT_DIR, gainStageLogPath, planGainStageJobs } from "./gain-stage-jobs.ts"
import type { BandRange, RangePoint, RangeStop } from "./gain-stage-range.ts"
import { isObject } from "./job-log.ts"

const STOPS: readonly RangeStop[] = ["target-attenuation", "gate-forward-bias", "rail"]

function num(value: unknown, what: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${what} is not a finite number`)
  return value
}

function pair(value: unknown, what: string): readonly [number, number] {
  if (!Array.isArray(value) || value.length !== 2) throw new Error(`${what} is not a pair of numbers`)
  return [num(value[0], `${what}[0]`), num(value[1], `${what}[1]`)]
}

function readBandRange(band: GainStageBand): BandRange {
  const file = path.join(GAIN_STAGE_OUT_DIR, `range-band${band}.json`)
  if (!existsSync(file)) throw new Error(`plan-gain-stage-jobs: no range file ${file}; run find-gain-stage-range.ts --band ${band}`)
  const raw: unknown = JSON.parse(readFileSync(file, "utf8"))
  if (!isObject(raw) || raw.band !== band || !isObject(raw.baseline) || !Array.isArray(raw.points)
    || typeof raw.launchCommit !== "string") {
    throw new Error(`${file}: not the range of band ${band}`)
  }
  const stop = STOPS.find((s) => s === raw.stop)
  if (stop === undefined) throw new Error(`${file}: unknown stop ${String(raw.stop)}`)
  const b = raw.baseline
  const baseline: Baseline = {
    band, controlVolts: num(b.controlVolts, `${file} baseline.controlVolts`),
    stimulusDcVolts: num(b.stimulusDcVolts, `${file} baseline.stimulusDcVolts`), vgs: pair(b.vgs, `${file} baseline.vgs`),
  }
  const points: RangePoint[] = raw.points.map((p: unknown, i: number) => {
    if (!isObject(p)) throw new Error(`${file} points[${i}] is not an object`)
    const at = `${file} points[${i}]`
    return {
      controlVolts: num(p.controlVolts, `${at}.controlVolts`), smallSignalGainDb: num(p.smallSignalGainDb, `${at}.smallSignalGainDb`),
      attenuationDb: num(p.attenuationDb, `${at}.attenuationDb`), vgs: pair(p.vgs, `${at}.vgs`),
    }
  })
  return { band, baseline, points, stop, maxAttenuationDb: num(raw.maxAttenuationDb, `${file} maxAttenuationDb`), launchCommit: raw.launchCommit }
}

const jobs = planGainStageJobs(GAIN_STAGE_BANDS.map(readBandRange))
if (process.argv.includes("--count")) {
  console.log(`${jobs.length} jobs`)
} else {
  for (const job of jobs) {
    if (existsSync(`${gainStageLogPath(job)}.done`)) continue
    console.log(`--band ${job.band} --hz ${job.frequencyHz} --control-volts ${job.controlVolts}`)
  }
}
