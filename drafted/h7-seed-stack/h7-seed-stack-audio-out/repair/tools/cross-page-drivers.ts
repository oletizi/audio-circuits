/**
 * THE h7-seed-stack-audio-out NETS WHOSE DRIVER IS ON ANOTHER PAGE - the stack's audio_out board's own declared table (h7
 * Seed stack plan 2, Task 4), copied from the bench's (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/
 * cross-page-drivers.ts`) and edited for this board, under CR-MODULE-CROSS-PAGE-DRIVERS and
 * CR-PEDAL-CROSS-PAGE-POWER-DRIVERS (`docs/h7-platform/decisions.md`).
 *
 * NO ENTRY, AND WHY. An entry names a driving pin on another page of the same board. The bench's one entry, VA_PROTO
 * driven by U2's OUT on the power page, has no such pin here: U2 is on the power board, not on this one, so VA_PROTO
 * has no driver in this project and takes a PWR_FLAG on the root instead (`pwr-flag-homes.ts`). The bus page holds only
 * the header's passive pins, so it drives nothing either; and the audio_out page's signal inputs (the op-amp inputs) are
 * each on a net with a passive pin, which KiCad counts as a driver. `checkCrossPageDrivers` holds each entry to the model
 * on every run.
 *
 * DATA ONLY.
 */
import type { CrossPageDriver } from "../../../../../draughting/pages/cross-page-drivers.ts"

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-CROSS-PAGE-DRIVERS"

/** Empty: no net on this board is driven from another of its pages (above). */
export const CROSS_PAGE_DRIVERS: readonly CrossPageDriver[] = []
