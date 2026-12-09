/**
 * Part heights for every footprint on the h7 Seed bench board (h7 Seed bench board plan, Task 7), keyed by footprint
 * name, and the height data the shared height and volume checks read (`BENCH_HEIGHTS`, tools/pcb/height-rules.ts).
 *
 * - `above`: the body's height above the face the part sits on, at its data sheet's maximum.
 * - `below`: how far its leads reach past the opposite face after trimming, under `LEAD_TRIM`.
 *
 * WHERE EACH ENTRY COMES FROM:
 * - every footprint the bench shares with the box version: COPIED WITH ITS SOURCE from the fork's heights (the box
 *   version's `circuits/h7-seed-prototype/layout/heights.ts` at 62f46517), unchanged; the documents it cites are the
 *   bench's own registry, `./sources.ts`. Only footprints the bench board carries are copied.
 * - the junctions J22-J37 (CR-BENCH-JUNCTION-FOOTPRINTS): a TSW single-row header fitted in the junction's holes,
 *   from Samtec's TSW page re-fetched by this task (`./sources.ts`, samtec-tsw). A bare wire soldered in instead has
 *   no body; the header is the taller fit, so it is the one recorded.
 * - the bare test pads (CR-BENCH-TEST-POINTS): no part is fitted on them.
 * - by controller ruling CR-BENCH-HEIGHTS-R8 (Task 7 fix round 1, docs/h7-seed-bench/decisions.md): the codec path's
 *   surface-mount footprints (`./heights-smd.ts`), and the fork's two open THT footprints, the 5 mm disc ceramic and the
 *   0207 axial resistor, from documents fetched or re-fetched on 2026-12-09.
 * A footprint for which no fetched document gives a fitted part's height is in `OPEN_HEIGHTS` with what is missing;
 * it is never given a figure from a sibling part or from memory, and the height check reports it open (R38).
 */
import { SMD_PART_HEIGHTS } from "./heights-smd.ts"
import { SEED } from "./seed-model.ts"
import { cite } from "./sources.ts"

export interface PartHeight {
  readonly above: number
  readonly below: number
  readonly source: string
}

const BOARD = 1.6

/**
 * CR-SEED-LEAD-TRIM (the box version's decisions), copied: every THT lead trimmed after soldering to at most 1.4 past
 * the board's far face, the Seed sockets' tails to at most 0.6. On the bench board the sockets sit on the top face, so
 * their tails emerge on the underside, where the 0.6 bound is stricter than it needs to be and is kept as copied.
 */
export const LEAD_TRIM = {
  general: { value: 1.4, source: "CR-SEED-LEAD-TRIM; EC-LEAD-TRIM's 1.4 (MC:102) applied to every THT lead" },
  socketTail: { value: 0.6, source: "EC-LEAD-TRIM (MC:102): the module sockets' tails to at most 0.6 past the board" },
} as const

/** A lead `length` below the seating plane, through a 1.6 board, then trimmed to `bound`. */
const trimmed = (length: number, bound: number = LEAD_TRIM.general.value): number => Math.round(Math.min(length - BOARD, bound) * 1000) / 1000

/** The junction header: TSW lead style -07, insulator 2.54 + post 5.84 above the board, tail 2.54 below the seating plane. */
const junction = (pins: number): PartHeight => ({
  above: 8.38, below: trimmed(2.54),
  source: `${cite("samtec-tsw", "F-226 p. 1, STRAIGHT PIN VERSIONS", `TSW-10${pins}-07-x-S, lead style -07: A (10.92) .430 overall, B (2.54) .100 tail, C (5.84) .230 post, so the insulator is 10.92 - 2.54 - 5.84 = 2.54 and the post top 8.38 above the board; tail 0.94 past a 1.6 board`)}. ` +
    "A junction takes a header or a bare wire (spec ruling 2); the header is the taller, and the wire's mating housing, if any, is not a board part",
})

export const PART_HEIGHTS: Readonly<Record<string, PartHeight>> = {
  "Capacitor_THT:CP_Radial_D8.0mm_P3.50mm": {
    above: 13.0, below: trimmed(15),
    source: `${cite("nichicon-upj", "p. 6", "UPJ1V101MPD is 8 x 11.5")}; ${cite("nichicon-upj", "p. 1", "radial lead type: L +/-1.5, so 11.5 + 1.5 = 13.0; leads 15 min., trimmed to 1.4")}`,
  },
  "Capacitor_THT:CP_Radial_D5.0mm_P2.00mm": {
    above: 12.0, below: trimmed(14),
    source: `${cite("panasonic-m-a", "p. 1 Dimensions and p. 3", "ECA-1VM100 is 5.0 x 11.0; 'L ≤ 16：L±1.0', 'øD±0.5', lead 14 min., so 12.0 seated upright (D 5.5 max.)")}; ${cite("nichicon-upj-8100j", "p. 1 and p. 6", "UPJ1V220MDD is 5 x 11; 'L + α MAX.' with α 1.0 for φD < 8, 'φD+0.5 MAX.', lead 15 min., so 12.0 (D 5.5 max.)")}. The larger of the two, 12.0, standing on the board; leads trimmed to 1.4`,
  },
  "Capacitor_THT:C_Radial_D8.0mm_H11.5mm_P3.50mm": {
    above: 13.0, below: trimmed(15),
    source: `${cite("nichicon-ues", "p. 2", "UES1H100MPM is 8 x 11.5")}; ${cite("nichicon-ues", "p. 1", "radial lead type: L +/-1.5, so 13.0; leads 15 min., trimmed to 1.4")}`,
  },
  "Capacitor_THT:C_Disc_D12.5mm_W5.0mm_P7.50mm": {
    above: 16.8, below: LEAD_TRIM.general.value,
    source: `${cite("vishay-s-series", "p. 4", "S472#47Z5UP6###R (Z5U 2000 VDC 4700 pF): diameter 12.0 max., thickness 4.5 max.")}; ${cite("vishay-s-series", "p. 2", "lead configuration K (the K in ...63K7R): seating height SH 4.8 max. below the disc, so 4.8 + 12.0 = 16.8 above the board; cut lead length not printed, so the trim bound 1.4 is used")}`,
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
  "h7_seed_bench:Junction_1x02_P2.54mm_9V-GND": junction(2),
  "h7_seed_bench:Junction_1x02_P2.54mm_SW-GND": junction(2),
  "h7_seed_bench:Junction_1x02_P2.54mm_T-R": junction(2),
  "h7_seed_bench:Junction_1x02_P2.54mm_T-S": junction(2),
  "h7_seed_bench:Junction_1x03_P2.54mm_T-R-S": junction(3),
  "h7_seed_bench:Junction_1x03_P2.54mm_T-S-TN": junction(3),
  "h7_seed_bench:Junction_1x04_P2.54mm_GND-NODE-VREF-BTN": junction(4),
  "h7_seed_bench:Junction_1x04_P2.54mm_T-R-S-RN": junction(4),
  "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm": {
    above: 15.49, below: LEAD_TRIM.general.value,
    source:
      "The tallest of the eleven parts on it, KEMET C326C161FAG5TA (C12, C17): " +
      `${cite("kemet-goldmax-2003", "p. 4, C326 outline", "body .350 MAX. over a lead kink .230 ±.030 below it; the kink lies outside the .100 lead spacing, so it stops on the board: .350 + .260 = .610 in, 15.49 above the board")}. ` +
      `The others: ${cite("kemet-goldmax-2003", "p. 3, dimensions table", "C315 H .210 (5.33) max. and C320 H .260 (6.60) max., over a .060 (1.52) max. coating run-down: C315C101G1G5TA (C9, C14) 6.86, C320C111F3G5TA (C11, C16) 8.13")}; ` +
      `${cite("tdk-fg", "p. 29, FG16 type", "FG16C0G1H473JNT00 (C10, C15): 6.0 max. from the body's top to the end of the lead forming, below which the leads run straight at the 2.5 pitch; the formed section lies outside that pitch, so it stops on the board, 6.0 above it")}; ` +
      `${cite("vishay-k-series", "p. 2", "K104K15X7RF53L2, K102J15C0GF53L2, K221J15C0GH5TL2 (size 15, L2): 4.0 + 1.6 = 5.6")}. Leads 7.0 min. (KEMET) and 5.0 min. (TDK), trimmed to 1.4`,
  },
  "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal": {
    above: 2.6, below: LEAD_TRIM.general.value,
    source:
      "Lying on the board, the largest body diameter of the parts on it: " +
      `${cite("yageo-zor", "p. 3, dimensions", "ZOR-25 (R1-R4): D 2.3 ± 0.3, so 2.6")}; ${cite("yageo-mfr", "p. 3", "MFR-25: Ø2.4 ±0.2, so 2.6")}; ${cite("vishay-vr25", "p. 8", "VR25: Ø2.5 max.")}. Leads 28 ± 2.0 (ZOR-25), trimmed to 1.4`,
  },
  ...SMD_PART_HEIGHTS,
  "TestPoint:TestPoint_THTPad_D2.0mm_Drill1.0mm": {
    above: 0, below: 0,
    source: "CR-BENCH-TEST-POINTS: a bare plated pad (TEST_PAD, circuits/h7-seed-bench/parts.ts), no part fitted on it, so no body stands above the face and no lead passes below it; a probe tip touches the copper",
  },
}

/**
 * Footprints whose height is OPEN: no fetched document gives a fitted part's height. Each says what is missing and
 * what would settle it; none is given a figure (CR-BENCH-HEIGHTS-R8 leaves exactly these two).
 */
export const OPEN_HEIGHTS: Readonly<Record<string, string>> = {
  "Capacitor_SMD:C_0603_1608Metric":
    "not fetched: a maximum thickness for Murata GRM188R71H104KA93D (C44, C45). Murata's own data sheet URL returned not-found, the distributor copies found were other parts' sheets, and Murata's part-numbering sheet (SMD-EN_PDF_CERAMICCAPACITORSMD) gives its thickness code 8 as 0.8 mm nominal with no tolerance. The family bound is ready: Samsung's MLCC catalogue (MLCC_2512 p. 7) gives 0603/1608 at most 0.80±0.10, 0.90, and CL10B105KO8NNNC (C42, C43) is its code 8. Settled by fetching a Murata specification for GRM188R71H104KA93D that states T with its tolerance, and recording 0.90 (or the larger) as the footprint's bound",
  "TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm":
    "part chosen, height not given: CR-BENCH-GROUND-LOOP chooses Vero 20-2137 (black bead terminal assembly for a 1.02 mm hole in a 1.6 mm board; Vero technical data sheet, terminal assemblies product group 20-XXXX), whose wire loop the KiCad footprint draws (\"wire loop as test point ... bead\"). The sheet dimensions the loop only: A 1.1-1.3, B 3.1-3.3 (the loop above the bead), C 2.3-2.5 (the legs below it); it gives no height for the sintered glass bead, so the height above the board is not on record. Settled by a Vero drawing or a measured sample that gives the bead's height",
}

/**
 * The height data the shared checks read, in the shape tools/pcb/height-rules.ts `heightRules` checks. Under the bench
 * profile the enclosure notions (`throughPanel`, `openFits`, `referenceFit`, `hungBoards`) are empty, as they must be
 * (`requireProfileHeights`). There are no pot bodies, body blocks or lead-over-body exemptions: the pots and the 1/4 in
 * jacks they described are off the board (CR-BENCH-OFF-BOARD-PARTS), and with them G322's exemption's premise.
 */
export const BENCH_HEIGHTS = {
  partHeights: PART_HEIGHTS,
  openHeights: OPEN_HEIGHTS,
  leadTrim: LEAD_TRIM,
  potBodies: [],
  throughPanel: [],
  openFits: [],
  referenceFit: [],
  bodyBlocks: [],
  hungBoards: [],
  seed: {
    bodyVolume: "Seed body",
    bottomSideDepth: SEED.bottomSide.depth,
    side: "top",
    source: `${SEED.bottomSide.source}; the Seed plugged chip side up on the top face (./seat.ts BENCH_SEATED, CR-BENCH-SEED-HANDEDNESS)`,
  },
  leadOverBodyExemptions: [],
} as const
