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
 * ERC reported it. The carrier and codec_5v pages needed none.
 *
 * The codec_sup page (the pedal's page, copied) added two:
 * - 5V_A_CODEC. U6's IN (pin 1, `power_in`) reported `power_pin_not_driven` under the page's one-block
 *   root; on the carrier 5V_A_CODEC is driven by U12's OUT on the codec_5v page, a `power_out` pin
 *   (h7-platform:TPS7A4901DGN), so its stand-in is a PWR_FLAG (CR-PEDAL-CROSS-PAGE-POWER-DRIVERS). On
 *   the pedal this net was homed on the root instead (its feed was R21, passive); the carrier's
 *   CR-CARRIER-CODEC-SUPPLY puts the LDO's OUT straight on it.
 * - PF_TRIP. Q5's gate (pin 1, `input`) reported `pin_not_driven`. On the carrier nothing drives
 *   PF_TRIP: R43 (the pedal's R_PFTPD) holds it low on the codec_5v page (CR-CARRIER-PF-TRIP, as
 *   amended). R43 pin 1 is passive and `Device:R` names it nothing; KiCad counts a passive pin as
 *   driving an input, and the stand-in is a TestPoint. THIS ENTRY CERTIFIES CONNECTIVITY, NOT DRIVE,
 *   as the pedal's VINL and VINR entries say of theirs: the pull-down is the net's whole circuit by
 *   ruling, and the root's `root-drivers.ts` is what checks R43 pin 1 is on the exported net.
 * The codec page (copied) added six, five as the pedal's entries name them (the same blocks, parts
 * and lines) and VINL/VINR from the carrier's loopback:
 * - 3V3_CODEC (U9's VDD, pin 7, `power_in`), driven by U6's OUT on the codec_sup page (`power_out`):
 *   a PWR_FLAG stand-in. CODEC_RST_N (U9's RST, pin 15), XO_OUT (SCKI1, pin 6) and DIN_CODEC (DIN,
 *   pin 12), each `input`, driven by U8's RESET and U7's OUT (codec_sup) and U11's Y (sai_iso). The
 *   page's 5V_A_CODEC report (U9's VCC, pin 24) is the entry above.
 * - VINL and VINR (U9 pins 25 and 26, `input`), driven from the loopback page: R44 and R48, the
 *   series resistors from VOUTL+ and VOUTR+ (CR-CARRIER-LOOPBACK-ATTENUATOR), pin b = `Device:R` pin 2,
 *   on VINL and VINR. Passive, so these certify connectivity, not drive, as above.
 * The sai_iso page (copied) needed none beyond 3V3_CODEC's (U11's VCC, pin 5).
 *
 * DATA ONLY; the shared tools read it through the board's drafted directory, and refuse a board
 * without it, naming the file.
 */
import type { CrossPageDriver } from "../../../../../draughting/pages/cross-page-drivers.ts"

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-CROSS-PAGE-DRIVERS"

export const CROSS_PAGE_DRIVERS: readonly CrossPageDriver[] = [
  {
    net: "5V_A_CODEC",
    block: "codec_5v",
    designator: "U12",
    pin: "1",
    pinName: "OUT",
    source: "circuits/h7-platform/pedal/ldo-vmid.ts:68 (ldo5v's u_ldo pin 1 OUT = its output), called by circuits/h7-platform/carrier/codec-5v.ts with output 5V_A_CODEC (CR-CARRIER-CODEC-SUPPLY); U12's symbol h7-platform:TPS7A4901DGN types pin 1 power_out (CR-PEDAL-SYMBOL-TPS7A4901), so its stand-in is a PWR_FLAG (CR-PEDAL-CROSS-PAGE-POWER-DRIVERS)",
  },
  {
    net: "PF_TRIP",
    block: "codec_5v",
    designator: "R43",
    pin: "1",
    pinName: "",
    source: "circuits/h7-platform/pedal/pf.ts:64 (r_pftpd, pin a = Device:R pin 1, on PF_TRIP), read into circuits/h7-platform/carrier/codec-5v.ts:67 as the carrier's only PF_TRIP part besides its test pad (CR-CARRIER-PF-TRIP, as amended); Device:R types pin 1 passive and names it nothing",
  },
  {
    net: "3V3_CODEC",
    block: "codec_sup",
    designator: "U6",
    pin: "5",
    pinName: "OUT",
    source: "circuits/h7-platform/pedal/codec-sup.ts:42 (u_cvdd pin 5 OUT = 3V3_CODEC; analog.md:387, R-30); U6's symbol h7-platform:TPS7A2433DBV types pin 5 power_out (CR-PEDAL-SYMBOL-TPS7A2433), so its stand-in is a PWR_FLAG (CR-PEDAL-CROSS-PAGE-POWER-DRIVERS)",
  },
  {
    net: "CODEC_RST_N",
    block: "codec_sup",
    designator: "U8",
    pin: "2",
    pinName: "~{RESET}",
    source: "circuits/h7-platform/pedal/codec-sup.ts:51 (u_crst pin 2, open-drain RESET on CODEC_RST_N; analog.md:407, R-31); h7-platform:TLV803EA30DBZR types pin 2 open_collector (CR-PEDAL-SYMBOL-TLV803EA29)",
  },
  {
    net: "XO_OUT",
    block: "codec_sup",
    designator: "U7",
    pin: "3",
    pinName: "OUT",
    source: "circuits/h7-platform/pedal/codec-sup.ts:48 (u_xo pin 3 OUT = XO_OUT; analog.md:374 and :383, R-29); Oscillator:SG-5032CAN types pin 3 output (CR-PEDAL-SYMBOL-SG-210STF)",
  },
  {
    net: "DIN_CODEC",
    block: "sai_iso",
    designator: "U11",
    pin: "4",
    pinName: "Y",
    source: "circuits/h7-platform/pedal/sai-iso.ts:61 (u_iso_c pin 4, Y, on DIN_CODEC; architecture.md:256, R-10); h7-platform:SN74LVC1G34DBV types pin 4 output (CR-PEDAL-SYMBOL-SN74LVC1G34)",
  },
  {
    net: "VINL",
    block: "loopback",
    designator: "R44",
    pin: "2",
    pinName: "",
    source: "circuits/h7-platform/carrier/loopback.ts:52 (r_series_l, pin b = Device:R pin 2, on VINL: VOUTL+ through 10.2 kOhm to VINL; CR-CARRIER-LOOPBACK-ATTENUATOR); Device:R types pin 2 passive and names it nothing",
  },
  {
    net: "VINR",
    block: "loopback",
    designator: "R48",
    pin: "2",
    pinName: "",
    source: "circuits/h7-platform/carrier/loopback.ts:52 (r_series_r, pin b = Device:R pin 2, on VINR: VOUTR+ through 10.2 kOhm to VINR; CR-CARRIER-LOOPBACK-ATTENUATOR); Device:R types pin 2 passive and names it nothing",
  },
]
