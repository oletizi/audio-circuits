/**
 * WHERE EACH h7-seed-stack-io NET'S SINGLE PWR_FLAG LIVES - the stack's io board's own declared table (h7 Seed stack plan
 * 2, Task 7, written before any page of the board was verified), copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/pwr-flag-homes.ts`) and edited for this board, under the controller
 * ruling CR-MODULE-PWR-FLAGS (`docs/h7-platform/decisions.md`): each net carries at most one PWR_FLAG across the whole
 * hierarchy, because two PWR_FLAGs on one net are an ERC `pin_to_pin` error.
 *
 * Keys are this board's root net names (the nets the blocks' ports bind to in `h7SeedStackIo()`,
 * `circuits/h7-seed-stack/drawing/io.ts`); the value is the block page that carries the flag, or `ROOT_SHEET`.
 *
 * WHICH NETS ARE HERE, AND WHY. A net needs a flag when some pin on it is a KiCad power input and nothing on the board
 * has a power output on it. The power inputs on this board are all on the io page, read from the io draft's lib_symbols
 * (make draw, `build/draw/h7-seed-stack-io/io/io.kicad_sch`): U17's supply unit (`Amplifier_Operational:MCP6002-xP`) V+
 * pin 8 and V- pin 4, U18's supply unit (`74xx:74LS125`) VCC pin 14 and GND pin 7, and U19 (`Isolator:H11L1`) pins 6 and
 * 5. No pin on the board is a power output: the outputs there are U17's pins 1 and 7 (`output`), U18's Y pins
 * (`tri_state`) and U19's pin 4 (`output`), none on a supply net, and the header (J38, J39) and every other part are
 * passive.
 *
 * - GND (U17 pin 4, U18 pin 7, U19 pin 5), VREF_A (U17 pin 8) and V_MIDI (U18 pin 14, U19 pin 6) each have a power input
 *   and no power output, so each takes a flag, as on the bench, where these three entries are for these same pins.
 * - The bench's VIN_9V entry is not here: its power inputs (U1 and U2 IN) are on the power board, and VIN_9V is not a net
 *   of this board.
 *
 * GND's and VREF_A's flags are on the root, as the bench's are. V_MIDI'S FLAG IS ON THE io PAGE, NOT THE ROOT, and this is
 * the one entry changed after the table was first committed (before any verify.sh on the board): the root's fixed flag
 * rules (`draughting/pages/root-flags.ts`, CR-MODULE-ROOT-FITS-LETTER and CR-PEDAL-ROOT-FLAG-EDGE-SLOT) have no place for
 * a third flag here. This root holds two sheets, io and bus, each with one west edge; GND, VREF_A and V_MIDI are a middle
 * pin of both edges (pins in port-name order), so none takes rule 1, and rule 2 has two edge slots for three nets. It
 * seats GND (io's slot) and VREF_A (bus's), in name order, and refused V_MIDI by name: "no stub label of V_MIDI is the
 * top or bottom pin of its sheet edge, and every edge carrying V_MIDI already has a flag at its top pin or in its slot
 * above it". CR-MODULE-PWR-FLAGS lets a net's single flag live on a block page (the module's GND is on its power page),
 * and V_MIDI's power inputs are both on the io page, so its flag is there, at V_MIDI's label (layout.py's PWR_FLAGS,
 * placed by `repair/io/02-wire.py`); the shared root rules are unchanged.
 *
 * DATA ONLY. The tools that read it are in `draughting/pages/` (`flag-homes.ts` loads and checks it).
 */

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-PWR-FLAGS"

/** The io board's root sheet, as a flag home. */
export const ROOT_SHEET = "root"

/** Board net -> the page carrying its single PWR_FLAG: a block prefix, or `ROOT_SHEET`. */
export const SHARED_FLAG_HOME: Readonly<Record<string, string>> = {
  // io (U17 pin 4, U18 pin 7, U19 pin 5, power_in); the header's GND pins are passive; no power output on GND.
  GND: ROOT_SHEET,
  // io (U17 V+ pin 8, power_in); VREF_A's other pins here are passive (D10's anode, C82, R118, the header); no power
  // output.
  VREF_A: ROOT_SHEET,
  // io (U18 VCC pin 14, U19 pin 6, power_in); V_MIDI's other pins here are passive (R121, R122, R129, Q5's source, C85,
  // C86, the header); it is fed on the power board, so no power output is on it here. On the io page, not the root
  // (above: the root's rules seat two flags here, not three).
  V_MIDI: "io",
}

/** Block -> the private nets its own page flags. Empty: no page flags a net. */
export const PRIVATE_FLAGS: Readonly<Record<string, readonly string[]>> = {}
