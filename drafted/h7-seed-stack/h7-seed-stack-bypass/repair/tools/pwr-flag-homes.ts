/**
 * WHERE EACH h7-seed-stack-bypass NET'S SINGLE PWR_FLAG LIVES - the stack's bypass board's own declared table (h7 Seed
 * stack plan 2, Task 6, written before any page of the board was verified), copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/pwr-flag-homes.ts`) and edited for this board, under the controller
 * ruling CR-MODULE-PWR-FLAGS (`docs/h7-platform/decisions.md`): each net carries at most one PWR_FLAG across the whole
 * hierarchy, because two PWR_FLAGs on one net are an ERC `pin_to_pin` error.
 *
 * Keys are this board's root net names (the nets the blocks' ports bind to in `h7SeedStackBypass()`,
 * `circuits/h7-seed-stack/drawing/bypass.ts`); the value is the block page that carries the flag, or `ROOT_SHEET`.
 *
 * WHICH NETS ARE HERE, AND WHY: NONE. A net needs a flag when some pin on it is a KiCad power input and nothing on the
 * board has a power output on it. This board holds two blocks: `bypass` (K1 and K2, `h7-platform:G6K-2`; Q1,
 * `Transistor_FET:Q_NMOS_SGD`; R9 and R10, `Device:R`; D3 and D5, `Diode:1N4148`; D4 and D6, `Device:D_Zener`) and `bus`
 * (the header's two parts J38 and J39, `Connector_Generic:Conn_02x20_Odd_Even` and `Conn_02x19_Odd_Even`). Read from the
 * bypass draft's lib_symbols (make draw, `build/draw/h7-seed-stack-bypass/bypass/bypass.kicad_sch`): every pin of those
 * symbols is `passive` but Q1's gate (pin 2, `input`, on bypass_RELAY_GATE, a private net), so no pin on the board is a
 * power input and no net needs a flag.
 *
 * The bench's four entries are each there for a power-input pin on another of its pages, and none of those parts is on
 * this board: GND (power's U1, U2 and U3; here GND reaches Q1's source, R10 and the header's GND pins, all passive),
 * VIN_9V (power's U1 and U2 IN; not on this board), VREF_A (io's U17; here the header alone) and V_MIDI (io's U18 and
 * U19; here the header alone). The bench's bypass page needed no flag of its own either.
 *
 * DATA ONLY. The tools that read it are in `draughting/pages/` (`flag-homes.ts` loads and checks it).
 */

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-PWR-FLAGS"

/** The bypass board's root sheet, as a flag home. */
export const ROOT_SHEET = "root"

/** Board net -> the page carrying its single PWR_FLAG. Empty: no pin on the board is a power input (above). */
export const SHARED_FLAG_HOME: Readonly<Record<string, string>> = {}

/** Block -> the private nets its own page flags. Empty: no page flags a net. */
export const PRIVATE_FLAGS: Readonly<Record<string, readonly string[]>> = {}
