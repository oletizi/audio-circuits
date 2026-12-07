#!/bin/sh
# Print the h7-seed-bench project's sym-lib-table (design change C4): the board's two project symbol
# libraries (circuits/h7-seed-bench/board.ts PROJECT_SYMBOL_LIBRARIES), each named IN PLACE in the
# repository by a path relative to the drafted directory, in the order the board exports them.
# build_root.sh writes the committed table with it; replay.sh writes it again and requires the two
# byte-identical. Refuses when a named library does not exist from the drafted directory.
#
# usage: sh sym-lib-table.sh > sym-lib-table
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/../.." && pwd)"
tab="$(printf '\t')"
printf '(sym_lib_table\n%s(version 7)\n' "$tab"
for pair in "h7-platform:../../../circuits/h7-platform/h7-platform.kicad_sym" \
            "h7_seed_bench:../../../circuits/h7-seed-bench/h7_seed_bench.kicad_sym"; do
  name="${pair%%:*}"
  rel="${pair#*:}"
  [ -f "$drafted/$rel" ] || { echo "sym-lib-table.sh: $rel does not exist from $drafted" >&2; exit 1; }
  printf '%s(lib (name "%s")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project library, %s"))\n' \
    "$tab" "$name" "$rel" "${rel#../../../}"
done
printf ')\n'
