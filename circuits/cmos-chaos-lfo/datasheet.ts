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
const STATIC = `${SCHS097F}, Electrical Characteristics: Static`
const AT_5V = "VDD = 5 V, over the operating free-air range"

export const CD40106B = {
  vpMinAt5V: fig(2.2, `${STATIC} p. 5, ${AT_5V}, VP min`),
  vpTypAt5V: fig(2.9, `${STATIC} p. 6, ${AT_5V}, VP typ (the TA = 25 C cell of the VPmax rows)`),
  vpMaxAt5V: fig(3.6, `${STATIC} p. 6, ${AT_5V}, VP max`),
  vnMinAt5V: fig(0.9, `${STATIC} p. 6, ${AT_5V}, VN min`),
  vnTypAt5V: fig(1.9, `${STATIC} p. 6, ${AT_5V}, VN typ`),
  vnMaxAt5V: fig(2.8, `${STATIC} p. 6, ${AT_5V}, VN max`),
  hysteresisMin: fig(0.3, `${STATIC} p. 7, ${AT_5V}, VH min`),
  hysteresisTyp: fig(0.9, `${STATIC} p. 7, ${AT_5V}, VH typ`),
  hysteresisMax: fig(1.6, `${STATIC} p. 7, ${AT_5V}, VH max`),
  /*
   * INPUT CURRENT IS ONE SPECIFICATION OVER TEMPERATURE, NOT TWO COMPETING CLAIMS. The IIN max row
   * (p. 8) reads +/-0.1 uA at T_A = -55, -40 and 25 C and +/-1 uA at 85 and 125 C, and the page-1
   * feature list says the same thing ("1 uA at 18 V over full package temperature range", with
   * "100 nA at 18 V and 25 C" beneath it). The room-temperature row governs a breadboard on a
   * bench, which is what this circuit is; the hot row is a case it does not sit in. An earlier
   * plan read the 1 uA as a looser feature-list claim in disagreement with the table: it is not,
   * and that question is closed.
   */
  /** Amperes, room temperature and colder. */
  inputCurrentMax: fig(0.1e-6, `${SCHS097F}, Electrical Characteristics: Static p. 8, IIN max row, +/-0.1 uA at T_A = -55, -40 and 25 C, VIN = 0 or 18 V, VDD = 18 V`),
  /** Amperes, 85 C and 125 C: the same IIN max row as above, at the hot end of the range. */
  inputCurrentMaxHot: fig(1e-6, `${SCHS097F}, Electrical Characteristics: Static p. 8, IIN max row, +/-1 uA at T_A = 85 and 125 C, VIN = 0 or 18 V, VDD = 18 V`),
  vohMinAt5V: fig(4.95, `${STATIC} p. 8, VDD = 5 V, VOH min`),
  volMaxAt5V: fig(0.05, `${STATIC} p. 8, VDD = 5 V, VOL max`),
} as const

/** The rail the LFO runs on. An allocation, not a data-sheet value. */
export const SUPPLY = {
  nominal: fig(5, "the core board's 5 V rail, taken through J1 (design spec, The circuits: 'one +5 V rail')"),
  max: fig(5.25, "5 V +5 %: an allocation this design holds, not a data-sheet value; the PT2399's recommended 5.5 V is not demonstrable (plan, raised item 1)"),
} as const

/** Fractional tolerances. Allocations this design assumes, not data-sheet values. */
export const TOLERANCE = {
  pot: fig(0.2, "design spec, worst-case table: 'R_t = 1.2 × pot + 1.05 × stop'; a carbon panel pot, 20 %"),
  resistor: fig(0.05, "design spec, worst-case table: '1.05 × stop' and the coupling resistor at -5 %; 5 % carbon film"),
} as const
