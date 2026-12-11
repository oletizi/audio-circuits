#!/usr/bin/env bash
# The reference-curve measurement run (C3, C4, C6 and the refined G4 sweep), up to 8 jobs at
# a time. Resumable: a finished job (its .done marker exists) is skipped, an unfinished one
# resumes from its log. The launch commit is read once, here, and refuses a tree whose
# measurement files differ from HEAD. Launch detached:
#   nohup bash tools/cat22-reference/run-all.sh > build/cat22-reference/run.log 2>&1 &
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=build/cat22-reference
mkdir -p "$OUT"
LAUNCH_COMMIT=$(bun -e 'import { launchCommit } from "./tools/cat22-reference/job-log.ts"; console.log(launchCommit())')
JOBS=$OUT/jobs.txt
bun tools/cat22-reference/plan-jobs.ts > "$JOBS"

run_job() {
  set -euo pipefail
  bun tools/cat22-reference/run-job.ts $1 --launch-commit "$LAUNCH_COMMIT" > /dev/null
  echo "finished: $1"
}
export -f run_job
export LAUNCH_COMMIT

echo "started $(date -u +%FT%TZ), launch commit $LAUNCH_COMMIT, $(wc -l < "$JOBS") jobs"
xargs -P 8 -L 1 bash -c 'run_job "$*" || echo "FAILED: $*"' _ < "$JOBS"
echo "all done $(date -u +%FT%TZ)"
