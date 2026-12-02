/**
 * THE h7-seed-prototype NETS WHOSE DRIVER IS ON ANOTHER PAGE - the prototype's own declared table,
 * under CR-MODULE-CROSS-PAGE-DRIVERS and CR-PEDAL-CROSS-PAGE-POWER-DRIVERS
 * (`docs/h7-platform/decisions.md`), which the prototype's pages carry unchanged.
 *
 * `verify.sh` runs ERC on a block page under a root holding that block alone. A net whose only
 * driven pin on the page is an input (`pin_not_driven`) or a power input (`power_pin_not_driven`),
 * driven by a pin on another page, reports an error the page cannot remove; the one-block root
 * places a stand-in for each entry here (a TestPoint for a signal driver, a PWR_FLAG for a
 * `power_out` one).
 *
 * Declared, never derived: each entry is written from the model (`h7SeedPrototype()`), with its
 * source, and only for a net ERC reported on a page being verified (h7 Seed prototype plan,
 * Task 11). `checkCrossPageDrivers` holds each entry to the model on every run.
 *
 * DATA ONLY.
 */
import type { CrossPageDriver } from "../../../../../draughting/pages/cross-page-drivers.ts"

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-CROSS-PAGE-DRIVERS"

export const CROSS_PAGE_DRIVERS: readonly CrossPageDriver[] = []
