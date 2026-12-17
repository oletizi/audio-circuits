# The h7-seed-stack-audio-out board's names and recorded sha256s, read by `replay.sh` beside this file and by
# `drafted/h7-seed-stack/tools/author.sh`. Sourced, never run. The steps are `drafted/h7-seed-stack/tools/board-repair.sh`.
board=h7-seed-stack-audio-out
builder=h7SeedStackAudioOut
module_rel=circuits/h7-seed-stack/drawing/audio-out.ts
# The network's blocks, in its order.
BLOCKS="audio_out bus"
# Two nets are homed on the root in pwr-flag-homes.ts (GND, VA_PROTO), so the root carries two PWR_FLAGs.
NFLAGS=2

# The drafts make draw writes. audio_out's is the bench's audio_out draft (the bench's replay.sh, draft_sha audio_out); bus's is the
# bus draft every stack board shares (drafted/h7-seed-stack/bus-page/README.md).
draft_sha() {
  case "$1" in
    audio_out) echo def20cad90f7d69aec1e11d5f6a0540e1009a52c80855e640e3fb10df398b24e ;;
    bus) echo d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
  case "$1" in
    audio_out) echo 12670766634c62fffb58b8136e96d89b9a65feeb289967d00f3c80a1382e10d0 ;;
    bus) echo b5e6ba35b1e3e1def0976bda973351a34f9f9a43fcb40f8fad8ba2e1c7e8c963 ;;
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=553717c2c0febcaafe07437608345ca6e73638d94820d02e22dec5d7761fa7ff
ROOT=2bcec7b62e8a5da9563d58a8639eec496e5390f6b2dfa6e1fcef3da298839d6f
PRO=e62e43723581ced426cf7b40abc306aea321a64a5667a9291837bcdeb6b9c2e5
# The .kicad_pro with the board's settings (plan 4 Task 3), from drafted/h7-seed-stack/tools/board-settings.ts.
settings_board=audio_out
BOARD_PRO=787ff91d7d366b7b81be538ccca321cef23d33a886c6de4884994452cb30754b
