/**
 * WHERE EACH h7-seed-stack-seed NET'S SINGLE PWR_FLAG LIVES - the stack's seed board's own declared table (h7 Seed stack
 * plan 2, Task 3, step 0), copied from the bench's (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/pwr-flag-homes.ts`)
 * and edited for this board, under the controller ruling CR-MODULE-PWR-FLAGS (`docs/h7-platform/decisions.md`): each net
 * carries at most one PWR_FLAG across the whole hierarchy, because two PWR_FLAGs on one net are an ERC `pin_to_pin` error.
 *
 * Keys are the seed board's root net names (the nets the blocks' ports bind to in `h7SeedStackSeed()`,
 * `circuits/h7-seed-stack/drawing/seed.ts`); the value is the block page that carries the flag, or `ROOT_SHEET`.
 *
 * WHICH NETS ARE HERE, AND WHY: NONE. A net needs a flag when some pin on it is a KiCad power input and nothing on the
 * board has a power output on it. This board holds two blocks: `seed` (the Seed's two sockets J1 and J2,
 * `Connector_Generic:Conn_01x20`, and the test pads TP14 and TP15, `Connector:TestPoint`) and `bus` (the header's two
 * parts J38 and J39, `Connector_Generic:Conn_02x20_Odd_Even` and `Conn_02x19_Odd_Even`). Every pin of those four symbols
 * is `passive`, so no pin on the board is a power input and no net needs a flag. The bench's four entries are each
 * there for a power-input pin on another of its pages (power's U1, io's U17, U18 and U19), and none of those parts is on
 * this board: VREF_A and GND reach only passive pins here (J2.1, TP15, J38.8, J38.12; J1.20, J2.20 and the header's
 * GND pins), and VIN_9V and V_MIDI are not on this board's seed or bus page as a power input.
 *
 * Declared from the network before this board's root exists (Task 4 builds it; ruling R1: Task 4 may amend this table
 * once its root's ERC has run).
 *
 * DATA ONLY. The tools that read it are in `draughting/pages/` (`flag-homes.ts` loads and checks it).
 */

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-PWR-FLAGS"

/** The seed board's root sheet, as a flag home. */
export const ROOT_SHEET = "root"

/** Seed board net -> the page carrying its single PWR_FLAG. Empty: no pin on the board is a power input (above). */
export const SHARED_FLAG_HOME: Readonly<Record<string, string>> = {}

/** Block -> the private nets its own page flags. Empty: no page flags a net. */
export const PRIVATE_FLAGS: Readonly<Record<string, readonly string[]>> = {}
