/**
 * WHERE EACH h7-seed-stack-controls NET'S SINGLE PWR_FLAG LIVES - the stack's controls board's own declared table (h7 Seed
 * stack plan 2, Task 8, written before any page of the board was verified), copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/pwr-flag-homes.ts`) and edited for this board, under the controller
 * ruling CR-MODULE-PWR-FLAGS (`docs/h7-platform/decisions.md`): each net carries at most one PWR_FLAG across the whole
 * hierarchy, because two PWR_FLAGs on one net are an ERC `pin_to_pin` error.
 *
 * Keys are this board's root net names (the nets the blocks' ports bind to in `h7SeedStackControls()`,
 * `circuits/h7-seed-stack/drawing/controls.ts`); the value is the block page that carries the flag, or `ROOT_SHEET`.
 *
 * WHICH NETS ARE HERE, AND WHY: NONE. A net needs a flag when some pin on it is a KiCad power input and nothing on the
 * board has a power output on it. This board holds three blocks, read from their drafts' lib_symbols (make draw,
 * `build/draw/h7-seed-stack-controls/<block>/<block>.kicad_sch`), and no pin of any of their symbols is a power input
 * (or a power output):
 * - `panel`: `Device:R`, `Device:C`, `Device:R_Potentiometer`, `Device:LED` and `Switch:SW_SPDT`, every pin `passive`;
 *   `Transistor_FET:Q_NMOS_SGD` (Q3, Q4), pins 1 and 3 `passive` and the gate, pin 2, `input` (on panel_LED1_G and
 *   panel_LED2_G, private nets; `cross-page-drivers.ts`).
 * - `connectors`: `Connector:Barrel_Jack_Switch` (J3), `Connector_Audio:AudioJack3_SwitchTR` (J4-J7, J16) and
 *   `Connector_Audio:AudioJack3` (J17, J18), every pin `passive`; `Connector:USB_C_Receptacle_USB2.0_16P` (J19), its
 *   GND, VBUS and SHIELD pins `passive` and its CC, D+, D- and SBU pins `bidirectional`.
 * - `bus`: the header's two parts J38 and J39 (`Connector_Generic:Conn_02x20_Odd_Even`, `Conn_02x19_Odd_Even`), every pin
 *   `passive`.
 *
 * The bench's four entries are each there for a power-input pin on one of its pages, and none of those parts is on this
 * board: GND (power's U1, U2 and U3, io's U17, U18 and U19; here GND reaches only passive pins: the panel's resistors,
 * capacitors, pots, switches and Q3's and Q4's sources, the jacks' sleeves, J3 pin 1, J19's GND pins, and the header),
 * VIN_9V (power's U1 and U2 IN; not a net of this board), VREF_A (io's U17; here the pots' pin 3 and the header, all
 * passive) and V_MIDI (io's U18 and U19; here the header alone). The box version's panel page, from which this board's
 * panel page is drawn, carries no flag either (its `layout.py`, `PWR_FLAGS = 0`).
 *
 * DATA ONLY. The tools that read it are in `draughting/pages/` (`flag-homes.ts` loads and checks it).
 */

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-PWR-FLAGS"

/** The controls board's root sheet, as a flag home. */
export const ROOT_SHEET = "root"

/** Board net -> the page carrying its single PWR_FLAG. Empty: no pin on the board is a power input (above). */
export const SHARED_FLAG_HOME: Readonly<Record<string, string>> = {}

/** Block -> the private nets its own page flags. Empty: no page flags a net. */
export const PRIVATE_FLAGS: Readonly<Record<string, readonly string[]>> = {}
