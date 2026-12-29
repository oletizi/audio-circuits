#!/bin/sh
# Render vco-current-drive.kicad_sch and cut it into the regions a person reads one at a time: the
# whole page, the three oscillator cells, the SHAPE stage, and the south-west supply block.
#
# A WHOLE-PAGE RENDER FITTED TO ONE SCREEN IS NOT THE PAGE A PERSON READS AT THE BENCH.
# EVALUATING-DRAWINGS.md's lamp-post problem (P4) is the reason this exists: what is easy to
# look at is not what matters, and a page checked only at full-page zoom hides every collision
# between two pieces of text. (This sentence used one of EVALUATING-DRAWINGS.md §2's forbidden
# words twice, in a denial, until 2026-12-11. The ban is on the vocabulary rather than the
# intent, so a denial spends it too - and quoting the struck phrase here would spend it again,
# which is why this note describes it instead of repeating it.)
#
# usage: sh crop.sh <dir-holding-the-sheet> <out-dir>
set -eu
kc=/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli
[ "$#" -eq 2 ] || { echo "usage: sh crop.sh <dir> <out-dir>" >&2; exit 1; }
sch="$1/vco-current-drive.kicad_sch"
[ -s "$sch" ] || { echo "crop.sh: $sch does not exist" >&2; exit 1; }
out="$2"
mkdir -p "$out"
"$kc" sch export pdf -o "$out/vco-current-drive.pdf" "$sch" >/dev/null 2>&1
magick -density 400 "$out/vco-current-drive.pdf" -background white -alpha remove "$out/whole-page.png" 2>/dev/null
# The page is US Letter landscape: 279.4 x 215.9 mm at 400 dpi = 4400 x 3400 px, 15.748 px/mm.
crop() { magick "$out/whole-page.png" -crop "$1" +repage "$out/$2.png"; }
crop 1500x1000+250+550   summer-and-follower
crop 1600x1000+1550+550  error-amp-and-sink
crop 1300x1200+2800+350  drive-out-and-supply
crop 1300x1200+300+1400  startup-hold
ls "$out"
