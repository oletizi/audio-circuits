#!/bin/sh
# Print the h7-seed-bench project's fp-lib-table: the bench's project footprint library, `h7_seed_bench`
# (circuits/h7-seed-bench/footprints.pretty, the junctions' footprints; CR-BENCH-JUNCTION-FOOTPRINTS), named
# IN PLACE in the repository by a path relative to the drafted directory, as the sym-lib-table names the
# symbol libraries. The pages' Footprint fields (write-footprints.ts) resolve through it. build_root.sh writes
# the committed table with it; replay.sh writes it again and requires the two byte-identical.
#
# usage: sh fp-lib-table.sh > fp-lib-table
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/../.." && pwd)"
rel="../../../circuits/h7-seed-bench/footprints.pretty"
[ -d "$drafted/$rel" ] || { echo "fp-lib-table.sh: $rel does not exist from $drafted" >&2; exit 1; }
tab="$(printf '\t')"
printf '(fp_lib_table\n%s(version 7)\n' "$tab"
printf '%s(lib (name "h7_seed_bench")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project footprint library, %s"))\n' \
  "$tab" "$rel" "${rel#../../../}"
printf ')\n'
