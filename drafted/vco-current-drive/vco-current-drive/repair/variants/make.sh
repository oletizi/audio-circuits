#!/bin/sh
# Draft the arrangement variants this page's grouping was chosen between, and measure each.
#
# WHAT A VARIANT IS. copperhead places and routes; the intent's only real lever over the result is
# which GROUP each part is in (TOOLING.md step 2). So a variant here reassigns groups and changes
# nothing else, and a difference between two variants' measurements is a difference the grouping
# made rather than noise.
#
# WHAT THE MEASUREMENTS ARE NOT. They are numbers, and `EVALUATING-DRAWINGS.md` is explicit that an
# automated check is peripheral and may never approve or rank a drawing. They are reported so the
# reviewer can see what was traded, not to settle anything. RECORD.md says what was taken and what
# the trade was; it does not say one variant was better than another, because this writer is not a
# qualified reviewer of either.
#
# usage: sh make.sh <out-dir>
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../../../.." && pwd)"
[ "$#" -eq 1 ] || { echo "usage: sh make.sh <out-dir>" >&2; exit 1; }
out="$1"
mkdir -p "$out"

# v1 is the intent the drawing file itself declares: one group, "VCO current drive".
(cd "$root" && bun "$here/../draft.ts" "$out/v1-one-group") || true
cp "$root/build/draw/vco-current-drive.draft-intent.json" "$out/v1-one-group.intent.json"

SUMMER="RV5,R6,RV6,R7,R11"
SINK="R8,Q1,D2,C8,R9,RV7,R10"
HOLD="Q2,C11,R13,D1"

python3 "$here/make_variants.py" "$out/v1-one-group.intent.json" "$out" v2-per-stage \
  "summer=$SUMMER" "amplifiers=U2" "sink=$SINK" "supply=C9,C10" "startup hold=$HOLD"
python3 "$here/make_variants.py" "$out/v1-one-group.intent.json" "$out" v3-control-and-sink \
  "control=U2,$SUMMER,$HOLD" "sink=$SINK,C9,C10"

for v in v2-per-stage v3-control-and-sink; do
  (cd "$root" && bun "$here/../draft.ts" "$out/$v" "$out/$v.intent.json") || true
done

for v in v1-one-group v2-per-stage v3-control-and-sink; do
  echo "=== $v"
  python3 "$root/draughting/measure/crossings.py" "$out/$v/vco-current-drive.kicad_sch" | tail -3
  python3 "$root/draughting/measure/paper_fit.py" "$out/$v/vco-current-drive.kicad_sch" | tail -4
  python3 "$root/draughting/pages/counts.py" "$out/$v/vco-current-drive.kicad_sch" | grep -E '^wires|^junctions'
  python3 "$root/draughting/measure/label_survey.py" "$out/$v/vco-current-drive.kicad_sch" | head -1
done
