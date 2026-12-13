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
    bypass) echo 959909106259043096e7e966c0d600154d6b3103d7425726b4bd825c04cb38e4 ;;
    bus) echo d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
  case "$1" in
    bypass) echo f12267b59ffda633874cb9b4c9f230a806e20485e76dd06924abca6a7ec13569 ;;
    bus) echo 9efcc26b1532b7cb2d0991bba3aaa92eca6d81835235f7f3d5ac69bd4ff1849a ;;
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=176cbda7cefa4e58208f355217a4904522e8db4b97786bcbc26a8b5f2b6145dc
ROOT=8c7aec959f098fbd90fd5e1c816e4eab077983ca2541e35c457198b65c59d418
PRO=3c509e57d9aa7a9c78d1504304c3712e69c2feba58e83b35aed4d7f35e3427c1
