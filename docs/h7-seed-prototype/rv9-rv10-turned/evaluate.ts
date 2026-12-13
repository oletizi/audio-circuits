/**
 * Every figure the pass rule reads, at one configuration (./place.ts). The rule is round 2's
 * (../front-row-moved/turns.ts header), applied to every pot rather than RV7 and RV8 only:
 * - a pot's leg face at least BOX.tolerance 1 from another pot's can;
 * - a pot's legs, strips and frame tab do not overlap another pot's can, legs, strips or tab in plan (strip and tab sizes
 *   are SCALED readings of the catalogue drawing, about 0.1). Every such pair overlaps in z except a leg or strip against
 *   a frame tab, which meet at one plane (ZTOUCH below): those are contacts, still refused under the 1 mm tolerance;
 * - a pot's legs (and over a part taller than the strips' underside, STRIP_Z, its strips and tab) are not inside a
 *   top-face part's F.Fab body, the pot and the button on its own axis excepted (alternatives, MC §4.2);
 * - copper at least CLEARANCE 0.25 pad to pad and 0.5 pad to the main board's edge, for every pair with a turned or
 *   moved part;
 * - knobs at least 4 apart and at least 10 from a footswitch nut (MC:286-287).
 * REPORTED, NOT RULED (`under`): a pot lead against an underside body at its trimmed end, z -3.0, including J2's
 * socket body; MC:279 describes layout B's lead fields as "at least 1 clear of the two socket bodies".
 * A negative plan-overlap figure is a vertex depth (../front-row-moved/geom.ts), a lower bound on the overlap; the leg
 * face to a can is exact.
 */
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { RULE_MINIMUMS } from "../../../tools/pcb/fab-standard.ts"
import { JACKS, bodyOf, need } from "../pot-legs-at-seed/parts-data.ts"
import { CLEARANCE, SOCKET_BODY, TOL } from "../seed-vs-hung-boards/measure.ts"
import { copperGap, copperOf, pointToPoly, rectGap, type Copper } from "../front-row-moved/geom.ts"
import { FRONT, KNOB_GAP_MIN, KNOB_NUT_MIN, POT_BODY_R, REAR, axisOf, knobFigures } from "../front-row-moved/measure.ts"
import { STRIP_Z, type PotShape } from "../front-row-moved/pot-shapes.ts"
import { DIMENSIONED, SCALED } from "../pot-terminals/catalogue.ts"
import { TOP_BODIES } from "../front-row-moved/top-bodies.ts"
import { SOCK, isFront, padsAt, shapesAt, turned, type Config } from "./place.ts"

/**
 * A leg or strip of one pot against another pot's frame tab: the strip's top (the leg's front face) and the tab's
 * underside are the same plane, frameBackDepth 3.29 behind the mounting face (catalogue.ts SCALED), z 10.7 - 3.29.
 * They touch in z with no gap and no overlap, by figures read to about 0.1, so a plan overlap there is a contact under
 * the 1 mm tolerance rather than an interpenetration. The page and report say which.
 */
const ZTOUCH = DIMENSIONED.legToBoard.value - SCALED.frameBackDepth.value
const EDGE = need(RULE_MINIMUMS["min_copper_edge_clearance"], "RULE_MINIMUMS.min_copper_edge_clearance")
/** The pot pads' drill, Ø1.2 (footprints.pretty/Potentiometer_Alpha_RV16AF-41_Vertical.kicad_mod lines 112, 120, 128). */
export const LEAD_R = 0.6
/** MC:279: layout B's lead fields "at least 1 clear of the two socket bodies". */
export const MC279_CLEAR = 1

export interface Fig { readonly what: string; readonly value: number }
export interface LegCan { readonly leg: string; readonly can: string; readonly centre: number; readonly face: number; readonly tol: number }
export interface Under { readonly what: string; readonly copper: number; readonly lead: number }
export interface Copperpair { readonly a: string; readonly b: string; readonly gap: number }
export interface Eval { readonly c: Config; readonly legCan: readonly LegCan[]; readonly figs: readonly Fig[]; readonly copper: readonly Copperpair[]; readonly under: readonly Under[]; readonly pass: boolean }

const partsOf = (p: PotShape): readonly (readonly [string, Copper])[] => [
  ...p.legs.map((c, i): [string, Copper] => [`leg ${i + 1}`, c]), ...p.strips.map((c, i): [string, Copper] => [`strip ${i + 1}`, c]), ["frame tab", p.tab],
]
const canPart = (p: PotShape): readonly [string, Copper] => ["can", p.can]
const CONTROLS = [...REAR, ...FRONT]
const sharesAxis = (pot: string, ref: string): boolean => {
  const a = CONTROLS.find((q) => q.ref === pot)
  const b = CONTROLS.find((q) => q.ref === ref)
  return a !== undefined && b !== undefined && Math.hypot(axisOf(a).x - axisOf(b).x, axisOf(a).y - axisOf(b).y) < 1e-6
}
const UNDER: readonly { readonly name: string; readonly body: Rect; readonly seed: boolean }[] = [
  ...JACKS.map((j) => ({ name: `${j.ref} body`, body: j.body, seed: false })),
  ...["J3", "K1", "K2"].map((r) => ({ name: `${r} body`, body: bodyOf(r).body, seed: false })),
  { name: "J1 socket body", body: SOCKET_BODY.J1, seed: true }, { name: "J2 socket body", body: SOCKET_BODY.J2, seed: true },
]
function edgeGap(c: Copper): number {
  let g = Infinity
  for (const p of c.poly) for (let i = 0, j = MAIN_OUTLINE.length - 1; i < MAIN_OUTLINE.length; j = i++) {
    const a = need(MAIN_OUTLINE[i], "outline point")
    const b = need(MAIN_OUTLINE[j], "outline point")
    const dx = b.x - a.x
    const dy = b.y - a.y
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
    g = Math.min(g, Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy))
  }
  return g
}
const rectPoly = (r: Rect): Copper => copperOf([{ x: r.xMin, y: r.yMin }, { x: r.xMax, y: r.yMin }, { x: r.xMax, y: r.yMax }, { x: r.xMin, y: r.yMax }])

export function evaluate(c: Config): Eval {
  const shapes = shapesAt(c)
  const legCan: LegCan[] = []
  const figs: Fig[] = []
  shapes.forEach((A, ia) => shapes.forEach((B, ib) => {
    if (ia === ib) return
    A.legs.forEach((leg, i) => {
      const pin = need(A.pins[i], "pin")
      const face = pointToPoly(B.shaft, leg.poly) - POT_BODY_R
      legCan.push({ leg: `${A.ref} leg ${i + 1}`, can: B.ref, centre: Math.hypot(pin.x - B.shaft.x, pin.y - B.shaft.y) - POT_BODY_R, face, tol: face - TOL })
    })
    if (ia > ib) return
    for (const [an, ac] of [canPart(A), ...partsOf(A)]) for (const [bn, bc] of [canPart(B), ...partsOf(B)]) {
      if ((an === "can" && (bn === "can" || bn.startsWith("leg"))) || (bn === "can" && an.startsWith("leg"))) continue
      if (rectGap(ac.box, bc.box) > 2) continue
      const zTouch = (an === "frame tab") !== (bn === "frame tab") && an !== "can" && bn !== "can"
      figs.push({ what: `${A.ref} ${an} to ${B.ref} ${bn} (plan${zTouch ? `; in z they meet at ${ZTOUCH.toFixed(2)}, gap 0` : ""})`, value: copperGap(ac, bc) })
    }
  }))
  for (const P of shapes) for (const b of TOP_BODIES) {
    if (sharesAxis(P.ref, b.ref)) continue
    const r = isFront(b.ref) ? { ...b.rect, yMin: b.rect.yMin - c.d, yMax: b.rect.yMax - c.d } : b.rect
    const body = rectPoly(r)
    const tall = b.height === undefined || b.height > STRIP_Z
    for (const [n, pc] of partsOf(P)) {
      if ((!n.startsWith("leg") && !tall) || rectGap(pc.box, body.box) > 2) continue
      figs.push({ what: `${P.ref} ${n} to ${b.ref} body (top face, ${b.height === undefined ? "height OPEN" : `${b.height} tall`})`, value: copperGap(pc, body) })
    }
  }
  legCan.sort((a, b) => a.face - b.face)
  for (const l of legCan.filter((x) => x.tol < 2)) figs.push({ what: `${l.leg} face to ${l.can}'s can, less the ${TOL} tolerance`, value: l.tol })
  const pads = padsAt(c)
  const changed = (r: string): boolean => SOCK.has(r) || turned(r, c.rots) || (isFront(r) && c.d > 0)
  const group = (r: string): string => (SOCK.has(r) ? "seed" : turned(r, c.rots) ? r : isFront(r) && c.d > 0 ? "front" : r)
  const movers = pads.filter((p) => changed(p.ref))
  const copper: Copperpair[] = []
  for (const a of movers) for (const b of pads) {
    if (group(a.ref) === group(b.ref) || (changed(b.ref) && b.ref < a.ref)) continue
    if (rectGap(a.copper.box, b.copper.box) >= 2) continue
    const g = copperGap(a.copper, b.copper)
    if (g < 2) copper.push({ a: `${a.ref} pad ${a.pad}`, b: `${b.ref} pad ${b.pad}`, gap: g })
  }
  copper.sort((x, y) => x.gap - y.gap)
  for (const p of copper) figs.push({ what: `copper ${p.a} to ${p.b}, less ${CLEARANCE}`, value: p.gap - CLEARANCE })
  const edgePads = movers.filter((p) => !SOCK.has(p.ref))
  if (edgePads.length > 0) figs.push({ what: `moved/turned copper to the main board's edge, less ${EDGE}`, value: Math.min(...edgePads.map((p) => edgeGap(p.copper))) - EDGE })
  const under: Under[] = []
  for (const p of pads.filter((q) => q.ref.startsWith("RV"))) for (const u of UNDER) {
    const body = u.seed ? { ...u.body, yMin: u.body.yMin - c.s, yMax: u.body.yMax - c.s } : u.body
    const cg = rectGap(p.copper.box, body)
    if (cg < 2) under.push({ what: `${p.ref} pin ${p.pad} to ${u.name}`, copper: cg, lead: Math.hypot(Math.max(body.xMin - p.at.x, 0, p.at.x - body.xMax), Math.max(body.yMin - p.at.y, 0, p.at.y - body.yMax)) - LEAD_R })
  }
  under.sort((a, b) => a.copper - b.copper)
  if (c.d > 0) {
    const k = knobFigures(c.d)
    figs.push({ what: `knob gap ${k.knobGapPair}, less ${KNOB_GAP_MIN}`, value: k.knobGap - KNOB_GAP_MIN }, { what: `${k.nutPair}, less ${KNOB_NUT_MIN}`, value: k.nutGap - KNOB_NUT_MIN })
  }
  figs.sort((a, b) => a.value - b.value)
  return { c, legCan, figs, copper, under, pass: figs.every((f) => f.value >= -1e-9) }
}
/** The failing figures, one per kind (the three legs and the mirrored pair counted once). */
export function blockers(e: Eval): readonly Fig[] {
  const seen = new Set<string>()
  return e.figs.filter((f) => f.value < -1e-9).filter((f) => {
    const k = f.what.replace(/(leg|strip) \d/g, "$1").replace(/ pad \S+/g, " pad")
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}
