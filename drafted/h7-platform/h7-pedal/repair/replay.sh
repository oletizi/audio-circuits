#!/usr/bin/env bash
# Replay the h7-pedal drawing (design change C3) from a fresh `make draw` to every committed sheet,
# in a work directory, checking every sha256 and every generated op-list on the way. Exits non-zero
# on any mismatch.
#
# It grows one block at a time, as each page is repaired (h7 pedal pages plan, Task 7). Today it
# drafts every page the model holds, checks each draft and its intent against the committed record
# (the drafts of the blocks not yet repaired are checked too, so a model change shows here first),
# and repairs the Task 7a pages, interface and entry, the Task 7b pages, pf and modsw, the Task 7c pages, prail and
# ldo_vmid, the Task 9a pages, the Task 9b pages, the Task 9c pages and the Task 11a pages, by repair_block. Since Task 9a it checks all fifteen drafts (Task 8 built the
# digital and controls group's nine blocks), and since Task 10 all nineteen (Task 10 built the analog group's four). Since
# Task 11b it assembles the root over the nineteen pages and writes its .kicad_pro (step 4), as the module's does.
#
# Copied from drafted/h7-platform/h7-module/repair/replay.sh, its repair_block unchanged; the
# module's power page (its own op-list scripts) has no counterpart here.
#
# Fails loudly: the work directory must be new or empty, every command's status is checked through
# pipes (pipefail), each generated op-list must be byte-identical to the committed one, each
# `akcli draw` must report APPLIED (its dry run also exits 0 having written nothing - TOOLING.md
# step 4), and each repaired block sheet must pass hierarchical-labels.ts's post-condition.
#
# usage: bash replay.sh <new-or-empty-work-dir>
set -eu
set -o pipefail
here="$(cd "$(dirname "$0")" && pwd)"
drafted="$(cd "$here/.." && pwd)"
root="$(cd "$here/../../../.." && pwd)"
akcli="$root/draughting/venv-akcli/bin/akcli"
pages="$root/draughting/pages"
module="$root/circuits/h7-platform/pedal-board.ts"
board=h7-pedal

fail() {
  echo "replay.sh: FAILED - $1" >&2
  exit 1
}

# The drafts make draw writes, one per block, in Network.blocks order.
BLOCKS="entry pf modsw prail ldo_vmid codec_sup codec sai_iso in_fe adc_drv out jacks_byp expr_ref controls_a controls_b fsw_led usb midi_i2c interface"
draft_sha() {
  case "$1" in
    entry) echo 561fc836dbaf7178ab2742b2f7d24edcd8d63647040c78678bd2518b46ddec56 ;;
    pf) echo b7e7c33e37f2650bd183ca26622f52af351459b648ffaf87587cd5d0ebc12abb ;;
    modsw) echo b7d0331996774d07ec11b3d761bdedec98c665bf2a1b12da2aba75dee62f4fa6 ;;
    prail) echo ef60fc61776a0806efbc1d389534dec23494317f53ab8c1c0fddabb18fbd5cb9 ;;
    ldo_vmid) echo 4ab75dd0e2aad78af64d3e949bce37bf81401380570ae5844ef1b8576017d096 ;;
    codec_sup) echo 9390a014569c83cd32908125a65d021e58f18488b79d0f4b4ed6d1f9c4fa723c ;;
    codec) echo 06a886b93ffa8ff1a3bb52a04de5d018f765dbd83031ffc6fb8695f547af1a60 ;;
    sai_iso) echo 8686ecd5ebd920c4e74f9f5d90efe3c8bf074b519669507341d439a73690bb6e ;;
    in_fe) echo 7bc866bc29b99f9a693dc0fbc1e30a6caf500a95c1c894374d08a612a9e45357 ;;
    adc_drv) echo a745a03f71a727e9337fdeeb5f3e2636b76949947b85e6f6b7fdc0e87e6950b0 ;;
    out) echo 2bda188d7584df76a20a7054327bb86939846bcec66535d481d38cac160070dd ;;
    jacks_byp) echo 5652b8ed7bc8febf97f28090871fa51a518304136dee8fcc87bb45f2e8aea8bb ;;
    expr_ref) echo c850a8f2602995833845c1261997bc721ee4b5a7994e3cd76f1892fa8494694d ;;
    controls_a) echo 74224c99b06a91fb19df787204fd1b7ac2965f8711ba172f9d5d77148920da68 ;;
    controls_b) echo 645388b8dfb1b473cc68711b52898714208841062be5523cc8fdef59bb8b751e ;;
    fsw_led) echo 88f1ad86fec322ef31f5263a60a4be09dcc5570aeaf18840b50da4b9ffc9daa7 ;;
    usb) echo 9413b7ab36e0947f4b25542a752f1ab5c03a28def027e82afd0074a2490bff2b ;;
    midi_i2c) echo bb11ba3014f260df8f60200c9e968a62e22c9248cc4cc91c6e6cece0f74a2eb2 ;;
    interface) echo 11fc06bf395a95e524a2406fe24b24a3890dcfa2ea60b95ae4ad498d8d95c6df ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
# The intents committed so far: a block's intent is committed with its page.
REPAIRED="interface entry pf modsw prail ldo_vmid usb midi_i2c fsw_led controls_a controls_b expr_ref codec_sup sai_iso codec jacks_byp in_fe adc_drv out"
PAGE_INTERFACE=963777f3bf9df9c3b5d966ce48c71bf76071f902c716f88a65b07c621b88822a
PAGE_ENTRY=5352fd5b917c96520681efa8421b8b63d9a0f92345156c776044f48708af0736
PAGE_PF=7096a9befaf2e62b42218a2153a34fa317fc9cad0a1ad5e1ae9c0d198a4b2385
PAGE_MODSW=89ed82bcbc60b4e2f075257768f68a4a66370348dc5db4e7c4b9632ca3099dc2
PAGE_PRAIL=f440c0c355718e6e280f955abe1ef8df8f2075cf89d5866f3ef854f90ae15780
PAGE_LDO_VMID=584cdc4ce97d96875c2c2b76a9504e99997eb1a21623668b7feb7202e6f96ecd
PAGE_USB=efe062770501a63ad44dfe33558fcb54f7bd6676b5bab682b25278317aecb653
PAGE_MIDI_I2C=fb12cf76ea6924f8cc1a983c9eaed4f85a004e15e399836941852d0e818afc4f
PAGE_FSW_LED=de6b3e173b854daef218356aa2ade4c1b66cdd5277eed411b969780865fb2021
PAGE_CONTROLS_A=0e01516c5059915c4bc1b9b22d711689c7f5311af0c78d22bbc7cda3fbdd5888
PAGE_CONTROLS_B=cd3f1a0869064b31cd5d9302e188614e4fb6f58e74481c8c2ae342644f0da9db
PAGE_EXPR_REF=f85af0345995f4a4b162ecbe287849ebbcbbdaa6eea9b06f229dab14b011539c
PAGE_CODEC_SUP=9f98870190e4b1207c005494b73ec8fb75f2f48857df9723e612a96902ce3147
PAGE_SAI_ISO=ffc831855bd99856e6c84610169623a34f99ca50e15a834fccb0b23251cff9c8
PAGE_CODEC=1c17ed164ce98f749cb2db3a88f815e59d10ed82d92b5ca5a924952f4c414588
PAGE_JACKS_BYP=2ad7be98ed45efb192ccd5dc4a56f892bc009c6b3c98beb4d3d3a0de7565c489
PAGE_IN_FE=37049f7c8c5bb7894936c2ae6df4e62d10ef8aceaa6d7e939ad224e11bb196d2
PAGE_ADC_DRV=7b35259f9717da2d34344fb030f0ba8d46db3c6001b41a04aa9c092a49da5079
PAGE_OUT=3bd4e4a006bdb52f2bd8bf21b81eafdbc85dc964bfc5285d60c14d06efa4da0a
ROOT_BLANK=70d5c6ba659b35e44d8215c9bcfae33b0caa693e342d76791209e80fd65c47d5
ROOT=d45839b414cced93c076514fc225cbcb82385e20bf55b7454ad9ebbdf5531d37
ROOT_PRO=f2c88fa30a87d948403e3cfd36d4d4e0a52e85a7fe804fb022280d10e28c194b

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

# akcli's stdout and stderr each go to a file in the work directory, both named in the failure, so a
# refusal keeps its reason wherever akcli wrote it. Until the final review's M5 the draw's stdout was
# held in a variable and lost on a non-zero exit: one review run failed naming only an empty stderr.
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

# 1. make draw: one draft per block, each draft checked against the record and each repaired block's
#    intent against its committed copy. Since Task 11b the board declares a "netlist" (the root's
#    export, tests/fixtures/h7-pedal.net), so make draw runs its per-block partition check against it
#    (tools/draught/draw-partition.ts; a refusal stops make draw non-zero, which fails above) and prints
#    no NO INDEPENDENT NETLIST block. Until Task 11b it printed one (design change C2). The drafts are
#    the same bytes either way: each is checked against its recorded sha256 below.
make -C "$root/boards/$board" draw > "$work/make-draw.log" 2>&1 \
  || fail "make -C boards/$board draw failed; see $work/make-draw.log"
if grep -q '^NO INDEPENDENT NETLIST:' "$work/make-draw.log"; then
  fail "make draw printed a NO INDEPENDENT NETLIST block, so it did not read the board's declared netlist"
fi
mkdir -p "$work/repair"
for b in $BLOCKS; do
  cp "$root/build/draw/$board/$b/$b.kicad_sch" "$work/$b.kicad_sch" || fail "make draw wrote no sheet for block $b"
  # Assigned first, so an unrecorded block stops the replay with draft_sha's own message.
  want="$(draft_sha "$b")" || exit 1
  check "$b.kicad_sch" "make draw" "$want"
done
for b in $REPAIRED; do
  cmp -s "$root/build/draw/$board/$b.intent.json" "$here/$b/intent.json" \
    || fail "the intent make draw generated for block $b differs from the committed $b/intent.json - the model has changed since this record"
done
echo "every draft matches its recorded sha256, and every repaired block's intent its committed copy"

# 2. Each repaired block, by the shared tools (draughting/pages/page.py) and its own layout.py and
#    02-wire.py: ports, strokes, place, pins, wire, any private PWR_FLAGs, hierarchical labels, text
#    edits. The ports file is generated first because layout.py may read it.
repair_block() {
  b="$1"
  want="$2"
  mkdir -p "$work/repair/$b"
  (cd "$root" && bun "$pages/ports.ts" "$drafted" "$b") > "$work/repair/$b/ports.json" || fail "ports.ts $b failed"
  same "$b/ports.json"
  python3 "$pages/net_strokes.py" "$work/$b.kicad_sch" > "$work/repair/$b/net_strokes.json" || fail "net_strokes.py $b failed"
  same "$b/net_strokes.json"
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
  if [ -f "$here/$b/03-pwr-flags.py" ]; then
    python3 "$here/$b/03-pwr-flags.py" "$work/repair/$b/pins.json" "$b.kicad_sch" > "$work/repair/$b/03-pwr-flags.json" \
      || fail "03-pwr-flags.py $b failed"
    same "$b/03-pwr-flags.json"
    apply "$b.kicad_sch" "$b/03-pwr-flags.json"
  fi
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
# Task 7a.
repair_block interface "$PAGE_INTERFACE"
repair_block entry "$PAGE_ENTRY"
# Task 7b.
repair_block pf "$PAGE_PF"
repair_block modsw "$PAGE_MODSW"
# Task 7c.
repair_block prail "$PAGE_PRAIL"
repair_block ldo_vmid "$PAGE_LDO_VMID"
# Task 9a.
repair_block usb "$PAGE_USB"
repair_block midi_i2c "$PAGE_MIDI_I2C"
repair_block fsw_led "$PAGE_FSW_LED"
# Task 9b.
repair_block controls_a "$PAGE_CONTROLS_A"
repair_block controls_b "$PAGE_CONTROLS_B"
repair_block expr_ref "$PAGE_EXPR_REF"
# Task 9c.
repair_block codec_sup "$PAGE_CODEC_SUP"
repair_block sai_iso "$PAGE_SAI_ISO"
repair_block codec "$PAGE_CODEC"
# Task 11a.
repair_block jacks_byp "$PAGE_JACKS_BYP"
repair_block in_fe "$PAGE_IN_FE"
repair_block adc_drv "$PAGE_ADC_DRV"
repair_block out "$PAGE_OUT"

# 3. The committed sym-lib-table names the project symbol library IN PLACE in the repository (one
#    copy of each symbol), where a draft's names a copy in its own directory (TOOLING.md C4). Make
#    it here and require it byte-identical to the committed one, and the library it names to exist.
lib_rel="../../../circuits/h7-platform/h7-platform.kicad_sym"
[ -f "$drafted/$lib_rel" ] || fail "the committed sym-lib-table names $lib_rel, which does not exist from the page's directory"
printf '(sym_lib_table\n%s(version 7)\n%s(lib (name "h7-platform")(type "KiCad")(uri "${KIPRJMOD}/%s")(options "")(descr "project library, circuits/h7-platform/h7-platform.kicad_sym"))\n)\n' \
  "$(printf '\t')" "$(printf '\t')" "$lib_rel" > "$work/sym-lib-table" || fail "could not write the sym-lib-table"
cmp -s "$work/sym-lib-table" "$drafted/sym-lib-table" || fail "the sym-lib-table this replay makes differs from the committed one"
echo "the committed sym-lib-table matches the one this replay makes"

# 4. The root (Task 11b), as the module's (its replay.sh step 4): assemble-root.ts's starting text and
#    op-list (US Letter, CR-MODULE-ROOT-FITS-LETTER), the six root-held PWR_FLAGs
#    (draughting/pages/root-flags.ts, CR-MODULE-PWR-FLAGS; 5V_A_CODEC's and VIN_A's on a label of their
#    own, CR-PEDAL-ROOT-FLAG-EDGE-SLOT), their references renamed #FLG01 to #FLG06 (root_flag_refs.py),
#    every sheet pin's name justified into its box (draughting/repair/root_pin_justify.py), and the
#    .kicad_pro with its two ERC exclusions (kicad-pro.ts; CR-PEDAL-LM66100-ST-ERC-ROOT-KEY,
#    CR-PEDAL-ROOT-MIDI-PIN4-ERC). Every block sheet must be unchanged by it.
mkdir -p "$work/repair/root"
(cd "$root" && bun tools/draught/assemble-root.ts blank "$board") > "$work/$board.kicad_sch" || fail "assemble-root.ts blank failed"
check "$board.kicad_sch" "assemble-root blank" "$ROOT_BLANK"
(cd "$root" && bun tools/draught/assemble-root.ts ops "$module" h7Pedal "$board") > "$work/repair/root/01-assemble.json" \
  || fail "assemble-root.ts ops failed"
same root/01-assemble.json
apply "$board.kicad_sch" root/01-assemble.json
(cd "$root" && bun "$pages/root-flags.ts" "$drafted") > "$work/repair/root/02-pwr-flags.json" || fail "root-flags.ts failed"
same root/02-pwr-flags.json
apply "$board.kicad_sch" root/02-pwr-flags.json
python3 "$pages/root_flag_refs.py" "$work/$board.kicad_sch" 6 || fail "root_flag_refs.py failed"
python3 "$root/draughting/repair/root_pin_justify.py" "$work/$board.kicad_sch" "$work/repair/root/01-assemble.json" || fail "root_pin_justify.py failed"
check "$board.kicad_sch" "root, blank to step 5" "$ROOT"
cmp -s "$work/$board.kicad_sch" "$drafted/$board.kicad_sch" || fail "the replayed $board.kicad_sch differs from the committed $drafted/$board.kicad_sch"
echo "the replayed $board.kicad_sch is byte-identical to the committed root"
(cd "$root" && bun "$pages/kicad-pro.ts" "$drafted" "$work") > "$work/$board.kicad_pro" || fail "kicad-pro.ts failed"
check "$board.kicad_pro" "kicad-pro.ts" "$ROOT_PRO"
cmp -s "$work/$board.kicad_pro" "$drafted/$board.kicad_pro" || fail "the replayed $board.kicad_pro differs from the committed one"
echo "the replayed $board.kicad_pro is byte-identical to the committed one"
for b in $BLOCKS; do
  cmp -s "$work/$b.kicad_sch" "$drafted/$b.kicad_sch" || fail "after the root, $b.kicad_sch differs from the committed sheet"
done
echo "every block sheet is unchanged by the root's assembly"
echo "replay.sh: every sha256 reached"
