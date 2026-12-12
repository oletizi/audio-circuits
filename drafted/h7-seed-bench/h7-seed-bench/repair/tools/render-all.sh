#!/bin/sh
# Render every committed sheet of the h7-seed-bench, or only the pages named after the first
# argument: kicad-cli sch export svg (the pinned kicad-cli; the root from its own page, read from its
# sheet_instances, as draughting/pages/render.sh does), the SVG written beside its sheet
# (<sheet>.svg), then magick rasterises that SVG to renders/<page>.png at 600 dpi, its long side at
# most 7900 px (US Letter at 600 dpi is 6600 x 5100), so a reader zooming on a phone can read the
# component values. Copied from the box version's render-all.sh, which went through the PDF at 300 dpi.
#
# Fails loudly on any step: kicad-cli's status, exactly one SVG written, a non-empty PNG.
#
# usage: sh render-all.sh [<page> ...]      (from anywhere; with no page, every block and the root)
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
board="$(cd "$here/../.." && pwd)"
kc=/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli
name=h7-seed-bench
BLOCKS="power seed bypass audio_in audio_out codec codec_sup sai_iso adc_drv supply diff panel io"
[ -x "$kc" ] || { echo "render-all.sh: kicad-cli not found at $kc" >&2; exit 1; }
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
mkdir -p "$board/renders"
one() {
  stem="$1"
  sheet="$board/$stem.kicad_sch"
  [ -s "$sheet" ] || { echo "render-all.sh: $sheet does not exist or is empty" >&2; exit 1; }
  rm -rf "$out/svg"
  mkdir -p "$out/svg"
  if [ "$stem" = "$name" ]; then
    page="$(awk '/\(path "\/"$/ { want = 1; next } want && /\(page "/ { gsub(/.*\(page "|"\).*/, ""); print; exit }' "$sheet")"
    [ -n "$page" ] || { echo "render-all.sh: $sheet carries no root page number" >&2; exit 1; }
    "$kc" sch export svg --pages "$page" -o "$out/svg" "$sheet" >/dev/null 2>"$out/kc.err" \
      || { cat "$out/kc.err" >&2; echo "render-all.sh: kicad-cli sch export svg failed on $sheet" >&2; exit 1; }
  else
    "$kc" sch export svg -o "$out/svg" "$sheet" >/dev/null 2>"$out/kc.err" \
      || { cat "$out/kc.err" >&2; echo "render-all.sh: kicad-cli sch export svg failed on $sheet" >&2; exit 1; }
  fi
  count="$(ls "$out/svg" | wc -l | tr -d ' ')"
  [ "$count" = 1 ] || { echo "render-all.sh: kicad-cli wrote $count SVG files for $sheet, expected 1" >&2; exit 1; }
  cp "$out/svg/$stem.svg" "$board/$stem.svg" || { echo "render-all.sh: no $stem.svg written" >&2; exit 1; }
  magick -density 600 "$board/$stem.svg" -background white -alpha remove -alpha off -resize '7900x7900>' "$board/renders/$stem.png" \
    || { echo "render-all.sh: magick failed on $stem.svg" >&2; exit 1; }
  [ -s "$board/renders/$stem.png" ] || { echo "render-all.sh: no PNG for $stem" >&2; exit 1; }
  echo "rendered $stem: $stem.svg, renders/$stem.png $(magick identify -format '%wx%h' "$board/renders/$stem.png")"
}
if [ "$#" -gt 0 ]; then
  for p in "$@"; do one "$p"; done
else
  for b in $BLOCKS; do one "$b"; done
  one "$name"
fi
