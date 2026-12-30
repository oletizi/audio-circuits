#!/bin/sh
# Print the h7-seed-stack-bypass project's sym-lib-table: the h7-platform project symbol library
# (circuits/h7-platform/h7-platform.kicad_sym), which holds the bypass relay's symbol, KiCad 10.0.5's G6K-2 (G351;
# circuits/h7-seed-stack/drawing/bypass.ts PROJECT_SYMBOL_LIBRARIES), named IN PLACE in the repository by a path relative
# to the drafted directory. Copied from the bench's (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/sym-lib-table.sh`)
# with the bench's own library left out. The shared `drafted/h7-seed-stack/tools/board-repair.sh` runs this: the author
# run writes the committed table with it; the replay writes it again and requires the two byte-identical.
#
# usage: sh sym-lib-table.sh > sym-lib-table
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/../.." && pwd)"
rel="../../../circuits/h7-platform/h7-platform.kicad_sym"
[ -f "$drafted/$rel" ] || { echo "sym-lib-table.sh: $rel does not exist from $drafted" >&2; exit 1; }
tab="$(printf '\t')"
printf '(sym_lib_table\n%s(version 7)\n' "$tab"
printf '%s(lib (name "h7-platform")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project library, %s"))\n' \
  "$tab" "$rel" "${rel#../../../}"
printf ')\n'
