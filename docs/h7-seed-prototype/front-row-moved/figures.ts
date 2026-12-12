/**
 * The figures at one chosen front-row move d and Seed move s, beyond copper (./measure.ts holds the copper):
 * pot legs against the neighbouring row's cans, the Seed against the hung boards, what lies in the Seed's plan, and the
 * right-angle USB-C plug's options at the moved pose. Sources are named at each figure; a missing one throws.
 */
import { heightOf } from "../../../circuits/h7-seed-prototype/layout/heights.ts"
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { seedUsbPlugOptions } from "../../../circuits/h7-seed-prototype/layout/usb-plug.ts"
import { DIMENSIONED } from "../pot-terminals/catalogue.ts"
import { J1_POSE, SEED_BODY, SEED_RECT, SEED_UNDER, SOCKET_BODY, Z } from "../seed-vs-hung-boards/measure.ts"
import { boxOf, insidePoly, rectGap } from "./geom.ts"
import { FRONT, HUNG_RECTS, MAIN_PADS, POT_BODY_R, REAR, moved, potBodyCentre, type Pad } from "./measure.ts"

const shiftRect = (r: Rect, dy: number): Rect => ({ ...r, yMin: r.yMin + dy, yMax: r.yMax + dy })

// ---------------------------------------------------------------- pot legs and the neighbouring cans
/**
 * A pot's leg stands from the board up to its own mounting face, 10.7 above the top face (catalogue.ts legToBoard),
 * 0.5 thick (legThickness); the neighbouring pot's can starts 1.6 above the top face (HEIGHT_CHECK_DATA.potBodies
 * zBottom). So a leg inside another pot's can plan is a collision in z, not a lead to be trimmed.
 */
export const LEG_TO_BOARD = DIMENSIONED.legToBoard.value
export const LEG_THICKNESS = DIMENSIONED.legThickness.value
export interface LegToCan { readonly leg: string; readonly can: string; readonly at: Point; readonly centre: Point; readonly gap: number }
/** Every pot pin against every other pot's can edge, pin centre to the Ø17 circle: positive outside, negative inside. */
export function legsToCans(d: number): readonly LegToCan[] {
  const pots = [...REAR, ...FRONT].filter((a) => a.ref.startsWith("RV"))
  const out: LegToCan[] = []
  for (const can of pots) {
    const c0 = potBodyCentre(can)
    const centre = { x: c0.x, y: c0.y - (FRONT.includes(can) ? d : 0) }
    for (const p0 of MAIN_PADS.filter((p) => p.ref.startsWith("RV") && p.ref !== can.ref)) {
      const p = moved(p0, d, 0)
      out.push({ leg: `${p.ref} pin ${p.pad}`, can: can.ref, at: p.at, centre, gap: Math.hypot(p.at.x - centre.x, p.at.y - centre.y) - POT_BODY_R })
    }
  }
  return out.sort((a, b) => a.gap - b.gap)
}
/** The d at which a leg's centre first reaches a can edge, the leg's face (half its thickness), and that less the tolerance. */
export function legLimit(tol: number): { readonly centre: number; readonly face: number; readonly withTol: number; readonly pair: string } {
  const g = legsToCans(0)[0]
  if (g === undefined) throw new Error("front-row-moved figures.ts: no pot legs measured")
  // the closest pairs at d = 0 lie straight along y (same x), so a move d closes the gap one for one; checked here
  if (Math.abs(g.at.x - g.centre.x) > 1e-9) throw new Error(`front-row-moved figures.ts: the closest leg-to-can pair ${g.leg} / ${g.can} is not on one x; legLimit's one-for-one reading does not hold`)
  return { centre: g.gap, face: g.gap - LEG_THICKNESS / 2, withTol: g.gap - LEG_THICKNESS / 2 - tol, pair: `${g.leg} toward ${g.can}'s can` }
}

// ---------------------------------------------------------------- the Seed after the move
export interface SeedAfter {
  readonly seedRect: Rect
  readonly hung: readonly { readonly label: string; readonly seedGap: number; readonly j1BodyGap: number; readonly j1CopperGap: number }[]
  readonly inPlan: readonly { readonly pad: Pad; readonly zReach: number; readonly what: string }[]
  readonly underZoneTop: number
}
/**
 * The Seed moved s toward the rear: its plan against each hung board's outline, and every non-socket pad inside its
 * plan with how far its part reaches below the main board (an underside part's body, `above` measured down from the
 * underside; a top part's trimmed lead, `below`, both from heights.ts heightOf).
 */
export function seedAfter(s: number, d: number): SeedAfter {
  const seedRect = shiftRect(SEED_RECT, -s)
  const j1Body = shiftRect(SOCKET_BODY.J1, -s)
  const j1Copper = MAIN_PADS.filter((p) => p.ref === "J1").map((p) => moved(p, d, s).copper.box)
  const hung = HUNG_RECTS.map((h) => ({
    label: h.label, seedGap: rectGap(seedRect, h.rect), j1BodyGap: rectGap(j1Body, h.rect),
    j1CopperGap: Math.min(...j1Copper.map((c) => rectGap(c, h.rect))),
  }))
  const plan = SEED_UNDER.polygon.map((p) => ({ x: p.x, y: p.y - s }))
  const inPlan = MAIN_PADS.filter((p) => p.ref !== "J1" && p.ref !== "J2").map((p) => moved(p, d, s)).filter((p) => insidePoly(p.at, plan)).map((pad) => {
    const h = heightOf(pad.fpid)
    const zReach = pad.side === "bottom" ? Z.under - h.above : Z.under - h.below
    return { pad, zReach, what: pad.side === "bottom" ? `underside body, ${h.above} below the underside` : `top part's lead, trimmed to ${h.below} past the underside` }
  })
  return { seedRect, hung, inPlan, underZoneTop: SEED_UNDER.zMax }
}
export const SEED_BODY_BOX = boxOf(SEED_BODY.polygon)

// ---------------------------------------------------------------- the right-angle USB-C plug (G320, G321; G325)
export interface UsbTurn { readonly turn: string; readonly boxes: readonly { readonly name: string; readonly plan: Rect; readonly zMin: number; readonly zMax: number; readonly hungGap: number }[] }
/** The turns the main board does not block (usb-plug.ts seedUsbPlugOptions), at J1 moved s toward the rear. */
export function usbTurns(s: number): readonly UsbTurn[] {
  const opts = seedUsbPlugOptions({ ...J1_POSE, y: J1_POSE.y - s })
  return Object.entries(opts).map(([turn, vols]) => ({
    turn,
    boxes: (vols ?? []).map((v) => {
      const plan = boxOf(v.polygon)
      const hungGap = Math.min(...HUNG_RECTS.map((h) => (v.zMax <= h.zUnder || v.zMin >= h.zTop ? Infinity : rectGap(plan, h.rect))))
      return { name: v.name, plan, zMin: v.zMin, zMax: v.zMax, hungGap }
    }),
  }))
}
