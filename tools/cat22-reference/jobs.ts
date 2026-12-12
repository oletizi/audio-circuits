// The job plan of the reference curves' transient measurements, and the resumable job runner.
// One job is one (kind, variant, perturbation, frequency); its log holds one record per level
// (C3, C4, g4-refined) or one per C6 (sequence, step).
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs"
import * as path from "node:path"
import type { VariantId } from "../../circuits/cat22/reference/format.ts"
import { NOMINAL, PERTURBATIONS } from "../../circuits/cat22/reference/network.ts"
import type { Perturbation } from "../../circuits/cat22/reference/network.ts"
import { assertMeasurementMatchesCommit, levelKey, levelSchema, manifestDifference, measurementManifest, readLog } from "./job-log.ts"
import type { JobManifest, RecordSchema } from "./job-log.ts"
import { settledLevel } from "./settled.ts"
import type { SettledPoint } from "./settled.ts"
import { c6RecordKey, c6RecordSchema, c6Steps, measureStep } from "./timing.ts"
import type { C6Record, C6Step } from "./timing.ts"

export type JobKind = "c3" | "c4" | "c6" | "g4-refined"

export interface Job {
  readonly kind: JobKind
  readonly variant: VariantId
  readonly perturbation: string
  readonly frequencyHz: number
}

const OUT_DIR = path.resolve(import.meta.dir, "../../build/cat22-reference")

const C3_VARIANTS: readonly VariantId[] = ["stock", "studio-trick", "direct-path"]
const C3_FREQUENCIES_HZ: readonly number[] = [40, 80, 200, 1000, 3000, 5000, 9000, 15000]
const C4_FREQUENCIES_HZ: readonly number[] = Array.from({ length: 31 }, (_, k) => 20 * 10 ** (k / 10))
const C4_LEVELS_DBV: readonly number[] = [-50, -40, -30, -20, -10]
const C6_VARIANTS: readonly VariantId[] = ["stock", "studio-trick"]
const C6_FREQUENCIES_HZ: readonly number[] = [1000, 5000]
const G4_VARIANTS: readonly VariantId[] = ["stock", "direct-path"]
const G4_FREQUENCY_HZ = 1000

const C3_LEVELS_DBV: readonly number[] = [
  ...Array.from({ length: 70 }, (_, k) => -60 + k), // -60 .. +9 in 1 dB steps
  9.5,
]
const G4_LEVELS_DBV: readonly number[] = Array.from({ length: 21 }, (_, k) => -50 + 0.5 * k)

export function planJobs(): readonly Job[] {
  const jobs: Job[] = []
  for (const variant of C3_VARIANTS) {
    for (const frequencyHz of C3_FREQUENCIES_HZ) jobs.push({ kind: "c3", variant, perturbation: NOMINAL.id, frequencyHz })
  }
  for (const variant of C3_VARIANTS) {
    for (const frequencyHz of C4_FREQUENCIES_HZ) jobs.push({ kind: "c4", variant, perturbation: NOMINAL.id, frequencyHz })
  }
  for (const variant of C6_VARIANTS) {
    for (const frequencyHz of C6_FREQUENCIES_HZ) {
      for (const p of PERTURBATIONS) jobs.push({ kind: "c6", variant, perturbation: p.id, frequencyHz })
    }
  }
  for (const variant of G4_VARIANTS) {
    jobs.push({ kind: "g4-refined", variant, perturbation: NOMINAL.id, frequencyHz: G4_FREQUENCY_HZ })
  }
  return jobs
}

export function jobLevels(job: Job): readonly number[] {
  switch (job.kind) {
    case "c3": return C3_LEVELS_DBV
    case "c4": return C4_LEVELS_DBV
    case "g4-refined": return G4_LEVELS_DBV
    case "c6": throw new Error("jobLevels: C6 jobs have no level list; their records are defined by the timing measurement")
  }
}

export function logPath(job: Job): string {
  return path.join(OUT_DIR, `${job.kind}-${job.variant}-${job.perturbation}-${job.frequencyHz}.jsonl`)
}

export type MeasureFn = (variant: VariantId, perturbation: Perturbation, frequencyHz: number, rmsVolts: number) => Promise<SettledPoint>
export type StepMeasureFn = (variant: VariantId, perturbation: Perturbation, frequencyHz: number, step: C6Step) => Promise<C6Record>

export interface RunDeps {
  readonly measure: MeasureFn
  readonly measureStep: StepMeasureFn
  readonly path: string
  readonly manifest: () => JobManifest
  // Throws unless the measurement files equal those of the given launch commit.
  readonly assertSource: (launchCommit: string) => void
}

export function jobDeps(job: Job): RunDeps {
  return {
    measure: settledLevel, measureStep, path: logPath(job), manifest: measurementManifest,
    assertSource: assertMeasurementMatchesCommit,
  }
}

// The keys of the records a job's log holds when the job is done, in run order.
export function jobRecordKeys(job: Job): readonly string[] {
  return job.kind === "c6" ? c6Steps().map(c6RecordKey) : jobLevels(job).map(levelKey)
}

function perturbationOf(job: Job): Perturbation {
  const found = PERTURBATIONS.find((p) => p.id === job.perturbation)
  if (found === undefined) throw new Error(`unknown perturbation ${job.perturbation}`)
  return found
}

function sameJob(logged: Record<string, unknown>, job: Job): boolean {
  return logged.kind === job.kind && logged.variant === job.variant
    && logged.perturbation === job.perturbation && logged.frequencyHz === job.frequencyHz
}

// A job's records: how its log is read, and one measurement per planned key, in run order.
interface RecordPlan<R> {
  readonly schema: RecordSchema<R>
  readonly entries: readonly { readonly key: string; readonly measure: () => Promise<R> }[]
}

function levelPlan(job: Job, perturbation: Perturbation, measure: MeasureFn): RecordPlan<{ level: number; point: SettledPoint }> {
  const levels = jobLevels(job)
  return {
    schema: levelSchema(levels),
    entries: levels.map((level) => ({
      key: levelKey(level),
      measure: async () => ({ level, point: await measure(job.variant, perturbation, job.frequencyHz, 10 ** (level / 20)) }),
    })),
  }
}

function c6Plan(job: Job, perturbation: Perturbation, measure: StepMeasureFn): RecordPlan<C6Record> {
  return {
    schema: c6RecordSchema(job.frequencyHz),
    entries: c6Steps().map((step) => ({
      key: c6RecordKey(step),
      measure: () => measure(job.variant, perturbation, job.frequencyHz, step),
    })),
  }
}

async function runPlan<R>(job: Job, launchCommit: string, deps: RunDeps, plan: RecordPlan<R>): Promise<void> {
  const manifest = deps.manifest()
  const done = new Set<string>()
  let sourceCommit = launchCommit
  if (existsSync(deps.path)) {
    const log = readLog(deps.path, plan.schema)
    sourceCommit = log.launchCommit
    if (!sameJob(log.job, job)) throw new Error(`${deps.path}: job mismatch, the log is for ${JSON.stringify(log.job)}`)
    const difference = manifestDifference(log.manifest, manifest)
    if (difference !== null) throw new Error(`manifest mismatch in ${deps.path}: ${difference}`)
    for (const r of log.records) done.add(plan.schema.keyOf(r))
  } else {
    deps.assertSource(sourceCommit)
    mkdirSync(path.dirname(deps.path), { recursive: true })
    writeFileSync(deps.path, `${JSON.stringify({ launchCommit, manifest, job })}\n`)
  }
  for (const entry of plan.entries) {
    if (done.has(entry.key)) continue
    deps.assertSource(sourceCommit)
    const line = JSON.stringify(await entry.measure())
    // Checked as the reader will see it: a non-finite number is written as null, so the
    // round-tripped line is what the schema must accept.
    const written: unknown = JSON.parse(line)
    if (!plan.schema.is(written) || plan.schema.keyOf(written) !== entry.key) {
      throw new Error(`${deps.path}: the record for ${plan.schema.noun} ${entry.key} is one the log reader would refuse `
        + `(a non-finite or missing value, or the wrong key); not appended: ${line.slice(0, 500)}`)
    }
    appendFileSync(deps.path, `${line}\n`)
  }
  writeFileSync(`${deps.path}.done`, `${new Date().toISOString()}\n`)
}

export async function runJob(job: Job, launchCommit: string, deps: RunDeps): Promise<void> {
  const perturbation = perturbationOf(job)
  if (job.kind === "c6") return runPlan(job, launchCommit, deps, c6Plan(job, perturbation, deps.measureStep))
  return runPlan(job, launchCommit, deps, levelPlan(job, perturbation, deps.measure))
}
