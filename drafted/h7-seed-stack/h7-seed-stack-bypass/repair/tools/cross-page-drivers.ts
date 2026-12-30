/**
 * THE h7-seed-stack-bypass NETS WHOSE DRIVER IS ON ANOTHER PAGE - the stack's bypass board's own declared table (h7 Seed
 * stack plan 2, Task 6, written before any page of the board was verified), copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/cross-page-drivers.ts`) and edited for this board, under
 * CR-MODULE-CROSS-PAGE-DRIVERS and CR-PEDAL-CROSS-PAGE-POWER-DRIVERS (`docs/h7-platform/decisions.md`).
 *
 * NO ENTRY, AND WHY. An entry names a driving pin on another page of the same board, for a net whose only driven pin on a
 * page is an input (`pin_not_driven`) or a power input (`power_pin_not_driven`). The bench's one entry is VA_PROTO,
 * driven by U2's OUT on the power page for the audio pages' op-amps; neither U2 nor any op-amp is on this board, and
 * VA_PROTO reaches only the header here. The one non-passive pin on this board is Q1's gate (pin 2, `input`, read from
 * the bypass draft's lib_symbols), on the private net bypass_RELAY_GATE with R9 and R10 (passive) on the same page, as
 * on the bench's bypass page, which needed no entry. No pin on the board is a power input (`pwr-flag-homes.ts`). The bus
 * page holds only the header's passive pins, so it neither drives nor needs a driver. `checkCrossPageDrivers` holds each
 * entry to the model on every run.
 *
 * DATA ONLY.
 */
import type { CrossPageDriver } from "../../../../../draughting/pages/cross-page-drivers.ts"

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-CROSS-PAGE-DRIVERS"

/** Empty: no net on this board is driven from another of its pages (above). */
export const CROSS_PAGE_DRIVERS: readonly CrossPageDriver[] = []
