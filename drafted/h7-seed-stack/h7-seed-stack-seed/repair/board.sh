# The h7-seed-stack-seed board's names and recorded sha256s, read by `replay.sh` beside this file and by
# `drafted/h7-seed-stack/tools/author.sh`. Sourced, never run. The steps are `drafted/h7-seed-stack/tools/board-repair.sh`.
board=h7-seed-stack-seed
builder=h7SeedStackSeed
module_rel=circuits/h7-seed-stack/drawing/seed.ts
# The network's blocks, in its order.
BLOCKS="seed bus"
# No net of this board is homed on the root in pwr-flag-homes.ts, so the root carries no PWR_FLAG.
NFLAGS=0

# The drafts make draw writes. seed's is the bench's seed draft (the bench's replay.sh, draft_sha seed); bus's is the
# bus draft every stack board shares (drafted/h7-seed-stack/bus-page/README.md).
draft_sha() {
  case "$1" in
    seed) echo 4a21723cda42b5182c06c6644f40ea7c7b8cefe6c62c85e4273bc8894c31740d ;;
    bus) echo c75a41015e134e354dc2411798fed16043b74e20a5e911d6917655e0ed428577 ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
  case "$1" in
    seed) echo c6933d2a1a9e3eb542cf21a48266769829332c565470334fbc8b51bbfbfd178c ;;
    bus) echo 5d26974a8e58f5ae05caa76e629e9049bb3660a0e810085c4318aa5464891e4b ;;
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=b7629d68c3af0e2b73820ad4ff7da3241f3fee5bb2dc0520752f2166db929161
ROOT=0acd12394d2285f5dfc05f55db1eeecbe5ccbd720dfca1e3bf01e046ea6443e5
PRO=f6b0b988be960d3f1cb443b7a5caa412ee3fbb2549b86aa1d5e3cfdc5ac736fd
# The .kicad_pro with the board's settings (plan 4 Task 3), from drafted/h7-seed-stack/tools/board-settings.ts.
settings_board=seed
BOARD_PRO=704d90b68d51d274e9c0eafcc961519fa964c1396f4e2393d0896c0d8da5a2fe
