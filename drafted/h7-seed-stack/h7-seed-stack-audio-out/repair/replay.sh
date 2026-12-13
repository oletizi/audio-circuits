#!/usr/bin/env bash
# Replay the h7-seed-stack-audio-out drawing (design change C3) from a fresh `make draw` to every committed sheet and its .kicad_pro, in a
# work directory, checking every sha256 and every generated op-list on the way (TOOLING.md step 5.5). Exits non-zero on
# any mismatch.
#
# The board's names and recorded sha256s are `board.sh` beside this file; the steps are the stack's shared
# `drafted/h7-seed-stack/tools/board-repair.sh` (the bench's replay.sh steps, with the bus page by the shared bus-page
# scripts), run in its `replay` mode. REPLAY.md beside this file says what each step does.
#
# usage: bash replay.sh <new-or-empty-work-dir>
set -eu
set -o pipefail
here="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=board.sh
. "$here/board.sh"
# shellcheck source=../../tools/board-repair.sh
. "$here/../../tools/board-repair.sh"
board_repair replay "$@"
echo "replay.sh: every sha256 reached"
