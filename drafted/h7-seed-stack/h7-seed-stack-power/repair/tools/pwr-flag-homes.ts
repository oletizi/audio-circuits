/**
 * WHERE EACH h7-seed-stack-power NET'S SINGLE PWR_FLAG LIVES - the stack's power board's own declared table (h7 Seed
 * stack plan 2, Task 5, written before any page of the board was verified), copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/pwr-flag-homes.ts`) and edited for this board, under the controller
 * ruling CR-MODULE-PWR-FLAGS (`docs/h7-platform/decisions.md`): each net carries at most one PWR_FLAG across the whole
 * hierarchy, because two PWR_FLAGs on one net are an ERC `pin_to_pin` error.
 *
 * Keys are this board's root net names (the nets the blocks' ports bind to in `h7SeedStackPower()`,
 * `circuits/h7-seed-stack/drawing/power.ts`); the value is the block page that carries the flag, or `ROOT_SHEET`.
 *
 * WHICH NETS ARE HERE, AND WHY. A net needs a flag when some pin on it is a KiCad power input and nothing on the board
 * has a power output on it. The power inputs on this board are all on the power page, read from the draft's lib_symbols:
 * U1 (`Converter_DCDC:R-78E3.3-0.5`) IN pin 1 and GND pin 2, U2 (`Regulator_Linear:L7812`) IN pin 1 and GND pin 2, and
 * U3's supply unit (`Amplifier_Operational:TLC272`) V+ pin 8 and V- pin 4. The power outputs are U1's OUT (pin 3, on
 * 3V3_PROTO) and U2's OUT (pin 3, on VA_PROTO). The header (J38, J39) and every other part are passive.
 *
 * - GND and VIN_9V have power inputs and no power output, so each takes a flag, as on the bench.
 * - VA_PROTO (U3 pin 8) is driven by U2's OUT on the same page, so it takes no flag; on the bench it needed none either.
 * - The bench's VREF_A and V_MIDI entries are not here: their power inputs (U17; U18 and U19) are on the io board, and
 *   on this board each net has passive pins only (V_MIDI: R3 and TP7 and the header; VREF_A: the header alone).
 *
 * VIN_9V is a port of the power block (Task 2 kept it, mirroring the bench's KEPT_UNCROSSED_PORTS) so that its flag sits
 * on the root, as the bench's does. Every flag is on the root, so no block page draws one.
 *
 * DATA ONLY. The tools that read it are in `draughting/pages/` (`flag-homes.ts` loads and checks it).
 */

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-PWR-FLAGS"

/** The power board's root sheet, as a flag home. */
export const ROOT_SHEET = "root"

/** Board net -> the page carrying its single PWR_FLAG: a block prefix, or `ROOT_SHEET`. */
export const SHARED_FLAG_HOME: Readonly<Record<string, string>> = {
  // U1 pin 2, U2 pin 2 and U3 pin 4 (power_in) on power; the header's GND pins are passive; no power output on GND.
  GND: ROOT_SHEET,
  // U1 pin 1 and U2 pin 1 (IN, power_in) on power; VIN_9V's other pins are passive (D2's cathode, C1, C2, TP3), so no
  // power output is on it.
  VIN_9V: ROOT_SHEET,
}

/** Block -> the private nets its own page flags. Empty: no page flags a net. */
export const PRIVATE_FLAGS: Readonly<Record<string, readonly string[]>> = {}
