/**
 * The figures the VCO current drive is checked against, each with its source, so a number in a later
 * test is traceable to a page rather than to memory.
 *
 * The device figures are TRANSCRIBED from four data sheets whose sha256 are in the source strings,
 * each read from the retrieved PDF. PAGE NUMBERS ARE THE PDF'S OWN PAGE INDEX, counting a cover
 * sheet where the file has one, and every figure cites the page it is on rather than a range shared
 * with its neighbours. The 2N7000/D file has an onsemi cover sheet as its page 1, so its printed
 * "page 1" is PDF p. 2 and its Electrical Characteristics are PDF p. 3.
 *
 * Three things here are NOT data-sheet values and say so in their source strings: the active-region
 * floor, the supply allocations and the tolerance allocations. They are choices this design makes,
 * and a figure that looks like a datasheet entry but is a choice is how a margin gets quoted against
 * a number nobody measured.
 *
 * Nothing is declared here that no module reads. The design spec's tolerance list also names a
 * panel-pot tolerance; no analysis here consumes one (the two dividers sit at the rail, and RANGE's
 * worst case is taken at zero ohms), so it is not declared.
 */

export interface Figure {
  readonly value: number
  readonly source: string
}

const fig = (value: number, source: string): Figure => ({ value, source })

const SLOS190H =
  "TI SLOS190H (TLC2272, Feb 1997, rev. Mar 2016), sha256 e6890fdfe01a39165a27223d12a1549e00a9a0d155849b4efae666356bf2ae5a"
const ONSEMI_2N3904 =
  "onsemi 2N3904/D Rev. 3 (Oct 2024), sha256 712eb4632ccd8786c58156bcf58802e6452aaadc067e9731d63f05fd7d803bc9"
const ONSEMI_2N7000 =
  "onsemi 2N7000/D Rev. 8 (Apr 2011), sha256 b9cfecc7be11b19ac817e3160d6c862494f28cae0bdc3e826ab83ab15749c228"
const VISHAY_81857 =
  "Vishay document 81857 Rev. 1.6 (07-Nov-2024), sha256 aefe85400a427ed886a4e1c88205ceabb9f9b38044b29c6acee4bb00146a44b7"

/** TLC2272, the two op-amp sections of U2. */
export const TLC2272 = {
  /**
   * VDD+/VDD- of +/-2.2 V minimum is a single-supply 4.4 V. At the PT2399's own 4.5 V minimum that
   * leaves 100 mV, so walking the delay chip's rail downward walks the op-amp to the edge of its own.
   */
  vddMinSingleSupply: fig(4.4, `${SLOS190H}, 6.3 Recommended Operating Conditions p. 5, VDD+/- +/-2.2 V min (all four level-part rows read the same cell), doubled to a single supply: 2 x 2.2 V = 4.4 V; section 6.5 p. 7 agrees, giving its supply-voltage rejection test at VDD = 4.4 V to 16 V`),
  vddMaxSingleSupply: fig(16, `${SLOS190H}, 6.3 Recommended Operating Conditions p. 5, VDD+/- +/-8 V max (all four level-part rows read the same cell), doubled to a single supply: 2 x 8 V = 16 V`),
  vohDrop1mA: fig(0.75, `${SLOS190H}, 6.5 Electrical Characteristics VDD = 5 V p. 7 (the single-supply table this circuit runs on), VOH at IOH = -1 mA: MIN 4.25 V at TA = 25 C (TYP 4.65 V) and MIN 4.25 V over Full Range; 5 V less 4.25 V. Section 6.6's split-supply table (VOM+ at +/-5 V, p. 8) gives the same 4.25 V at this current, so a reader who finds it has not found a contradiction`),
  volRise500uA: fig(0.15, `${SLOS190H}, 6.5 Electrical Characteristics VDD = 5 V p. 7 (the single-supply table this circuit runs on), VOL at IOL = 500 uA, VIC = 2.5 V: TYP 0.09 V and MAX 0.15 V at TA = 25 C, MAX 0.15 V over Full Range. Section 6.6's split-supply table (VOM- at +/-5 V, p. 8) gives the same 0.15 V above the negative rail at this current, so a reader who finds it has not found a contradiction`),
  vicrBelowTop: fig(1.5, `${SLOS190H}, 6.3 Recommended Operating Conditions p. 5, VI from VDD- to VDD+ - 1.5 V`),
} as const

/** Q1, the sink. */
export const TRANSISTOR_2N3904 = {
  hfeMinAt100uA: fig(40, `${ONSEMI_2N3904}, Electrical Characteristics p. 2, hFE min at IC = 0.1 mA, VCE = 1.0 V`),
  hfeMinAt1mA: fig(70, `${ONSEMI_2N3904}, Electrical Characteristics p. 2, hFE min at IC = 1.0 mA, VCE = 1.0 V`),
  /** Volts. Every hFE row above is a 1.0 V figure; Q1 is held at 0.5 V and up, so they are read as indicative. */
  hfeTestVce: fig(1.0, `${ONSEMI_2N3904}, Electrical Characteristics p. 2, the VCE every hFE row is taken at`),
  /**
   * Carried as the worst-case V_BE because a saturated V_BE is never below an active-region one.
   * It is the 10 mA / 1 mA row, far above Q1's operating current, so it errs toward less base drive.
   */
  vbeSatMax: fig(0.85, `${ONSEMI_2N3904}, Electrical Characteristics p. 2, VBE(sat) max at IC = 10 mA, IB = 1.0 mA`),
} as const

/** Q2, the startup hold. */
export const MOSFET_2N7000 = {
  /** How these thresholds enter the hold analysis, and where that argument stops, is in `hold.ts`. */
  vgsThresholdMin: fig(0.8, `${ONSEMI_2N7000}, Electrical Characteristics PDF p. 3, VGS(th) min at VDS = VGS, ID = 1.0 mA`),
  vgsThresholdMax: fig(3.0, `${ONSEMI_2N7000}, Electrical Characteristics PDF p. 3, VGS(th) max at VDS = VGS, ID = 1.0 mA`),
  /** Amps. The drain current both thresholds above are DEFINED at: the condition of the same row, as a number. */
  thresholdTestCurrentAmps: fig(1e-3, `${ONSEMI_2N7000}, Electrical Characteristics PDF p. 3, the ID = 1.0 mA at which VGS(th) min and max are specified, at VDS = VGS`),
} as const

/** D1 and D2. */
export const DIODE_1N4148 = {
  /** There is NO maximum stated at 1 mA, which is the current D2 passes; 10 mA is the only forward row. */
  forwardVoltsMaxAt10mA: fig(1, `${VISHAY_81857}, Electrical Characteristics p. 2, VF max at IF = 10 mA, the only forward-voltage row`),
  reverseAmpsMaxAt25C: fig(25e-9, `${VISHAY_81857}, Electrical Characteristics p. 2, IR max at VR = 20 V`),
  reverseAmpsMaxAtTj150C: fig(50e-6, `${VISHAY_81857}, Electrical Characteristics p. 2, IR max at VR = 20 V, Tj = 150 C`),
} as const

/**
 * Volts. THIS DESIGN'S OWN FLOOR, NOT A DATASHEET FIGURE: the collector-emitter voltage below which Q1
 * is not held in its active region and `I = V_ctrl / R_sense` stops describing it. The 2N3904 sheet's
 * hFE rows are taken at 1.0 V, so 0.5 V is an allocation made for a part that sits below that, and the
 * budget's margin is a margin against this choice and against nothing the chip's maker published.
 */
export const ACTIVE_REGION_VCE_MIN = fig(0.5, "this design's own floor, not a datasheet figure: the V_CE below which Q1 is not held active and I = V_ctrl / R_sense stops describing it (design spec, circuit 2)")

/** The rail the drive runs on. Allocations, not data-sheet values. */
export const SUPPLY = {
  nominal: fig(5, "the core board's 5 V rail, taken through J1 (design spec, The circuits: 'one +5 V rail')"),
  tolerance: fig(0.05, "5 %: an allocation this design holds on the 5 V rail (worst-case rail 5.25 V), not a data-sheet value; the PT2399's recommended 5.5 V is not demonstrable (plan, raised item 1)"),
  lowestBenchRail: fig(4.5, "4.5 V: an allocation, the lowest rail this design asks its analysis to hold, chosen to equal the PT2399's recommended minimum (docs/pt2399-core/DATASHEET.md, Vcc min 4.5 V)"),
} as const

/** Fractional tolerances. Allocations this design assumes, not data-sheet values. */
export const TOLERANCE = {
  resistor5pct: fig(0.05, "design spec, worst-case table: 5 % carbon film on the summer, clamp and stoppers; an allocation"),
  resistor1pct: fig(0.01, "design spec, R9 at 1 %: metal film, the one part enforcing note 5's resistance floor; an allocation"),
  filmCap: fig(0.1, "design spec, startup-hold worst case: C11 at -10 % at the shortest corner; an allocation for a film capacitor"),
} as const
