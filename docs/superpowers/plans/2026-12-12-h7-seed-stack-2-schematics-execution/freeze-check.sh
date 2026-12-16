#!/usr/bin/env bash
# PLAN 2'S FREEZE, RESTATED (h7 Seed stack plan 2, Task 9; docs/h7-seed-stack/decisions.md "Plan 2's freeze, restated").
#
# The plan's guard was `git diff --quiet 1d87b315 HEAD -- <the four frozen paths>`. Two changes since then touch those
# paths: the relay rename, by the owner's exception (G351), and the test split (G352), which moved test files from
# tests/ to integration/ and so rewrote comments citing them. This check puts both back on each side of every modified
# text file and fails if any file outside ALLOWED still differs, or if a file was added or removed outside ALLOWED.
# ALLOWED is the relay change's own files: library wiring, records, renders, the fab package and the replay scripts,
# each of which carries the rename in a form the substitutions below cannot put back (new hashes, new prose, re-renders).
#
#     bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
BASE=1d87b315
PATHS=(circuits/h7-seed-bench drafted/h7-seed-bench circuits/h7-seed-prototype drafted/h7-seed-prototype)
ALLOWED=(
  circuits/h7-seed-bench/footprint-library.ts
  circuits/h7-seed-bench/parts.ts
  circuits/h7-seed-prototype/footprint-library.ts
  circuits/h7-seed-prototype/parts.ts
  drafted/h7-seed-bench/h7-seed-bench/LAYOUT-APPROVAL.md
  drafted/h7-seed-bench/h7-seed-bench/RECORD.md
  drafted/h7-seed-bench/h7-seed-bench/bypass.svg
  drafted/h7-seed-bench/h7-seed-bench/fab/MANIFEST.txt
  drafted/h7-seed-bench/h7-seed-bench/fab/h7-seed-bench-fab.zip
  drafted/h7-seed-bench/h7-seed-bench/fp-lib-table
  drafted/h7-seed-bench/h7-seed-bench/renders/bypass.png
  drafted/h7-seed-bench/h7-seed-bench/repair/replay.sh
  drafted/h7-seed-bench/h7-seed-bench/repair/tools/fp-lib-table.sh
  drafted/h7-seed-prototype/h7-seed-prototype/RECORD.md
  drafted/h7-seed-prototype/h7-seed-prototype/bypass.svg
  drafted/h7-seed-prototype/h7-seed-prototype/fp-lib-table
  drafted/h7-seed-prototype/h7-seed-prototype/renders/bypass.png
  drafted/h7-seed-prototype/h7-seed-prototype/repair/REPLAY.md
  drafted/h7-seed-prototype/h7-seed-prototype/repair/relay-names/rename.py
  drafted/h7-seed-prototype/h7-seed-prototype/repair/relay-names/replay.sh
)
allowed() { local f; for f in "${ALLOWED[@]}"; do [ "$f" = "$1" ] && return 0; done; return 1; }
norm() {
  sed -E -e 's#h7_platform:Relay_DPDT_Omron_G6K-2P-Y#Relay_THT:Relay_DPDT_Omron_G6K-2P-Y#g' \
         -e 's#h7-platform:G6K-2#Relay:G6K-2#g' \
         -e 's#integration/(circuits|pcb|krt|stripboard|draught|kicad)/#tests/\1/#g'
}
bad=0
while IFS=$'\t' read -r status f; do
  allowed "$f" && continue
  if [ "$status" != M ]; then echo "freeze broken: $f ($status) is not one of the relay change's files"; bad=1; continue; fi
  if ! diff -q <(git show "$BASE:$f" | norm) <(git show "HEAD:$f" | norm) >/dev/null; then
    echo "freeze broken: $f differs from $BASE beyond the relay's names and the moved tests' citations"; bad=1
  fi
done < <(git diff --name-status --no-renames "$BASE" HEAD -- "${PATHS[@]}")
[ "$bad" -eq 0 ] && echo "plan 2's freeze holds: every difference under the frozen paths since $BASE is the relay rename (G351) or a moved test's citation (G352)"
exit "$bad"
