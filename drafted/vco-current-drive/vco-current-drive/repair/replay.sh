#!/bin/sh
# Remake this page from the circuit model, in a scratch directory, and check that the result is
# BYTE-IDENTICAL to the committed sheet beside this directory.
#
# This is the whole reason repair/ is committed. `CLAUDE.md`: *"The work that made an artifact is
# committed with it... a replay that reaches the page's sha256"*. If this script's final comparison
# fails, the committed page can no longer be remade from the model and the repair as recorded, and
# that is a finding, not a nuisance - find out which step moved before changing anything.
#
# It does NOT write into the committed directory. The scratch copy it builds is left behind so the
# two can be diffed when they differ.
#
# usage: sh replay.sh [<scratch-dir>]        default: a fresh mktemp -d
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
page="$(cd "$here/.." && pwd)"
root="$(cd "$here/../../../.." && pwd)"
name=vco-current-drive

fail() {
  echo "replay.sh: FAILED - $1" >&2
  exit 1
}

work="${1:-$(mktemp -d)}"
mkdir -p "$work"
echo "replay.sh: working in $work"

# 1. DRAFT. Writes build/draw/<name>.intent.json (drawingIntent()'s own output) and
#    build/draw/<name>.draft-intent.json (the same minus the withheld port net), then drafts,
#    re-papers to US Letter and renders through tools/draught/draw-sheet.ts.
(cd "$root" && bun "$here/draft.ts" "$work/draft") || fail "the draft step refused - read its message"
[ -s "$work/draft/$name.kicad_sch" ] || fail "the draft step wrote no sheet at $work/draft/$name.kicad_sch"

# 2. THE INTENT THE REPAIR CHECKS ITS WIRES AGAINST must be the one just drafted from. A committed
#    intent.json that has drifted from the model would let the repair pass while drawing the wrong
#    circuit, so it is compared rather than trusted.
cmp -s "$root/build/draw/$name.draft-intent.json" "$here/intent.json" \
  || fail "repair/intent.json differs from the intent just derived from the model
  committed:  $here/intent.json
  derived:    $root/build/draw/$name.draft-intent.json
  The circuit changed. Re-read the page before copying the new intent over the old one."

# 3. REPAIR. Place, wire, then the text edits akcli has no operation for.
cp "$work/draft/$name.kicad_sch" "$work/$name.kicad_sch"
cp "$work/draft/$name.kicad_pro" "$work/$name.kicad_pro"
python3 "$here/repair.py" "$work/$name.kicad_sch" || fail "the repair step refused - read its message"

# 4. COMPARE, byte for byte.
if cmp -s "$work/$name.kicad_sch" "$page/$name.kicad_sch"; then
  echo "replay.sh: the replay reproduces the committed sheet byte for byte"
  shasum -a 256 "$page/$name.kicad_sch"
else
  echo "replay.sh: the replay does NOT reproduce the committed sheet" >&2
  shasum -a 256 "$work/$name.kicad_sch" "$page/$name.kicad_sch" >&2
  fail "diff $work/$name.kicad_sch $page/$name.kicad_sch"
fi
