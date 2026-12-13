// Prints the unfinished detector-stages runs, one per line, as run-detector-stages-job.ts arguments
// (read by run-detector-stages-all.sh).
//   bun tools/cat22-reference/plan-detector-stages-jobs.ts --launch-commit <sha> [--count]
// Refuses (throws) when an existing log carries another launch commit than --launch-commit.
import { existsSync } from "node:fs"
import {
  assertNoStaleDetectorStagesLogs, DETECTOR_STAGES_OUT_DIR, detectorStagesLogPath, planDetectorStagesRuns,
} from "./detector-stages-jobs.ts"

if (import.meta.main) {
  const args = process.argv.slice(2)
  const i = args.indexOf("--launch-commit")
  const launchCommit = i < 0 ? undefined : args[i + 1]
  if (launchCommit === undefined) throw new Error("plan-detector-stages-jobs: missing --launch-commit")
  const runs = planDetectorStagesRuns()
  assertNoStaleDetectorStagesLogs(DETECTOR_STAGES_OUT_DIR, launchCommit)
  if (args.includes("--count")) {
    console.log(`${runs.length} runs`)
  } else {
    for (const run of runs) {
      if (existsSync(`${detectorStagesLogPath(run)}.done`)) continue
      console.log(run.kind === "zero-signal" ? "--kind zero-signal" : `--kind driven --input-dbv ${run.inputDbv}`)
    }
  }
}
