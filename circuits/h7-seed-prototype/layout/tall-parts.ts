/**
 * THE PARTS TOO TALL FOR THE TOP FACE, PLACED BY INDUSTRY STANDARD PRACTICE: the owner's G332 (docs/known-gaps.md),
 * *"I want to do as much of industry standard practice as possible. Place the parts accordingly, choosing the top or
 * the bottom side of the pcb as necessary considering physical constraints"*.
 *
 * At the board depth of 8.4 (CR-SEED-BOARD-DEPTH) the top face leaves 7.4 net of the 1 mm tolerance (R39). Seventeen
 * parts the approved criteria put on the top face, or on either face, stand taller than that: the four selector
 * headers with shunts, the two footswitch lead headers, and the eleven 5 x 11 electrolytics. For each this states the
 * face, how it stands, the region near its own circuit it is meant to sit in, and the practice that decided it.
 * The rulings and the practice sources are in docs/h7-seed-prototype/decisions.md, CR-SEED-G332-PLACEMENT; each one is
 * a controller ruling the owner may override.
 *
 * Nothing here moves a part on the board or amends the approved criteria: the regions are what the revision 3
 * criteria proposal (docs/h7-seed-prototype/criteria-amendment-2/proposal.md) puts to the owner.
 */
import { BOX } from "./box.ts"
import { heightOf } from "./heights.ts"
import { MAIN_OUTLINE } from "./outline.ts"
import type { Rect } from "./pose.ts"

export type RegionName = "under_audio_in" | "under_audio_out" | "under_power" | "underside_tall" | "front_left" | "front_right"

export interface Region {
  readonly rect: Rect
  readonly source: string
}

const X0 = Math.min(...MAIN_OUTLINE.map((p) => p.x))
const X1 = Math.max(...MAIN_OUTLINE.map((p) => p.x))
const Y0 = Math.min(...MAIN_OUTLINE.map((p) => p.y))
const Y1 = Math.max(...MAIN_OUTLINE.map((p) => p.y))
/** A zone's fractions of the main outline's bounding box, resolved as tools/pcb/resolved-intent.ts resolves them. */
const frac = (f: readonly [number, number, number, number]): Rect => ({
  xMin: X0 + f[0] * (X1 - X0), yMin: Y0 + f[1] * (Y1 - Y0), xMax: X0 + f[2] * (X1 - X0), yMax: Y0 + f[3] * (Y1 - Y0),
})
/** MC:269: the centre column of control positions, x 56.33, splits the front band between the two footswitches. */
const CENTRE_COLUMN_X = 56.33

/**
 * Where each part is meant to sit, on the underside. Each of the first three is the plan rectangle of the approved
 * top-face zone of the part's own page, so a part goes under the stages it serves; underside_tall is revision 2's
 * I-5 bounds of the zone the part it serves (U1) is in; the two front regions are the band in front of the Seed zone on
 * each footswitch's side, where the hung boards' leads arrive.
 */
export const UNDERSIDE_REGIONS: Readonly<Record<RegionName, Region>> = {
  under_audio_in: { rect: frac([0.67, 0.0, 1.0, 0.65]), source: "floorplan-intent.json:119, zone audio_in (the input stages, by J4 J5), taken on the underside" },
  under_audio_out: { rect: frac([0.0, 0.0, 0.32, 0.65]), source: "floorplan-intent.json:120, zone audio_out (the output stages, by J6 J7), taken on the underside" },
  under_power: { rect: frac([0.67, 0.65, 1.0, 1.0]), source: "floorplan-intent.json:121, zone power (by the DC jack J3), taken on the underside" },
  underside_tall: { rect: frac([0.2061, 0.04, 0.497, 0.585]), source: "proposal.md revision 2, I-5: zone underside_tall moved clear of the Seed zone (U1, the R-78E, is in it)" },
  front_left: { rect: { xMin: X0, xMax: CENTRE_COLUMN_X, yMin: frac([0, 0.65, 0, 0.65]).yMin, yMax: Y1 }, source: "the front band (y from the power zone's rear edge, floorplan-intent.json:121) left of the centre control column (MC:269 x 56.33): FSW1's side" },
  front_right: { rect: { xMin: CENTRE_COLUMN_X, xMax: X1, yMin: frac([0, 0.65, 0, 0.65]).yMin, yMax: Y1 }, source: "the front band right of the centre control column (MC:269 x 56.33): FSW2's side" },
}

export type Practice = "near-circuit" | "bulk-within-1in" | "jumper-reachable" | "vertical-not-right-angle" | "underside-upright-not-laid" | "lead-toward-hung-board"

/**
 * Each practice, the entry of docs/h7-seed-prototype/decisions.md (CR-SEED-G332-PLACEMENT, "The practices") that
 * states it, and whether that entry cites a source for it. An unsourced practice is applied only as the entry says,
 * and is never presented as industry practice (the brief: "not applied silently").
 */
export const PRACTICES: Readonly<Record<Practice, { readonly entry: string; readonly sourced: boolean }>> = {
  "near-circuit": { entry: "P1", sourced: true },
  "bulk-within-1in": { entry: "P2", sourced: true },
  "jumper-reachable": { entry: "P3", sourced: false },
  "vertical-not-right-angle": { entry: "P5", sourced: false },
  "underside-upright-not-laid": { entry: "P4", sourced: true },
  "lead-toward-hung-board": { entry: "P7", sourced: false },
}

export interface TallPart {
  readonly ref: string
  readonly footprint: string
  readonly face: "top" | "bottom"
  /** How the body stands on the underside: a header's posts and an electrolytic's can both perpendicular to the board. */
  readonly orientation: "vertical"
  readonly region: RegionName
  readonly serves: string
  readonly practice: readonly Practice[]
}

const H3 = "Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical"
const H2 = "Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical"
const CP5 = "Capacitor_THT:CP_Radial_D5.0mm_P2.00mm"
const part = (ref: string, footprint: string, region: RegionName, serves: string, practice: readonly Practice[]): TallPart =>
  ({ ref, footprint, face: "bottom", orientation: "vertical", region, serves, practice })
const BULK: readonly Practice[] = ["near-circuit", "bulk-within-1in", "underside-upright-not-laid"]
const COUPLING: readonly Practice[] = ["near-circuit", "underside-upright-not-laid"]
const SELECTOR: readonly Practice[] = ["near-circuit", "jumper-reachable", "vertical-not-right-angle"]

/** The seventeen, each under its own circuit (CR-SEED-G332-PLACEMENT). */
export const TALL_PARTS: readonly TallPart[] = [
  part("J8", H3, "under_audio_in", "the left input stage's selector (audio_in, U4's input)", SELECTOR),
  part("J9", H3, "under_audio_in", "the right input stage's selector (audio_in)", SELECTOR),
  part("J10", H3, "under_audio_out", "the left output stage's selector (audio_out)", SELECTOR),
  part("J11", H3, "under_audio_out", "the right output stage's selector (audio_out)", SELECTOR),
  part("J12", H2, "front_left", "footswitch 1's lead to the hung board (J13) and its pull-up and filter R101, C78, R102", ["near-circuit", "lead-toward-hung-board", "vertical-not-right-angle"]),
  part("J14", H2, "front_right", "footswitch 2's lead to the hung board (J15) and its pull-up and filter R103, C79, R104", ["near-circuit", "lead-toward-hung-board", "vertical-not-right-angle"]),
  part("C1", CP5, "underside_tall", "U1's and U2's input bulk (VIN_9V, at U1.1 and U2.1; both regulators are in underside_tall)", BULK),
  part("C4", CP5, "underside_tall", "U1's 3.3 V output bulk (the R-78E is in underside_tall)", BULK),
  part("C6", CP5, "under_power", "the VMID divider's reference cap (R6, R7), at U3's input", COUPLING),
  part("C8", CP5, "under_power", "U3's supply bulk (VA_PROTO at U3's v+; the VMID buffer)", BULK),
  part("C20", CP5, "under_audio_in", "U4's supply bulk (the input op-amp)", BULK),
  part("C22", CP5, "under_audio_in", "U5's supply bulk (the level op-amp)", BULK),
  part("C26", CP5, "under_audio_out", "the left output's DC block (C_DC)", COUPLING),
  part("C30", CP5, "under_audio_out", "the right output's DC block (C_DC)", COUPLING),
  part("C32", CP5, "under_audio_out", "U6's supply bulk (the output level op-amp)", BULK),
  part("C34", CP5, "under_audio_out", "U7's supply bulk (the output common op-amp)", BULK),
  part("C35", CP5, "under_audio_out", "the output bias divider's reference cap (R45, R46)", COUPLING),
]

/** Whether a rectangle reaches into the lip band, within `lipBandWidth` of an inside wall (MC:139). */
function inLipBand(r: Rect): boolean {
  const w = BOX.lipBandWidth.value
  return r.xMin < w || r.yMin < w || r.xMax > BOX.insideX.value - w || r.yMax > BOX.insideY.value - w
}

export interface UndersideFit {
  readonly height: number
  readonly room: number
  readonly roomName: "lipBand" | "centre"
}

/**
 * A part's body below the underside against the room where its region is, net of the 1 mm tolerance (R39): the lip
 * band's where the region reaches within 4 of a wall, else the centre's. The height is `heightOf`'s, which THROWS for
 * an OPEN footprint: a part whose height is not on record is refused, never passed.
 */
export function undersideFit(p: TallPart): UndersideFit {
  if (p.face !== "bottom") throw new Error(`${p.ref} is placed on the ${p.face} face; the underside rooms do not judge it`)
  const height = heightOf(p.footprint).above
  const lip = inLipBand(UNDERSIDE_REGIONS[p.region].rect)
  const room = (lip ? BOX.rooms.lipBand.room.value : BOX.rooms.centre.room.value) - BOX.tolerance.value
  return { height, room, roomName: lip ? "lipBand" : "centre" }
}
