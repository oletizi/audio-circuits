#!/usr/bin/env bash
# The band 2 evidence run (docs/cat22/band2-evidence.md): the map, then the 60 refinement
# searches, up to 8 processes at a time. Resumable: a finished refinement (its .done.json
# exists) is skipped, and an unfinished one resumes from its log. Launch detached:
#   nohup bash tools/cat22-fit/evidence-run.sh > build/cat22-fit/evidence/run.log 2>&1 &
set -euo pipefail
cd "$(dirname "$0")/../.."
FIT=build/cat22-fit
OUT=$FIT/evidence
mkdir -p "$OUT"
JOBS=$OUT/jobs.txt
: > "$JOBS"
echo "map" >> "$JOBS"
for idss in 1 1.5 2 2.5 3; do
  for band in 1 2 3 4; do
    for start in S1 S2 S3; do
      log=$OUT/refine-band$band-idss$idss-$start.jsonl
      if [ ! -f "$log.done.json" ]; then echo "refine $band $idss $start" >> "$JOBS"; fi
    done
  done
done

run_job() {
  set -euo pipefail
  local kind=$1
  if [ "$kind" = "map" ]; then
    bun tools/cat22-fit/evidence.ts --kind map --log "$OUT/map-band2.jsonl" > "$OUT/map-band2.out" 2>&1
  else
    local band=$2 idss=$3 start=$4
    local log=$OUT/refine-band$band-idss$idss-$start.jsonl
    bun tools/cat22-fit/evidence.ts --kind refine --band "$band" --idss-ma "$idss" --start "$start" \
      --stage-b "$FIT/stage-b-band$band.jsonl" --log "$log" > "$log.out" 2>&1
  fi
  echo "finished: $*"
}
export -f run_job
export OUT FIT

echo "started $(date -u +%FT%TZ), $(wc -l < "$JOBS") jobs"
xargs -P 8 -L 1 bash -c 'run_job "$@" || echo "FAILED: $*"' _ < "$JOBS"
echo "all done $(date -u +%FT%TZ)"
