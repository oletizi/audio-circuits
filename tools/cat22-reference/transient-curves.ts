// The transient reference curves C3 (static gain and boost against level) and C4 (frequency
// response at several levels), built from the finished job logs. The core is pure with respect
// to the repository: it takes the logs' directory, the current manifest and a provenance
// factory. Simulated; validation class Reconstruction agreement.
import { existsSync } from "node:fs"
import * as path from "node:path"
import type { Analysis, Cell, Fixture, FixtureSeries, Provenance, Tolerance, VariantId } from "../../circuits/cat22/reference/format.ts"
import { VARIANTS } from "../../circuits/cat22/reference/network.ts"
import { manifestDifference, readJobLog } from "./job-log.ts"
import type { JobLog, JobManifest, JobRecord } from "./job-log.ts"
import { jobLevels, logPath, planJobs } from "./jobs.ts"
import type { Job } from "./jobs.ts"

export type ProvenanceFactory = (
  analysis: Analysis, stimulus: string, settling: string | null, measurementCommit: string,
) => Provenance

export type TransientCurve = "C3" | "C4"

const dB = (v: number): number => 20 * Math.log10(v)

const SETTLING = "Settled-level transient: 20-cycle windows; a point is settled when the AC RMS of the window "
  + "ending at the stop and of the window 20 cycles earlier agree within 0.2%. The stop is 0.5 s, doubled "
  + "to 1, 2 and 4 s until settled; only the stops that hold at least 40 cycles are tried, so a low "
  + "frequency starts at a later stop (40 Hz at 1 s, 20 Hz at 2 s). A point still unsettled at 4 s is "
  + "recorded with settled false and its relative change, never dropped. 64 points per cycle."

const C3_STIMULUS = "Sine at pin 10 (ideal source, 0 ohm, 0 V offset), -60 to +9.5 dBV RMS (1 dB steps, plus 9.5), "
  + "at 40, 80, 200, 1000, 3000, 5000, 9000 and 15000 Hz; pin 4 read at 1e12 ohm"
const C4_STIMULUS = "Sine at pin 10 (ideal source, 0 ohm, 0 V offset) at -50, -40, -30, -20 and -10 dBV RMS, at the 31 "
  + "points 20 x 10^(k/10) Hz, k = 0..30; pin 4 read at 1e12 ohm"

const STATIC_GAIN: Tolerance = {
  quantity: "Static gain and boost against level", plusMinus: 0.5, unit: "dB",
  appliesTo: "every level and frequency of C3; stock, studio trick, and the direct-path variant",
  status: "approved", note: "Reconstruction agreement; not fidelity to hardware.",
}

const FREQUENCY_RESPONSE: Tolerance = {
  quantity: "Frequency response at level, pin 4 / pin 10 magnitude", plusMinus: 0.5, unit: "dB",
  appliesTo: "all grid points, 20 Hz to the 20 kHz grid point inclusive; stock and studio trick", status: "approved",
  note: "Reconstruction agreement; not fidelity to hardware.",
}

export interface LoadedJob {
  readonly job: Job
  readonly log: JobLog
  readonly byLevel: ReadonlyMap<number, JobRecord>
}

function describeJob(job: Job): string {
  return `${job.kind} ${job.variant} ${job.perturbation} ${job.frequencyHz} Hz`
}

function sameJob(logged: Record<string, unknown>, job: Job): boolean {
  return logged.kind === job.kind && logged.variant === job.variant
    && logged.perturbation === job.perturbation && logged.frequencyHz === job.frequencyHz
}

function loadJob(dir: string, job: Job, manifest: JobManifest): LoadedJob {
  const file = path.join(dir, path.basename(logPath(job)))
  if (!existsSync(file)) throw new Error(`${file}: log missing for job ${describeJob(job)}`)
  const levels = jobLevels(job)
  const log = readJobLog(file, levels)
  if (!sameJob(log.job, job)) throw new Error(`${file}: the log is for ${JSON.stringify(log.job)}, not ${describeJob(job)}`)
  const difference = manifestDifference(log.manifest, manifest)
  if (difference !== null) throw new Error(`${file}: manifest mismatch, ${difference}`)
  const byLevel = new Map(log.records.map((r) => [r.level, r]))
  for (const level of levels) {
    if (!byLevel.has(level)) throw new Error(`${file}: job ${describeJob(job)} is missing level ${level} dBV`)
  }
  return { job, log, byLevel }
}

function sharedCommit(loaded: readonly LoadedJob[], dir: string): string {
  const first = loaded[0]
  if (first === undefined) throw new Error(`${dir}: no jobs to load`)
  for (const l of loaded) {
    if (l.log.launchCommit !== first.log.launchCommit) {
      throw new Error(`logs differ in launch commit: ${first.log.launchCommit} (${describeJob(first.job)}) `
        + `and ${l.log.launchCommit} (${describeJob(l.job)})`)
    }
  }
  return first.log.launchCommit
}

function record(l: LoadedJob, level: number): JobRecord {
  const r = l.byLevel.get(level)
  if (r === undefined) throw new Error(`${describeJob(l.job)}: no record at ${level} dBV`)
  return r
}

function flags(variant: VariantId): Pick<FixtureSeries, "variant" | "internalCorrectnessOnly"> {
  return { variant, internalCorrectnessOnly: VARIANTS[variant].internalCorrectnessOnly }
}

const C3_COLUMNS = ["inputDbv", "inputRms", "outputRms", "gainDb", "settled", "relativeChange",
  "boostDb", "directSettled", "boostValid"]

function c3Series(l: LoadedJob, direct: LoadedJob): FixtureSeries {
  const isDirect = l.job.variant === "direct-path"
  const rows = jobLevels(l.job).map((level): Cell[] => {
    const p = record(l, level).point
    const base: Cell[] = [level, p.inputRms, p.outputRms, dB(p.outputRms / p.inputRms), p.settled, p.relativeChange]
    if (isDirect) return [...base, null, null, null]
    const d = record(direct, level).point
    return [...base, dB(p.outputRms / d.outputRms), d.settled, p.settled && d.settled]
  })
  return {
    ...flags(l.job.variant), coordinates: { frequencyHz: l.job.frequencyHz },
    label: `${VARIANTS[l.job.variant].label}, ${l.job.frequencyHz} Hz`, columns: C3_COLUMNS, rows,
  }
}

function buildC3(loaded: readonly LoadedJob[]): readonly FixtureSeries[] {
  return loaded.map((l) => {
    const direct = loaded.find((d) => d.job.variant === "direct-path" && d.job.frequencyHz === l.job.frequencyHz)
    if (direct === undefined) throw new Error(`C3: no direct-path log at ${l.job.frequencyHz} Hz`)
    return c3Series(l, direct)
  })
}

function buildC4(loaded: readonly LoadedJob[]): readonly FixtureSeries[] {
  const variants = [...new Set(loaded.map((l) => l.job.variant))]
  const out: FixtureSeries[] = []
  for (const variant of variants) {
    const mine = loaded.filter((l) => l.job.variant === variant).sort((a, b) => a.job.frequencyHz - b.job.frequencyHz)
    const first = mine[0]
    if (first === undefined) throw new Error(`C4: no logs for ${variant}`)
    for (const level of jobLevels(first.job)) {
      out.push({
        ...flags(variant), coordinates: { inputDbv: level },
        label: `${VARIANTS[variant].label}, ${level} dBV`,
        columns: ["hz", "gainDb", "settled", "relativeChange"],
        rows: mine.map((l): Cell[] => {
          const p = record(l, level).point
          return [l.job.frequencyHz, dB(p.outputRms / p.inputRms), p.settled, p.relativeChange]
        }),
      })
    }
  }
  return out
}

const C3_NOTES = [
  "Simulated. Settled-level transient at each level; relativeChange is the change of the output AC RMS "
  + "between the two windows, and settled is true where it is below 0.2%.",
  "A boost is a valid reference only where boostValid is true (the variant's point and the direct-path "
  + "point at the same frequency and level both settled). boostDb keeps its computed value on invalid "
  + "rows as a diagnostic; the direct-path series carries null boostDb, directSettled and boostValid.",
  "Direct path and the unsettled points are written, not dropped. The direct path is a non-reference "
  + "combination, for internal correctness only.",
]

const C4_NOTES = [
  "Simulated. gainDb is 20 log10 (pin 4 AC RMS / pin 10 AC RMS) from the settled-level transient at "
  + "each frequency; unsettled points are written with settled false and their relative change.",
  "The direct path is a non-reference combination, for internal correctness only.",
]

function reject(curve: string): never {
  throw new Error(`buildTransientFixture: ${curve} is not a transient curve; expected C3 or C4`)
}

export function buildTransientFixture(
  curve: TransientCurve, dir: string, manifest: JobManifest, makeProvenance: ProvenanceFactory,
): Fixture {
  if (curve !== "C3" && curve !== "C4") return reject(String(curve))
  const kind = curve === "C3" ? "c3" : "c4"
  const loaded = planJobs().filter((j) => j.kind === kind).map((j) => loadJob(dir, j, manifest))
  const commit = sharedCommit(loaded, dir)
  if (curve === "C3") {
    return {
      format: "cat22-reference-curve", curve,
      quantity: "Static gain (pin 4 AC RMS against pin 10 RMS, dB) and boost (20 log10 of the variant over the direct path) against level",
      provenance: makeProvenance("transient, settled", C3_STIMULUS, SETTLING, commit),
      tolerances: [STATIC_GAIN], series: buildC3(loaded), notes: C3_NOTES,
    }
  }
  return {
    format: "cat22-reference-curve", curve,
    quantity: "Frequency response at level: pin 4 / pin 10 (dB), against frequency",
    provenance: makeProvenance("transient, settled", C4_STIMULUS, SETTLING, commit),
    tolerances: [FREQUENCY_RESPONSE], series: buildC4(loaded), notes: C4_NOTES,
  }
}
