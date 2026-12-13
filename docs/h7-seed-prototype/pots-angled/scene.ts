/**
 * Drawing primitives for ./pots-angled.ts: one angled configuration drawn over today's board in the style of
 * ../front-row-moved/ and ../rv9-rv10-turned/ (faint dashed grey for today, solid for the configuration). Labels go
 * through `label`, which records each box so the generator reports any two that overlap.
 */
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { INK, Page, type Style, type TextOpt } from "../pot-legs-at-seed/svg.ts"
import { SEED_RECT, SOCKET_BODY } from "../seed-vs-hung-boards/measure.ts"
import { HUNG_RECTS, KNOB_D, MAIN_PADS, POT_BODY_R, type Pad } from "../front-row-moved/measure.ts"
import { STYLE, type Map2 } from "../front-row-moved/style.ts"
import { POTS, SOCK, isFront, shaftOf, shape, todayAngle } from "./geometry.ts"
import { padsFor } from "./detail.ts"
import type { Combo } from "./sweep.ts"

export const pg = new Page(1720, 2560)
export const boxes: { s: string; r: Rect }[] = []
export function label(x: number, y: number, s: string, o: TextOpt = {}): void {
  const size = o.size ?? 13
  const w = s.length * size * 0.55
  const x0 = o.anchor === "end" ? x - w : o.anchor === "middle" ? x - w / 2 : x
  boxes.push({ s, r: { xMin: x0, xMax: x0 + w, yMin: y - size * 0.8, yMax: y + size * 0.22 } })
  pg.text(x, y, s, o)
}
export function callout(lx: number, ly: number, px: number, py: number, s: string, o: TextOpt = {}): void {
  const size = o.size ?? 13
  const w = s.length * size * 0.55
  const x0 = (o.anchor === "end" ? lx - w : o.anchor === "middle" ? lx - w / 2 : lx) - 3
  pg.line(Math.min(Math.max(px, x0), x0 + w + 6), Math.min(Math.max(py, ly - size - 1), ly + 4), px, py, { stroke: "#444444", width: 1 })
  pg.circle(px, py, 2.2, { fill: "#444444" })
  label(lx, ly, s, o)
}
const rr = (m: Map2, q: Rect, s: Style): void => pg.rect(...m(q.xMin, q.yMin), ...m(q.xMax, q.yMax), s)
const poly = (m: Map2, pts: readonly Point[], s: Style): void => pg.poly(pts.map((q) => m(q.x, q.y)), s)
const padPoly = (m: Map2, p: Pad, s: Style): void => poly(m, p.copper.poly, s)
const shiftR = (r: Rect, dy: number): Rect => ({ ...r, yMin: r.yMin + dy, yMax: r.yMax + dy })
const CONTROL_REFS = new Set(POTS.map((a) => a.ref).concat(["SW1", "SW2", "SW3", "SW4", "SW5", "SW6"]))
/** A pot's angle in the configuration; only pots have one. */
const angleOf = (c: Combo, ref: string): number => (ref === "RV7" ? c.RV7 : ref === "RV9" ? c.RV9 : ref === "RV10" ? c.RV10 : todayAngle(ref))
export const turnedRef = (c: Combo, ref: string): boolean => ref.startsWith("RV") && Math.abs(angleOf(c, ref) - todayAngle(ref)) > 1e-9

/** Today faint (what moves or turns), then the configuration solid; turned pots' leg strips and frame tab outlined. */
export function scene(m: Map2, sc: number, c: Combo, d: number, s: number): void {
  for (const h of HUNG_RECTS) rr(m, h.rect, STYLE.hung)
  for (const p of MAIN_PADS.filter((q) => !CONTROL_REFS.has(q.ref) && !SOCK.has(q.ref))) padPoly(m, p, { stroke: "#9a9a9a", width: 0.5, fill: "#d6d6d6" })
  rr(m, SEED_RECT, { stroke: STYLE.ghost, width: 1, fill: STYLE.ghost, opacity: 0.03, dash: "6,4" })
  for (const r of ["J1", "J2"] as const) rr(m, SOCKET_BODY[r], { stroke: STYLE.ghost, width: 0.8, dash: "4,3" })
  const changed = (r: string): boolean => SOCK.has(r) || turnedRef(c, r) || (isFront(r) && d > 0)
  for (const p of MAIN_PADS.filter((q) => changed(q.ref))) padPoly(m, p, { stroke: STYLE.ghost, width: 0.6, fill: "#dddddd", opacity: 0.6 })
  for (const a of POTS) {
    const o = shaftOf(a.ref, d)
    const ink = turnedRef(c, a.ref) || isFront(a.ref) ? STYLE.front : STYLE.rear
    const [cx, cy] = m(o.x, o.y)
    pg.circle(cx, cy, (KNOB_D / 2) * sc, { stroke: ink, width: 1.2, dash: "2,3" })
    pg.circle(cx, cy, POT_BODY_R * sc, { stroke: ink, width: 1.6, fill: ink, opacity: 0.08 })
    pg.circle(cx, cy, 3 * sc, { stroke: ink, width: 1 })
    if (turnedRef(c, a.ref)) {
      const S = shape(a.ref, o, angleOf(c, a.ref))
      for (const [n, pc] of S.parts) if (!n.startsWith("leg")) poly(m, pc.poly, { stroke: ink, width: n === "frame tab" ? 1.1 : 0.8, dash: n === "frame tab" ? "5,3" : "2,2" })
    }
  }
  rr(m, shiftR(SEED_RECT, -s), { stroke: STYLE.seed, width: 1.8, fill: STYLE.seed, opacity: 0.1, dash: "8,4" })
  for (const r of ["J1", "J2"] as const) rr(m, shiftR(SOCKET_BODY[r], -s), STYLE.socket)
  for (const p of padsFor(c, d, s).filter((q) => CONTROL_REFS.has(q.ref) || SOCK.has(q.ref))) padPoly(m, p, { stroke: INK, width: 0.6, fill: STYLE.pad })
}
