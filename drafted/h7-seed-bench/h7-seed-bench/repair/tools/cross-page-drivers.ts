/**
 * THE h7-seed-bench NETS WHOSE DRIVER IS ON ANOTHER PAGE - the bench's own declared table, copied
 * from the box version's (h7 Seed bench plan, Task 5),
 * under CR-MODULE-CROSS-PAGE-DRIVERS and CR-PEDAL-CROSS-PAGE-POWER-DRIVERS
 * (`docs/h7-platform/decisions.md`), which the bench's pages carry unchanged.
 *
 * `verify.sh` runs ERC on a block page under a root holding that block alone. A net whose only
 * driven pin on the page is an input (`pin_not_driven`) or a power input (`power_pin_not_driven`),
 * driven by a pin on another page, reports an error the page cannot remove; the one-block root
 * places a stand-in for each entry here (a TestPoint for a signal driver, a PWR_FLAG for a
 * `power_out` one).
 *
 * Declared, never derived: each entry is written from the model (`h7SeedBench()`), with its
 * source, and only for a net ERC reported on a page being verified (the box version's plan, Task 11;
 * the bench's pages reported the same eight until G343, and report this one since;
 * each entry says which page and pin). `checkCrossPageDrivers` holds each entry to the model on every run.
 *
 * - VA_PROTO: audio_in (U4 pin 8) and audio_out (U6 pin 8) reported `power_pin_not_driven`; VA_PROTO is
 *   driven by U2's OUT on the power page, which Regulator_Linear:L7812 types power_out, so its stand-in
 *   is a PWR_FLAG. (The diff page's U16 reported it too, until G343.)
 *
 * The seven other entries the table held (5V_A, 3V3_CODEC, CODEC_RST_N, XO_OUT, DIN_CODEC, VINL, VINR)
 * were the board codec's path's, and went with it (the owner's G343; CR-BENCH-G343 in
 * docs/h7-seed-bench/decisions.md).
 *
 * DATA ONLY.
 */
import type { CrossPageDriver } from "../../../../../draughting/pages/cross-page-drivers.ts"

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-CROSS-PAGE-DRIVERS"

export const CROSS_PAGE_DRIVERS: readonly CrossPageDriver[] = [
  {
    net: "VA_PROTO",
    block: "power",
    designator: "U2",
    pin: "3",
    pinName: "OUT",
    source: "circuits/h7-seed-bench/blocks/power.ts:77 (u_va pin 3 = VA_PROTO; CR-SEED-VA-PROTO); Regulator_Linear:L7812 (CR-SEED-SYMBOLS) types pin 3 power_out, so its stand-in is a PWR_FLAG (CR-PEDAL-CROSS-PAGE-POWER-DRIVERS)",
  },
]
