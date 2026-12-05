/**
 * Part heights for every through-hole footprint on the h7 Seed prototype (plan 2, Task 4), keyed by footprint name.
 *
 * - `above`: the body's height above the face the part sits on, at its data sheet's maximum (nominal plus the
 *   printed tolerance where one is printed). For an underside part it is measured downward from the underside.
 * - `below`: how far its leads (or body) reach past the opposite face after trimming, under `LEAD_TRIM`. Where a
 *   lead is longer than the trim allows, `below` is the trim bound; where it is shorter, the data sheet's own figure.
 *
 * A footprint shared by several fitted parts takes the largest of them. A footprint for which any fitted part's
 * height could not be read from a fetched document is in `OPEN_HEIGHTS` instead, with what is missing; it is never
 * given a figure from a sibling part or from memory.
 *
 * Every source cites `./sources.ts`.
 */
import { cite } from "./sources.ts"

export interface PartHeight {
  readonly above: number
  readonly below: number
  readonly source: string
}

const BOARD = 1.6

/**
 * CR-SEED-LEAD-TRIM (docs/h7-seed-prototype/decisions.md), extending EC-LEAD-TRIM (MC:100-104) to every THT part of
 * this board:
 * - every THT lead is trimmed after soldering to at most 1.4 past the board's far face;
 * - the Seed sockets' tails to at most 0.6 above the top face.
 * The 0.6 bound for leads under a pot body's Ø17 plan went with the RV16AF-41 (CR-SEED-POT-PTV09): the PTV09A-6's
 * body sits on the board, so no lead may emerge under it at any trim (the height check's `potBodies`).
 */
export const LEAD_TRIM = {
  general: { value: 1.4, source: "CR-SEED-LEAD-TRIM; EC-LEAD-TRIM's 1.4 (MC:102) applied to every THT lead" },
  socketTail: { value: 0.6, source: "EC-LEAD-TRIM (MC:102): the module sockets' tails to at most 0.6 above the board" },
} as const

/** A lead `length` below the seating plane, through a 1.6 board, then trimmed to `bound`. */
const trimmed = (length: number, bound: number = LEAD_TRIM.general.value): number => Math.round(Math.min(length - BOARD, bound) * 1000) / 1000

export const PART_HEIGHTS: Readonly<Record<string, PartHeight>> = {
  "Button_Switch_THT:SW_PUSH_6mm": {
    above: 17.2, below: trimmed(3.0),
    source: cite("hctl-tc6610", "sheet 1", "TC-6610-17-100G: stem top 17 +/-0.2 above the seating plane; leads 3 below it (3.0 - 1.6 = 1.4)"),
  },
  "Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x": {
    above: 4.5, below: trimmed(3.5),
    source: cite("omron-b3f", "p. 4", "B3F-1000: 4.3 +/-0.2 to the plunger top; terminals 3.5 below the seating plane (1.9 past a 1.6 board, trimmed to 1.4)"),
  },
  "Capacitor_THT:CP_Radial_D8.0mm_P3.50mm": {
    above: 13.0, below: trimmed(15),
    source: `${cite("nichicon-upj", "p. 6", "UPJ1V101MPD is 8 x 11.5")}; ${cite("nichicon-upj", "p. 1", "radial lead type: L +/-1.5, so 11.5 + 1.5 = 13.0; leads 15 min., trimmed to 1.4")}`,
  },
  "Capacitor_THT:C_Radial_D8.0mm_H11.5mm_P3.50mm": {
    above: 13.0, below: trimmed(15),
    source: `${cite("nichicon-ues", "p. 2", "UES1H100MPM is 8 x 11.5")}; ${cite("nichicon-ues", "p. 1", "radial lead type: L +/-1.5, so 13.0; leads 15 min., trimmed to 1.4")}`,
  },
  "Capacitor_THT:C_Disc_D12.5mm_W5.0mm_P7.50mm": {
    above: 16.8, below: LEAD_TRIM.general.value,
    source: `${cite("vishay-s-series", "p. 4", "S472#47Z5UP6###R (Z5U 2000 VDC 4700 pF): diameter 12.0 max., thickness 4.5 max.")}; ${cite("vishay-s-series", "p. 2", "lead configuration K (the K in ...63K7R): seating height SH 4.8 max. below the disc, so 4.8 + 12.0 = 16.8 above the board; cut lead length not printed, so the trim bound 1.4 is used")}`,
  },
  "Connector_Audio:Jack_3.5mm_CUI_SJ1-3523N_Horizontal": {
    above: 5.25, below: trimmed(3.0),
    source: cite("samesky-sj1", "p. 2", "SJ1-3523N: body 5.00 (X.XX +/-0.25) high, axis 2.50; nose Ø6.00 3.30 long ahead of the 11.0 body; pins 3.0 below the board face (1.4 past a 1.6 board)"),
  },
  "Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal": {
    above: 15.67, below: trimmed(4),
    source: cite("neutrik-nmj6hcd2", "sheet 1/1", "NMJ6HCD2: 15.67 from the board face to the body's far side, axis 8.14; terminals 4 past the board face (2.4 past a 1.6 board, trimmed to 1.4); 23.53 from the front face to the rear tab"),
  },
  "Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical": {
    above: 8.38, below: trimmed(2.54),
    source: cite("samtec-tsw", "F-226 p. 1", "TSW lead style -07: overall 10.92, tail 2.54, post 5.84, so the insulator is 2.54 and post top 8.38 above the board; tail 0.94 past a 1.6 board. The two-wire lead's mating housing is not a board part and is not in this figure"),
  },
  "Connector_Wire:SolderWire-0.25sqmm_1x02_P4.2mm_D0.65mm_OD1.7mm": {
    above: 6.8, below: LEAD_TRIM.general.value,
    source: `${cite("staubli-cab-main", "p. 9", "FLEXI-E 0,25 (the wire the footprint is sized for): conductor 0.65, outer diameter 1.7")}; ${cite("staubli-cab-main", "p. 26", "smallest bend radius of a fixed flexible lead at or under 600 V and 8 mm: 3d = 5.1")}. No part is fitted (CR-SEED-FSW-WIRE-PADS). An underside part: the lead enters from the hung board's underside and is soldered on its top face. Above (downward from the underside) is the insulated lead turning through its smallest bend, 5.1 + 1.7 = 6.8, before it runs parallel to the board; below is the conductor's end on the top face, trimmed to CR-SEED-LEAD-TRIM's 1.4`,
  },
  "Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical": {
    above: 8.64, below: trimmed(2.54),
    source: `${cite("samtec-tsw", "F-226 p. 1", "TSW-103-07-G-S: insulator 2.54, post 5.84, tail 2.54")}; ${cite("samtec-snt", "F-226", "SNT-100 shunt body 6.10 high, seated on the insulator: 2.54 + 6.10 = 8.64")}`,
  },
  "Connector_PinHeader_2.54mm:PinHeader_1x07_P2.54mm_Vertical": {
    above: 8.38, below: trimmed(2.54),
    source: cite("samtec-tsw", "F-226 p. 1", "TSW-107-07-G-S, unmated spare: insulator 2.54 + post 5.84 = 8.38; tail 2.54"),
  },
  "Connector_PinHeader_2.54mm:PinHeader_2x02_P2.54mm_Vertical": {
    above: 8.64, below: trimmed(2.54),
    source: `${cite("samtec-tsw", "F-226 p. 1", "TSW-102-07-G-D: insulator 2.54, post 5.84, tail 2.54")}; ${cite("samtec-snt", "F-226", "SNT-100 shunt 6.10 high on the insulator: 8.64")}`,
  },
  "Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical": {
    above: 4.19, below: trimmed(3.18, LEAD_TRIM.socketTail.value),
    source: cite("millmax-p53", "FIG. 4", "801-XX-0__-10-012000 low profile socket (long insulator): insulator 4.19, bore 3.71, tail 3.18 (1.58 past a 1.6 board, trimmed to EC-LEAD-TRIM's 0.6)"),
  },
  "Connector_USB:USB_C_Receptacle_GCT_USB4085": {
    above: 3.46, below: trimmed(2.1),
    source: cite("gct-usb4085", "sheet 1, Section A-A", "USB4085: body 3.46 above the board; contact and shell tails 2.10 below it (0.50 past a 1.6 board); 9.17 deep, 8.94 wide"),
  },
  "Converter_DCDC:Converter_DCDC_RECOM_R-78E-0.5_THT": {
    above: 10.9, below: trimmed(4.1),
    source: cite("recom-r78e", "p. I-3", "R-78E-0.5: package 11.6 x 8.5 x 10.4 (LxWxH), xx.x +/-0.50, so 10.9; pins 4.10 (2.5 past a 1.6 board, trimmed to 1.4)"),
  },
  "Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal": {
    above: 1.91, below: LEAD_TRIM.general.value,
    source: `${cite("vishay-1n4148", "p. 3", "1N4148 DO-35: body Ø1.75 max., leads 25.4 min.")}; ${cite("onsemi-1n5221b", "p. 5", "1N5242B case 017AG: body Ø1.53-1.91")}; ${cite("vishay-bat42", "p. 3", "BAT43 DO-35: body Ø1.7 max.")}. Lying on the board, the largest diameter 1.91; leads trimmed to 1.4`,
  },
  "Diode_THT:D_DO-41_SOD81_P10.16mm_Horizontal": {
    above: 2.7, below: LEAD_TRIM.general.value,
    source: cite("onsemi-1n5817", "p. 7", "1N5819 case 59-10 (DO-41): body Ø B 2.00-2.70, leads K 25.40 min., trimmed to 1.4"),
  },
  "LED_THT:LED_D5.0mm": {
    above: 9.85, below: LEAD_TRIM.general.value,
    source: cite("kingbright-wp7113id", "p. 1", "WP7113ID: lens 8.6 plus the 1.0 max. flange below it, +/-0.25: 9.85 when seated on the board; leads 27 min., trimmed to 1.4. The LED's mounting height in the panel (spacer, G-L1) is open and not decided here"),
  },
  "Package_DIP:DIP-14_W7.62mm": {
    above: 5.08, below: LEAD_TRIM.general.value,
    source: cite("ti-pdip-n", "4040049/E", "SN74HC125N, N (R-PDIP-T**): 0.200 (5.08) max. above the seating plane; leads 0.125 (3.18) min. below it, trimmed to 1.4"),
  },
  "Package_DIP:DIP-6_W7.62mm": {
    above: 5.08, below: LEAD_TRIM.general.value,
    source: cite("onsemi-h11l3m", "p. 6, case 646BX", "H11L1M PDIP6: 5.08 max. above the seating plane; leads 2.54-3.81 below it, trimmed to 1.4"),
  },
  "Package_DIP:DIP-8_W7.62mm": {
    above: 5.334, below: LEAD_TRIM.general.value,
    source: `${cite("ti-pdip-p", "4040082/E", "TLC2272ACP, P (R-PDIP-T8): 0.200 (5.08) max.")}; ${cite("microchip-mcp6002", "p. 30", "MCP6002-I/P PDIP: top to seating plane A .210 (5.334) max., tip to seating plane L .150 max.")}. The larger, 5.334; leads trimmed to 1.4`,
  },
  "Package_TO_SOT_THT:TO-220-3_Vertical": {
    above: 17.01, below: LEAD_TRIM.general.value,
    source: cite("ti-lm2940", "p. 41, NDE0003B", "LM2940CT-12 TO-220 (NDE): tab top to lead tip 25.53-26.29, leads 13.34-14.10 past the body, so body and tab at most 26.29 - 13.34 = 12.95; seated on the lead shoulders, 0.130-0.160 (3.30-4.06) long, 12.95 + 4.06 = 17.01 above the board; leads trimmed to 1.4"),
  },
  "Package_TO_SOT_THT:TO-92_Inline": {
    above: 5.334, below: LEAD_TRIM.general.value,
    source: `${cite("supertex-tn0702", "p. 5", "TN0702N3 TO-92: A .170-.210 above the seating plane, L .500-.610")}; ${cite("microchip-lp0701", "p. 9", "LP0701N3 TO-92: A .210 max., L .500-.610")}. 5.334 above; leads trimmed to 1.4`,
  },
  "Potentiometer_THT:Potentiometer_Runtron_RM-065_Vertical": {
    above: 4.0, below: trimmed(3.3),
    source: cite("piher-pt6", "p. 3", "PT6KV (V = horizontal mounting, vertical adjustment): body 4 high over the board, Ø6.3; terminal 3.3 long (1.7 past a 1.6 board, trimmed to 1.4). The drawing prints no tolerance on the 4"),
  },
  "Relay_THT:Relay_DPDT_Omron_G6K-2P-Y": {
    above: 5.3, below: trimmed(3.5),
    source: cite("omron-g6k", "p. 6", "G6K-2P-Y: 5 high, terminals 3.5, each +/-0.3 (Note: each value has a tolerance of +/-0.3 mm): 5.3 above; 3.5 - 1.6 = 1.9, trimmed to 1.4"),
  },
  "h7_seed_prototype:BarrelJack_CUI_PJ-057AH_Horizontal": {
    above: 11.2, below: trimmed(3.9),
    source: cite("samesky-pj057ah", "p. 2", "PJ-057AH: 11.00 high (X.XX +/-0.20), axis 6.50; terminals 3.60 +/-0.30 below (3.9 max., 2.3 past a 1.6 board, trimmed to 1.4)"),
  },
  "h7_seed_prototype:Potentiometer_Bourns_PTV09A-6_Single_Vertical": {
    above: 8.4, below: trimmed(3.3),
    source: cite("bourns-ptv09", "p. 3, PTV09A-6 side view", "the body's front face 8.4 above its rear plane, which sits on the board (no tolerance printed; the M9 bushing passes the panel); pins 3.0 +/-0.3 behind the rear plane (3.3 - 1.6 = 1.7 past a 1.6 board, trimmed to 1.4). The mounting tabs' length behind the rear plane is not printed: they are soldered in the plated slots and trimmed with every lead (CR-SEED-LEAD-TRIM). The Ø2.0 axis boss, 3.5 +/-0.3 behind the rear plane, has no hole in the recommended layout (p. 1): OPEN, CR-SEED-POT-PTV09"),
  },
}

/**
 * Footprints whose height is OPEN: a fitted part on them has no fetched document giving its height. Each says which
 * document could not be fetched and what would settle it; none is given a figure. `heightOf` refuses them.
 */
export const OPEN_HEIGHTS: Readonly<Record<string, string>> = {
  "Capacitor_THT:CP_Radial_D5.0mm_P2.00mm":
    "not fetched: ECA-1VM100's Panasonic M-A data sheet (industrial.panasonic.com ABA0000C1218, timed out on every fetch), and UPJ1V220MDD's 5 x 11 row (Nichicon CAT.8100M covers only φ8 and larger). The part files give the NOMINAL case only, no tolerance and no seated height: parts/electrolytic-10uf-35v-radial-5x11mm.json (ECA-1VM100: 'case size (diameter x L) 5.0 x 11.0mm', from that M-A sheet as fetched 2026-09-30) and parts/electrolytic-22uf-35v-radial-5x11mm.json (UPJ1V220MDD: '5x11', Mouser's description). So the seated maximum is NOT ON RECORD; the nominal 11.0 alone is 3.6 above the 7.4 the top face leaves at board depth 8.4 (CR-SEED-BOARD-DEPTH). Settled by fetching both sheets and reading each part's L and its tolerance",
  "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm":
    "not fetched: KEMET's sheets for C320C111F3G5TA and C326C161FAG5TA (content.kemet.com served an expired certificate; only the sibling C315C151J1G5TA's sheet was read), and TDK FG16C0G1H473JNT00's seating height, which its catalogue does not give (body 6.0 max.). Read so far: Vishay K series size 15 L2, 4.0 + 1.6 = 5.6 (document 45171 p. 2). Settled by fetching the two KEMET sheets and a TDK delivery specification that states the seating height",
  "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal":
    "not fetched: YAGEO's ZOR data sheet for ZOR-25-R-52-0R (R1-R4), which did not load from Mouser or LCSC. Read so far: MFR-25 Ø2.4 +/-0.2 (YAGEO MFR V.3 p. 3), VR25 Ø2.5 max. (Vishay 28907 p. 8). Settled by fetching the ZOR sheet and reading the ZOR-25 body diameter",
}

/**
 * The height of a footprint, or a refusal. An open footprint throws with its `OPEN_HEIGHTS` reason; a footprint with
 * no entry at all throws too. The throw IS the open state: nothing returns a figure for a part nobody has read.
 *
 * Task 9's `heightsFit` MUST call this for every fitted footprint on each board (iterating the board, not
 * `Object.keys(PART_HEIGHTS)`), and must fail by name on the throw, never skip it. `PART_HEIGHTS[fp]` indexed
 * directly types as always present (no `noUncheckedIndexedAccess`), so a lookup that tolerates `undefined` would pass
 * silently over the open footprints.
 */
export function heightOf(footprint: string): PartHeight {
  const open = OPEN_HEIGHTS[footprint]
  if (open !== undefined) {
    throw new Error(`OPEN ITEM: ${footprint}: ${open}. Fetch the data sheet and move it into PART_HEIGHTS (circuits/h7-seed-prototype/layout/heights.ts); it is not defaulted, because a guessed height makes a height check pass on nothing`)
  }
  const h = PART_HEIGHTS[footprint]
  if (h === undefined) {
    throw new Error(`${footprint}: no height recorded in PART_HEIGHTS or OPEN_HEIGHTS (circuits/h7-seed-prototype/layout/heights.ts). Read its data sheet and add it; a footprint the board carries is never assumed to fit`)
  }
  return h
}
