/**
 * The figures the CMOS chaos LFO is checked against, each with its source, so a number in a later
 * test is traceable to a page rather than to memory.
 *
 * The CD40106B figures are TRANSCRIBED from TI SCHS097F, Electrical Characteristics: Static, at
 * VDD = 5 V over the operating free-air temperature range. The design record is
 * docs/superpowers/specs/2026-12-09-off-board-experiments-design.md ("THE THRESHOLDS ARE
 * TRANSCRIBED NOW"). The supply and tolerance figures are NOT data-sheet values: they are
 * allocations this design makes, and their source strings say so.
 *
 * The typical thresholds (VP 2.9 V, VN 1.9 V) are carried so a test can show what the wrong pair
 * to design against would have claimed; the guaranteed envelope is VP up to 3.6 V and VN down to
 * 0.9 V, and the low figure decides whether a coupled oscillator runs at all.
 */

export interface Figure {
  readonly value: number
  readonly source: string
}

const fig = (value: number, source: string): Figure => ({ value, source })

const SCHS097F =
  "TI SCHS097F (CD40106B, Nov 1998, rev. Mar 2017), sha256 353407f22e66d14bd0d5c2aefc798601b4a917e802bab7c31340ee550bf167c1"
const STATIC_5V = `${SCHS097F}, Electrical Characteristics: Static p. 5-6, VDD = 5 V, over the operating free-air range`

export const CD40106B = {
  vpMinAt5V: fig(2.2, `${STATIC_5V}, VP min`),
  vpTypAt5V: fig(2.9, `${STATIC_5V}, VP typ`),
  vpMaxAt5V: fig(3.6, `${STATIC_5V}, VP max`),
  vnMinAt5V: fig(0.9, `${STATIC_5V}, VN min`),
  vnTypAt5V: fig(1.9, `${STATIC_5V}, VN typ`),
  vnMaxAt5V: fig(2.8, `${STATIC_5V}, VN max`),
  hysteresisMin: fig(0.3, `${STATIC_5V}, VH min`),
  hysteresisTyp: fig(0.9, `${STATIC_5V}, VH typ`),
  hysteresisMax: fig(1.6, `${STATIC_5V}, VH max`),
  /** Amperes. The characteristics table's bound, which is the one the design is sized against. */
  inputCurrentMax: fig(0.1e-6, `${SCHS097F}, Electrical Characteristics: Static, IIN max +/-0.1 uA at VIN = 0 or 18 V, VDD = 18 V, T_A = 25 C`),
  /**
   * Amperes. NOT the characteristics table: the FEATURE LIST's claim of 1 uA max at 18 V over the
   * full package temperature range. It is 10x the table's bound and it is carried separately
   * because the design clears one and fails the other (see the oscillation test).
   */
  inputCurrentFeatureListMax: fig(1e-6, `${SCHS097F}, FEATURES list (not the characteristics table): 1 uA max at 18 V over the full package temperature range`),
  vohMinAt5V: fig(4.95, `${SCHS097F}, Electrical Characteristics: Static, VOH min at VDD = 5 V`),
  volMaxAt5V: fig(0.05, `${SCHS097F}, Electrical Characteristics: Static, VOL max at VDD = 5 V`),
} as const

/** The rail the LFO runs on. An allocation, not a data-sheet value. */
export const SUPPLY = {
  nominal: fig(5, "the core board's 5 V rail, taken through J1 (design spec, The circuits: 'one +5 V rail')"),
  max: fig(5.25, "5 V +5 %: an allocation this design holds, not a data-sheet value; the PT2399's recommended 5.5 V is not demonstrable (plan, raised item 1)"),
} as const

/** Fractional tolerances. Allocations this design assumes, not data-sheet values. */
export const TOLERANCE = {
  pot: fig(0.2, "design spec, worst-case table: 'R_t = 1.2 x pot'; a carbon panel pot, 20 %"),
  resistor: fig(0.05, "design spec, worst-case table: '1.05 x stop' and the coupling resistor at -5 %; 5 % carbon film"),
  filmCap: fig(0.05, "plan WORST_CORNER (5.25, 0.20, 0.05, 0.05, 0.1e-6): 5 % film; an allocation, not a data-sheet value"),
} as const
