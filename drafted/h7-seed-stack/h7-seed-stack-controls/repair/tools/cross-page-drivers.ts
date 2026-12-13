/**
 * THE h7-seed-stack-controls NETS WHOSE DRIVER IS ON ANOTHER PAGE - the stack's controls board's own declared table (h7
 * Seed stack plan 2, Task 8, written before any page of the board was verified), copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/cross-page-drivers.ts`) and edited for this board, under
 * CR-MODULE-CROSS-PAGE-DRIVERS and CR-PEDAL-CROSS-PAGE-POWER-DRIVERS (`docs/h7-platform/decisions.md`).
 *
 * NO ENTRY, AND WHY. An entry names a driving pin on another page of the same board, for a net whose only driven pin on a
 * page is an input (`pin_not_driven`) or a power input (`power_pin_not_driven`). The bench's one entry is VA_PROTO,
 * driven by U2's OUT on the power page for the audio pages' op-amps; neither U2 nor any part on VA_PROTO but the header
 * is on this board.
 *
 * The input pins on this board, read from the drafts' lib_symbols (make draw,
 * `build/draw/h7-seed-stack-controls/<block>/<block>.kicad_sch`), are two: Q3's and Q4's gates
 * (`Transistor_FET:Q_NMOS_SGD` pin 2), on the panel page's private nets panel_LED1_G and panel_LED2_G. Each shares its net
 * with two passive pins on the same page (R106 and R107, R109 and R110), as on the box version's panel page, which needed
 * no entry. No pin on the board is a power input (`pwr-flag-homes.ts`). J19's CC, D+, D- and SBU pins
 * (`Connector:USB_C_Receptacle_USB2.0_16P`) are `bidirectional`, which ERC does not require to be driven; the SBU pins
 * carry no-connect markers. The bus page holds only the header's passive pins, so it neither drives nor needs a driver.
 * `checkCrossPageDrivers` holds each entry to the model on every run.
 *
 * DATA ONLY.
 */
import type { CrossPageDriver } from "../../../../../draughting/pages/cross-page-drivers.ts"

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-CROSS-PAGE-DRIVERS"

/** Empty: no net on this board is driven from another of its pages (above). */
export const CROSS_PAGE_DRIVERS: readonly CrossPageDriver[] = []
