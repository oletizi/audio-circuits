/**
 * THE h7-carrier NETS WHOSE DRIVER IS ON ANOTHER PAGE - the carrier's own declared table, under the
 * controller ruling CR-MODULE-CROSS-PAGE-DRIVERS (`docs/h7-platform/decisions.md`), and
 * CR-PEDAL-CROSS-PAGE-POWER-DRIVERS, which adds a power net driven by a `power_out` pin on another
 * page. Modelled on `../../../h7-pedal/repair/tools/cross-page-drivers.ts`, whose header explains the
 * one-block root's stand-ins.
 *
 * Declared, never derived: an entry is written here, from the model (`h7Carrier()`), with its source,
 * and only for a net ERC reports on a page being verified. `checkCrossPageDrivers`
 * (`draughting/pages/cross-page-drivers.ts`) holds each entry to the model on every run.
 *
 * The entries are written page by page (h7 carrier loopback plan, Task 5); each says which page's
 * ERC reported it.
 *
 * DATA ONLY; the shared tools read it through the board's drafted directory, and refuse a board
 * without it, naming the file.
 */
import type { CrossPageDriver } from "../../../../../draughting/pages/cross-page-drivers.ts"

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-CROSS-PAGE-DRIVERS"

export const CROSS_PAGE_DRIVERS: readonly CrossPageDriver[] = []
