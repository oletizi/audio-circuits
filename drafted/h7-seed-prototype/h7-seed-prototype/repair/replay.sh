#!/usr/bin/env bash
# Replay the h7-seed-prototype drawing (design change C3) from a fresh `make draw` to every committed
# sheet, in a work directory, checking every sha256 and every generated op-list on the way. Exits
# non-zero on any mismatch.
#
# Copied from drafted/h7-platform/h7-pedal/repair/replay.sh (its repair_block and root steps), with
# one step added: a block whose repair/<block>/00-units.txt exists has the units it names put back to
# rotation 0, unmirrored (tools/unit_transform.py), after its strokes are read and before op-list 01,
# because copperhead turned them and akcli 0.22.0 cannot turn one unit back by an op-list.
#
# Fails loudly: the work directory must be new or empty, every command's status is checked through
# pipes (pipefail), each generated op-list must be byte-identical to the committed one, each
# `akcli draw` must report APPLIED (its dry run also exits 0 having written nothing - TOOLING.md
# step 4), and each block sheet must pass hierarchical-labels.ts's post-condition.
#
# SINCE PLAN 2's TASK 6c this reaches the APPROVED sheets from the model at commit ac7bf585, and runs from a
# checkout of that commit: R15 changed J13/J15's part (4ab6cfa5), so `make draw` here drafts panel with their new
# Value, its intent check refuses, and the committed sheets are now step 5's (footprints/replay.sh). ../REPLAY.md says
# how.
#
# usage: bash replay.sh <new-or-empty-work-dir>
set -eu
set -o pipefail
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/.." && pwd)"
root="$(cd "$here/../../../.." && pwd)"
akcli="$root/draughting/venv-akcli/bin/akcli"
pages="$root/draughting/pages"
module="$root/circuits/h7-seed-prototype/board.ts"
board=h7-seed-prototype

fail() {
  echo "replay.sh: FAILED - $1" >&2
  exit 1
}

# The drafts make draw writes, one per block, in Network.blocks order.
BLOCKS="power seed bypass audio_in audio_out codec codec_sup sai_iso adc_drv supply diff panel io"
draft_sha() {
  case "$1" in
    power) echo 28619ac13b2fb0c9edf2ea256772bc8c22bec2b8c97bd3bf6972ac471b055040 ;;
    seed) echo 7dab4ebddeb7143188970fae064cb65a6e4d264e73d0c5578ab0adb1fd4c9cdd ;;
    bypass) echo 7ec07dbea7a210e2e6923dd71ccb1a32e7fe4faea9d1c286515cb38f618f7a53 ;;
    audio_in) echo 993bb187efcc7630fb8e0476c97c24266ff2b653cdebcb1e9e6b859b81d39c23 ;;
    audio_out) echo 569af14d177abdd1bd10a26cb811b6d63218c3354ec786f9c45f1a11e20b43e0 ;;
    codec) echo 9c71ebe3d7e0f0e0aa5dd7478146143c53aa994f9c155af1e790af5efc2235cf ;;
    codec_sup) echo fb501f12b8bd6d6e3be0f3c935bd8aad8819ff99fa50f156654a6077c993d4aa ;;
    sai_iso) echo fbae0fd1b4522b6a32d930992619760b10abef928c7479c7627f21b886fe862f ;;
    adc_drv) echo e75645df8d9293da34cc77c7c593bf3e4202eecc63bd272bd48c518a86a60724 ;;
    supply) echo 2253728483e393fd3ea82570b4cefd15bcaf2c9215b43cb9544c400f26354cbb ;;
    diff) echo 11b50b8b531ddc01274e4fba96f79cc17ade4611f096a0d5af7908e5fbe7b7b3 ;;
    panel) echo 7a0f69600f4c9d5988ac3fe709114c8c0aba17d1dd49d1415f524613e18a10df ;;
    io) echo c44bb8d72c6a09a2151065c968d32ea19716013b95f88f445734d99ed535d60e ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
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
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=75f643cbe73b8ef457da59901ba3ea317b15f077d8edc3258c8777d737bd9a9e
ROOT=8a1bda55582eb57d9f79ca1443bff4ea77a8ab1305d4820a9559a347a83b5fbc
ROOT_PRO=3057caf93454dc691779f0b034287d5f72e5748f758c60120cf58a502803f3f9

[ "$#" -eq 1 ] || fail "expected one argument, a new or empty work directory; got $#"
mkdir -p "$1"
work="$(cd "$1" && pwd)"
[ -z "$(ls -A "$work")" ] || fail "$work is not empty; replay into a new or empty directory so nothing from an earlier run is read"
[ -x "$akcli" ] || fail "akcli not found at $akcli"

sha() {
  shasum -a 256 "$1" | cut -d' ' -f1
}

check() {
  got="$(sha "$work/$1")" || fail "could not hash $work/$1"
  [ "$got" = "$3" ] || fail "after $2, $1 is $got, expected $3"
  echo "after $2, $1: $got"
}

same() {
  cmp -s "$work/repair/$1" "$here/$1" || fail "repair/$1 generated by this replay differs from the committed $here/$1"
  echo "generated repair/$1 matches the committed copy"
}

# akcli's stdout and stderr each go to a file in the work directory, both named in a failure. akcli
# writes its undo backup under .akcli/ beside the sheet, which is the work directory here.
apply() {
  err="$work/akcli-$(echo "$2" | tr '/' '-').err"
  "$akcli" plan "$work/$1" --ops "$work/repair/$2" >"$err.plan.out" 2>"$err.plan" \
    || fail "akcli plan $2 failed; its stdout is in $err.plan.out and its stderr in $err.plan"
  tail -1 "$err.plan.out"
  "$akcli" draw "$work/$1" --ops "$work/repair/$2" --apply >"$err.draw.out" 2>"$err.draw" \
    || fail "akcli draw $2 --apply failed; its stdout is in $err.draw.out and its stderr in $err.draw"
  tail -1 "$err.draw.out"
  grep -q 'status: APPLIED' "$err.draw.out" \
    || fail "akcli draw $2 did not report APPLIED - nothing was written; its stdout is in $err.draw.out and its stderr in $err.draw"
}

# 1. make draw: one draft per block, each checked against the record, each intent against its
#    committed copy. The board declares the root's export (tests/fixtures/h7-seed-prototype.net) as its
#    netlist, so make draw runs its per-block partition check against it and prints no
#    NO INDEPENDENT NETLIST block.
make -C "$root/boards/$board" draw > "$work/make-draw.log" 2>&1 \
  || fail "make -C boards/$board draw failed; see $work/make-draw.log"
if grep -q '^NO INDEPENDENT NETLIST:' "$work/make-draw.log"; then
  fail "make draw printed a NO INDEPENDENT NETLIST block, so it did not read the board's declared netlist"
fi
mkdir -p "$work/repair"
for b in $BLOCKS; do
  cp "$root/build/draw/$board/$b/$b.kicad_sch" "$work/$b.kicad_sch" || fail "make draw wrote no sheet for block $b"
  want="$(draft_sha "$b")" || exit 1
  check "$b.kicad_sch" "make draw" "$want"
  cmp -s "$root/build/draw/$board/$b.intent.json" "$here/$b/intent.json" \
    || fail "the intent make draw generated for block $b differs from the committed $b/intent.json - the model has changed since this record"
done
echo "every draft matches its recorded sha256, and every block's intent its committed copy"

# 2. Each block, by the shared tools (draughting/pages/page.py) and its own layout.py and 02-wire.py.
repair_block() {
  b="$1"
  want="$(page_sha "$b")" || exit 1
  mkdir -p "$work/repair/$b"
  (cd "$root" && bun "$pages/ports.ts" "$drafted" "$b") > "$work/repair/$b/ports.json" || fail "ports.ts $b failed"
  same "$b/ports.json"
  python3 "$pages/net_strokes.py" "$work/$b.kicad_sch" > "$work/repair/$b/net_strokes.json" || fail "net_strokes.py $b failed"
  same "$b/net_strokes.json"
  if [ -f "$here/$b/00-units.txt" ]; then
    # shellcheck disable=SC2046
    python3 "$here/tools/unit_transform.py" "$work/$b.kicad_sch" $(cat "$here/$b/00-units.txt") || fail "unit_transform.py $b failed"
  fi
  python3 "$pages/place.py" "$here/$b" "$work/$b.kicad_sch" > "$work/repair/$b/01-place.json" || fail "place.py $b failed"
  same "$b/01-place.json"
  apply "$b.kicad_sch" "$b/01-place.json"
  python3 "$pages/pins.py" "$work/$b.kicad_sch" > "$work/repair/$b/pins.json" || fail "pins.py $b failed"
  same "$b/pins.json"
  python3 "$here/$b/02-wire.py" "$work/repair/$b/pins.json" "$work/repair/$b/ports.json" "$b.kicad_sch" \
    "$work/repair/$b/02-wire.nets.json" > "$work/repair/$b/02-wire.json" || fail "02-wire.py $b failed"
  same "$b/02-wire.json"
  same "$b/02-wire.nets.json"
  apply "$b.kicad_sch" "$b/02-wire.json"
  (cd "$root" && bun tools/draught/hierarchical-labels.ts ops "$module" "$b" "$work/$b.kicad_sch") \
    > "$work/repair/$b/04-hierarchical-labels.json" || fail "hierarchical-labels.ts ops $b failed"
  same "$b/04-hierarchical-labels.json"
  apply "$b.kicad_sch" "$b/04-hierarchical-labels.json"
  (cd "$root" && bun tools/draught/hierarchical-labels.ts check "$module" "$b" "$work/$b.kicad_sch") \
    || fail "block $b fails the hierarchical-label post-condition after its op-list"
  python3 "$pages/text_edits.py" "$here/$b" "$work/$b.kicad_sch" "$work/repair/$b/02-wire.nets.json" \
    "$work/repair/$b/net_strokes.json" || fail "text_edits.py $b failed"
  check "$b.kicad_sch" "01 to 05" "$want"
  cmp -s "$work/$b.kicad_sch" "$drafted/$b.kicad_sch" || fail "the replayed $b.kicad_sch differs from the committed $drafted/$b.kicad_sch"
  echo "the replayed $b.kicad_sch is byte-identical to the committed sheet"
}
for b in $BLOCKS; do
  repair_block "$b"
done

# 3. The committed sym-lib-table names the project symbol library IN PLACE in the repository
#    (TOOLING.md C4): the h7-platform library, which PROJECT_SYMBOL_LIBRARY names.
lib_rel="../../../circuits/h7-platform/h7-platform.kicad_sym"
[ -f "$drafted/$lib_rel" ] || fail "the committed sym-lib-table names $lib_rel, which does not exist from the page's directory"
printf '(sym_lib_table\n%s(version 7)\n%s(lib (name "h7-platform")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project library, circuits/h7-platform/h7-platform.kicad_sym"))\n)\n' \
  "$(printf '\t')" "$(printf '\t')" "$lib_rel" > "$work/sym-lib-table" || fail "could not write the sym-lib-table"
cmp -s "$work/sym-lib-table" "$drafted/sym-lib-table" || fail "the sym-lib-table this replay makes differs from the committed one"
echo "the committed sym-lib-table matches the one this replay makes"

# 4. The root, as the pedal's: assemble-root.ts's starting text and op-list, the six root-held
#    PWR_FLAGs (root-flags.ts, pwr-flag-homes.ts), their references renamed #FLG01 to #FLG06, every
#    sheet pin's name justified into its box, and the .kicad_pro (no ERC exclusion). Every block sheet
#    must be unchanged by it.
mkdir -p "$work/repair/root"
(cd "$root" && bun tools/draught/assemble-root.ts blank "$board") > "$work/$board.kicad_sch" || fail "assemble-root.ts blank failed"
check "$board.kicad_sch" "assemble-root blank" "$ROOT_BLANK"
(cd "$root" && bun tools/draught/assemble-root.ts ops "$module" h7SeedPrototype "$board") > "$work/repair/root/01-assemble.json" \
  || fail "assemble-root.ts ops failed"
same root/01-assemble.json
apply "$board.kicad_sch" root/01-assemble.json
(cd "$root" && bun "$pages/root-flags.ts" "$drafted") > "$work/repair/root/02-pwr-flags.json" || fail "root-flags.ts failed"
same root/02-pwr-flags.json
apply "$board.kicad_sch" root/02-pwr-flags.json
python3 "$pages/root_flag_refs.py" "$work/$board.kicad_sch" 6 || fail "root_flag_refs.py failed"
python3 "$root/draughting/repair/root_pin_justify.py" "$work/$board.kicad_sch" "$work/repair/root/01-assemble.json" || fail "root_pin_justify.py failed"
check "$board.kicad_sch" "root, blank to step 5" "$ROOT"
cmp -s "$work/$board.kicad_sch" "$drafted/$board.kicad_sch" || fail "the replayed $board.kicad_sch differs from the committed root"
echo "the replayed $board.kicad_sch is byte-identical to the committed root"
(cd "$root" && bun "$pages/kicad-pro.ts" "$drafted" "$work") > "$work/$board.kicad_pro" || fail "kicad-pro.ts failed"
check "$board.kicad_pro" "kicad-pro.ts" "$ROOT_PRO"
cmp -s "$work/$board.kicad_pro" "$drafted/$board.kicad_pro" || fail "the replayed $board.kicad_pro differs from the committed one"
for b in $BLOCKS; do
  cmp -s "$work/$b.kicad_sch" "$drafted/$b.kicad_sch" || fail "after the root, $b.kicad_sch differs from the committed sheet"
done
echo "every block sheet is unchanged by the root's assembly"
echo "replay.sh: every sha256 reached"
