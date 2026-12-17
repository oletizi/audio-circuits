#!/bin/sh
# Print the h7-seed-stack-io project's fp-lib-table: h7_seed_stack for the laid-down disc io C87 stands on (G357; circuits/h7-seed-stack/laid-down.ts), and h7_seed_bench for the standoff holes' MountingHole_3.2mm_M3 (plan 4 Task 4). The shared
# `drafted/h7-seed-stack/tools/fp-lib-table.sh` prints it; `board-repair.sh` runs this, the author run writing the committed
# table and the replay requiring the two byte-identical.
#
# usage: sh fp-lib-table.sh > fp-lib-table
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
exec sh "$here/../../../tools/fp-lib-table.sh" h7_seed_stack h7_seed_bench
