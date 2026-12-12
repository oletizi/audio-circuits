#!/bin/sh
# Render the committed sheet to PDF, SVG and PNG beside it. The PDF is what a person prints; the
# PNG is what gets looked at on screen; the SVG is for a diff that has to show geometry.
#
# `kicad-cli` is REQUIRED, not optional: `CLAUDE.md` says to treat KiCad the way you would a
# compiler. If it is not there this script fails rather than skipping, because a render that did
# not happen must not look like one that did.
#
# usage: sh render.sh [<dir-holding-the-sheet>]   default: the page directory beside this one
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
dir="$(cd "${1:-$here/..}" && pwd)"
name=vco-current-drive
kc=/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli

fail() {
  echo "render.sh: FAILED - $1" >&2
  exit 1
}

[ -s "$dir/$name.kicad_sch" ] || fail "$dir/$name.kicad_sch does not exist or is empty"
[ -x "$kc" ] || fail "kicad-cli is not at $kc - it is required here, and a skipped render must not look like one that ran"

"$kc" sch export pdf -o "$dir/$name.pdf" "$dir/$name.kicad_sch" >/dev/null 2>&1 \
  || fail "kicad-cli sch export pdf exited non-zero"
[ -s "$dir/$name.pdf" ] || fail "kicad-cli wrote no PDF"
"$kc" sch export svg --no-background-color -o "$dir" "$dir/$name.kicad_sch" >/dev/null 2>&1 \
  || fail "kicad-cli sch export svg exited non-zero"
[ -s "$dir/$name.svg" ] || fail "kicad-cli wrote no SVG"
command -v magick >/dev/null 2>&1 || fail "ImageMagick (magick) is not on PATH"
magick -density 200 "$dir/$name.pdf" -background white -alpha remove "$dir/$name.png" 2>/dev/null \
  || fail "magick could not rasterise the PDF"
[ -s "$dir/$name.png" ] || fail "magick wrote no PNG"

ls -l "$dir/$name.pdf" "$dir/$name.svg" "$dir/$name.png"
