#!/bin/sh
# Render every committed sheet of the h7-seed-prototype with draughting/pages/render.sh (the pinned
# kicad-cli), writing each SVG beside its sheet (<sheet>.svg, as the h7 pedal's are) and a 300 dpi PNG
# of its PDF to renders/<page>.png, where component values can be read when the image is opened. The
# root is rendered from its own sheet page (render.sh's `root`). Fails loudly on any step.
#
# usage: sh render-all.sh      (from the repository root)
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
board="$(cd "$here/../.." && pwd)"
root="$(cd "$board/../../.." && pwd)"
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
mkdir -p "$board/renders"
one() {
  sheet="$1"
  page="$2"
  stem="$(basename "$sheet" .kicad_sch)"
  if [ -n "$page" ]; then
    sh "$root/draughting/pages/render.sh" "$sheet" "$out" "$page" >/dev/null || { echo "render-all.sh: render.sh failed on $sheet" >&2; exit 1; }
  else
    sh "$root/draughting/pages/render.sh" "$sheet" "$out" >/dev/null || { echo "render-all.sh: render.sh failed on $sheet" >&2; exit 1; }
  fi
  [ -s "$out/$stem.svg" ] && [ -s "$out/$stem.pdf" ] || { echo "render-all.sh: no SVG or PDF for $sheet" >&2; exit 1; }
  cp "$out/$stem.svg" "$board/$stem.svg"
  magick -density 300 "$out/$stem.pdf" -background white -alpha remove -alpha off "$board/renders/$stem.png" \
    || { echo "render-all.sh: magick failed on $stem.pdf" >&2; exit 1; }
  [ -s "$board/renders/$stem.png" ] || { echo "render-all.sh: no PNG for $stem" >&2; exit 1; }
  echo "rendered $stem: $stem.svg, renders/$stem.png"
}
for b in power seed bypass audio_in audio_out codec codec_sup sai_iso adc_drv supply diff panel io; do
  one "$board/$b.kicad_sch" ""
done
one "$board/h7-seed-prototype.kicad_sch" root
