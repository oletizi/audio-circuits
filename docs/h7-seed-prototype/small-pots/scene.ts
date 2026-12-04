/**
 * Drawing primitives for ./small-pots.ts: one configuration of six PTV09A-6 pots drawn over the board in the style of
 * ../pots-angled/ (faint grey for what is there today, solid for the configuration). Labels go through `label`, which
 * records each box so the generator reports any two that overlap.
 */
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { INK, Page, type Style, type TextOpt } from "../pot-legs-at-seed/svg.ts"
import { SEED_RECT, SOCKET_BODY } from "../seed-vs-hung-boards/measure.ts"
import { HUNG_RECTS, KNOB_D, MAIN_PADS, POT_BODY_R } from "../front-row-moved/measure.ts"
import { STYLE, type Map2 } from "../front-row-moved/style.ts"
import { POT_REFS, axisAt, fixedPads, pots, type Config } from "./margins.ts"

export const MAGENTA = "#d1007a"
export const pg = new Page(1720, 3420)
export const boxes: { s: string; r: Rect }[] = []
export function label(x: number, y: number, s: string, o: TextOpt = {}): void {
  const size = o.size ?? 13
  const w = s.length * size * 0.55
  const x0 = o.anchor === "end" ? x - w : o.anchor === "middle" ? x - w / 2 : x
  boxes.push({ s, r: { xMin: x0, xMax: x0 + w, yMin: y - size * 0.8, yMax: y + size * 0.22 } })
  pg.text(x, y, s, o)
}
export function callout(lx: number, ly: number, px: number, py: number, s: string, o: TextOpt = {}, colour = "#444444"): void {
  const size = o.size ?? 13
  const w = s.length * size * 0.55
  const x0 = (o.anchor === "end" ? lx - w : o.anchor === "middle" ? lx - w / 2 : lx) - 3
  pg.line(Math.min(Math.max(px, x0), x0 + w + 6), Math.min(Math.max(py, ly - size - 1), ly + 4), px, py, { stroke: colour, width: 1 })
  pg.circle(px, py, 2.4, { fill: colour })
  label(lx, ly, s, o)
}
const poly = (m: Map2, pts: readonly Point[], s: Style): void => pg.poly(pts.map((q) => m(q.x, q.y)), s)
const rr = (m: Map2, q: Rect, s: Style): void => pg.rect(...m(q.xMin, q.yMin), ...m(q.xMax, q.yMax), s)
const shiftR = (r: Rect, dy: number): Rect => ({ ...r, yMin: r.yMin + dy, yMax: r.yMax + dy })
const CONTROL = new Set(["SW1", "SW2", "SW3", "SW4", "SW5", "SW6", "J1", "J2"])

/** The box frame, walls, scale ticks and board outline for a plan at (px, py), `sc` px per mm; returns the map. */
export function frame(px: number, py: number, sc: number): Map2 {
  const m: Map2 = (x, y) => [px + x * sc, py + y * sc]
  const X = BOX.insideX.value
  const Y = BOX.insideY.value
  const W = BOX.walls.value
  pg.rect(...m(-W, -W), ...m(X + W, Y + W), { fill: "#b9b9b9" })
  pg.rect(...m(0, 0), ...m(X, Y), { fill: "#ffffff", stroke: "#777777", width: 1 })
  label(...m(X / 2, -0.55), "rear wall", { size: 12, weight: 700, anchor: "middle", halo: false })
  label(...m(X / 2, Y + 1.75), "front wall (player side)", { size: 12, weight: 700, anchor: "middle", halo: false })
  for (let x = 0; x <= X; x += 10) label(m(x, 0)[0], m(0, -W)[1] - 6, `${x}`, { size: 11, anchor: "middle", halo: false })
  for (let y = 0; y <= Y; y += 10) label(m(-W, 0)[0] - 6, m(0, y)[1] + 4, `${y}`, { size: 11, anchor: "end", halo: false })
  pg.poly(MAIN_OUTLINE.map((p) => m(p.x, p.y)), { stroke: "#8a8a8a", width: 1, dash: "3,3" })
  const sb = m(88, 3)
  pg.line(sb[0], sb[1], sb[0] + 10 * sc, sb[1], { stroke: INK, width: 2 })
  for (const v of [0, 10]) pg.line(sb[0] + v * sc, sb[1] - 5, sb[0] + v * sc, sb[1] + 5, { stroke: INK, width: 2 })
  label(sb[0] + 10 * sc + 8, sb[1] + 4, "10 mm", { size: 11, halo: false })
  return m
}
/** Today faint (the 16 mm cans and their pads, the Seed where it is), then the configuration solid. */
export function scene(m: Map2, sc: number, c: Config): void {
  for (const h of HUNG_RECTS) rr(m, h.rect, STYLE.hung)
  for (const p of fixedPads(c).filter((q) => !CONTROL.has(q.ref))) poly(m, p.copper.poly, { stroke: "#9a9a9a", width: 0.5, fill: "#d6d6d6" })
  rr(m, SEED_RECT, { stroke: STYLE.ghost, width: 1, fill: STYLE.ghost, opacity: 0.03, dash: "6,4" })
  for (const r of ["J1", "J2"] as const) rr(m, SOCKET_BODY[r], { stroke: STYLE.ghost, width: 0.8, dash: "4,3" })
  for (const p of MAIN_PADS.filter((q) => q.ref.startsWith("RV") || CONTROL.has(q.ref))) poly(m, p.copper.poly, { stroke: STYLE.ghost, width: 0.5, fill: "#e4e4e4", opacity: 0.7 })
  for (const r of POT_REFS) {
    const [cx, cy] = m(axisAt(r, 0).x, axisAt(r, 0).y)
    pg.circle(cx, cy, POT_BODY_R * sc, { stroke: "#b0b0b0", width: 1, dash: "5,4" })
  }
  rr(m, shiftR(SEED_RECT, -c.s), { stroke: STYLE.seed, width: 1.8, fill: STYLE.seed, opacity: 0.1, dash: "8,4" })
  for (const r of ["J1", "J2"] as const) rr(m, shiftR(SOCKET_BODY[r], -c.s), STYLE.socket)
  for (const P of pots(c)) {
    const ink = STYLE.front
    poly(m, P.body.poly, { stroke: ink, width: 1.6, fill: ink, opacity: 0.1 })
    const [cx, cy] = m(P.shaft.x, P.shaft.y)
    pg.circle(cx, cy, (KNOB_D / 2) * sc, { stroke: ink, width: 1, dash: "2,3" })
    pg.circle(cx, cy, 4.5 * sc, { stroke: ink, width: 1 })
    for (const p of P.pads) poly(m, p.copper.poly, { stroke: INK, width: 0.6, fill: STYLE.pad })
  }
  for (const p of fixedPads(c).filter((q) => CONTROL.has(q.ref))) poly(m, p.copper.poly, { stroke: INK, width: 0.6, fill: p.ref.startsWith("SW") ? "#c9a25a" : STYLE.pad })
}
/** A magenta marker at each failing margin's place, one per 0.6 mm. */
export function marks(m: Map2, ats: readonly Point[]): void {
  const seen: Point[] = []
  for (const a of ats) {
    if (seen.some((q) => Math.hypot(q.x - a.x, q.y - a.y) < 0.6)) continue
    seen.push(a)
    const [x, y] = m(a.x, a.y)
    pg.circle(x, y, 7, { stroke: MAGENTA, width: 2.4 })
  }
}
