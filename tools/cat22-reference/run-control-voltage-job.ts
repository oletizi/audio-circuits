// One run of the control-voltage investigation; run-control-voltage-all.sh launches these in parallel.
//   bun tools/cat22-reference/run-control-voltage-job.ts --kind zero-signal --launch-commit <sha>
//   bun tools/cat22-reference/run-control-voltage-job.ts --kind driven --input-dbv -40 --launch-commit <sha>
import { CV_DRIVEN_LEVELS_DBV } from "./control-voltage-measure.ts"
import type { ControlVoltageRun } from "./control-voltage-measure.ts"
import { controlVoltageJobDeps, runControlVoltageJob } from "./control-voltage-jobs.ts"

function flag(args: readonly string[], name: string): string {
  const i = args.indexOf(`--${name}`)
  const value = i < 0 ? undefined : args[i + 1]
  if (value === undefined) throw new Error(`run-control-voltage-job: missing --${name}`)
  return value
}

function parseRun(args: readonly string[]): ControlVoltageRun {
  const kind = flag(args, "kind")
  if (kind === "zero-signal") return { kind }
  if (kind !== "driven") throw new Error(`run-control-voltage-job: --kind must be zero-signal or driven, got ${kind}`)
  const text = flag(args, "input-dbv")
  const inputDbv = CV_DRIVEN_LEVELS_DBV.find((l) => String(l) === text)
  if (inputDbv === undefined) throw new Error(`run-control-voltage-job: --input-dbv must be one of ${CV_DRIVEN_LEVELS_DBV.join(", ")}, got ${text}`)
  return { kind, inputDbv }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const run = parseRun(args)
  await runControlVoltageJob(run, flag(args, "launch-commit"), controlVoltageJobDeps(run))
}
