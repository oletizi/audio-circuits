/**
 * The h7 Seed stack's audio-out board, drawn (plan 2 Task 4): the board's `make check` test (`boards/h7-seed-stack-audio-out`, kind "pcb";
 * make/board.mk runs tests/circuits/<board>.test.ts). The checks are the stack's shared set (`./h7-seed-stack-drafted.ts`):
 * every sheet against `RECORD.md`, every part once on its block's sheet, the root's export against the board's drawing
 * network, every bus net on the bus page and the root's bus sheet, and the audio_out page the bench's with its title changed.
 */
import { h7SeedStackAudioOut } from "../../circuits/h7-seed-stack/drawing/audio-out.ts"
import { registerStackBoardTests } from "../../tests/circuits/h7-seed-stack-drafted.ts"

registerStackBoardTests({ board: "h7-seed-stack-audio-out", network: h7SeedStackAudioOut, benchPages: ["audio_out"] })
