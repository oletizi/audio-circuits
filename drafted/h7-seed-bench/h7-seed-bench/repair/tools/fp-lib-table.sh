#!/bin/sh
# Print the h7-seed-bench project's fp-lib-table: the bench's project footprint library, `h7_seed_bench`
# (circuits/h7-seed-bench/footprints.pretty, the junctions' footprints; CR-BENCH-JUNCTION-FOOTPRINTS), and the
# h7_platform footprint library (circuits/h7-platform/footprints.pretty, the bypass relay's footprint, KiCad 10.0.5's
# Relay_DPDT_Omron_G6K-2P-Y; G351), each named IN PLACE in the repository by a path relative to the drafted
# directory, as the sym-lib-table names the symbol libraries. The pages' Footprint fields (write-footprints.ts) resolve through it. build_root.sh writes
# the committed table with it; replay.sh writes it again and requires the two byte-identical.
#
# usage: sh fp-lib-table.sh > fp-lib-table
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/../.." && pwd)"
tab="$(printf '\t')"
printf '(fp_lib_table\n%s(version 7)\n' "$tab"
for pair in "h7_platform:../../../circuits/h7-platform/footprints.pretty" \
            "h7_seed_bench:../../../circuits/h7-seed-bench/footprints.pretty"; do
  name="${pair%%:*}"
  rel="${pair#*:}"
  [ -d "$drafted/$rel" ] || { echo "fp-lib-table.sh: $rel does not exist from $drafted" >&2; exit 1; }
  printf '%s(lib (name "%s")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project footprint library, %s"))\n' \
    "$tab" "$name" "$rel" "${rel#../../../}"
done
printf ')\n'
