/**
 * The controls board's depth (plan 4 Task 2, decision 6): for each part fixed to the panel and soldered to the controls
 * board, the range of distances from the panel's back face to the board's front face at which it can be both held by its
 * hardware and soldered, and whether one distance serves them all. Every figure is the data sheet's, as recorded in
 * docs/h7-seed-stack/decisions.md, or derived from it; where a figure is missing, the entry says so.
 *
 * HOW A RANGE IS READ. A part held by one front nut seats with its shoulder on the panel's back face, so its body sets
 * the least distance; a second nut behind the panel can stand it further back by the thread left after the panel, the
 * washer and the front nut (`threadSpare`). A part held by two nuts (the button) may sit anywhere its bushing allows. A
 * lamp has no nut: its straight leads set the most.
 */
import { PANEL_CASE } from "../panel/case.ts"
import { PANEL_PART_FRONTS, threadSpare } from "../panel/part-fronts.ts"
import { BOARD_THICKNESS, LEAD_PROTRUSION } from "./frame.ts"

export interface SeatingRange {
  readonly mpn: string
  /** The least distance from the panel's back face to the board's front face. */
  readonly min: number
  /** The most, or undefined where the data sheet gives no way to stand the part further back. */
  readonly max: number
  readonly source: string
}

const PANEL = PANEL_CASE.thickness.value
const spare = (mpn: string): number => {
  const part = PANEL_PART_FRONTS[mpn]
  const s = part === undefined ? undefined : threadSpare(part, PANEL)
  if (s === undefined) throw new Error(`controls-depth: ${mpn} has no thread, nut and washer figures to give its spare thread`)
  return Math.max(0, s)
}
const r2 = (v: number): number => Math.round(v * 100) / 100

export const CONTROLS_SEATING: readonly SeatingRange[] = [
  {
    mpn: "PTV09A-6 B10K",
    min: 8.4,
    max: r2(8.4 + spare("PTV09A-6 B10K")),
    source: `Bourns PTV09 REV. 01/25 p. 3: 8.4 from the rear plane to the front face (decisions.md "Kept: the control pots"); a back nut on the thread left after the panel, washer and nut (threadSpare ${r2(spare("PTV09A-6 B10K"))})`,
  },
  {
    mpn: "PJ-011A",
    min: 4.0,
    max: r2(4.0 + spare("PJ-011A")),
    source: `Same Sky PJ-011A rev 1.09 p. 2: 13.00 long with 9.00 of thread, so 4.00 of body behind the thread (decisions.md "OPEN for the controls-board layout"); a back nut on the spare thread (threadSpare ${r2(spare("PJ-011A"))})`,
  },
  {
    mpn: "ACJS-MV-5",
    min: 24,
    max: 24,
    source: 'Amphenol catalogue p. 135 as recorded in decisions.md "OPEN for the controls-board layout": "the 1/4 in jack\'s body is 24 long", read as its depth behind the panel; its nut is not modelled (G354), so no back nut is counted',
  },
  {
    mpn: "MB2011SS1G03",
    min: 21.0,
    max: r2(21.0 + 8.5 - PANEL),
    source: "NKK MB2000 C78: case 21.0 behind the bushing's 8.5; two nuts (C74), so the panel may sit anywhere on the bushing less its own 2.0; the nuts' thickness is not modelled (G354), so this is the outer bound",
  },
  {
    mpn: "WP7113ID",
    min: 0,
    max: r2(27 - BOARD_THICKNESS.value - LEAD_PROTRUSION.value),
    source: "Kingbright DSAF0012 rev V.14A p. 1: leads 27 min, straight; the flange on the panel's back face, the leads through the 1.6 board and trimmed to 2.0 (frame.ts)",
  },
]

/** Parts on the controls board whose depth no recorded figure gives: named, so the gap is visible rather than skipped. */
export const SEATING_NOT_RECORDED: readonly { readonly mpn: string; readonly why: string }[] = [
  { mpn: "ACJS-MV35-3", why: "the catalogue's body depth behind the panel was not transcribed (decisions.md 'MIDI jacks' records only its nut, washer, cut-out and footprint)" },
]

export type SeatingOutcome =
  | { readonly kind: "one-distance"; readonly min: number; readonly max: number }
  | { readonly kind: "none"; readonly deepest: SeatingRange; readonly shallowest: SeatingRange; readonly groups: readonly (readonly string[])[] }

/** Whether one distance seats every part, and if not, the parts that cannot share one and the groups that can. */
export function seatingRange(ranges: readonly SeatingRange[]): SeatingOutcome {
  if (ranges.length === 0) throw new Error("controls-depth: no parts to seat")
  const deepest = ranges.reduce((a, b) => (b.min > a.min ? b : a))
  const shallowest = ranges.reduce((a, b) => (b.max < a.max ? b : a))
  if (deepest.min <= shallowest.max) return { kind: "one-distance", min: deepest.min, max: shallowest.max }
  // Greedy grouping by ascending least distance: a part joins the open group while the group still has a common distance.
  const sorted = [...ranges].sort((a, b) => a.min - b.min || a.mpn.localeCompare(b.mpn))
  const groups: SeatingRange[][] = []
  for (const r of sorted) {
    const g = groups[groups.length - 1]
    if (g !== undefined && Math.max(...g.map((x) => x.min), r.min) <= Math.min(...g.map((x) => x.max), r.max)) g.push(r)
    else groups.push([r])
  }
  return { kind: "none", deepest, shallowest, groups: groups.map((g) => g.map((x) => x.mpn)) }
}
