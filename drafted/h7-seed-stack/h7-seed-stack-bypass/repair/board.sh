# The h7-seed-stack-bypass board's names and recorded sha256s, read by `replay.sh` beside this file and by
# `drafted/h7-seed-stack/tools/author.sh`. Sourced, never run. The steps are `drafted/h7-seed-stack/tools/board-repair.sh`.
board=h7-seed-stack-bypass
builder=h7SeedStackBypass
module_rel=circuits/h7-seed-stack/drawing/bypass.ts
# The network's blocks, in its order.
BLOCKS="bypass bus"
# No net of this board is homed on the root in pwr-flag-homes.ts (no pin on the board is a power input), so the root
# carries no PWR_FLAG.
NFLAGS=0

# The drafts make draw writes. bypass's is this board's own (the bench's bypass block less J23-J26, so not the bench's
# draft); bus's is the bus draft every stack board shares (drafted/h7-seed-stack/bus-page/README.md).
draft_sha() {
  case "$1" in
    bypass) echo 5b35ceb607e82d2f1a04d091272c5c4acd1ede5484d3885ea5c664e2d9e91b64 ;;
    bus) echo d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
  case "$1" in
    bypass) echo 67afd01caec1ee76851bc4243a5218a0831930d7cac8751b2efb70ae68c51cca ;;
    bus) echo 9efcc26b1532b7cb2d0991bba3aaa92eca6d81835235f7f3d5ac69bd4ff1849a ;;
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=176cbda7cefa4e58208f355217a4904522e8db4b97786bcbc26a8b5f2b6145dc
ROOT=8c7aec959f098fbd90fd5e1c816e4eab077983ca2541e35c457198b65c59d418
PRO=3c509e57d9aa7a9c78d1504304c3712e69c2feba58e83b35aed4d7f35e3427c1
