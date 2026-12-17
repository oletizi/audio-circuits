# The h7-seed-stack-power board's names and recorded sha256s, read by `replay.sh` beside this file and by
# `drafted/h7-seed-stack/tools/author.sh`. Sourced, never run. The steps are `drafted/h7-seed-stack/tools/board-repair.sh`.
board=h7-seed-stack-power
builder=h7SeedStackPower
module_rel=circuits/h7-seed-stack/drawing/power.ts
# The network's blocks, in its order.
BLOCKS="power bus"
# Two nets are homed on the root in pwr-flag-homes.ts (GND, VIN_9V), so the root carries two PWR_FLAGs.
NFLAGS=2

# The drafts make draw writes. power's is this board's own (the bench's power block less J22, so not the bench's draft);
# bus's is the bus draft every stack board shares (drafted/h7-seed-stack/bus-page/README.md).
draft_sha() {
  case "$1" in
    power) echo 0e1b10e657d756d39da388182a3f2ec5831a73e23e58ab9724caa091d71648bb ;;
    bus) echo d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
  case "$1" in
    power) echo d6d63982d891bee102090f9eb8cfa39bbf3f3743a9acf0e789a71647afd8bf5c ;;
    bus) echo a417755c043ff0d01e2b52545ea7c155674ecf7bed1707e51c8ff4888364e1ff ;;
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=f570a2c8f3a55c3ca418181021d231555af0e6f3f3522fc6576b2fc411fefbf0
ROOT=da59ded9929540095fbc3680eedf48a707f20d6a488876754cc150da5626afdb
PRO=ddb107542f6444318219ab7b04efd455553233cc14e33ba2c8c1e69114fc9fda
# The .kicad_pro with the board's settings (plan 4 Task 3), from drafted/h7-seed-stack/tools/board-settings.ts.
settings_board=power
BOARD_PRO=f6dfe4ee12fdd8f191fd52ff693d0917d33a725f91cb85da64b01171d07b3c4e
