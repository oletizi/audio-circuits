/**
 * WHERE EACH h7-seed-prototype NET'S SINGLE PWR_FLAG LIVES - the prototype's own declared table,
 * under the controller ruling CR-MODULE-PWR-FLAGS (`docs/h7-platform/decisions.md`), which the
 * prototype's pages carry unchanged from the h7 module and pedal: each net carries at most one
 * PWR_FLAG across the whole hierarchy, because two PWR_FLAGs on one net are an ERC `pin_to_pin` error.
 *
 * Keys are the PROTOTYPE's net names (the root nets the blocks' ports bind to, `h7SeedPrototype()`);
 * the value is the block page that carries the flag, or `ROOT_SHEET` for the root sheet.
 *
 * WHICH NETS ARE HERE, AND WHY. A net needs a flag when some pin on it is a KiCad power input and
 * nothing anywhere on the board has a power output on it. Each entry was added when a page's ERC
 * under its one-block root reported `power_pin_not_driven` on it (h7 Seed prototype plan, Task 11);
 * the entry's line says which pin. Every flag is on the root, as the pedal's are, so no block page
 * draws one.
 *
 * DATA ONLY. The tools that read it are in `draughting/pages/` (`flag-homes.ts` loads and checks it).
 */

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-PWR-FLAGS"

/** The prototype's root sheet, as a flag home. */
export const ROOT_SHEET = "root"

/** Prototype net -> the page carrying its single PWR_FLAG: a block prefix, or `ROOT_SHEET`. */
export const SHARED_FLAG_HOME: Readonly<Record<string, string>> = {}

/** Block -> the private nets its own page flags. Empty: no page flags a net. */
export const PRIVATE_FLAGS: Readonly<Record<string, readonly string[]>> = {}
