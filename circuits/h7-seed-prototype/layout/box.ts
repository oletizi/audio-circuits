/**
 * The 1590BB-size box the h7 Seed prototype is laid out in (plan 2, Task 3), as checked data. Every figure is
 * transcribed from the file and line its `source` names; MC is `docs/h7-platform/mechanical-and-controls.md`, SM is
 * `docs/h7-seed-prototype/seed-measurements.md`, SVG is `docs/h7-platform/layout-B.svg`.
 *
 * THE PLAN FRAME (MC:21): layout B's box frame, seen from above, x 0 ... 112.66 from the left wall's inner face, y
 * 0 ... 87.16 from the rear wall's inner face toward the player, at the top panel. KiCad's board view is also from
 * above with y growing down the screen, so with the rear wall at the top of the screen a box (x, y) is a KiCad
 * (x, y). NOTE: with z up this frame is LEFT-handed (x right, y toward the player, z toward the viewer); a rigid
 * motion of a physical part must be checked in a right-handed copy of it, as `layout/seed.ts` does.
 *
 * THE Z FRAME, used by every height and volume in plan 2: z = 0 at the main board's top face, positive up toward
 * the panel. The underside is z = -1.6; every face below the board is at negative z.
 */

export interface Sourced {
  readonly value: number
  readonly source: string
}

const s = (value: number, source: string): Sourced => ({ value, source })

/**
 * THE BOARD DEPTH, CR-SEED-BOARD-DEPTH (docs/h7-seed-prototype/decisions.md), on the owner's G329-G331
 * (docs/known-gaps.md): the PTV09A-6 pot's rear plane sits on the board and its body's front face, where the M9 bushing
 * starts, seats on the panel's inner face; Bourns PTV09 Series REV. 01/25 p. 3, PTV09A-6 side view, prints 8.4 between
 * the two, with no tolerance. The full pedal's EC-BOARD-HEIGHT (MC:50, 10.7 for the RV16AF-41) does not bind this
 * prototype since G329; MC's other faces (rim, lip, back plate) are the box's and still do.
 */
const PANEL_TO_TOP_FACE = 8.4
const DEPTH = "CR-SEED-BOARD-DEPTH (G329-G331; Bourns PTV09 Series REV. 01/25 DS p. 3, PTV09A-6 side view: 8.4 from the rear plane on the board to the body's front face on the panel)"
const BOARD_THICKNESS = 1.6
const RIM_BELOW_PANEL = 30.0
const LIP_BELOW_PANEL = 28.0
const BACK_PLATE_BELOW_PANEL = 31.0
const INSIDE_X = 112.66
const INSIDE_Y = 87.16
const BOSS_PITCH_X = 103.5
const BOSS_PITCH_Y = 78.0

/** A face below the panel's inner face, in the z frame. */
const zOfDepth = (depthBelowPanel: number): number => PANEL_TO_TOP_FACE - depthBelowPanel
/** Room below the underside down to a face this far below the panel, rounded to 1 um so it reads as the figure it is. */
const room = (depthBelowPanel: number): number => Math.round((depthBelowPanel - PANEL_TO_TOP_FACE - BOARD_THICKNESS) * 1e6) / 1e6

export const BOX = {
  frame: "box frame: x from the left wall's inner face, y from the rear wall's inner face toward the player, seen from above, mm (MC:21); z = 0 at the main board's top face, up positive",
  insideX: s(INSIDE_X, "MC:141, inside length at the top panel (Hammond 1590BB drawing, SECTION B-B)"),
  insideY: s(INSIDE_Y, "MC:141, inside width at the top panel (Hammond 1590BB drawing, SECTION A-A)"),
  topPanel: s(2.25, "MC:140, top panel thickness (Hammond 1590BB drawing, SECTION B-B)"),
  walls: s(2.25, "SM:41-44, side and end walls 2.25 at every depth, from the Hammond 1590BBS STEP model; SM:51-52 rules that only this figure is taken from that model"),
  rimBelowPanel: s(RIM_BELOW_PANEL, "MC:136, box rim below the top panel's inner face (F-5)"),
  lipBelowPanel: s(LIP_BELOW_PANEL, "MC:137, back plate lip's top below the top panel's inner face (F-5; R-62 takes 28.0)"),
  backPlateBelowPanel: s(BACK_PLATE_BELOW_PANEL, "MC:138, back plate's inner face inside the lip below the top panel's inner face (F-5)"),
  lipBandWidth: s(4, "MC:139, the lip band lies within 4 of the inside wall: an assumption, not measured (R-62)"),
  topFaceBelowPanel: s(PANEL_TO_TOP_FACE, `${DEPTH}: the main board's top face 8.4 below the top panel's inner face`),
  boardThickness: s(BOARD_THICKNESS, "MC:50, the board 1.6 thick (PCBWay order page)"),
  bossPitchX: s(BOSS_PITCH_X, "MC:142, lid-screw boss centres 103.50 apart along x (Hammond drawing, INSIDE BOX, 4X 6-32 UNC)"),
  bossPitchY: s(BOSS_PITCH_Y, "MC:142, lid-screw boss centres 78.00 apart along y"),
  cornerAllowance: s(9.58, "MC:142 and SVG:119-122, a provisional 9.58 x 9.58 square in each corner (boss centre + 5.0)"),
  tolerance: s(1, "MC:13 and MC:285, the 1 mm mechanical tolerance on every position"),
  /** Faces in the z frame (MC:50, MC:136-138). */
  z: {
    panelInnerFace: s(PANEL_TO_TOP_FACE, `${DEPTH}: the panel's inner face 8.4 above the top face`),
    topFace: s(0, "the z frame's origin, the main board's top face"),
    underside: s(-BOARD_THICKNESS, "MC:50, the board 1.6 thick"),
    lipTop: s(zOfDepth(LIP_BELOW_PANEL), `MC:137, 28.0 below the panel, less the board depth (${DEPTH})`),
    rim: s(zOfDepth(RIM_BELOW_PANEL), `MC:136, 30.0 below the panel, less the board depth (${DEPTH})`),
    backPlateCentreFace: s(zOfDepth(BACK_PLATE_BELOW_PANEL), `MC:138, 31.0 below the panel, less the board depth (${DEPTH})`),
  },
  /** FIG-ROOM-UNDER-BOARD's method (MC:146-154) at this prototype's depth: room below the underside, each face's z as well. */
  rooms: {
    centre: { room: s(room(BACK_PLATE_BELOW_PANEL), `MC:152's method, to the back plate's centre face: 31.0 - 8.4 - 1.6 = 21.0 (the Seed); ${DEPTH}`), zFloor: zOfDepth(BACK_PLATE_BELOW_PANEL) },
    lipBand: { room: s(room(LIP_BELOW_PANEL), `MC:153's method, to the lip's top within 4 of a wall: 28.0 - 8.4 - 1.6 = 18.0 (jacks, relays, hung boards); ${DEPTH}`), zFloor: zOfDepth(LIP_BELOW_PANEL) },
    rim: { room: s(room(RIM_BELOW_PANEL), `MC:154's method, to the box rim below a wall opening: 30.0 - 8.4 - 1.6 = 20.0; ${DEPTH}`), zFloor: zOfDepth(RIM_BELOW_PANEL) },
  },
} as const

/** The four corner allowances as rectangles in the plan frame (SVG:119-122). */
export function cornerAllowances(): readonly { xMin: number; xMax: number; yMin: number; yMax: number }[] {
  const c = BOX.cornerAllowance.value
  const X = BOX.insideX.value
  const Y = BOX.insideY.value
  return [
    { xMin: 0, xMax: c, yMin: 0, yMax: c },
    { xMin: X - c, xMax: X, yMin: 0, yMax: c },
    { xMin: 0, xMax: c, yMin: Y - c, yMax: Y },
    { xMin: X - c, xMax: X, yMin: Y - c, yMax: Y },
  ]
}

/** The lid-screw boss centres, each (inside - pitch) / 2 from both walls (MC:142: 4.58). */
export function bossCentres(): readonly { x: number; y: number }[] {
  const ox = (BOX.insideX.value - BOX.bossPitchX.value) / 2
  const oy = (BOX.insideY.value - BOX.bossPitchY.value) / 2
  return [
    { x: ox, y: oy }, { x: ox + BOX.bossPitchX.value, y: oy },
    { x: ox, y: oy + BOX.bossPitchY.value }, { x: ox + BOX.bossPitchX.value, y: oy + BOX.bossPitchY.value },
  ]
}
