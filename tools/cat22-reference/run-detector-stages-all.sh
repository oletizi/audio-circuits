#!/usr/bin/env bash
# The detector-stages runs (the control-voltage runs again, each stop saving every band's detector
# stages and replay traces: the zero-signal run and the driven runs at -45, -40 and -30 dBV), four
# at a time. Resumable: a finished run (its .done marker exists) is skipped, an unfinished one
# resumes from its log. The launch commit is read once, here, and refuses a tree whose measurement
# files differ from HEAD (each run re-checks against it before every write).
# Each log line is one stop's record, traces included (around 1 MB a line).
# Launch detached (the directory must exist before the redirection opens its log):
#   mkdir -p build/cat22-reference/detector-stages
#   nohup bash tools/cat22-reference/run-detector-stages-all.sh > build/cat22-reference/detector-stages/run.log 2>&1 &
# Recovery: a killed process can leave a partial final line in a run log; the next run then
# throws "the final line is unterminated" naming the log. Truncate that file to its last
# complete line (drop the text after the final newline) and relaunch; nothing else is lost.
# A finished log is never repaired.
# Another code state: the plan step refuses a launch while any existing log carries another
# launch commit (the script stops there). A log whose manifest differs from the current
# measurement files is refused inside each run, which shows as a FAILED line (the batch still
# prints "all done"). In either case, move the old batch's four logs and their .done markers
# aside, then launch a fresh four-run batch at HEAD.
# RUN_JOB_COMMAND replaces the per-run command (used to check the finished/FAILED lines).
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=build/cat22-reference/detector-stages
mkdir -p "$OUT"
LAUNCH_COMMIT=$(bun -e 'import { launchCommit } from "./tools/cat22-reference/job-log.ts"; console.log(launchCommit())')
JOBS=$OUT/jobs.txt
# The plan refuses existing logs of another launch commit (set -e stops here).
bun tools/cat22-reference/plan-detector-stages-jobs.ts --launch-commit "$LAUNCH_COMMIT" > "$JOBS"
RUN_JOB_COMMAND=${RUN_JOB_COMMAND:-"bun tools/cat22-reference/run-detector-stages-job.ts"}

run_job() {
  # The status of the job command decides the line; never rely on set -e here, which bash
  # ignores inside a function called on the left of ||.
  if ! $RUN_JOB_COMMAND $1 --launch-commit "$LAUNCH_COMMIT" > /dev/null; then
    echo "FAILED: $1"
    return 1
  fi
  echo "finished: $1"
}
export -f run_job
export LAUNCH_COMMIT RUN_JOB_COMMAND

echo "started $(date -u +%FT%TZ), launch commit $LAUNCH_COMMIT, $(wc -l < "$JOBS") runs"
xargs -P 4 -L 1 bash -c 'run_job "$*" || true' _ < "$JOBS"
echo "all done $(date -u +%FT%TZ)"
