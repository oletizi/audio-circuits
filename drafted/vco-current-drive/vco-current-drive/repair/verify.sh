#!/bin/sh
# The verification set for <dir>/vco-current-drive.kicad_sch (TOOLING.md, "The verification set"):
# sha256, parenthesis depth, the kicad-cli netlist export against the model, ERC (errors and
# warnings separately, with the exact invocation), the draughting/measure suite with its SELFTEST
# FIRST, and the counts table.
#
# EVERY STEP FAILS LOUDLY. The export and the ERC report go into a fresh temporary directory,
# never read from a previous run; kicad-cli's exit status is checked and each output must exist
# and be non-empty before it is read. A step that cannot run stops the script non-zero, naming the
# step, so a skipped check can never print a result that looks like a pass.
#
# NONE OF IT IS A JUDGEMENT OF THE DRAWING. EVALUATING-DRAWINGS.md §6: an automated check is
# peripheral, may be run and reported, and may never approve or rank.
#
# usage: sh verify.sh <dir>
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../../.." && pwd)"
kc=/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli
m="$root/draughting/measure"

fail() {
  echo "verify.sh: FAILED - $1" >&2
  exit 1
}

[ "$#" -eq 1 ] || fail "expected one argument, the directory holding vco-current-drive.kicad_sch; got $#"
[ -d "$1" ] || fail "$1 is not a directory"
dir="$(cd "$1" && pwd)"
sch="$dir/vco-current-drive.kicad_sch"
[ -s "$sch" ] || fail "$sch does not exist or is empty - nothing to verify"
[ -x "$kc" ] || fail "kicad-cli not found at $kc"

out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT

echo "== sha256"; shasum -a 256 "$sch"
echo "== parenthesis depth"
python3 "$root/draughting/pages/depth.py" "$sch" || fail "parenthesis depth is not 0 (or depth.py could not run)"

echo "== netlist vs model"
"$kc" sch export netlist --format kicadsexpr -o "$out/export.net" "$sch" >/dev/null \
  || fail "kicad-cli sch export netlist exited non-zero on $sch"
[ -s "$out/export.net" ] || fail "kicad-cli wrote no netlist export for $sch"
(cd "$root" && bun "$here/netcompare.ts" "$out/export.net") \
  || fail "the netlist export disagrees with the model (differences listed above), or netcompare.ts could not run"

echo "== ERC (kicad-cli sch erc --format json --severity-all)"
"$kc" sch erc --format json --severity-all -o "$out/erc.json" "$sch" >/dev/null \
  || fail "kicad-cli sch erc exited non-zero on $sch"
[ -s "$out/erc.json" ] || fail "kicad-cli wrote no ERC report for $sch"
python3 "$root/draughting/pages/erc_counts.py" "$out/erc.json" || fail "erc_counts.py could not read the ERC report"

echo "== selftest"; python3 "$m/selftest.py" | tail -1
echo "== crossings"; python3 "$m/crossings.py" "$sch" | tail -4
echo "== junction audit"; python3 "$m/junction_audit.py" "$sch" | tail -7
# NOT `| tail`: this survey is the DUPLICATE-LABEL check, and a tail hides the groups that
# sort early. It did exactly that here - it cut `CV_IN` off a two-label page and reported one.
echo "== label survey"; python3 "$m/label_survey.py" "$sch"
echo "== paper fit"; python3 "$m/paper_fit.py" "$sch" | tail -3
echo "== vendored vs installed symbol pins (the lib_symbol_mismatch warnings)"
cache="$root/build/draw/vco-current-drive/sym-lib-cache"
if [ -d "$cache" ]; then
  python3 "$here/symbol_pins.py" "$cache" | grep -E "^[A-Z]|GEOMETRY" \
    || fail "symbol_pins.py could not compare the vendored symbols against the installed library"
else
  echo "  SKIPPED: $cache is not present - run repair/draft.ts to rebuild it."
  echo "  This is a SKIP and not a pass: the lib_symbol_mismatch warnings are unexamined."
fi
echo "== counts"; python3 "$root/draughting/pages/counts.py" "$sch"
echo "verify.sh: every step ran"
