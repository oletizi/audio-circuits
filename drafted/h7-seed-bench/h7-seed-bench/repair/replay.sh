#!/usr/bin/env bash
# Replay the h7-seed-bench drawing (design change C3) from a fresh `make draw` to every committed
# sheet, in a work directory, checking every sha256 and every generated op-list on the way. Exits
# non-zero on any mismatch.
#
# Copied from the box version's replay.sh (itself the h7 pedal's repair_block and root steps, plus
# its unit_transform step for a block with a 00-units.txt), with two changes for the bench: each
# block's last step writes the model's footprints into its Footprint fields (tools/write-footprints.ts,
# which the box version ran as a later, separate replay), and the project carries two library tables,
# the sym-lib-table naming both project symbol libraries (tools/sym-lib-table.sh) and the fp-lib-table
# naming the junctions' footprint library (tools/fp-lib-table.sh).
#
# Fails loudly: the work directory must be new or empty, every command's status is checked through
# pipes (pipefail), each generated op-list must be byte-identical to the committed one, each
# `akcli draw` must report APPLIED (its dry run also exits 0 having written nothing - TOOLING.md
# step 4), and each block sheet must pass hierarchical-labels.ts's post-condition.
#
# usage: bash replay.sh <new-or-empty-work-dir>
set -eu
set -o pipefail
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/.." && pwd)"
root="$(cd "$here/../../../.." && pwd)"
akcli="$root/draughting/venv-akcli/bin/akcli"
pages="$root/draughting/pages"
module="$root/circuits/h7-seed-bench/board.ts"
board=h7-seed-bench

fail() {
  echo "replay.sh: FAILED - $1" >&2
  exit 1
}

# The drafts make draw writes, one per block, in Network.blocks order.
BLOCKS="power seed bypass audio_in audio_out codec codec_sup sai_iso adc_drv supply diff panel io"
draft_sha() {
  case "$1" in
    power) echo 4a58fc3493222083fc6848c0915f34eda2f036f4ded9e1d525308860623fcac9 ;;
    seed) echo 4a21723cda42b5182c06c6644f40ea7c7b8cefe6c62c85e4273bc8894c31740d ;;
    bypass) echo adcd1309e3c9f8627bf1421335a16bbc7ec51ea5bf3df86f1c7501e0e511b761 ;;
    audio_in) echo 05c75e5d81bf2a182ecc6c067f7e55e1cee2360bf213f518f3b2c34dbd30497c ;;
    audio_out) echo def20cad90f7d69aec1e11d5f6a0540e1009a52c80855e640e3fb10df398b24e ;;
    codec) echo 9c71ebe3d7e0f0e0aa5dd7478146143c53aa994f9c155af1e790af5efc2235cf ;;
    codec_sup) echo 0b5ae49f8b24b522017257d661ff4799cfd2fe57ebb5331a06658e0b447ef31f ;;
    sai_iso) echo fbae0fd1b4522b6a32d930992619760b10abef928c7479c7627f21b886fe862f ;;
    adc_drv) echo d1ab73ae00926e038120d75aea31be866d68e0eefe8755e3e0268a0eb550fb9d ;;
    supply) echo f67d3da9e18b575bc6912cfdf4d05d3b1bdd07f52dbbb35daa4ff6ac40ba86a2 ;;
    diff) echo 7863c707c3252eccae9a712f9bb9b220d4f2ce94d0aa36d647879fb951f9c6a1 ;;
    panel) echo 34c2d7cab4141687201f039bee2fd5e29f62272d62005bb7cd3c0e7f22d60cd9 ;;
    io) echo e05a72befc2127f8ba29ff497bea2f51e90cfbdcc3e0c511b6848293ccf942ea ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
  case "$1" in
    power) echo 5e14eb3498f4e8df948c5178887f400978590dedba80df3d523c59b5e6d2b0a3 ;;
    seed) echo 95b74408f80253b3587353f22c666153b6a14ede062c5cfa8e2cbe82c8e75580 ;;
    bypass) echo ff2ea0db53beabcacbcd0b9eb8003c6d7743ba2ecd8af6d0c6f54b489e5bc0cb ;;
    audio_in) echo 50bbf04eb309d4a84f3015bd2716dc8c329174e5031be6d60a6b4998d0144228 ;;
    audio_out) echo fd1c0753084fba2e2851907e25fe36ec917328d7a007b64aa17bf3dbc1c315a2 ;;
    codec) echo 23b521877f5996ab0722037a2d1a967e6ba3d73f14bb9a8a1f0df4a0cb60b12e ;;
    codec_sup) echo c125a9faf3fd4d2c66614bfd700af027110bb2c55f24009aaec4cd48d02538e4 ;;
    sai_iso) echo 73b6f59f3185ef09624776f8617969fa2a7c4ab4de5f98b9aae44a1e6e4ed44f ;;
    adc_drv) echo 5b17a0a4d8f749217b09a1f637cde9963f920e83bb964233d329291037fce2ec ;;
    supply) echo 941d0129bdcbd209c396ae2f9ece67a7360f4419b8ac2006a697b97ee0fe2e11 ;;
    diff) echo 4c45f29586114e9d585efcb95aa07ae1b811c8aee1b313ebc6988c6a56474a76 ;;
    panel) echo f52ee74bf6f905b6044253c580642c175e1af0924c276bac9e40773e802e828b ;;
    io) echo fca26b4e9478a64946b4dcfdf41edabb931c1deaddba9ac8646f6e0c5830f8d0 ;;
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=78afd36225d2776f8ed638552b1a74ed89ecfd0b4f802d149da37e456b4c59ac
ROOT=51e9023df2180a5f7c157a6c311dc5dab5dce6dd7a9304521cbb81213dd6bc36
# The project file in two stages: kicad-pro.ts's, the pages' own (the owner's 2026-12-08 verdict cites it), then
# board-settings.ts's, which adds the board's settings (plan Task 7, after that verdict and not covered by it).
PAGES_PRO=b114d7ad32fc7e41be5eeda3fd7c8ae07e81335dbc094f587dbe4aa7a9de300a
ROOT_PRO=974f3f0265465dc85bbfb16284c443600c785caa9133c4d14353f095f60eb8ec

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
#    committed copy. The board declares the root's export (tests/fixtures/h7-seed-bench.net) as its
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

# 2. The library tables: the sym-lib-table names both project symbol libraries in place (design
#    change C4), and the fp-lib-table the junctions' footprint library, which step 3's footprints
#    resolve through. Each must be byte-identical to the committed one.
sh "$here/tools/sym-lib-table.sh" > "$work/sym-lib-table" || fail "sym-lib-table.sh could not write the sym-lib-table"
cmp -s "$work/sym-lib-table" "$drafted/sym-lib-table" || fail "the sym-lib-table this replay makes differs from the committed one"
sh "$here/tools/fp-lib-table.sh" > "$work/fp-lib-table" || fail "fp-lib-table.sh could not write the fp-lib-table"
cmp -s "$work/fp-lib-table" "$drafted/fp-lib-table" || fail "the fp-lib-table this replay makes differs from the committed one"
echo "the committed sym-lib-table and fp-lib-table match the ones this replay makes"

# 3. Each block, by the shared tools (draughting/pages/page.py) and its own layout.py and 02-wire.py,
#    then the model's footprints into its Footprint fields.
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
  # The footprints resolve through the committed project's tables (step 2 holds them to this replay's).
  (cd "$root" && bun "$here/tools/write-footprints.ts" "$drafted" "$work" "$b") || fail "write-footprints.ts $b failed"
  check "$b.kicad_sch" "01 to 06" "$want"
  cmp -s "$work/$b.kicad_sch" "$drafted/$b.kicad_sch" || fail "the replayed $b.kicad_sch differs from the committed $drafted/$b.kicad_sch"
  echo "the replayed $b.kicad_sch is byte-identical to the committed sheet"
}
for b in $BLOCKS; do
  repair_block "$b"
done

# 4. The root, as the box version's: assemble-root.ts's starting text and op-list, the six root-held
#    PWR_FLAGs (root-flags.ts, tools/pwr-flag-homes.ts), their references renamed #FLG01 to #FLG06,
#    every sheet pin's name justified into its box, and the .kicad_pro (no exclusion). Every block
#    sheet must be unchanged by it.
mkdir -p "$work/repair/root"
(cd "$root" && bun tools/draught/assemble-root.ts blank "$board") > "$work/$board.kicad_sch" || fail "assemble-root.ts blank failed"
check "$board.kicad_sch" "assemble-root blank" "$ROOT_BLANK"
(cd "$root" && bun tools/draught/assemble-root.ts ops "$module" h7SeedBench "$board") > "$work/repair/root/01-assemble.json" \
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
(cd "$root" && bun "$pages/kicad-pro.ts" "$drafted" "$work") > "$work/$board.pages.kicad_pro" || fail "kicad-pro.ts failed"
check "$board.pages.kicad_pro" "kicad-pro.ts" "$PAGES_PRO"
# 5. The board's settings (plan Task 7): the fab standard's rules and severities, the Default and Power net classes,
#    and the Power patterns by the names the committed root's netlist gives CR-SEED-POWER-NETCLASS's nets. The root
#    named is the committed one, which the step above holds byte-identical to the replayed root.
(cd "$root" && bun "$here/tools/board-settings.ts" "$work/$board.pages.kicad_pro" "$drafted/$board.kicad_sch") > "$work/$board.kicad_pro" \
  || fail "board-settings.ts failed"
check "$board.kicad_pro" "board-settings.ts" "$ROOT_PRO"
cmp -s "$work/$board.kicad_pro" "$drafted/$board.kicad_pro" || fail "the replayed $board.kicad_pro differs from the committed one"
for b in $BLOCKS; do
  cmp -s "$work/$b.kicad_sch" "$drafted/$b.kicad_sch" || fail "after the root, $b.kicad_sch differs from the committed sheet"
done
echo "every block sheet is unchanged by the root's assembly"
echo "replay.sh: every sha256 reached"
