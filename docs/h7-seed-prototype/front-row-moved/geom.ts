/**
 * Plan geometry for ./measure.ts: the distance between two pads' copper outlines (pcbnew polygons, ./board-copper.py).
 *
 * Two polygons that do not meet are nearest at a vertex of one against an edge of the other, so the gap is the least
 * vertex-to-edge distance both ways, exact for the outlines pcbnew gives. Outlines that meet return a negative figure:
 * the deepest a vertex of either goes inside the other, measured to the other's boundary (a depth, not an area). That
 * depth is a lower bound: where the deepest point lies on an edge rather than a vertex it reads less than the truth.
 */
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"

export interface Copper { readonly poly: readonly Point[]; readonly box: Rect }

export const boxOf = (pts: readonly Point[]): Rect => ({
  xMin: Math.min(...pts.map((p) => p.x)), xMax: Math.max(...pts.map((p) => p.x)),
  yMin: Math.min(...pts.map((p) => p.y)), yMax: Math.max(...pts.map((p) => p.y)),
})
export const copperOf = (poly: readonly Point[]): Copper => ({ poly, box: boxOf(poly) })
export const shiftCopper = (c: Copper, dy: number): Copper => ({
  poly: c.poly.map((p) => ({ x: p.x, y: p.y + dy })), box: { ...c.box, yMin: c.box.yMin + dy, yMax: c.box.yMax + dy },
})

function segDist(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = dx * dx + dy * dy
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}
function edgeDist(p: Point, poly: readonly Point[]): number {
  let d = Infinity
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a !== undefined && b !== undefined) d = Math.min(d, segDist(p, a, b))
  }
  return d
}
export function insidePoly(p: Point, poly: readonly Point[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a === undefined || b === undefined) continue
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}
function cross(a: Point, b: Point, c: Point): number { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) }
function edgesCross(p: readonly Point[], q: readonly Point[]): boolean {
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i]
    const b = p[j]
    if (a === undefined || b === undefined) continue
    for (let k = 0, l = q.length - 1; k < q.length; l = k++) {
      const c = q[k]
      const d = q[l]
      if (c === undefined || d === undefined) continue
      if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true
    }
  }
  return false
}

/** Gap between two rectangles, positive apart, 0 or negative when they meet: a cheap lower bound for `copperGap`. */
export function rectGap(a: Rect, b: Rect): number {
  const dx = Math.max(b.xMin - a.xMax, a.xMin - b.xMax)
  const dy = Math.max(b.yMin - a.yMax, a.yMin - b.yMax)
  return dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy)
}

/** The copper gap between two outlines: positive apart, negative (a penetration depth) when they meet. */
export function copperGap(a: Copper, b: Copper): number {
  const meets = a.poly.some((p) => insidePoly(p, b.poly)) || b.poly.some((p) => insidePoly(p, a.poly)) || edgesCross(a.poly, b.poly)
  if (meets) {
    const depthA = Math.max(0, ...a.poly.filter((p) => insidePoly(p, b.poly)).map((p) => edgeDist(p, b.poly)))
    const depthB = Math.max(0, ...b.poly.filter((p) => insidePoly(p, a.poly)).map((p) => edgeDist(p, a.poly)))
    return -Math.max(depthA, depthB)
  }
  return Math.min(...a.poly.map((p) => edgeDist(p, b.poly)), ...b.poly.map((p) => edgeDist(p, a.poly)))
}

/** Distance from a point to a rectangle (0 inside). */
export const pointRect = (p: Point, r: Rect): number => Math.hypot(Math.max(r.xMin - p.x, 0, p.x - r.xMax), Math.max(r.yMin - p.y, 0, p.y - r.yMax))

/** Distance from a point to a polygon's region: 0 inside, else to its nearest edge. Exact for any outline. */
export const pointToPoly = (p: Point, poly: readonly Point[]): number => (insidePoly(p, poly) ? 0 : edgeDist(p, poly))
