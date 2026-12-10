/**
 * WHERE EACH h7-seed-bench NET'S SINGLE PWR_FLAG LIVES - the bench's own declared table, copied from
 * the box version's (h7 Seed bench plan, Task 5), under the controller ruling CR-MODULE-PWR-FLAGS
 * (`docs/h7-platform/decisions.md`), which the bench's pages carry unchanged from the h7 module and pedal: each net carries at most one
 * PWR_FLAG across the whole hierarchy, because two PWR_FLAGs on one net are an ERC `pin_to_pin` error.
 *
 * Keys are the PROTOTYPE's net names (the root nets the blocks' ports bind to, `h7SeedBench()`);
 * the value is the block page that carries the flag, or `ROOT_SHEET` for the root sheet.
 *
 * WHICH NETS ARE HERE, AND WHY. A net needs a flag when some pin on it is a KiCad power input and
 * nothing anywhere on the board has a power output on it. Each entry was added when a page's ERC
 * under its one-block root reported `power_pin_not_driven` on it (the box version's plan, Task 11;
 * the bench's pages, plan Task 5, report the same six and no other);
 * the entry's line says which pin. Every flag is on the root, as the pedal's are, so no block page
 * draws one.
 *
 * DATA ONLY. The tools that read it are in `draughting/pages/` (`flag-homes.ts` loads and checks it).
 */

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-PWR-FLAGS"

/** The bench's root sheet, as a flag home. */
export const ROOT_SHEET = "root"

/** Bench net -> the page carrying its single PWR_FLAG: a block prefix, or `ROOT_SHEET`. */
export const SHARED_FLAG_HOME: Readonly<Record<string, string>> = {
  // power (U1 GND pin 2, power_in) and every page with a power-input GND pin; no power output on GND.
  GND: ROOT_SHEET,
  // power (U1 IN pin 1; U2 and supply's U15 IN are power_in too); VIN_9V's other pins are passive
  // (D2's cathode, C1, C2, C58).
  VIN_9V: ROOT_SHEET,
  // io (U17 V+ pin 8, power_in); VREF_A reaches the Seed through J2 pin 1 (passive); no power output.
  VREF_A: ROOT_SHEET,
  // io (U18 VCC pin 14, U19 VCC pin 6, power_in); V_MIDI is fed from 3V3_PROTO through the 0 ohm R3
  // (passive), so no power output is on V_MIDI itself.
  V_MIDI: ROOT_SHEET,
  // codec_sup (U9 IN pin 1) and codec (U8 VCC pin 24), power_in; fed from 5V_A through supply's 0 ohm
  // R74 (passive).
  "5V_A_CODEC": ROOT_SHEET,
  // sai_iso (U12 VCC pin 8, power_in); 3V3_D reaches the Seed through J2 pin 18 (passive).
  "3V3_D": ROOT_SHEET,
}

/** Block -> the private nets its own page flags. Empty: no page flags a net. */
export const PRIVATE_FLAGS: Readonly<Record<string, readonly string[]>> = {}
