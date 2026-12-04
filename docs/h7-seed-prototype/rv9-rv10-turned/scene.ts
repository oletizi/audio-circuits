/**
 * Drawing primitives for ./rv9-rv10-turned.ts: one configuration (./place.ts) drawn over today's board, in the style of
 * ../front-row-moved/ (faint dashed grey for today, solid for the configuration). Labels go through `label`, which
 * records each label's box so the generator can report any two that overlap.
 */
import { SEED_RECT, SOCKET_BODY } from "../seed-vs-hung-boards/measure.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { INK, Page, type Style, type TextOpt } from "../pot-legs-at-seed/svg.ts"
import { HUNG_RECTS, KNOB_D, MAIN_PADS, POT_BODY_R, axisOf, type Pad } from "../front-row-moved/measure.ts"
import type { PotShape } from "../front-row-moved/pot-shapes.ts"
import { STYLE, type Map2 } from "../front-row-moved/style.ts"
import { POTS, SOCK, TODAY, isFront, padsAt, turned, type Config } from "./place.ts"

export const pg = new Page(1720, 3000)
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
export const padPoly = (m: Map2, p: Pad, s: Style): void => pg.poly(p.copper.poly.map((q) => m(q.x, q.y)), s)
export const shapePoly = (m: Map2, poly: readonly { readonly x: number; readonly y: number }[], s: Style): void => pg.poly(poly.map((q) => m(q.x, q.y)), s)
const shiftR = (r: Rect, dy: number): Rect => ({ ...r, yMin: r.yMin + dy, yMax: r.yMax + dy })
const GHOST_PAD: Style = { stroke: STYLE.ghost, width: 0.6, fill: "#dddddd", opacity: 0.6 }
const SOLID_PAD: Style = { stroke: INK, width: 0.6, fill: STYLE.pad }
const CONTROL_REFS = new Set(POTS.map((a) => a.ref).concat(["SW1", "SW2", "SW3", "SW4", "SW5", "SW6"]))

/** Today's board faint (front row, turned pots, Seed), then the configuration solid. */
export function scene(m: Map2, sc: number, c: Config): void {
  for (const h of HUNG_RECTS) rr(m, h.rect, STYLE.hung)
  for (const p of MAIN_PADS.filter((q) => !CONTROL_REFS.has(q.ref) && !SOCK.has(q.ref))) padPoly(m, p, { stroke: "#9a9a9a", width: 0.5, fill: "#d6d6d6" })
  rr(m, SEED_RECT, { stroke: STYLE.ghost, width: 1, fill: STYLE.ghost, opacity: 0.03, dash: "6,4" })
  for (const r of ["J1", "J2"] as const) rr(m, SOCKET_BODY[r], { stroke: STYLE.ghost, width: 0.8, dash: "4,3" })
  const changedRef = (r: string): boolean => SOCK.has(r) || turned(r, c.rots) || (isFront(r) && c.d > 0)
  for (const p of MAIN_PADS.filter((q) => changedRef(q.ref))) padPoly(m, p, GHOST_PAD)
  for (const a of POTS) {
    const o = axisOf(a)
    const y = o.y - (isFront(a.ref) ? c.d : 0)
    const ink = turned(a.ref, c.rots) || isFront(a.ref) ? STYLE.front : STYLE.rear
    const [cx, cy] = m(o.x, y)
    pg.circle(cx, cy, (KNOB_D / 2) * sc, { stroke: ink, width: 1.2, dash: "2,3" })
    pg.circle(cx, cy, POT_BODY_R * sc, { stroke: ink, width: 1.6, fill: ink, opacity: 0.08 })
    pg.circle(cx, cy, 3 * sc, { stroke: ink, width: 1 })
  }
  const s = c.s
  rr(m, shiftR(SEED_RECT, -s), { stroke: STYLE.seed, width: 1.8, fill: STYLE.seed, opacity: 0.1, dash: "8,4" })
  for (const r of ["J1", "J2"] as const) rr(m, shiftR(SOCKET_BODY[r], -s), STYLE.socket)
  for (const p of padsAt(c).filter((q) => CONTROL_REFS.has(q.ref) || SOCK.has(q.ref))) padPoly(m, p, SOLID_PAD)
}
/** A pot's strips and frame tab outlined (thin), for the pots whose metal the page measures. */
export function metal(m: Map2, p: PotShape, colour: string): void {
  shapePoly(m, p.tab.poly, { stroke: colour, width: 1.2, dash: "5,3" })
  for (const st of p.strips) shapePoly(m, st.poly, { stroke: colour, width: 0.9, dash: "2,2" })
}
export const todayRot = (ref: "RV9" | "RV10"): number => TODAY[ref]
