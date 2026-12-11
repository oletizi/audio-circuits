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

# v1 is the intent the drawing file itself declares: one group, "CMOS chaos LFO".
(cd "$root" && bun "$here/../draft.ts" "$out/v1-one-group") || true
cp "$root/build/draw/cmos-chaos-lfo.draft-intent.json" "$out/v1-one-group.intent.json"

OSC_A="R1,RV1,R12,SW1,C1,C2,C3"
OSC_B="R2,RV2,R4,C4"
OSC_C="R3,RV3,R13,C5"

python3 "$here/make_variants.py" "$out/v1-one-group.intent.json" "$out" v2-per-oscillator \
  "oscillator A=U1,$OSC_A" "oscillator B=$OSC_B" "oscillator C=$OSC_C" \
  "CHAOS=RV4" "SHAPE=R5,C6,SW2" "supply=C7"
python3 "$here/make_variants.py" "$out/v1-one-group.intent.json" "$out" v3-ring-and-output \
  "ring=U1,$OSC_A,$OSC_B,$OSC_C,RV4,C7" "output=R5,C6,SW2"

for v in v2-per-oscillator v3-ring-and-output; do
  (cd "$root" && bun "$here/../draft.ts" "$out/$v" "$out/$v.intent.json") || true
done

for v in v1-one-group v2-per-oscillator v3-ring-and-output; do
  echo "=== $v"
  python3 "$root/draughting/measure/crossings.py" "$out/$v/cmos-chaos-lfo.kicad_sch" | tail -3
  python3 "$root/draughting/measure/paper_fit.py" "$out/$v/cmos-chaos-lfo.kicad_sch" | tail -4
  python3 "$root/draughting/pages/counts.py" "$out/$v/cmos-chaos-lfo.kicad_sch" | sed -n '2p;5p;6p'
  python3 "$root/draughting/measure/label_survey.py" "$out/$v/cmos-chaos-lfo.kicad_sch" | grep -c "labels\?)" || true
done
