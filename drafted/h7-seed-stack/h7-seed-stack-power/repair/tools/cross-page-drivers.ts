/**
 * THE h7-seed-stack-power NETS WHOSE DRIVER IS ON ANOTHER PAGE - the stack's power board's own declared table (h7 Seed
 * stack plan 2, Task 5), copied from the bench's (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/
 * cross-page-drivers.ts`) and edited for this board, under CR-MODULE-CROSS-PAGE-DRIVERS and
 * CR-PEDAL-CROSS-PAGE-POWER-DRIVERS (`docs/h7-platform/decisions.md`).
 *
 * NO ENTRY, AND WHY. An entry names a driving pin on another page of the same board, for a net whose only driven pin on a
 * page is an input or a power input. The bench's one entry is VA_PROTO, driven by U2's OUT on the power page for the
 * audio pages' op-amps. On this board U2 and every power input on VA_PROTO (U3 pin 8) are on the same page, the power
 * page, so no page needs a driver from another. The bus page holds only the header's passive pins, so it neither drives
 * nor needs one. GND and VIN_9V have no driver anywhere on the board and take root PWR_FLAGs instead
 * (`pwr-flag-homes.ts`). `checkCrossPageDrivers` holds each entry to the model on every run.
 *
 * DATA ONLY.
 */
import type { CrossPageDriver } from "../../../../../draughting/pages/cross-page-drivers.ts"

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-CROSS-PAGE-DRIVERS"

/** Empty: no net on this board is driven from another of its pages (above). */
export const CROSS_PAGE_DRIVERS: readonly CrossPageDriver[] = []
