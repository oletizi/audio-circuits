#!/bin/sh
# Print the h7-seed-stack-controls project's fp-lib-table: the stack's project footprint library, `h7_seed_stack`
# (circuits/h7-seed-stack/footprints.pretty, the panel parts KiCad ships no footprint for: the PJ-011A, ACJS-MV-5,
# ACJS-MV35-3, PTV09A-6 and MB2011; CR-STACK-PANEL-PARTS, `circuits/h7-seed-stack/footprint-library.ts`), named IN PLACE in
# the repository by a path relative to the drafted directory. Copied from the bench's
# (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/fp-lib-table.sh`) with the library changed. The pages' Footprint
# fields (`write-footprints.ts`) resolve through it: this is the one stack board whose parts use that library. The
# shared `drafted/h7-seed-stack/tools/board-repair.sh` runs this when the board has it: the author run writes the
# committed table with it; the replay writes it again and requires the two byte-identical.
#
# usage: sh fp-lib-table.sh > fp-lib-table
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/../.." && pwd)"
rel="../../../circuits/h7-seed-stack/footprints.pretty"
[ -d "$drafted/$rel" ] || { echo "fp-lib-table.sh: $rel does not exist from $drafted" >&2; exit 1; }
tab="$(printf '\t')"
printf '(fp_lib_table\n%s(version 7)\n' "$tab"
printf '%s(lib (name "h7_seed_stack")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project footprint library, %s"))\n' \
  "$tab" "$rel" "${rel#../../../}"
printf ')\n'
