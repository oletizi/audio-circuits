/**
 * THE h7-seed-stack-seed NETS WHOSE DRIVER IS ON ANOTHER PAGE - the stack's seed board's own declared table (h7 Seed
 * stack plan 2, Task 3, step 0), copied from the bench's (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/
 * cross-page-drivers.ts`) and edited for this board, under CR-MODULE-CROSS-PAGE-DRIVERS and
 * CR-PEDAL-CROSS-PAGE-POWER-DRIVERS (`docs/h7-platform/decisions.md`).
 *
 * `verify.sh` runs ERC on a block page under a root holding that block alone. A net whose only driven pin on the page is
 * an input (`pin_not_driven`) or a power input (`power_pin_not_driven`), driven by a pin on another page, reports an
 * error the page cannot remove; the one-block root places a stand-in for each entry here.
 *
 * NO ENTRY, AND WHY. This board's two pages, `seed` (J1, J2: `Connector_Generic:Conn_01x20`; TP14, TP15:
 * `Connector:TestPoint`) and `bus` (J38, J39: `Connector_Generic:Conn_02x20_Odd_Even`, `Conn_02x19_Odd_Even`), carry
 * only `passive` pins, so no pin on either page is an input or a power input and ERC has nothing to report as undriven.
 * The bench's one entry, VA_PROTO, is there for the op-amps' power inputs on its audio_in and audio_out pages (U4, U6),
 * which are not on this board; here VA_PROTO reaches only the header's passive pins J38.2 and J38.6.
 *
 * Declared from the network before this board's root exists (Task 4 builds it; ruling R1: Task 4 may amend this table).
 * `checkCrossPageDrivers` holds each entry to the model on every run.
 *
 * DATA ONLY.
 */
import type { CrossPageDriver } from "../../../../../draughting/pages/cross-page-drivers.ts"

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-CROSS-PAGE-DRIVERS"

/** Empty: no page of this board has an input or power-input pin (above). */
export const CROSS_PAGE_DRIVERS: readonly CrossPageDriver[] = []
