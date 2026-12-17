#!/bin/sh
# Print an h7 Seed stack board project's fp-lib-table, naming each project footprint library given IN PLACE in the
# repository by a path relative to the board's drafted directory (one level below this tools directory). The format is
# the bench's (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/fp-lib-table.sh`). Each board's
# `repair/tools/fp-lib-table.sh` calls this with its own libraries; `board-repair.sh` runs that script, the author run
# writing the committed table and the replay requiring the two byte-identical.
#
# The libraries this knows:
#   h7_platform    circuits/h7-platform/footprints.pretty    the bypass relay (G351)
#   h7_seed_stack  circuits/h7-seed-stack/footprints.pretty  the laid-down disc io C87 stands on (G357)
#   h7_seed_bench  circuits/h7-seed-bench/footprints.pretty  MountingHole_3.2mm_M3, the standoff holes every module board
#                                                            carries as board-only footprints (plan 4 Task 4,
#                                                            circuits/h7-seed-stack/layout/anchors.ts)
#
# usage: sh fp-lib-table.sh <nickname>... > fp-lib-table
set -eu
[ "$#" -gt 0 ] || { echo "fp-lib-table.sh: name at least one library" >&2; exit 1; }
here="$(cd "$(dirname "$0")" && pwd)"
tab="$(printf '\t')"
printf '(fp_lib_table\n%s(version 7)\n' "$tab"
for name in "$@"; do
  case "$name" in
    h7_platform) rel="../../../circuits/h7-platform/footprints.pretty" ;;
    h7_seed_stack) rel="../../../circuits/h7-seed-stack/footprints.pretty" ;;
    h7_seed_bench) rel="../../../circuits/h7-seed-bench/footprints.pretty" ;;
    *) echo "fp-lib-table.sh: no library \"$name\" is known here; add it to the list above with its reason" >&2; exit 1 ;;
  esac
  # this directory sits at a board directory's depth, so the board's relative path resolves from here too
  [ -d "$here/$rel" ] || { echo "fp-lib-table.sh: $rel does not exist" >&2; exit 1; }
  printf '%s(lib (name "%s")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project footprint library, %s"))\n' \
    "$tab" "$name" "$rel" "${rel#../../../}"
done
printf ')\n'
