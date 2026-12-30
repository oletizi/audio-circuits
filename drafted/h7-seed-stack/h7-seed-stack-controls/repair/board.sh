# The h7-seed-stack-controls board's names and recorded sha256s, read by `replay.sh` beside this file and by
# `drafted/h7-seed-stack/tools/author.sh`. Sourced, never run. The steps are `drafted/h7-seed-stack/tools/board-repair.sh`;
# this board also has `tools/fp-lib-table.sh`, so those steps write and check its fp-lib-table (h7_seed_stack).
board=h7-seed-stack-controls
builder=h7SeedStackControls
module_rel=circuits/h7-seed-stack/drawing/controls.ts
# The network's blocks, in its order.
BLOCKS="panel connectors bus"
# No net of this board is homed on the root in pwr-flag-homes.ts (no pin on the board is a power input), so the root
# carries no PWR_FLAG.
NFLAGS=0

# The drafts make draw writes. panel's and connectors' are this board's own (the stack's two blocks, plan 2 decision 4);
# bus's is the bus draft every stack board shares (drafted/h7-seed-stack/bus-page/README.md).
draft_sha() {
  case "$1" in
    panel) echo d0cd4c70ca26d374988f463c472194af66cddac97f37b6576fbea53920226d87 ;;
    connectors) echo 8e8a01a95612d04aab39574d354cf9f48b01424a45e5ad9abc20f197f6a45e4e ;;
    bus) echo d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
  case "$1" in
    panel) echo a8d43d0f44803edeeb837a1fe67728fa17f54b1f163a2457ba9f7bd6e60888f8 ;;
    connectors) echo 04b89b1d4745b8b4413c8da88dcd45ef17d882f1696fec5b53b2e3167a63cdfa ;;
    bus) echo c4269ce4e098cf9a357bd45ec712961ad9f640a3d0497890533feaccc73c86a6 ;;
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=7d6507ee08d1094b8ed5931c6c4d4868cd36be4abffbd3af25744198de0afb1e
ROOT=0d12ff325652ad46e92c8d957589a60a6ba8ad74879af5476fd81609b0d9657b
PRO=1a4d2b51922c4eab179d950bf75d5bcec6af7fed9e66ed5d60a7634cf53d33fd
