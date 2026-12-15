#!/usr/bin/env bash
# Replay step 6 of the h7-seed-prototype drawing (2026-12-14, owner decision G351): from the bypass page's previous
# committed bytes, the ones step 5 reaches (../footprints/replay.sh), to the committed page with the relay's names
# moved to the h7-platform libraries (rename.py beside this file says what changes and why). TOOLING.md step 5.5: a
# repair of an existing page that skips the draft step starts from the page's previous committed sha256.
#
# In order: the page is read from git at PRIOR and checked against its step-5 sha256; rename.py rewrites it; it must
# reach its new sha256 and be byte-identical to the committed page. No other page of this board names the relay. Then the
# project fp-lib-table: step 5's one row, h7_seed_prototype, with the h7_platform footprint library's row added before
# it, which the relay's footprint resolves through; it must be byte-identical to the committed table.
#
# rename.py was checked against three fresh draws before it was used here: on the bench's bypass, the pedal's jacks_byp and the stack's
# bypass page, each old committed page through rename.py is byte-identical to what that board's own replay makes from
# a fresh `make draw` with the new names.
#
# usage: bash replay.sh <new-or-empty-work-dir>
set -eu
set -o pipefail
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/../.." && pwd)"
root="$(cd "$here/../../../../.." && pwd)"
rel="${drafted#"$root"/}"
# The last commit whose bypass page is step 5's bytes.
PRIOR=ddf41daf
FROM=3b7367eb45fddb37aeb02d9fe890ed24e138ee0813e530dcdd7623c560ad93b8
TO=2f16dd8adebdccd738c802b88da0fde29396ff1115aa6d7f344ffafd80a09b8a
fail() {
  echo "relay-names/replay.sh: FAILED - $1" >&2
  exit 1
}
sha() { sha256sum < "$1" | cut -c1-64; }
[ "$#" -eq 1 ] || fail "usage: bash replay.sh <new-or-empty-work-dir>"
mkdir -p "$1"
work="$(cd "$1" && pwd)"
[ -z "$(ls -A "$work")" ] || fail "$work is not empty"
git -C "$root" show "$PRIOR:$rel/bypass.kicad_sch" > "$work/bypass.kicad_sch" || fail "could not read $rel/bypass.kicad_sch at $PRIOR"
[ "$(sha "$work/bypass.kicad_sch")" = "$FROM" ] || fail "bypass.kicad_sch at $PRIOR is not step 5's $FROM"
python3 "$here/rename.py" "$work/bypass.kicad_sch" || fail "rename.py failed"
[ "$(sha "$work/bypass.kicad_sch")" = "$TO" ] || fail "after rename.py, bypass.kicad_sch is $(sha "$work/bypass.kicad_sch"), expected $TO"
cmp -s "$work/bypass.kicad_sch" "$drafted/bypass.kicad_sch" || fail "the replayed bypass.kicad_sch differs from the committed one"
echo "relay-names/replay.sh: bypass.kicad_sch reached $TO and is byte-identical to the committed page"
fp_rel=../../../circuits/h7-platform/footprints.pretty
[ -d "$drafted/$fp_rel" ] || fail "$fp_rel does not exist from the page's directory"
git -C "$root" show "$PRIOR:$rel/fp-lib-table" > "$work/fp-lib-table.prior" || fail "could not read $rel/fp-lib-table at $PRIOR"
{
  head -n 2 "$work/fp-lib-table.prior"
  printf '%s(lib (name "h7_platform")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project footprint library, %s"))\n' \
    "$(printf '\t')" "$fp_rel" "${fp_rel#../../../}"
  tail -n +3 "$work/fp-lib-table.prior"
} > "$work/fp-lib-table"
cmp -s "$work/fp-lib-table" "$drafted/fp-lib-table" || fail "the fp-lib-table this replay makes differs from the committed one"
echo "relay-names/replay.sh: the committed fp-lib-table matches the one this replay makes"
