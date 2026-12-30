#!/usr/bin/env bash
# The AUTHORING run of one h7 Seed stack board's repair (plan 2, Tasks 4-8): the same steps as the board's
# `repair/replay.sh` (`board-repair.sh` beside this file), writing each generated op-list into the board's `repair/` and
# each sheet and the `.kicad_pro` into its drafted directory, where the replay compares them. The draft sha256s, the
# block intents' sources and the shared bus-page files are still checked. The bench's equivalent is its
# `repair/tools/build_block.sh` and `build_root.sh`; `repair/replay.sh` is the check, and it is run after this one,
# into a new directory, before anything is committed.
#
# usage: bash author.sh <board's drafted dir> <new-or-empty work dir>
#   e.g. bash drafted/h7-seed-stack/tools/author.sh drafted/h7-seed-stack/h7-seed-stack-seed /tmp/seed-author
set -eu
set -o pipefail
[ "$#" -eq 2 ] || { echo "usage: bash author.sh <board's drafted dir> <new-or-empty work dir>" >&2; exit 1; }
[ -f "$1/repair/board.sh" ] || { echo "author.sh: $1/repair/board.sh does not exist; the board's names and records live there" >&2; exit 1; }
here="$(cd "$1/repair" && pwd)"
tools="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=/dev/null
. "$here/board.sh"
# shellcheck source=board-repair.sh
. "$tools/board-repair.sh"
board_repair author "$2"
