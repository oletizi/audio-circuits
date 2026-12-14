// One job of the gain-stage sweep; run-gain-stage-all.sh launches these in parallel.
//   bun tools/cat22-reference/run-gain-stage-job.ts --band 1 --hz 1000 \
//     --control-volts 2.980982811073033 --launch-commit <sha>
// --control-volts is the range file's value as printed by plan-gain-stage-jobs.ts (it round-trips).
import { GAIN_STAGE_BANDS } from "./gain-stage-deck.ts"
import { gainStageJobDeps, runGainStageJob } from "./gain-stage-jobs.ts"
import type { GainStageJob } from "./gain-stage-jobs.ts"

function flag(args: readonly string[], name: string): string {
  const i = args.indexOf(`--${name}`)
  const value = i < 0 ? undefined : args[i + 1]
  if (value === undefined) throw new Error(`run-gain-stage-job: missing --${name}`)
  return value
}

function number(args: readonly string[], name: string): number {
  const text = flag(args, name)
  const value = Number(text)
  if (text.trim() === "" || !Number.isFinite(value)) throw new Error(`run-gain-stage-job: --${name} ${text} is not a number`)
  return value
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const bandText = flag(args, "band")
  const band = GAIN_STAGE_BANDS.find((b) => String(b) === bandText)
  if (band === undefined) throw new Error(`run-gain-stage-job: --band must be one of ${GAIN_STAGE_BANDS.join(", ")}, got ${bandText}`)
  const job: GainStageJob = { band, frequencyHz: number(args, "hz"), controlVolts: number(args, "control-volts") }
  await runGainStageJob(job, flag(args, "launch-commit"), gainStageJobDeps(job))
}
