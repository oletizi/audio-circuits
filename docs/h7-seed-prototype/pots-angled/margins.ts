/**
 * Every test of rounds 1-3 as a margin (mm past its limit; negative fails), split so a sweep can tabulate it: what one
 * swept pot meets at one angle (`unary`), what two swept pots meet at two angles (`pair`), and what does not depend on
 * any swept angle (`base`). The tests and their sources (../rv9-rv10-turned/evaluate.ts header):
 * - copper pad to pad CLEARANCE 0.25 and pad to the main board's edge 0.5 (RULE_MINIMUMS), every pad including J4, J5,
 *   J16, J18, the buttons and the Seed's sockets at s;
 * - a pot's leg face at least BOX.tolerance 1 from another pot's can;
 * - legs, strips, frame tab and can against another pot's legs, strips and tab: no plan overlap (a leg or strip against
 *   a tab meets it at one plane, z 7.41, so a plan overlap there is a contact; still refused);
 * - legs (and strips and tab over a body taller than STRIP_Z) not in a top-face body, a pot's own-axis button excepted;
 * - knobs at least 4 apart and 10 from a footswitch nut where d is not 0 (MC:286-287).
 * A plan or copper figure past 3 is taken as the boxes' gap (a lower bound), since it cannot be the worst.
 */
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { RULE_MINIMUMS } from "../../../tools/pcb/fab-standard.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { CLEARANCE, TOL } from "../seed-vs-hung-boards/measure.ts"
import { copperGap, copperOf, pointToPoly, rectGap, type Copper } from "../front-row-moved/geom.ts"
import { FRONT, KNOB_GAP_MIN, KNOB_NUT_MIN, MAIN_PADS, POT_BODY_R, REAR, axisOf, knobFigures, type Pad } from "../front-row-moved/measure.ts"
import { STRIP_Z } from "../front-row-moved/pot-shapes.ts"
import { TOP_BODIES } from "../front-row-moved/top-bodies.ts"
import { POTS, SOCK, isFront, placePad, shaftOf, shape, todayAngle, type Shape } from "./geometry.ts"

export const EDGE = need(RULE_MINIMUMS["min_copper_edge_clearance"], "RULE_MINIMUMS.min_copper_edge_clearance")
export interface M { readonly value: number; readonly what: string }
const CAP = 3
const gap = (a: Copper, b: Copper): number => { const r = rectGap(a.box, b.box); return r > CAP ? r : copperGap(a, b) }
const worst = (ms: readonly M[]): M => ms.reduce((a, b) => {
  if (Number.isNaN(b.value)) throw new Error(`pots-angled margins.ts: "${b.what}" measured NaN; a check that cannot be computed is not passed`)
  return b.value < a.value ? b : a
}, { value: Infinity, what: "nothing near" })

const CONTROLS = [...REAR, ...FRONT]
const sharesAxis = (pot: string, ref: string): boolean => {
  const a = CONTROLS.find((q) => q.ref === pot)
  const b = CONTROLS.find((q) => q.ref === ref)
  return a !== undefined && b !== undefined && Math.hypot(axisOf(a).x - axisOf(b).x, axisOf(a).y - axisOf(b).y) < 1e-6
}
function edgeGap(c: Copper): number {
  let g = Infinity
  for (const p of c.poly) for (let i = 0, j = MAIN_OUTLINE.length - 1; i < MAIN_OUTLINE.length; j = i++) {
    const a = need(MAIN_OUTLINE[i], "outline point")
    const b = need(MAIN_OUTLINE[j], "outline point")
    const dx = b.x - a.x
    const dy = b.y - a.y
    // MAIN_OUTLINE repeats its first point last, so one segment has length 0; it is a point, not a division by 0
    const len = dx * dx + dy * dy
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len))
    g = Math.min(g, Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy))
  }
  if (!Number.isFinite(g)) throw new Error(`pots-angled margins.ts: the copper-to-edge distance came out ${g}; a check that cannot be computed is not passed`)
  return g
}
const rectPoly = (r: Rect): Copper => copperOf([{ x: r.xMin, y: r.yMin }, { x: r.xMax, y: r.yMin }, { x: r.xMax, y: r.yMax }, { x: r.xMin, y: r.yMax }])

/** Two pots' metal against each other: legs to cans (less the tolerance), and every other part pair in plan. */
export function metal(A: Shape, B: Shape): M[] {
  const out: M[] = []
  A.legs.forEach((l, i) => out.push({ value: pointToPoly(B.shaft, l.poly) - POT_BODY_R - TOL, what: `${A.ref} leg ${i + 1} face to ${B.ref}'s can, less ${TOL}` }))
  B.legs.forEach((l, i) => out.push({ value: pointToPoly(A.shaft, l.poly) - POT_BODY_R - TOL, what: `${B.ref} leg ${i + 1} face to ${A.ref}'s can, less ${TOL}` }))
  const all = (S: Shape): readonly (readonly [string, Copper])[] => [["can", S.can], ...S.parts]
  for (const [an, ac] of all(A)) for (const [bn, bc] of all(B)) {
    if ((an === "can" && (bn === "can" || bn.startsWith("leg"))) || (bn === "can" && an.startsWith("leg"))) continue
    out.push({ value: gap(ac, bc), what: `${A.ref} ${an} to ${B.ref} ${bn} (plan${(an === "frame tab") !== (bn === "frame tab") && an !== "can" && bn !== "can" ? ", z contact plane" : ""})` })
  }
  return out
}
function copperPairs(as: readonly Pad[], bs: readonly Pad[]): M[] {
  const out: M[] = []
  for (const a of as) for (const b of bs) {
    if (rectGap(a.copper.box, b.copper.box) > CAP) continue
    out.push({ value: copperGap(a.copper, b.copper) - CLEARANCE, what: `copper ${a.ref} pad ${a.pad} to ${b.ref} pad ${b.pad}, less ${CLEARANCE}` })
  }
  return out
}

/** The fixed context at front-row move d and Seed move s, with `swept` pots left out of it. */
export interface Ctx { readonly d: number; readonly s: number; readonly swept: readonly string[]; readonly fixedPads: readonly Pad[]; readonly fixedShapes: readonly Shape[]; readonly bodies: readonly { readonly ref: string; readonly poly: Copper; readonly tall: boolean }[] }
export function context(d: number, s: number, swept: readonly string[]): Ctx {
  return {
    d, s, swept,
    fixedPads: MAIN_PADS.filter((p) => !swept.includes(p.ref)).map((p) => placePad(p, d, s, undefined)),
    fixedShapes: POTS.filter((a) => !swept.includes(a.ref)).map((a) => shape(a.ref, shaftOf(a.ref, d), todayAngle(a.ref))),
    bodies: TOP_BODIES.map((b) => ({ ref: b.ref, poly: rectPoly(isFront(b.ref) ? { ...b.rect, yMin: b.rect.yMin - d, yMax: b.rect.yMax - d } : b.rect), tall: b.height === undefined || b.height > STRIP_Z })),
  }
}
export const padsAt = (ref: string, angle: number, c: Ctx): readonly Pad[] => MAIN_PADS.filter((p) => p.ref === ref).map((p) => placePad(p, c.d, c.s, angle))
/** Everything one swept pot at `angle` meets that does not move with another swept pot. */
export function unary(ref: string, angle: number, c: Ctx): M[] {
  const pads = padsAt(ref, angle, c)
  const S = shape(ref, shaftOf(ref, c.d), angle)
  const out: M[] = [...copperPairs(pads, c.fixedPads)]
  out.push({ value: Math.min(...pads.map((p) => edgeGap(p.copper))) - EDGE, what: `${ref} copper to the main board's edge, less ${EDGE}` })
  for (const F of c.fixedShapes) out.push(...metal(S, F))
  for (const b of c.bodies) {
    if (sharesAxis(ref, b.ref)) continue
    for (const [n, pc] of S.parts) if (n.startsWith("leg") || b.tall) out.push({ value: gap(pc, b.poly), what: `${ref} ${n} to ${b.ref}'s body (top face)` })
  }
  return out
}
export const pair = (a: string, ta: number, b: string, tb: number, c: Ctx): M[] =>
  [...copperPairs(padsAt(a, ta, c), padsAt(b, tb, c)), ...metal(shape(a, shaftOf(a, c.d), ta), shape(b, shaftOf(b, c.d), tb))]
/** What no swept angle changes: the sockets against fixed pads, the fixed pots among themselves, knobs and nut. */
export function base(c: Ctx): M[] {
  const socks = c.fixedPads.filter((p) => SOCK.has(p.ref))
  const out: M[] = copperPairs(socks, c.fixedPads.filter((p) => !SOCK.has(p.ref)))
  c.fixedShapes.forEach((A, i) => c.fixedShapes.slice(i + 1).forEach((B) => out.push(...metal(A, B))))
  if (c.d > 0) {
    const k = knobFigures(c.d)
    out.push({ value: k.knobGap - KNOB_GAP_MIN, what: `knob gap ${k.knobGapPair}, less ${KNOB_GAP_MIN}` }, { value: k.nutGap - KNOB_NUT_MIN, what: `${k.nutPair}, less ${KNOB_NUT_MIN}` })
  }
  return out
}
export const least = worst
