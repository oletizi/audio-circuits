// Prints the unfinished gain-stage jobs, one per line, as run-gain-stage-job.ts arguments (read
// by run-gain-stage-all.sh). The control voltages are the range files' points,
// build/cat22-reference/gain-stage/range-band<n>.json (find-gain-stage-range.ts).
//   bun tools/cat22-reference/plan-gain-stage-jobs.ts --launch-commit <sha> [--count]
// Refuses (throws) when a range file is missing or malformed, when a range file was written at
// another commit than --launch-commit, or when an existing log carries another launch commit:
// the fixture is built from one launch commit only.
import { existsSync } from "node:fs"
import { assertNoStaleLogs, GAIN_STAGE_OUT_DIR, gainStageLogPath, launchRanges, planGainStageJobs } from "./gain-stage-jobs.ts"

if (import.meta.main) {
  const args = process.argv.slice(2)
  const i = args.indexOf("--launch-commit")
  const launchCommit = i < 0 ? undefined : args[i + 1]
  if (launchCommit === undefined) throw new Error("plan-gain-stage-jobs: missing --launch-commit")
  const jobs = planGainStageJobs(launchRanges(GAIN_STAGE_OUT_DIR, launchCommit))
  assertNoStaleLogs(GAIN_STAGE_OUT_DIR, launchCommit)
  if (args.includes("--count")) {
    console.log(`${jobs.length} jobs`)
  } else {
    for (const job of jobs) {
      if (existsSync(`${gainStageLogPath(job)}.done`)) continue
      console.log(`--band ${job.band} --hz ${job.frequencyHz} --control-volts ${job.controlVolts}`)
    }
  }
}
