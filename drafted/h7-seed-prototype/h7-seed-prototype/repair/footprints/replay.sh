#!/usr/bin/env bash
# Replay step 5 of the h7-seed-prototype drawing (plan 2, Task 6c): from the pages' previous committed bytes,
# the ones the owner approved on 2026-12-02, to the committed pages with the model's footprints in their Footprint
# fields and J13/J15's Value as controller ruling R15 has it (CR-SEED-FSW-WIRE-PADS). TOOLING.md step 5.5: a repair
# of an existing page that skips the draft step starts from the page's previous committed sha256.
#
# Why it does not start from `make draw`: ../replay.sh (steps 1-4) reaches the approved bytes from the model as it
# was at commit ac7bf585. R15 changed J13's and J15's part, so `make draw` now drafts the panel page with their new
# Value (its intent differs from the committed panel/intent.json in exactly those two values) and ../replay.sh's
# intent check refuses, by design. The other twelve drafts and intents are unchanged. See ../REPLAY.md.
#
# In order: each approved page is read from git at PRIOR and checked against its approved sha256; the project's
# fp-lib-table is made and compared with the committed one; write-footprints.ts writes the work pages, resolving
# every model footprint through the COMMITTED project's tables; check-only-footprints.ts holds each against its
# approved copy; each page must reach its new sha256 and be byte-identical to the committed page.
#
# The MODEL is read from the current tree (write-footprints.ts imports it), the pages from git: a later model change
# to a footprint, a designator or J13/J15's value breaks this replay. It reproduces at commit d9b13be0.
#
# usage: bash replay.sh <new-or-empty-work-dir>      (from anywhere; exits non-zero naming the step on any mismatch)
set -eu
set -o pipefail
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/../.." && pwd)"
root="$(cd "$here/../../../../.." && pwd)"
board=h7-seed-prototype
rel="drafted/h7-seed-prototype/h7-seed-prototype"
# The last commit whose pages are the approved bytes (it also carries R15's model change, which no page held yet).
PRIOR=4ab6cfa5

fail() {
  echo "footprints/replay.sh: FAILED - $1" >&2
  exit 1
}

PAGES="power seed bypass audio_in audio_out codec codec_sup sai_iso adc_drv supply diff panel io $board"
approved_sha() {
  case "$1" in
    power) echo 04de203124523b6b6910351f38f53ade64f923c5311ca741e01fb8579e9c9f46 ;;
    seed) echo 1a7d6a6da2e2307c948fe063b3b8d939bc66be804ea7584a5a9730d3b630d0cf ;;
    bypass) echo 0d626f4227f15685d6b22aaf0d6749ac0f7916040e9e1a98f37f1835fd9dd31a ;;
    audio_in) echo 2ff51093b32db564efcaa798ec3769137b27ae083ee9cdd4c4ece3f16dcc4c6b ;;
    audio_out) echo 4328846b574ffe57a858ee7263379965b2d86d55176836fbdd97e78637b8e076 ;;
    codec) echo be6067528a82c2373156af3b7cddb326a047829b64e820dac344a2b39e9bda01 ;;
    codec_sup) echo bc7da50b90156c9f434ac35d93929122acec088850912d9a6174e7c161a581d2 ;;
    sai_iso) echo 30e23d2d0f3865c12fae552718f9ecf28fa50eea93345034ac15e59cede7f9e9 ;;
    adc_drv) echo 0efb4c7b05348f9152a96dd9f82ce928b2cdf3823b6ec2bd500ef8325b76d50a ;;
    supply) echo a8cd2ea1abbd39e4d4a41357dea8407305b45c0516579f571040b57db871ae2b ;;
    diff) echo a4ef8fcc928d2092cfd5c6b743e069f80b8b002c4edbfdee661d3ef940914c33 ;;
    panel) echo 1c4781b6e411a8b2227d39549ec47789027c3244cc3815662edad4ac37173813 ;;
    io) echo b174d6744d83f7356938e23b3ec3bbd570a320df556d00aa3de81e507f492a33 ;;
    "$board") echo 8a1bda55582eb57d9f79ca1443bff4ea77a8ab1305d4820a9559a347a83b5fbc ;;
    *) fail "no approved sha256 recorded for page $1" ;;
  esac
}
footprint_sha() {
  case "$1" in
    power) echo 9f47808b2bafbe0d02d3aec8aa342bcfa5dd3ead016faeedad2515f345ad7028 ;;
    seed) echo 0f5265426d49bf3f94c800349675c0f13ead734ed025ee7219d9d2282457de32 ;;
    bypass) echo 3b7367eb45fddb37aeb02d9fe890ed24e138ee0813e530dcdd7623c560ad93b8 ;;
    audio_in) echo 9b20408336c1114a306b4b5d6bb219fe5e00107b48a84743a2042346555572d4 ;;
    audio_out) echo 13b097df3f82d515460a4766eaf63aed74f65e010e8ff16b9a0276fbaa2801f7 ;;
    codec) echo f990d81ce87679274b855b8b02ec0ff0563b9ef07cbcc20757482138c0f4e10f ;;
    codec_sup) echo 5a42c793b890983006f994491161ed6364c8c8946399ebde52901c9281547f30 ;;
    sai_iso) echo 7b6c990f9e7b5afa82be0f4d3558f5fe080984c63d8298f858f09bac3c22b784 ;;
    adc_drv) echo 87a148a3115f6a4d0ac52f4e0f6d62908e44709b8f773eb269cd402984fe123c ;;
    supply) echo 42114072905b6e0cd914a03f944be5f55197632e2d3b47241de72593bd394a3f ;;
    diff) echo d33462c88f7d66077de2aadf5d97ee6323922e59d820817523f8f32f9477382b ;;
    panel) echo c5486a76ee2036cf42232d218a41b1a9871d4b6c03caf9c1d5cb1dc7c2698948 ;;
    io) echo f15fd1b496e923ffbab52d9eff6afac32434c89c6b3eda319636ed4482a941d4 ;;
    "$board") echo 8a1bda55582eb57d9f79ca1443bff4ea77a8ab1305d4820a9559a347a83b5fbc ;;
    *) fail "no footprint-step sha256 recorded for page $1" ;;
  esac
}

[ "$#" -eq 1 ] || fail "expected one argument, a new or empty work directory; got $#"
mkdir -p "$1"
work="$(cd "$1" && pwd)"
[ -z "$(ls -A "$work")" ] || fail "$work is not empty; replay into a new or empty directory so nothing from an earlier run is read"

sha() {
  shasum -a 256 "$1" | cut -d' ' -f1
}

# 1. The approved pages, from git.
mkdir -p "$work/approved"
for p in $PAGES; do
  git -C "$root" show "$PRIOR:$rel/$p.kicad_sch" > "$work/approved/$p.kicad_sch" || fail "git show $PRIOR:$rel/$p.kicad_sch failed"
  got="$(sha "$work/approved/$p.kicad_sch")"
  [ "$got" = "$(approved_sha "$p")" ] || fail "$p at $PRIOR is $got, not its approved sha256"
  cp "$work/approved/$p.kicad_sch" "$work/$p.kicad_sch"
done
echo "every page at $PRIOR has its approved sha256"

# 2. The project fp-lib-table: one row naming the project footprint library in place, as the sym-lib-table does.
fp_rel="../../../circuits/h7-seed-prototype/footprints.pretty"
[ -d "$drafted/$fp_rel" ] || fail "the committed fp-lib-table names $fp_rel, which does not exist from the page's directory"
printf '(fp_lib_table\n%s(version 7)\n%s(lib (name "h7_seed_prototype")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project footprint library, circuits/h7-seed-prototype/footprints.pretty"))\n)\n' \
  "$(printf '\t')" "$(printf '\t')" "$fp_rel" > "$work/fp-lib-table" || fail "could not write the fp-lib-table"
cmp -s "$work/fp-lib-table" "$drafted/fp-lib-table" || fail "the fp-lib-table this replay makes differs from the committed one"
echo "the committed fp-lib-table matches the one this replay makes"

# 3. The write, and its proof against the approved copies.
(cd "$root" && bun "$here/write-footprints.ts" "$drafted" "$work") > "$work/footprints.json" \
  || fail "write-footprints.ts failed; its summary, if any, is in $work/footprints.json"
(cd "$root" && bun "$here/check-only-footprints.ts" "$work/approved" "$work") > "$work/footprints-check.jsonl" \
  || fail "check-only-footprints.ts found a difference other than the Footprint fields and J13/J15's Value; see $work/footprints-check.jsonl"
echo "check-only-footprints.ts: only Footprint fields and J13/J15's Value differ from the approved pages"

# 4. Each page's new sha256, and the committed bytes.
for p in $PAGES; do
  got="$(sha "$work/$p.kicad_sch")"
  [ "$got" = "$(footprint_sha "$p")" ] || fail "after the footprints, $p is $got, expected $(footprint_sha "$p")"
  cmp -s "$work/$p.kicad_sch" "$drafted/$p.kicad_sch" || fail "the replayed $p.kicad_sch differs from the committed sheet"
  echo "after the footprints, $p.kicad_sch: $got, byte-identical to the committed sheet"
done
echo "footprints/replay.sh: every sha256 reached"
