#!/bin/bash
# Makes the footprint-question renders from the committed h7 Seed bench board. Run from the repository root:
#   bash docs/h7-seed-bench/footprint-question/make-renders.sh
# Reads the board only; writes PNGs into this directory. Needs KiCad 10 (kicad-cli and its Python), rsvg-convert, magick.
set -euo pipefail
HERE=docs/h7-seed-bench/footprint-question
BOARD=drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb
KAPP=/Applications/KiCad/KiCad.app/Contents
K=$KAPP/MacOS/kicad-cli
KPY=$KAPP/Frameworks/Python.framework/Versions/Current/bin/python3
for tool in "$K" "$KPY"; do
  [ -x "$tool" ] || { echo "missing $tool: this script needs KiCad 10 installed at /Applications/KiCad" >&2; exit 1; }
done
command -v rsvg-convert >/dev/null || { echo "missing rsvg-convert (brew install librsvg)" >&2; exit 1; }
command -v magick >/dev/null || { echo "missing magick (brew install imagemagick)" >&2; exit 1; }
W=$(mktemp -d)
trap 'rm -rf "$W"' EXIT
"$K" pcb drc --severity-all --format json -o "$W/drc.json" "$BOARD" > "$W/drc.log"
"$KPY" "$HERE/dump-pads.py" "$BOARD" J19 Q1 Q3 Q4 Q5 U15 2>/dev/null > "$W/pads.json"
"$K" pcb export svg --mode-single --exclude-drawing-sheet --page-size-mode 0 --drill-shape-opt 2 \
  --layers F.Cu,Edge.Cuts -o "$W/copper.svg" "$BOARD" > /dev/null
"$K" pcb export svg --mode-single --exclude-drawing-sheet --page-size-mode 0 --drill-shape-opt 0 \
  --layers F.Cu,B.Cu,Edge.Cuts -o "$W/overview.svg" "$BOARD" > /dev/null
python3 "$HERE/render.py" "$W/pads.json" "$W/drc.json" "$W/copper.svg" "$W/overview.svg" "$HERE"
