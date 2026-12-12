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
 * the bench's pages report the same eight;
 * each entry says which page and pin). `checkCrossPageDrivers` holds each entry to the model on every run.
 *
 * - VA_PROTO: audio_in (U4 pin 8), audio_out (U6 pin 8) and diff (U16 pin 8) reported
 *   `power_pin_not_driven`; VA_PROTO is driven by U2's OUT on the power page, which
 *   Regulator_Linear:L7812 types power_out, so its stand-in is a PWR_FLAG.
 * - 5V_A: adc_drv (U14 pin 8) reported `power_pin_not_driven`; 5V_A is driven by U15's OUT on the
 *   supply page (h7-platform:TPS7A4901DGN, power_out).
 * - 3V3_CODEC: codec (U8 pin 7) and sai_iso (U13 pin 5) reported `power_pin_not_driven`; driven by
 *   U9's OUT on the codec_sup page (h7-platform:TPS7A2433DBV, power_out).
 * - CODEC_RST_N, XO_OUT, DIN_CODEC, VINL, VINR: the codec page's U8 pins 15, 6, 12, 25 and 26 (inputs)
 *   reported `pin_not_driven`, as on the h7 pedal's codec page (whose table has the same five, the same
 *   blocks, under the pedal's designators): driven by U11's RESET and U10's OUT on codec_sup, U13's Y
 *   on sai_iso, and R66's and R71's pin 2 (R_O) on adc_drv. The two R_O entries certify connectivity,
 *   not drive, as the pedal's table says of its own (CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED).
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
  {
    net: "5V_A",
    block: "supply",
    designator: "U15",
    pin: "1",
    pinName: "OUT",
    source: "circuits/h7-seed-bench/blocks/codec-path.ts (supply, u_ldo pin 1 OUT = 5V_A, the pedal's ldo-vmid.ts:68 part); h7-platform:TPS7A4901DGN types pin 1 power_out",
  },
  {
    net: "3V3_CODEC",
    block: "codec_sup",
    designator: "U9",
    pin: "5",
    pinName: "OUT",
    source: "circuits/h7-platform/pedal/codec-sup.ts:42 (u_cvdd pin 5 OUT = 3V3_CODEC), included by circuits/h7-seed-bench/blocks/codec-path.ts; h7-platform:TPS7A2433DBV types pin 5 power_out",
  },
  {
    net: "CODEC_RST_N",
    block: "codec_sup",
    designator: "U11",
    pin: "2",
    pinName: "~{RESET}",
    source: "circuits/h7-platform/pedal/codec-sup.ts:51 (u_crst pin 2, open-drain RESET on CODEC_RST_N); h7-platform:TLV803EA30DBZR types pin 2 open_collector",
  },
  {
    net: "XO_OUT",
    block: "codec_sup",
    designator: "U10",
    pin: "3",
    pinName: "OUT",
    source: "circuits/h7-platform/pedal/codec-sup.ts:48 (u_xo pin 3 OUT = XO_OUT); Oscillator:SG-5032CAN types pin 3 output",
  },
  {
    net: "DIN_CODEC",
    block: "sai_iso",
    designator: "U13",
    pin: "4",
    pinName: "Y",
    source: "circuits/h7-platform/pedal/sai-iso.ts:61 (u_iso_c pin 4, Y, on DIN_CODEC); h7-platform:SN74LVC1G34DBV types pin 4 output",
  },
  {
    net: "VINL",
    block: "adc_drv",
    designator: "R66",
    pin: "2",
    pinName: "",
    source: "circuits/h7-platform/pedal/adc-drv.ts (r_o_l, pin b = Device:R pin 2, on VINL; schematic-checklist.md:162, AIO-12), included by circuits/h7-seed-bench/blocks/codec-path.ts; Device:R types pin 2 passive and names it nothing",
  },
  {
    net: "VINR",
    block: "adc_drv",
    designator: "R71",
    pin: "2",
    pinName: "",
    source: "circuits/h7-platform/pedal/adc-drv.ts (r_o_r, pin b = Device:R pin 2, on VINR; schematic-checklist.md:162, AIO-12), included by circuits/h7-seed-bench/blocks/codec-path.ts; Device:R types pin 2 passive and names it nothing",
  },
]
