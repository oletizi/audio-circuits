# The h7-seed-stack-io board's names and recorded sha256s, read by `replay.sh` beside this file and by
# `drafted/h7-seed-stack/tools/author.sh`. Sourced, never run. The steps are `drafted/h7-seed-stack/tools/board-repair.sh`.
board=h7-seed-stack-io
builder=h7SeedStackIo
module_rel=circuits/h7-seed-stack/drawing/io.ts
# The network's blocks, in its order.
BLOCKS="io bus"
# Two nets are homed on the root in pwr-flag-homes.ts (GND, VREF_A), so the root carries two PWR_FLAGs; V_MIDI's is on
# the io page (pwr-flag-homes.ts says why).
NFLAGS=2

# The drafts make draw writes. io's is this board's own (the bench's io block less J35, J36, J37 and J19, so not the
# bench's draft); bus's is the bus draft every stack board shares (drafted/h7-seed-stack/bus-page/README.md).
draft_sha() {
  case "$1" in
    io) echo 1063e099de7de462df1213adb82d47ddd445b7c7a363cc79bb668f4d4cbd5599 ;;
    bus) echo d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
  case "$1" in
    io) echo c6e6ea04ee505a9b916beb58ba3fa51813cbfa1305315330c60d959fb8004a3a ;;
    bus) echo b0750ddb435d8ce205b689b3338faf5ec99f894d0562b9892af31d7f44f282c2 ;;
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=08e3ec0cc8db502fdf170e848c1575b01f1956a48134e8549370ed5622fcfa19
ROOT=e08a025b6fb6395b60f4309afdbcfcb66f961816d06ede11ad88ec4b50ee7a9e
PRO=9dd3d4e7a28b2d580a316fd7b4ec1688b298267496c955fe7ec2216bccffec45
