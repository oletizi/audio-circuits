#!/bin/sh
# Print the h7-seed-stack-bypass project's fp-lib-table: h7_platform for the bypass relay's footprint, KiCad 10.0.5's Relay_DPDT_Omron_G6K-2P-Y (G351; circuits/h7-platform/footprint-library.ts), and h7_seed_bench for the standoff holes' MountingHole_3.2mm_M3 (plan 4 Task 4). The shared
# `drafted/h7-seed-stack/tools/fp-lib-table.sh` prints it; `board-repair.sh` runs this, the author run writing the committed
# table and the replay requiring the two byte-identical.
#
# usage: sh fp-lib-table.sh > fp-lib-table
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
exec sh "$here/../../../tools/fp-lib-table.sh" h7_platform h7_seed_bench
