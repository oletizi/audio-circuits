#!/bin/sh
# The "before" half of the verification set for one block DRAFT of the h7-seed-prototype (as make draw
# wrote it, before any repair): sha256, parenthesis depth, the netlist export against the block's model
# (block-netcompare.ts; a draft carries copperhead's labels, not hierarchical ones, so a port-label
# finding here is expected and reported, not a refusal), stand-alone ERC errors and warnings, and the
# draughting/measure suite and counts. The "after" half is draughting/pages/verify.sh on the page.
#
# Fails loudly on a step that cannot run; a disagreement is printed, never hidden.
#
# usage: sh measure-draft.sh <block> <draft.kicad_sch>      (from the repository root)
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
board="$(cd "$here/../.." && pwd)"
root="$(cd "$board/../../.." && pwd)"
kc=/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli
m="$root/draughting/measure"
p="$root/draughting/pages"
[ "$#" -eq 2 ] || { echo "usage: sh measure-draft.sh <block> <draft.kicad_sch>" >&2; exit 1; }
[ -s "$2" ] || { echo "measure-draft.sh: $2 is missing or empty" >&2; exit 1; }
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
echo "== sha256"; shasum -a 256 "$2"
echo "== parenthesis depth"; python3 "$p/depth.py" "$2"
echo "== netlist vs model"
"$kc" sch export netlist --format kicadsexpr -o "$out/export.net" "$2" >/dev/null 2>&1 || { echo "kicad-cli export failed" >&2; exit 1; }
[ -s "$out/export.net" ] || { echo "kicad-cli wrote no export" >&2; exit 1; }
(cd "$root" && bun "$p/block-netcompare.ts" "$board" "$1" "$out/export.net") || echo "block-netcompare: disagreement (listed above)"
echo "== ERC (stand-alone): kicad-cli sch erc --format json --severity-all"
"$kc" sch erc --format json --severity-all -o "$out/erc.json" "$2" >/dev/null 2>&1 || { echo "kicad-cli erc failed" >&2; exit 1; }
python3 "$p/erc_counts.py" "$out/erc.json"
echo "== crossings"; python3 "$m/crossings.py" "$2" | tail -3
echo "== junction audit"; python3 "$m/junction_audit.py" "$2" | grep -E '^(wires|ORPHAN|WIRE-TO-WIRE|COLLINEAR|PINS ON)'
echo "== label survey"; python3 "$m/label_survey.py" "$2" | head -1
echo "== paper fit"; python3 "$m/paper_fit.py" "$2" | tail -3
echo "== counts"; python3 "$p/counts.py" "$2"
