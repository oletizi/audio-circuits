// One job of the reference-curve measurement; run-all.sh launches these in parallel.
//   bun tools/cat22-reference/run-job.ts --kind c3 --variant stock --perturbation nominal \
//     --hz 1000 --launch-commit <sha>
import type { VariantId } from "../../circuits/cat22/reference/format.ts"
import { VARIANT_IDS } from "../../circuits/cat22/reference/format.ts"
import { jobDeps, runJob } from "./jobs.ts"
import type { Job, JobKind } from "./jobs.ts"

const KINDS: readonly JobKind[] = ["c3", "c4", "c6", "g4-refined"]

function flag(args: readonly string[], name: string): string {
  const i = args.indexOf(`--${name}`)
  const value = i < 0 ? undefined : args[i + 1]
  if (value === undefined) throw new Error(`run-job: missing --${name}`)
  return value
}

function parseKind(value: string): JobKind {
  const kind = KINDS.find((k) => k === value)
  if (kind === undefined) throw new Error(`run-job: unknown --kind ${value}`)
  return kind
}

function parseVariant(value: string): VariantId {
  const variant = VARIANT_IDS.find((v) => v === value)
  if (variant === undefined) throw new Error(`run-job: unknown --variant ${value}`)
  return variant
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const hz = Number(flag(args, "hz"))
  if (!Number.isFinite(hz)) throw new Error(`run-job: --hz is not a number`)
  const job: Job = {
    kind: parseKind(flag(args, "kind")), variant: parseVariant(flag(args, "variant")),
    perturbation: flag(args, "perturbation"), frequencyHz: hz,
  }
  await runJob(job, flag(args, "launch-commit"), jobDeps(job))
}
