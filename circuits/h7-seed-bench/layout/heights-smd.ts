/**
 * Heights of the board codec path's surface-mount footprints (h7 Seed bench board plan, Task 7 fix round 1; controller
 * ruling CR-BENCH-HEIGHTS-R8 in docs/h7-seed-bench/decisions.md). These parts are unfitted in seed-default and fitted in
 * board-codec; their footprints are on the board, so the height check judges them.
 *
 * - `above`: the package's maximum height above the board from its fetched data sheet (`./sources.ts`), document, page
 *   and drawing cited. A footprint several fitted parts share takes the largest.
 * - `below`: 0. A surface-mount part's terminations are soldered to pads on the face it sits on; no lead passes the board
 *   (the face check reads the same fact from the footprint, tools/pcb/face-check.ts).
 *
 * FAMILY BOUNDS. Where the model names no MPN for some parts on a footprint (the 0805 and 1206 capacitors, every 0603 and
 * 0805 resistor), the figure is the cited manufacturer family's maximum thickness for that case size, an UPPER BOUND: the
 * part chosen later must not exceed it (CR-BENCH-HEIGHTS-R8). The parts that do carry an MPN on those footprints are
 * shown in the source to fall within the bound.
 *
 * The 0603 capacitors take the same family bound by controller ruling R10 (CR-BENCH-HEIGHTS-R10), although one of their
 * named parts, Murata GRM188R71H104KA93D, has no fetched document giving its own maximum thickness; its entry says so.
 */
import type { PartHeight } from "./heights.ts"
import { cite } from "./sources.ts"

const SMD = "surface mount: no lead passes the board, so nothing below it"

export const SMD_PART_HEIGHTS: Readonly<Record<string, PartHeight>> = {
  "Package_SO:TSSOP-28_4.4x9.7mm_P0.65mm": {
    above: 1.2, below: 0,
    source: `${cite("ti-pcm3060", "p. 48, MECHANICAL DATA PW (R-PDSO-G28), 4040064-7/G", "PCM3060PWR (U8): 1,20 MAX")}; ${SMD}`,
  },
  "Package_TO_SOT_SMD:SOT-23-5": {
    above: 1.45, below: 0,
    source: `${cite("ti-tps7a24", "p. 27, PACKAGE OUTLINE DBV0005A", "TPS7A2433DBVR (U9): SOT-23 - 1.45 mm max height")}; ${cite("ti-sn74lvc1g34", "p. 41, PACKAGE OUTLINE DBV0005A", "SN74LVC1G34DBVR (U13): SOT-23 - 1.45 mm max height")}; ${SMD}`,
  },
  "Package_TO_SOT_SMD:SOT-23-3": {
    above: 1.12, below: 0,
    source: `${cite("ti-tlv803e", "p. 42, PACKAGE OUTLINE DBZ0003A", "TLV803EA29DBZR (U11): SOT-23 - 1.12 mm max height, 1.12 MAX")}; ${SMD}`,
  },
  "Package_TO_SOT_SMD:SOT-23": {
    above: 1.25, below: 0,
    source: `${cite("aos-ao3400a", "p. 1", "AO3400A (Q2) in SOT23; the data sheet carries no outline")}; ${cite("aos-sot23", "PO-00001 Version N", "SOT23 package outline: A 0.85 min., 1.25 max.")}; ${cite("aos-sot23a", "PO-00026 Version G", "SOT23A standard package outline: A 1.170 max.")}. Which of the two AOS outlines AO3400A ships in is not stated, so the larger, 1.25; ${SMD}`,
  },
  "Package_SO:SSOP-8_2.95x2.8mm_P0.65mm": {
    above: 1.3, below: 0,
    source: `${cite("ti-sn74lvc3g34", "p. 16, PACKAGE OUTLINE DCT0008A", "SN74LVC3G34DCTR (U12): SSOP - 1.3 mm max height")}; ${SMD}`,
  },
  "Package_SO:SOIC-8_3.9x4.9mm_P1.27mm": {
    above: 1.75, below: 0,
    source: `${cite("ti-opa1688", "p. 39, PACKAGE OUTLINE D0008A", "OPA1688IDR (U14, U16): SOIC - 1.75 mm max height, .069 MAX [1.75]")}; ${SMD}`,
  },
  "Package_SO:Texas_DGN0008D_VSSOP-8-1EP_3x3mm_P0.65mm_EP2x2.94mm_Mask1.57x1.89mm": {
    above: 1.1, below: 0,
    source: `${cite("ti-tps7a49", "p. 29, PACKAGE OUTLINE DGN0008D", "TPS7A4901DGNR (U15): PowerPAD VSSOP - 1.1 mm max height")}; ${SMD}`,
  },
  "Diode_SMD:D_SOD-323": {
    above: 1.1, below: 0,
    source: `${cite("nxp-pmeg4005aea", "p. 8, PACKAGE OUTLINE SOD323", "PMEG4005AEA (D7): A 0.8 to 1.1 mm")}; ${SMD}`,
  },
  "Oscillator:Oscillator_SMD_SeikoEpson_SG210-4Pin_2.5x2.0mm": {
    above: 0.9, below: 0,
    source: `${cite("epson-sg210stf", "p. 2, External dimensions SG-210STF", "X1G0041710019 (U10): 0.8±0.1 high")}; ${SMD}`,
  },
  "Capacitor_SMD:CP_Elec_4x5.8": {
    above: 6.1, below: 0,
    source: `${cite("panasonic-ft", "p. 1 dimensions table and p. 2", "EEEFT1E220AR (C48, C52) is size code B: D 4.0, L 5.8±0.3, so 6.1")}; ${SMD}`,
  },
  "Capacitor_SMD:C_0603_1608Metric": {
    above: 0.9, below: 0,
    source: `UPPER BOUND, a family maximum (C36, C38, C40, C46, C47, C49, C51, C53, C55, C64, C65, C68, C69 carry no MPN; CR-BENCH-HEIGHTS-R10): ${cite("samsung-mlcc-2512", "p. 7, 7 THICKNESS CODE", "0603/1608: 5 0.50±0.05, 8 0.80±0.10, so at most 0.90")}; CL10B105KO8NNNC (C42, C43) is thickness code 8, 0.90 at most. Murata GRM188R71H104KA93D (C44, C45): ITS OWN MAXIMUM IS UNREAD (no Murata specification for it was fetched); ${cite("murata-part-numbering", "p. 2, 3 Dimension (T)", "thickness code 8 is 0.8mm, nominal, no tolerance printed")}, under the bound. If Murata's sheet, once read, gives a maximum above 0.90, this entry is raised to it. The parts chosen for the unnamed positions must not exceed 0.90; ${SMD}`,
  },
  "Capacitor_SMD:C_0805_2012Metric": {
    above: 1.45, below: 0,
    source: `UPPER BOUND, a family maximum (C56, C70 carry no MPN): ${cite("samsung-mlcc-2512", "p. 7, 7 THICKNESS CODE", "0805/2012: A 0.65±0.10, C 0.85±0.10, M 1.15±0.10, F 1.25±0.10, Q 1.25±0.15, Y 1.25±0.20, so at most 1.45")}; CL21B103KBANNNC (C60, C61) is thickness code A, 0.75 at most, within it. The part chosen for C56 and C70 must not exceed 1.45 (CR-BENCH-HEIGHTS-R8); ${SMD}`,
  },
  "Capacitor_SMD:C_1206_3216Metric": {
    above: 1.8, below: 0,
    source: `UPPER BOUND, a family maximum (C37, C39, C41, C50, C54, C62, C63, C66, C67 carry no MPN): ${cite("samsung-mlcc-2512", "p. 7, 7 THICKNESS CODE", "1206/3216: C 0.85±0.15 to H 1.6±0.20, so at most 1.80")}; CL31B106KBHNNNE (C57, C58, C71) and CL31B106KOHNNNE (C59) are thickness code H, 1.80 at most. The parts chosen must not exceed 1.80 (CR-BENCH-HEIGHTS-R8); ${SMD}`,
  },
  "Resistor_SMD:R_0603_1608Metric": {
    above: 0.55, below: 0,
    source: `UPPER BOUND, a family maximum (21 of the 23 carry no MPN): ${cite("uniohm-thick-film", "p. 4, dimensions table", "0603: H 0.45±0.10, so 0.55")}; 0603WAF3601T5E (R53) and 0603WAF4701T5E (R54) are of this family. The parts chosen must not exceed 0.55 (CR-BENCH-HEIGHTS-R8); ${SMD}`,
  },
  "Resistor_SMD:R_0805_2012Metric": {
    above: 0.65, below: 0,
    source: `UPPER BOUND, a family maximum (none of the 13 carries an MPN): ${cite("uniohm-thick-film", "p. 4, dimensions table", "0805: H 0.55±0.10, so 0.65")}. The parts chosen must not exceed 0.65 (CR-BENCH-HEIGHTS-R8); ${SMD}`,
  },
}
