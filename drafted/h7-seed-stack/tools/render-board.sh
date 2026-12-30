#!/bin/sh
# Render every committed sheet of one h7 Seed stack board: kicad-cli sch export svg (the pinned kicad-cli; the root from
# its own page, read from its sheet_instances, as draughting/pages/render.sh does), the SVG written beside its sheet
# (<sheet>.svg, committed), then magick rasterises that SVG to build/h7-seed-stack/<board>/<page>.png (not committed) at
# 600 dpi, its long side at most 7900 px. Copied from the bench's repair/tools/render-all.sh, with the board named by its
# argument and the PNGs written under build/ rather than beside the sheets.
#
# Fails loudly on any step: kicad-cli's status, exactly one SVG written, a non-empty PNG.
#
# usage: sh render-board.sh <board's drafted dir>      (from anywhere; every block sheet and the root)
set -eu
[ "$#" -eq 1 ] || { echo "usage: sh render-board.sh <board's drafted dir>" >&2; exit 1; }
board="$(cd "$1" && pwd)"
name="$(basename "$board")"
repo="$(cd "$board/../../.." && pwd)"
# kicad-cli: KICAD_CLI if set, else the first of lib/kicad/install.ts's candidates that exists (the macOS bundle, a
# distro's /usr/bin); none is a refusal, never a guess.
kc="${KICAD_CLI:-}"
if [ -z "$kc" ]; then
  for c in /Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli /usr/bin/kicad-cli; do
    if [ -x "$c" ]; then kc="$c"; break; fi
  done
fi
[ -n "$kc" ] || { echo "render-board.sh: no kicad-cli at /Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli or /usr/bin/kicad-cli; set KICAD_CLI" >&2; exit 1; }
[ -x "$kc" ] || { echo "render-board.sh: kicad-cli not found at $kc" >&2; exit 1; }
png="$repo/build/h7-seed-stack/$name"
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
mkdir -p "$png"
for sheet in "$board"/*.kicad_sch; do
  stem="$(basename "$sheet" .kicad_sch)"
  rm -rf "$out/svg"
  mkdir -p "$out/svg"
  if [ "$stem" = "$name" ]; then
    page="$(awk '/\(path "\/"$/ { want = 1; next } want && /\(page "/ { gsub(/.*\(page "|"\).*/, ""); print; exit }' "$sheet")"
    [ -n "$page" ] || { echo "render-board.sh: $sheet carries no root page number" >&2; exit 1; }
    "$kc" sch export svg --pages "$page" -o "$out/svg" "$sheet" >/dev/null 2>"$out/kc.err" \
      || { cat "$out/kc.err" >&2; echo "render-board.sh: kicad-cli sch export svg failed on $sheet" >&2; exit 1; }
  else
    "$kc" sch export svg -o "$out/svg" "$sheet" >/dev/null 2>"$out/kc.err" \
      || { cat "$out/kc.err" >&2; echo "render-board.sh: kicad-cli sch export svg failed on $sheet" >&2; exit 1; }
  fi
  count="$(ls "$out/svg" | wc -l | tr -d ' ')"
  [ "$count" = 1 ] || { echo "render-board.sh: kicad-cli wrote $count SVG files for $sheet, expected 1" >&2; exit 1; }
  cp "$out/svg/$stem.svg" "$board/$stem.svg" || { echo "render-board.sh: no $stem.svg written" >&2; exit 1; }
  magick -density 600 "$board/$stem.svg" -background white -alpha remove -alpha off -resize '7900x7900>' "$png/$stem.png" \
    || { echo "render-board.sh: magick failed on $stem.svg" >&2; exit 1; }
  [ -s "$png/$stem.png" ] || { echo "render-board.sh: no PNG for $stem" >&2; exit 1; }
  echo "rendered $stem: $board/$stem.svg, $png/$stem.png $(magick identify -format '%wx%h' "$png/$stem.png")"
done
