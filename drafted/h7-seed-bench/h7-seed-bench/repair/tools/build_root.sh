#!/usr/bin/env bash
# Build the h7-seed-bench root sheet, its sym-lib-table and its .kicad_pro, WRITING each generated
# op-list into repair/root/ and each file into the drafted directory. This is the authoring run;
# replay.sh is the check, which regenerates every file here and requires it byte-identical to the
# committed copy. The steps are replay.sh's steps 3 and 4.
#
# usage: bash build_root.sh      (after every block page is built)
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
fail() { echo "build_root.sh: FAILED - $1" >&2; exit 1; }
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$rep/root"
# The block sheets stand beside the root, as in the committed project: add_sheet requires its child.
for b in power seed bypass audio_in audio_out codec codec_sup sai_iso adc_drv supply diff panel io; do
  cp "$drafted/$b.kicad_sch" "$work/$b.kicad_sch" || fail "no block sheet $b.kicad_sch"
done
apply() {
  "$akcli" plan "$work/$board.kicad_sch" --ops "$rep/$1" > "$work/plan.out" 2>&1 || { cat "$work/plan.out"; fail "akcli plan $1"; }
  "$akcli" draw "$work/$board.kicad_sch" --ops "$rep/$1" --apply > "$work/draw.out" 2>&1 || { cat "$work/draw.out"; fail "akcli draw $1"; }
  grep -q 'status: APPLIED' "$work/draw.out" || { cat "$work/draw.out"; fail "akcli draw $1 did not report APPLIED"; }
  echo "applied $1"
}
# The sym-lib-table: both project libraries named in place (design change C4).
sh "$here/sym-lib-table.sh" > "$drafted/sym-lib-table" || fail "sym-lib-table.sh"
# The fp-lib-table: the junctions' footprint library named in place, for the pages' Footprint fields.
sh "$here/fp-lib-table.sh" > "$drafted/fp-lib-table" || fail "fp-lib-table.sh"
(cd "$root" && bun tools/draught/assemble-root.ts blank "$board") > "$work/$board.kicad_sch" || fail "assemble-root.ts blank"
shasum -a 256 "$work/$board.kicad_sch"
(cd "$root" && bun tools/draught/assemble-root.ts ops "$module" h7SeedBench "$board") > "$rep/root/01-assemble.json" || fail "assemble-root.ts ops"
apply root/01-assemble.json
(cd "$root" && bun "$pages/root-flags.ts" "$drafted") > "$rep/root/02-pwr-flags.json" || fail "root-flags.ts"
apply root/02-pwr-flags.json
# Six flags: one per entry of tools/pwr-flag-homes.ts, every one homed on the root.
python3 "$pages/root_flag_refs.py" "$work/$board.kicad_sch" 6 || fail "root_flag_refs.py"
python3 "$root/draughting/repair/root_pin_justify.py" "$work/$board.kicad_sch" "$rep/root/01-assemble.json" || fail "root_pin_justify.py"
cp "$work/$board.kicad_sch" "$drafted/$board.kicad_sch"
(cd "$root" && bun "$pages/kicad-pro.ts" "$drafted" "$drafted") > "$work/$board.kicad_pro" || fail "kicad-pro.ts"
cp "$work/$board.kicad_pro" "$drafted/$board.kicad_pro"
shasum -a 256 "$drafted/$board.kicad_sch" "$drafted/$board.kicad_pro"
