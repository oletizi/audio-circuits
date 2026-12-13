/**
 * WHERE EACH h7-seed-stack-audio-out NET'S SINGLE PWR_FLAG LIVES - the stack's audio_out board's own declared table (h7 Seed
 * stack plan 2, Task 4, written before any page of the board was verified), copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/pwr-flag-homes.ts`) and edited for this board, under the controller
 * ruling CR-MODULE-PWR-FLAGS (`docs/h7-platform/decisions.md`): each net carries at most one PWR_FLAG across the whole
 * hierarchy, because two PWR_FLAGs on one net are an ERC `pin_to_pin` error.
 *
 * Keys are this board's root net names (the nets the blocks' ports bind to in `h7SeedStackAudioOut()`,
 * `circuits/h7-seed-stack/drawing/audio-out.ts`); the value is the block page that carries the flag, or `ROOT_SHEET`.
 *
 * WHICH NETS ARE HERE, AND WHY. A net needs a flag when some pin on it is a KiCad power input and nothing on the board
 * has a power output on it. On this board the only power inputs are the two TLC2272s' supply pins on the audio_out page
 * (U6 and U7, `Amplifier_Operational:TLC272`, pin 8 V+ and pin 4 V-, both `power_in`); the header (J38, J39) and every
 * other part are passive. Neither supply is made on this board: both arrive through the header from the power board. On
 * the bench, VA_PROTO's driver (U2's OUT, `power_out`) was on another page of the same board, so it was a cross-page
 * driver entry; here that regulator is on another BOARD, so the net has no power output anywhere in this project and
 * takes a flag. Every flag is on the root, as the bench's are, so no block page draws one.
 *
 * DATA ONLY. The tools that read it are in `draughting/pages/` (`flag-homes.ts` loads and checks it).
 */

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-PWR-FLAGS"

/** The audio_out board's root sheet, as a flag home. */
export const ROOT_SHEET = "root"

/** Board net -> the page carrying its single PWR_FLAG: a block prefix, or `ROOT_SHEET`. */
export const SHARED_FLAG_HOME: Readonly<Record<string, string>> = {
  // U6 and U7 pin 4 (V-, power_in) on audio_out; the header's GND pins are passive; no power output on GND on this board.
  GND: ROOT_SHEET,
  // U6 and U7 pin 8 (V+, power_in) on audio_out; VA_PROTO is made on the power board (U2's OUT), reached here through
  // J38.2 and J38.6 (passive), so no power output is on it on this board.
  VA_PROTO: ROOT_SHEET,
}

/** Block -> the private nets its own page flags. Empty: no page flags a net. */
export const PRIVATE_FLAGS: Readonly<Record<string, readonly string[]>> = {}
