#!/bin/sh
# Print the h7-seed-stack-bypass project's fp-lib-table: the project footprint library `h7_platform`
# (circuits/h7-platform/footprints.pretty), which holds the bypass relay's footprint, KiCad 10.0.5's
# Relay_DPDT_Omron_G6K-2P-Y (G351; circuits/h7-platform/footprint-library.ts), named IN PLACE in the repository by a path
# relative to the drafted directory. Copied from the controls board's with the library changed. The pages' Footprint
# fields (`write-footprints.ts`) resolve through it. The shared `drafted/h7-seed-stack/tools/board-repair.sh` runs this:
# the author run writes the committed table with it; the replay writes it again and requires the two byte-identical.
#
# usage: sh fp-lib-table.sh > fp-lib-table
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/../.." && pwd)"
rel="../../../circuits/h7-platform/footprints.pretty"
[ -d "$drafted/$rel" ] || { echo "fp-lib-table.sh: $rel does not exist from $drafted" >&2; exit 1; }
tab="$(printf '\t')"
printf '(fp_lib_table\n%s(version 7)\n' "$tab"
printf '%s(lib (name "h7_platform")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project footprint library, %s"))\n' \
  "$tab" "$rel" "${rel#../../../}"
printf ')\n'
