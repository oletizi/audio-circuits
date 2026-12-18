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
    bypass) echo e24dde55fc6980b920d8bdf3dc710ad5a412c49e50c0de3e718dceab67d57710 ;;
    bus) echo c75a41015e134e354dc2411798fed16043b74e20a5e911d6917655e0ed428577 ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
  case "$1" in
    bypass) echo 3f3511fee138986f5fcb0e5b7e4cb258e9f933085e1e44b446c2e5999e92c6e5 ;;
    bus) echo 52875db9d003251f4844f99fed498cac8b8efa873a435026af4dc6617c4e46ed ;;
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=176cbda7cefa4e58208f355217a4904522e8db4b97786bcbc26a8b5f2b6145dc
ROOT=8c7aec959f098fbd90fd5e1c816e4eab077983ca2541e35c457198b65c59d418
PRO=3c509e57d9aa7a9c78d1504304c3712e69c2feba58e83b35aed4d7f35e3427c1
# The .kicad_pro with the board's settings (plan 4 Task 3), from drafted/h7-seed-stack/tools/board-settings.ts.
settings_board=bypass
BOARD_PRO=407ae2dc68c74df61e9b567ffa77c48dc22c01247f025a9986e5272ac7c34802
