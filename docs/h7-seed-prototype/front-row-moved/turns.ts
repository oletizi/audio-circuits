/**
 * Round 2: RV7 and RV8 turned about their own shafts (G318, docs/known-gaps.md: a pot's rotation about its shaft is free
 * for layout), with the front row moved d toward the rear and the Seed s = 3.8341. For each of the 16 combinations of
 * their quarter turns: d is re-solved (the smallest d in 0..D_KNOB_MAX keeping every J1/J2 pad CLEARANCE from every
 * other pad), then every figure the pass rule below reads is measured. Nothing here edits anchors.ts or the board.
 *
 * Pass rule (each figure's source at its constant):
 * - a pot's leg against another pot's can: the leg's face at least BOX.tolerance 1 from the can (the brief);
 * - a pot's legs, strips and frame tab against another pot's can, legs, strips and tab: no plan overlap (>= 0); these
 *   parts' sizes are SCALED pixel readings (pot-shapes.ts), so the 1 mm margin is reported, not required;
 * - copper: CLEARANCE 0.25 pad to pad, RULE_MINIMUMS.min_copper_edge_clearance 0.5 pad to the main board's edge;
 * - knobs at least KNOB_GAP_MIN 4 apart, at least KNOB_NUT_MIN 10 from a footswitch nut.
 * - a pot's legs (and, over a body taller than the strips' underside STRIP_Z, its strips and frame tab) against a top-face
 *   part's F.Fab body (./top-bodies.ts): no plan overlap (>= 0);
 * REPORTED BESIDE THE RULE, NOT IN IT (`under`): a pot lead against an underside body it would meet at the lead's
 * trimmed end (z -3.0): the jacks' main bodies, J3, K1, K2, and J1/J2's socket bodies (z -1.6..-5.79), as the plan gap
 * from the pad's copper and from the lead (the Ø1.2 drill). The brief named no rule for it, and this module's author
 * does not get to choose one; the figures go to the reader. The NMJ6 rear block is left out under G322 (its top z
 * -5.53 is below the lead's end).
 */
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { RULE_MINIMUMS } from "../../../tools/pcb/fab-standard.ts"
import { JACKS, bodyOf, need } from "../pot-legs-at-seed/parts-data.ts"
import { CLEARANCE, SOCKET_BODY, TOL } from "../seed-vs-hung-boards/measure.ts"
import { copperGap, copperOf, pointToPoly, rectGap, type Copper } from "./geom.ts"
import { D_KNOB_MAX, FRONT, KNOB_GAP_MIN, KNOB_NUT_MIN, MAIN_PADS, MOVED_REFS, POT_BODY_R, REAR, S_TOL, STEP, axisOf, knobFigures, type Pad } from "./measure.ts"
import { STRIP_Z, potShape, turnVec, type PotShape, type Quarter } from "./pot-shapes.ts"
import { TOP_BODIES, movesWithFront } from "./top-bodies.ts"

export const EDGE = need(RULE_MINIMUMS["min_copper_edge_clearance"], "RULE_MINIMUMS.min_copper_edge_clearance")
export const TURNED = ["RV7", "RV8"] as const
export type Turns = Readonly<Record<(typeof TURNED)[number], Quarter>>
const SOCK = new Set(["J1", "J2"])
const POTS = [...REAR, ...FRONT].filter((a) => a.ref.startsWith("RV"))
const anchorRot = (ref: string): number => need(POTS.find((a) => a.ref === ref), `${ref}'s anchor`).rotation
const isFrontRef = (ref: string): boolean => MOVED_REFS.has(ref)
const rotOf = (ref: string, turns: Turns): number => (ref === "RV7" ? turns.RV7 : ref === "RV8" ? turns.RV8 : anchorRot(ref))

const shiftPoly = (c: Copper, f: (p: Point) => Point): Copper => {
  const poly = c.poly.map(f)
  return { poly, box: { xMin: Math.min(...poly.map((p) => p.x)), xMax: Math.max(...poly.map((p) => p.x)), yMin: Math.min(...poly.map((p) => p.y)), yMax: Math.max(...poly.map((p) => p.y)) } }
}
/** A pad turned with its pot about the pot's shaft (if RV7 or RV8 is turned), then moved d (front row) or s (sockets). */
function place(p: Pad, turns: Turns, d: number, s: number): Pad {
  let f = (q: Point): Point => q
  if (p.ref === "RV7" || p.ref === "RV8") {
    const delta = rotOf(p.ref, turns) - anchorRot(p.ref)
    const c = axisOf(need(POTS.find((a) => a.ref === p.ref), p.ref))
    f = (q) => { const v = turnVec({ x: q.x - c.x, y: q.y - c.y }, delta); return { x: c.x + v.x, y: c.y + v.y } }
  }
  const dy = isFrontRef(p.ref) ? -d : SOCK.has(p.ref) ? -s : 0
  const g = (q: Point): Point => { const r = f(q); return { x: r.x, y: r.y + dy } }
  return { ...p, at: g(p.at), copper: shiftPoly(p.copper, g) }
}
export const padsAt = (turns: Turns, d: number, s: number): readonly Pad[] => MAIN_PADS.map((p) => place(p, turns, d, s))
export const shapesAt = (turns: Turns, d: number): readonly PotShape[] =>
  POTS.map((a) => { const c = axisOf(a); return potShape(a.ref, { x: c.x, y: c.y - (isFrontRef(a.ref) ? d : 0) }, rotOf(a.ref, turns)) })

const near = (a: Pad, b: Pad, lim: number): number | undefined => {
  if (rectGap(a.copper.box, b.copper.box) >= lim) return undefined
  const g = copperGap(a.copper, b.copper)
  return g < lim ? g : undefined
}
/** The smallest d (STEP grid, 0..D_KNOB_MAX) at which every socket pad is CLEARANCE from every pad, or why none is. */
export function solveD(turns: Turns, s: number): { readonly d: number | undefined; readonly why: string } {
  const sockets = MAIN_PADS.filter((p) => SOCK.has(p.ref)).map((p) => place(p, turns, 0, s))
  const fixed = MAIN_PADS.filter((p) => !SOCK.has(p.ref) && !isFrontRef(p.ref)).map((p) => place(p, turns, 0, s))
  for (const a of sockets) for (const b of fixed) { const g = near(a, b, CLEARANCE); if (g !== undefined) return { d: undefined, why: `${a.ref} pad ${a.pad} is ${g.toFixed(3)} from ${b.ref} pad ${b.pad}, which does not move with the front row` } }
  const front0 = MAIN_PADS.filter((p) => isFrontRef(p.ref))
  for (let i = 0; i * STEP <= D_KNOB_MAX + 1e-9; i++) {
    const d = Math.round(i * STEP * 1e6) / 1e6
    const front = front0.map((p) => place(p, turns, d, s))
    if (!sockets.some((a) => front.some((b) => near(a, b, CLEARANCE) !== undefined))) return { d, why: "" }
  }
  return { d: undefined, why: `no d up to the knob limit ${D_KNOB_MAX.toFixed(3)} keeps the socket pads ${CLEARANCE} from the front row` }
}

export interface Fig { readonly what: string; readonly value: number; readonly need: number }
export interface Result {
  readonly turns: Turns
  readonly d: number | undefined
  readonly why: string
  readonly legCan: readonly { readonly leg: string; readonly can: string; readonly centre: number; readonly face: number; readonly tol: number }[]
  readonly figs: readonly Fig[]
  readonly copper: readonly { readonly a: string; readonly b: string; readonly gap: number }[]
  readonly under: readonly Under[]
  readonly worst: Fig | undefined
  readonly pass: boolean
}
const partsOf = (p: PotShape): readonly (readonly [string, Copper])[] => [
  ...p.legs.map((c, i): [string, Copper] => [`leg ${i + 1}`, c]), ...p.strips.map((c, i): [string, Copper] => [`strip ${i + 1}`, c]), ["frame tab", p.tab],
]
/**
 * A pot and the button on its own axis are alternatives, never both fitted (MC §4.2, docs/h7-platform/
 * mechanical-and-controls.md "a pot and a button cannot both be fitted"), so the one's body is not checked against the other.
 */
const ALL_CONTROLS = [...REAR, ...FRONT]
const sharesAxis = (pot: string, ref: string): boolean => {
  const a = ALL_CONTROLS.find((q) => q.ref === pot)
  const b = ALL_CONTROLS.find((q) => q.ref === ref)
  return a !== undefined && b !== undefined && Math.hypot(axisOf(a).x - axisOf(b).x, axisOf(a).y - axisOf(b).y) < 1e-6
}
const canPart = (p: PotShape): readonly [string, Copper] => ["can", p.can]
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

/** The pot pads' drill, Ø1.2 (footprints.pretty/Potentiometer_Alpha_RV16AF-41_Vertical.kicad_mod lines 112, 120, 128): the most a lead can occupy. */
export const LEAD_R = 1.2 / 2
export interface Under { readonly what: string; readonly copper: number; readonly lead: number }

export function evaluate(turns: Turns, s: number = S_TOL): Result {
  const { d, why } = solveD(turns, s)
  if (d === undefined) return { turns, d, why, legCan: [], figs: [], copper: [], under: [], worst: undefined, pass: false }
  const shapes = shapesAt(turns, d)
  const legCan: Result["legCan"][number][] = []
  const figs: Fig[] = []
  shapes.forEach((A, ia) => shapes.forEach((B, ib) => {
    if (ia === ib) return
    A.legs.forEach((leg, i) => {
      const pin = need(A.pins[i], "pin")
      // exact: the leg's nearest point to the can's centre, less the radius (negative = that deep inside)
      const face = pointToPoly(B.shaft, leg.poly) - POT_BODY_R
      legCan.push({ leg: `${A.ref} leg ${i + 1}`, can: B.ref, centre: Math.hypot(pin.x - B.shaft.x, pin.y - B.shaft.y) - POT_BODY_R, face, tol: face - TOL })
    })
    if (ia > ib) return
    for (const [an, ac] of [canPart(A), ...partsOf(A)]) for (const [bn, bc] of [canPart(B), ...partsOf(B)]) {
      if ((an === "can" && (bn === "can" || bn.startsWith("leg"))) || (bn === "can" && an.startsWith("leg"))) continue
      if (rectGap(ac.box, bc.box) > 2) continue
      figs.push({ what: `${A.ref} ${an} to ${B.ref} ${bn} (plan)`, value: copperGap(ac, bc), need: 0 })
    }
  }))
  for (const P of shapes.filter((q) => q.ref === "RV7" || MOVED_REFS.has(q.ref))) {
    for (const b of TOP_BODIES) {
      if (sharesAxis(P.ref, b.ref)) continue
      const r = movesWithFront(b.ref) ? { ...b.rect, yMin: b.rect.yMin - d, yMax: b.rect.yMax - d } : b.rect
      const body = copperOf([{ x: r.xMin, y: r.yMin }, { x: r.xMax, y: r.yMin }, { x: r.xMax, y: r.yMax }, { x: r.xMin, y: r.yMax }])
      const tall = b.height === undefined || b.height > STRIP_Z
      for (const [n, c] of partsOf(P)) {
        if (!n.startsWith("leg") && !tall) continue
        if (rectGap(c.box, body.box) > 2) continue
        figs.push({ what: `${P.ref} ${n} to ${b.ref} body (top face, ${b.height === undefined ? "height OPEN" : `${b.height} tall`}) (plan)`, value: copperGap(c, body), need: 0 })
      }
    }
  }
  legCan.sort((a, b) => a.face - b.face)
  for (const l of legCan.filter((x) => x.tol < 2)) figs.push({ what: `${l.leg} face to ${l.can}'s can, less the ${TOL} tolerance`, value: l.tol, need: 0 })
  const pads = padsAt(turns, d, s)
  const group = (r: string): string => (SOCK.has(r) ? "seed" : isFrontRef(r) && !(r === "RV8" && turns.RV8 !== anchorRot("RV8")) ? "front" : r)
  const movers = pads.filter((p) => SOCK.has(p.ref) || isFrontRef(p.ref) || p.ref === "RV7")
  const copper: Result["copper"][number][] = []
  for (const a of movers) for (const b of pads) {
    if (group(a.ref) === group(b.ref) || (movers.includes(b) && b.ref < a.ref)) continue
    const g = near(a, b, 2.0)
    if (g !== undefined) copper.push({ a: `${a.ref} pad ${a.pad}`, b: `${b.ref} pad ${b.pad}`, gap: g })
  }
  copper.sort((x, y) => x.gap - y.gap)
  for (const c of copper) figs.push({ what: `copper ${c.a} to ${c.b}, less ${CLEARANCE}`, value: c.gap - CLEARANCE, need: 0 })
  const edgePads = movers.filter((p) => !SOCK.has(p.ref))
  figs.push({ what: `pot/button copper to the main board's edge, less ${EDGE}`, value: Math.min(...edgePads.map((p) => edgeGap(p.copper))) - EDGE, need: 0 })
  const under: Under[] = []
  for (const p of pads.filter((q) => q.ref.startsWith("RV") && (isFrontRef(q.ref) || TURNED.some((t) => t === q.ref)))) {
    for (const u of UNDER) {
      const body = u.seed ? { ...u.body, yMin: u.body.yMin - s, yMax: u.body.yMax - s } : u.body
      const c = rectGap(p.copper.box, body)
      if (c < 2) under.push({ what: `${p.ref} pin ${p.pad} to ${u.name}`, copper: c, lead: Math.hypot(Math.max(body.xMin - p.at.x, 0, p.at.x - body.xMax), Math.max(body.yMin - p.at.y, 0, p.at.y - body.yMax)) - LEAD_R })
    }
  }
  under.sort((a, b) => a.copper - b.copper)
  const k = knobFigures(d)
  figs.push({ what: `knob gap ${k.knobGapPair}, less ${KNOB_GAP_MIN}`, value: k.knobGap - KNOB_GAP_MIN, need: 0 }, { what: `${k.nutPair}, less ${KNOB_NUT_MIN}`, value: k.nutGap - KNOB_NUT_MIN, need: 0 })
  figs.sort((a, b) => a.value - b.value)
  const worst = figs[0]
  return { turns, d, why, legCan, figs, copper, under, worst, pass: worst !== undefined && worst.value >= -1e-9 }
}
