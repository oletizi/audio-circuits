/**
 * WHERE EACH h7-carrier NET'S SINGLE PWR_FLAG LIVES - the carrier's own declared table, under the
 * controller ruling CR-MODULE-PWR-FLAGS (`docs/h7-platform/decisions.md`), which the carrier's pages
 * carry as the pedal's do: each net carries at most one PWR_FLAG across the whole hierarchy, because
 * two PWR_FLAGs on one net are an ERC `pin_to_pin` error (power output to power output).
 *
 * Keys are the CARRIER's net names (the root nets the blocks' ports bind to, `h7Carrier()`); the
 * value is the block page that carries the flag, or `ROOT_SHEET` for the carrier's root sheet.
 *
 * WHICH NETS ARE HERE, AND WHY. A net needs a flag when some pin on it is a KiCad power input and
 * nothing anywhere on the carrier has a power output on it. The table is written page by page, as
 * each page is drawn (h7 carrier loopback plan, Task 5), from that page's ERC report under its
 * one-block root, as the pedal's was (`../../../h7-pedal/repair/tools/pwr-flag-homes.ts`).
 *
 * The carrier page (cut one) added:
 * - GND, on the ROOT. Under the carrier page's one-block root, `kicad-cli sch erc` reported
 *   `power_pin_not_driven` on U1's GND (pin 5, `power_in`, h7-platform:TS3USB221RSER). Survey of
 *   h7Carrier()'s six block drafts (each pin's type read from the draft's embedded lib_symbols): GND's
 *   non-passive pins are U1's GND (power_in) and S (input), U12's GND (codec_5v), U6's, U7's and U8's
 *   (codec_sup), U9's four (codec) and U10's and U11's (sai_iso), all power_in; no power output. The
 *   flat page carried its GND flag on its own sheet (`../carrier/flat/layout.py`, #FLG02); a block
 *   page draws no power symbol (CR-MODULE-PAGE-RAILS), so its one flag goes on the root.
 * - 3V3_D, on the ROOT. Under the same root U1's VCC (pin 10, `power_in`) reported
 *   `power_pin_not_driven`. Same survey: 3V3_D's non-passive pins are U1's VCC and U10's VCC
 *   (sai_iso), both power_in; every other pin (J2 and J4 pin 18, C1, J7 pin 1, R1, TP2, C42) is
 *   passive; no power output.
 * The codec_5v page added:
 * - VIN_IN, on the ROOT. Under the codec_5v page's one-block root, `kicad-cli sch erc` reported
 *   `power_pin_not_driven` on U12's IN (pin 8, `power_in`, h7-platform:TPS7A4901DGN). Same survey:
 *   VIN_IN's non-passive pins are U12's IN (power_in) and EN (pin 5, input); J5 pin 1, F1 and C44 are
 *   passive; no power output. VIN_IN is the bench supply's pin, ahead of F1
 *   (CR-CARRIER-CODEC-SUPPLY).
 * On the carrier page, VBUS, VIN_MOD and VREF_A need none: with the flat page's VBUS flag kept, a control
 *   copy of the page without it reported only the two errors above, and none on VBUS (U2's VBUS pin 5
 *   is `passive` in the embedded `Power_Protection:USBLC6-2SC6`).
 *
 * DATA ONLY. The tools that read it are in `draughting/pages/` (`flag-homes.ts` loads and checks it),
 * each given this board's drafted directory. A board without this file is refused by those tools,
 * naming it.
 */

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-PWR-FLAGS"

/** The carrier's root sheet, as a flag home. */
export const ROOT_SHEET = "root"

/** Carrier net -> the page carrying its single PWR_FLAG: a block prefix, or `ROOT_SHEET`. */
export const SHARED_FLAG_HOME: Readonly<Record<string, string>> = {
  GND: ROOT_SHEET,
  "3V3_D": ROOT_SHEET,
  VIN_IN: ROOT_SHEET,
}

/** Block -> the private nets its own page flags. Empty: no page drawn so far flags a net. */
export const PRIVATE_FLAGS: Readonly<Record<string, readonly string[]>> = {}
