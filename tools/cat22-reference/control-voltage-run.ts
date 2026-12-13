// The finished control-voltage run, loaded and checked for the fixture writer (plan
// docs/superpowers/plans/2026-12-12-cat22-control-voltage.md, Task 5, Review Focus 5).
//
// loadControlVoltageRun refuses, naming the file:
// - a missing log or `.done` marker;
// - a log whose header job is not the run its file name says (a log copied under another name);
// - a log whose stops are not a contiguous, ordered prefix of stopSequence(1000), that runs past
//   its first settled stop, or that ends unsettled before the 4 s stop;
// - a record whose bands are not the four bands in band order, a driven record with a missing or
//   non-finite pin-4 or compressor field, or a zero-signal record carrying one;
// - two launch commits across the four logs, or a log whose manifest differs from the current
//   measurement files.
import { existsSync } from "node:fs"
import * as path from "node:path"
import { CONTROL_VOLTAGE_STOPS, controlVoltageLogPath, controlVoltageSchema, planControlVoltageRuns } from "./control-voltage-jobs.ts"
import { assertDrivenRecordFinite, selectStops, stopVerdict } from "./control-voltage-measure.ts"
import type { ControlVoltageRun, StopRecord } from "./control-voltage-measure.ts"
import { GAIN_STAGE_BANDS } from "./gain-stage-deck.ts"
import { manifestDifference, measurementManifest, readLog } from "./job-log.ts"
import type { JobManifest } from "./job-log.ts"

export interface LoadedControlVoltageRun {
  readonly run: ControlVoltageRun
  readonly file: string
  // In stop order, 0.5 s upward.
  readonly records: readonly StopRecord[]
  // The first settled stop, else the last.
  readonly chosen: StopRecord
  // The first stop where C3's rule alone holds; null for the zero-signal run or if it never held.
  readonly c3Stop: StopRecord | null
  readonly settled: boolean
}

export interface ControlVoltageRunSet {
  readonly launchCommit: string
  // The zero-signal run, then -45, -40 and -30 dBV.
  readonly runs: readonly LoadedControlVoltageRun[]
}

export function describeRun(run: ControlVoltageRun): string {
  return run.kind === "zero-signal" ? "the zero-signal run" : `the ${run.inputDbv} dBV run`
}

function sameRun(logged: Record<string, unknown>, run: ControlVoltageRun): boolean {
  if (logged.kind !== run.kind) return false
  const keys = Object.keys(logged).length
  return run.kind === "zero-signal" ? keys === 1 : keys === 2 && logged.inputDbv === run.inputDbv
}

const ZERO_SIGNAL_NULLS = ["pin10Rms", "pin4Rms", "pin4GainDb", "c3RelativeChange", "c3RuleGainDb"] as const

function assertRecordShape(file: string, run: ControlVoltageRun, r: StopRecord): void {
  const bands = r.bands.map((b) => b.band)
  if (bands.length !== GAIN_STAGE_BANDS.length || bands.some((b, i) => b !== GAIN_STAGE_BANDS[i])) {
    throw new Error(`${file}: stop ${r.stopSeconds} s carries bands [${bands.join(", ")}], not [${GAIN_STAGE_BANDS.join(", ")}]`)
  }
  for (const b of r.bands) {
    for (const v of [b.controlMean, b.controlMeanEarlier, b.controlMin, b.controlMax]) {
      if (!Number.isFinite(v)) throw new Error(`${file}: stop ${r.stopSeconds} s, band ${b.band}: a non-finite control value`)
    }
  }
  if (run.kind === "driven") return assertDrivenRecordFinite(run, r)
  const carried = [
    ...ZERO_SIGNAL_NULLS.filter((k) => r[k] !== null),
    ...r.bands.filter((b) => b.compressorInputRms !== null || b.compressorOutputRms !== null).map((b) => `band ${b.band} compressor`),
  ]
  if (carried.length > 0) throw new Error(`${file}: zero-signal stop ${r.stopSeconds} s carries ${carried.join(", ")}`)
}

// The records, refused unless they are the planned walk (decision 3).
export function plannedWalk(file: string, run: ControlVoltageRun, records: readonly StopRecord[]): readonly StopRecord[] {
  if (records.length === 0) throw new Error(`${file}: no stop recorded`)
  records.forEach((r, i) => {
    const want = CONTROL_VOLTAGE_STOPS[i]
    if (r.stopSeconds !== want) throw new Error(`${file}: stop ${r.stopSeconds} s recorded where the walk plans ${String(want)} s`)
    assertRecordShape(file, run, r)
    if (stopVerdict(run, r).settled && i !== records.length - 1) {
      throw new Error(`${file}: stop ${r.stopSeconds} s is settled but the walk continues past it`)
    }
  })
  const last = records[records.length - 1]
  if (last === undefined) throw new Error(`${file}: no stop recorded`)
  if (!stopVerdict(run, last).settled && records.length !== CONTROL_VOLTAGE_STOPS.length) {
    throw new Error(`${file}: the walk ends unsettled at ${last.stopSeconds} s; later stops are missing`)
  }
  return records
}

function loadRun(dir: string, run: ControlVoltageRun): { loaded: LoadedControlVoltageRun; commit: string; manifest: JobManifest } {
  const file = path.join(dir, path.basename(controlVoltageLogPath(run)))
  if (!existsSync(file)) throw new Error(`${file}: log missing for ${describeRun(run)}`)
  if (!existsSync(`${file}.done`)) throw new Error(`${file}: no .done marker; ${describeRun(run)} did not finish`)
  const log = readLog(file, controlVoltageSchema())
  if (!sameRun(log.job, run)) throw new Error(`${file}: the log is for ${JSON.stringify(log.job)}, not ${describeRun(run)}`)
  const records = plannedWalk(file, run, log.records)
  const { chosen, c3Stop, settled } = selectStops(run, records)
  return { loaded: { run, file, records, chosen, c3Stop, settled }, commit: log.launchCommit, manifest: log.manifest }
}

// The four runs in `dir`, at one launch commit and at the current measurement manifest.
export function loadControlVoltageRun(dir: string): ControlVoltageRunSet {
  const sources = planControlVoltageRuns().map((run) => loadRun(dir, run))
  const [first] = sources
  if (first === undefined) throw new Error(`loadControlVoltageRun: nothing loaded from ${dir}`)
  for (const s of sources) {
    if (s.commit !== first.commit) {
      throw new Error(`the control-voltage run in ${dir} has two launch commits: `
        + `${first.commit} (${first.loaded.file}) and ${s.commit} (${s.loaded.file})`)
    }
  }
  const current = measurementManifest()
  for (const s of sources) {
    const difference = manifestDifference(s.manifest, current)
    if (difference !== null) throw new Error(`${s.loaded.file}: manifest differs from the current measurement files, ${difference}`)
  }
  return { launchCommit: first.commit, runs: sources.map((s) => s.loaded) }
}
