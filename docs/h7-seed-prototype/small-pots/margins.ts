/**
 * Every test of the pots-angled round, re-stated for a PTV09A-6 at each control position, each as a margin (mm past its
 * limit; negative fails). A configuration is: each pot's angle (KiCad degrees about its own shaft; 0 = pin row toward
 * +y, the front of the box), the front row's move d toward the rear wall (pots RV8-RV10 and buttons SW4-SW6), the
 * Seed's move s (J1, J2), and which buttons are turned a quarter turn about their own stem axis.
 *
 * Sources, as in ../pots-angled/margins.ts (fixed edge test included): the board's pads (pcbnew outlines,
 * ../front-row-moved/measure.ts) with the RV16AF-41 pads taken out; the pot from ./ptv09.ts; RULE_MINIMUMS for the
 * 0.25 copper clearance and the 0.5 copper-to-edge; BOX.tolerance 1 for part to part (MC:279, "every pair of parts on
 * each face is at least 1 apart"); top-face bodies ../front-row-moved/top-bodies.ts; J1/J2 socket bodies (underside)
 * ../seed-vs-hung-boards/measure.ts.
 *
 * Tests:
 * - copper pad to pad >= 0.25, every pot pad against every pad (the own-position button's included: its copper is on
 *   the board whether or not it is fitted), and the changed pads (J1/J2 at s, a turned or moved button) against all;
 * - pot copper to the main board's edge >= 0.5;
 * - pot body (on the top face, DS p. 3: the rear plane on the board) against a foreign pad's copper >= 1 (MC:279's
 *   part-to-part figure; a lead or a socket tail under a body that sits on the board is a collision), the own-axis
 *   button's pads excepted (not fitted together); the figure without the 1 is reported beside it;
 * - pot body against another top-face body and another pot body >= 1 (MC:279), the own-axis button excepted;
 * - pot pins and lug slots against J1/J2's socket bodies on the underside >= 1 (MC:279: leads at least 1 clear of the
 *   two socket bodies; tails 1.4 below, tabs not trimmed);
 * - knobs >= 4 apart and >= 10 from a footswitch nut (MC:286-287), when d > 0.
 */
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { RULE_MINIMUMS } from "../../../tools/pcb/fab-standard.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { CLEARANCE, SOCKET_BODY, TOL } from "../seed-vs-hung-boards/measure.ts"
import { copperGap, copperOf, rectGap, type Copper } from "../front-row-moved/geom.ts"
import { FRONT, KNOB_GAP_MIN, KNOB_NUT_MIN, MAIN_PADS, MOVED_REFS, REAR, axisOf, knobFigures, type Pad } from "../front-row-moved/measure.ts"
import { TOP_BODIES } from "../front-row-moved/top-bodies.ts"
import { ptv09, turn, type PotShape } from "./ptv09.ts"

export const EDGE = need(RULE_MINIMUMS["min_copper_edge_clearance"], "RULE_MINIMUMS.min_copper_edge_clearance")
export interface M { readonly value: number; readonly what: string; readonly kind: string; readonly at: Point }
export const POT_REFS = ["RV5", "RV6", "RV7", "RV8", "RV9", "RV10"] as const
export type PotRef = (typeof POT_REFS)[number]
const anchor = (ref: string) => need([...REAR, ...FRONT].find((a) => a.ref === ref), `${ref}'s anchor`)
/** The control position's axis (MC:269/270), shared by RVn and its button; the button axis is used, the same point. */
const BUTTON_OF: Readonly<Record<PotRef, string>> = { RV5: "SW1", RV6: "SW2", RV7: "SW3", RV8: "SW4", RV9: "SW5", RV10: "SW6" }
export const buttonOf = (r: PotRef): string => BUTTON_OF[r]
const isFront = (ref: string): boolean => MOVED_REFS.has(ref)
export const axisAt = (ref: string, d: number): Point => { const o = axisOf(anchor(ref)); return { x: o.x, y: o.y - (isFront(ref) ? d : 0) } }
for (const r of POT_REFS) {
  const a = axisAt(r, 0)
  const b = axisAt(BUTTON_OF[r], 0)
  if (Math.hypot(a.x - b.x, a.y - b.y) > 1e-6) throw new Error(`small-pots margins.ts: ${r} and ${BUTTON_OF[r]} are not on one axis`)
}
export interface Config { readonly angles: Readonly<Record<PotRef, number>>; readonly d: number; readonly s: number; readonly turnedButtons: ReadonlySet<string> }
/** The owner's preference: rear row pins forward (0), front row pins rearward (180). */
export const OWNER_ANGLES: Readonly<Record<PotRef, number>> = { RV5: 0, RV6: 0, RV7: 0, RV8: 180, RV9: 180, RV10: 180 }

const SOCK = new Set(["J1", "J2"])
const boxOf = (poly: readonly Point[]): Rect => ({ xMin: Math.min(...poly.map((p) => p.x)), xMax: Math.max(...poly.map((p) => p.x)), yMin: Math.min(...poly.map((p) => p.y)), yMax: Math.max(...poly.map((p) => p.y)) })
/** A board pad (not a pot's) where the configuration puts it. */
export function placed(p: Pad, c: Config): Pad {
  const dy = isFront(p.ref) ? -c.d : SOCK.has(p.ref) ? -c.s : 0
  let fn = (q: Point): Point => ({ x: q.x, y: q.y + dy })
  if (c.turnedButtons.has(p.ref)) {
    const o = axisAt(p.ref, 0)
    fn = (q) => { const v = turn({ x: q.x - o.x, y: q.y - o.y }, 90); return { x: o.x + v.x, y: o.y + v.y + dy } }
  }
  const poly = p.copper.poly.map(fn)
  return { ...p, at: fn(p.at), copper: { poly, box: boxOf(poly) } }
}
export const BOARD_PADS: readonly Pad[] = MAIN_PADS.filter((p) => !p.ref.startsWith("RV"))
export const fixedPads = (c: Config): readonly Pad[] => BOARD_PADS.map((p) => placed(p, c))
export const pots = (c: Config): readonly PotShape[] => POT_REFS.map((r) => ptv09(r, axisAt(r, c.d), c.angles[r]))

const CAP = 3
const mid = (a: Copper, b: Copper): Point => ({ x: (a.box.xMin + a.box.xMax + b.box.xMin + b.box.xMax) / 4, y: (a.box.yMin + a.box.yMax + b.box.yMin + b.box.yMax) / 4 })
function edgeGap(c: Copper): number {
  let g = Infinity
  for (const p of c.poly) for (let i = 0, j = MAIN_OUTLINE.length - 1; i < MAIN_OUTLINE.length; j = i++) {
    const a = need(MAIN_OUTLINE[i], "outline point")
    const b = need(MAIN_OUTLINE[j], "outline point")
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = dx * dx + dy * dy
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len))
    g = Math.min(g, Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy))
  }
  if (!Number.isFinite(g)) throw new Error(`small-pots margins.ts: copper-to-edge came out ${g}; a check that cannot be computed is not passed`)
  return g
}
const rectPoly = (r: Rect): Copper => copperOf([{ x: r.xMin, y: r.yMin }, { x: r.xMax, y: r.yMin }, { x: r.xMax, y: r.yMax }, { x: r.xMin, y: r.yMax }])
const gap = (a: Copper, b: Copper): number => { const r = rectGap(a.box, b.box); return r > CAP ? r : copperGap(a, b) }
const changed = (ref: string, c: Config): boolean => SOCK.has(ref) || c.turnedButtons.has(ref) || (isFront(ref) && c.d > 0)

/** The margins one pot meets against everything that is not a pot. */
export function potMargins(P: PotShape, c: Config, fixed: readonly Pad[]): M[] {
  const out: M[] = []
  const own = BUTTON_OF[need(POT_REFS.find((r) => r === P.ref), `${P.ref} among the control pots`)]
  for (const a of P.pads) {
    for (const b of fixed) {
      if (rectGap(a.copper.box, b.copper.box) > CAP) continue
      out.push({ value: copperGap(a.copper, b.copper) - CLEARANCE, what: `copper ${P.ref} ${a.pad} to ${b.ref} pad ${b.pad}`, kind: "copper", at: mid(a.copper, b.copper) })
    }
    out.push({ value: edgeGap(a.copper) - EDGE, what: `copper ${P.ref} ${a.pad} to the board edge`, kind: "edge", at: a.at })
    for (const r of ["J1", "J2"] as const) {
      const sb = SOCKET_BODY[r]
      const body = rectPoly({ ...sb, yMin: sb.yMin - c.s, yMax: sb.yMax - c.s })
      out.push({ value: gap(a.copper, body) - TOL, what: `${P.ref} ${a.pad} (underside tail) to ${r}'s socket body, less ${TOL}`, kind: "underside", at: mid(a.copper, body) })
    }
  }
  for (const b of fixed) {
    if (b.ref === own || rectGap(P.body.box, b.copper.box) > CAP) continue
    out.push({ value: gap(P.body, b.copper) - TOL, what: `${P.ref} body to ${b.ref} pad ${b.pad}, less ${TOL}`, kind: "body-pad", at: mid(P.body, b.copper) })
  }
  for (const tb of TOP_BODIES) {
    if (tb.ref === own) continue
    const r = isFront(tb.ref) ? { ...tb.rect, yMin: tb.rect.yMin - c.d, yMax: tb.rect.yMax - c.d } : tb.rect
    const turned = c.turnedButtons.has(tb.ref) ? turnRect(r, axisAt(tb.ref, c.d)) : r
    const poly = rectPoly(turned)
    if (rectGap(P.body.box, poly.box) > CAP) continue
    out.push({ value: gap(P.body, poly) - TOL, what: `${P.ref} body to ${tb.ref}'s body, less ${TOL}`, kind: "body-body", at: mid(P.body, poly) })
  }
  return out
}
const turnRect = (r: Rect, o: Point): Rect => {
  const hw = (r.xMax - r.xMin) / 2
  const hh = (r.yMax - r.yMin) / 2
  const cx = (r.xMin + r.xMax) / 2 - o.x
  const cy = (r.yMin + r.yMax) / 2 - o.y
  const v = turn({ x: cx, y: cy }, 90)
  return { xMin: o.x + v.x - hh, xMax: o.x + v.x + hh, yMin: o.y + v.y - hw, yMax: o.y + v.y + hw }
}
/** Two pots against each other: copper 0.25, bodies 1 apart. */
export function pairMargins(A: PotShape, B: PotShape): M[] {
  const out: M[] = []
  for (const a of A.pads) for (const b of B.pads) if (rectGap(a.copper.box, b.copper.box) <= CAP) out.push({ value: copperGap(a.copper, b.copper) - CLEARANCE, what: `copper ${A.ref} ${a.pad} to ${B.ref} ${b.pad}`, kind: "copper", at: mid(a.copper, b.copper) })
  out.push({ value: gap(A.body, B.body) - TOL, what: `${A.ref} body to ${B.ref} body, less ${TOL}`, kind: "body-body", at: mid(A.body, B.body) })
  for (const [X, Y] of [[A, B], [B, A]] as const) for (const p of Y.pads) if (rectGap(X.body.box, p.copper.box) <= CAP) out.push({ value: gap(X.body, p.copper) - TOL, what: `${X.ref} body to ${Y.ref} ${p.pad}, less ${TOL}`, kind: "body-pad", at: mid(X.body, p.copper) })
  return out
}
/** What no pot changes: the changed pads (J1/J2, turned or moved buttons) against every other board pad; the knobs. */
export function baseMargins(c: Config, fixed: readonly Pad[]): M[] {
  const out: M[] = []
  const ch = fixed.filter((p) => changed(p.ref, c))
  for (const a of ch) for (const b of fixed) {
    if (a.ref === b.ref || (changed(b.ref, c) && b.ref < a.ref) || rectGap(a.copper.box, b.copper.box) > CAP) continue
    if (isFront(a.ref) && isFront(b.ref) && !SOCK.has(a.ref)) continue
    out.push({ value: copperGap(a.copper, b.copper) - CLEARANCE, what: `copper ${a.ref} pad ${a.pad} to ${b.ref} pad ${b.pad}`, kind: "copper", at: mid(a.copper, b.copper) })
  }
  if (c.d > 0) {
    const k = knobFigures(c.d)
    out.push({ value: k.knobGap - KNOB_GAP_MIN, what: `knob gap ${k.knobGapPair}, less ${KNOB_GAP_MIN}`, kind: "knob", at: { x: 0, y: 0 } })
    out.push({ value: k.nutGap - KNOB_NUT_MIN, what: `${k.nutPair}, less ${KNOB_NUT_MIN}`, kind: "knob", at: { x: 0, y: 0 } })
  }
  return out
}
/** Every margin of a configuration, least first. */
export function allMargins(c: Config): readonly M[] {
  const fixed = fixedPads(c)
  const ps = pots(c)
  const out: M[] = [...baseMargins(c, fixed)]
  for (const P of ps) out.push(...potMargins(P, c, fixed))
  ps.forEach((A, i) => ps.slice(i + 1).forEach((B) => out.push(...pairMargins(A, B))))
  for (const m of out) if (Number.isNaN(m.value)) throw new Error(`small-pots margins.ts: "${m.what}" measured NaN`)
  return out.sort((a, b) => a.value - b.value)
}
export const failing = (ms: readonly M[]): readonly M[] => ms.filter((m) => m.value < 0)
