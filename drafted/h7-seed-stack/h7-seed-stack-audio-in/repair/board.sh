# The h7-seed-stack-audio-in board's names and recorded sha256s, read by `replay.sh` beside this file and by
# `drafted/h7-seed-stack/tools/author.sh`. Sourced, never run. The steps are `drafted/h7-seed-stack/tools/board-repair.sh`.
board=h7-seed-stack-audio-in
builder=h7SeedStackAudioIn
module_rel=circuits/h7-seed-stack/drawing/audio-in.ts
# The network's blocks, in its order.
BLOCKS="audio_in bus"
# Two nets are homed on the root in pwr-flag-homes.ts (GND, VA_PROTO), so the root carries two PWR_FLAGs.
NFLAGS=2

# The drafts make draw writes. audio_in's is the bench's audio_in draft (the bench's replay.sh, draft_sha audio_in); bus's is the
# bus draft every stack board shares (drafted/h7-seed-stack/bus-page/README.md).
draft_sha() {
  case "$1" in
    audio_in) echo 05c75e5d81bf2a182ecc6c067f7e55e1cee2360bf213f518f3b2c34dbd30497c ;;
    bus) echo d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf ;;
    *) fail "no draft sha256 recorded for block $1" ;;
  esac
}
page_sha() {
  case "$1" in
    audio_in) echo c7a740718fd4716827301ec36e7c32ae5ed42fbe44334e84151734c77477c532 ;;
    bus) echo 775dcbe75333fcc34bffd8d5026c09d1e7a04410d67e474843556dd27856cd0b ;;
    *) fail "no page sha256 recorded for block $1" ;;
  esac
}
ROOT_BLANK=481692cf8bcb21afe7aeb0a17cd882cde52e0b6b4cd90a6a817ef63428811f00
ROOT=fac9d2c4e4a1fc69247677eadd9d1c7de28c22aee9684eb6738b67c954146318
PRO=d44dea61619b033ebed3902f339db6d72aadec61634d29aaca8e7b50a8ff0bd2
# The .kicad_pro with the board's settings (plan 4 Task 3), from drafted/h7-seed-stack/tools/board-settings.ts.
settings_board=audio_in
BOARD_PRO=9edebb1c51ff3a4baa404c1b905e9ad5d8ca6f6c48a9e8d7405c5734d19c6bc7
