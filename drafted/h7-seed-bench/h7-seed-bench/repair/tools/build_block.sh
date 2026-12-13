#!/usr/bin/env bash
# Build one h7-seed-bench block page from its make-draw draft, WRITING each generated op-list into
# repair/<block>/ and the page to ../<block>.kicad_sch. This is the authoring run; replay.sh is the
# check, which regenerates every file here and requires it byte-identical to the committed copy.
# The steps are replay.sh's repair_block (the h7 pedal's, copied through the box version's): ports,
# strokes, place, pins, wire, hierarchical labels and their post-condition, text edits, and the
# bench's last step, the model's footprints into the Footprint fields (write-footprints.ts).
#
# usage: bash build_block.sh <block>      (after make -C boards/h7-seed-bench draw)
set -eu
set -o pipefail
here="$(cd "$(dirname "$0")" && pwd)"
rep="$(cd "$here/.." && pwd)"
drafted="$(cd "$rep/.." && pwd)"
root="$(cd "$drafted/../../.." && pwd)"
akcli="$root/draughting/venv-akcli/bin/akcli"
pages="$root/draughting/pages"
module="$root/circuits/h7-seed-bench/board.ts"
board=h7-seed-bench
b="$1"
fail() { echo "build_block.sh: FAILED - $1" >&2; exit 1; }
d="$rep/$b"
[ -f "$d/layout.py" ] || fail "no $d/layout.py"
work="$(mktemp -d)"
cp "$root/build/draw/$board/$b/$b.kicad_sch" "$work/$b.kicad_sch" || fail "no draft for $b"
cp "$root/build/draw/$board/$b.intent.json" "$d/intent.json"
apply() {
  "$akcli" plan "$work/$b.kicad_sch" --ops "$d/$1" > "$work/plan.out" 2>&1 || { cat "$work/plan.out"; fail "akcli plan $1"; }
  "$akcli" draw "$work/$b.kicad_sch" --ops "$d/$1" --apply > "$work/draw.out" 2>&1 || { cat "$work/draw.out"; fail "akcli draw $1"; }
  grep -q 'status: APPLIED' "$work/draw.out" || { cat "$work/draw.out"; fail "akcli draw $1 did not report APPLIED"; }
  echo "applied $1"
}
(cd "$root" && bun "$pages/ports.ts" "$drafted" "$b") > "$d/ports.json" || fail "ports.ts"
python3 "$pages/net_strokes.py" "$work/$b.kicad_sch" > "$d/net_strokes.json" || fail "net_strokes.py"
if [ -f "$d/00-units.txt" ]; then
  # shellcheck disable=SC2046
  python3 "$here/unit_transform.py" "$work/$b.kicad_sch" $(cat "$d/00-units.txt") || fail "unit_transform.py"
fi
python3 "$pages/place.py" "$d" "$work/$b.kicad_sch" > "$d/01-place.json" || fail "place.py"
apply 01-place.json
python3 "$pages/pins.py" "$work/$b.kicad_sch" > "$d/pins.json" || fail "pins.py"
python3 "$d/02-wire.py" "$d/pins.json" "$d/ports.json" "$b.kicad_sch" "$d/02-wire.nets.json" > "$d/02-wire.json" || fail "02-wire.py"
apply 02-wire.json
if [ -f "$d/03-pwr-flags.py" ]; then
  python3 "$d/03-pwr-flags.py" "$d/pins.json" "$b.kicad_sch" > "$d/03-pwr-flags.json" || fail "03-pwr-flags.py"
  apply 03-pwr-flags.json
fi
(cd "$root" && bun tools/draught/hierarchical-labels.ts ops "$module" "$b" "$work/$b.kicad_sch") > "$d/04-hierarchical-labels.json" || fail "hierarchical-labels ops"
apply 04-hierarchical-labels.json
(cd "$root" && bun tools/draught/hierarchical-labels.ts check "$module" "$b" "$work/$b.kicad_sch") || fail "hierarchical-labels check"
python3 "$pages/text_edits.py" "$d" "$work/$b.kicad_sch" "$d/02-wire.nets.json" "$d/net_strokes.json" || fail "text_edits.py"
(cd "$root" && bun "$here/write-footprints.ts" "$drafted" "$work" "$b") || fail "write-footprints.ts"
cp "$work/$b.kicad_sch" "$drafted/$b.kicad_sch"
rm -rf "$work"
shasum -a 256 "$drafted/$b.kicad_sch"
