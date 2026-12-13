// Prints the unfinished control-voltage runs, one per line, as run-control-voltage-job.ts arguments
// (read by run-control-voltage-all.sh).
//   bun tools/cat22-reference/plan-control-voltage-jobs.ts --launch-commit <sha> [--count]
// Refuses (throws) when an existing log carries another launch commit than --launch-commit.
import { existsSync } from "node:fs"
import {
  assertNoStaleLogs, CONTROL_VOLTAGE_OUT_DIR, controlVoltageLogPath, planControlVoltageRuns,
} from "./control-voltage-jobs.ts"

if (import.meta.main) {
  const args = process.argv.slice(2)
  const i = args.indexOf("--launch-commit")
  const launchCommit = i < 0 ? undefined : args[i + 1]
  if (launchCommit === undefined) throw new Error("plan-control-voltage-jobs: missing --launch-commit")
  const runs = planControlVoltageRuns()
  assertNoStaleLogs(CONTROL_VOLTAGE_OUT_DIR, launchCommit)
  if (args.includes("--count")) {
    console.log(`${runs.length} runs`)
  } else {
    for (const run of runs) {
      if (existsSync(`${controlVoltageLogPath(run)}.done`)) continue
      console.log(run.kind === "zero-signal" ? "--kind zero-signal" : `--kind driven --input-dbv ${run.inputDbv}`)
    }
  }
}
