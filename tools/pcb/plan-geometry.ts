/**
 * PLAN GEOMETRY FOR THE LAYOUT CHECKS (plan 2 Task 9): whether two outlines seen from above share area, whether a
 * point lies inside one, and the distance from a point to an axis-aligned rectangle's edge. Pure functions over
 * numbers; nothing here knows what a part, a volume or a box is.
 *
 * TOUCHING IS NOT OVERLAPPING. Courtyards may touch (R25, G326: "courtyards must not overlap"), and a body that meets
 * a volume's side face does not enter it, so `polygonsOverlap` asks for shared AREA: an edge of one crossing an edge
 * of the other at an interior point of both, or a point of one strictly inside the other. Two outlines that share
 * only a boundary segment or a corner do not overlap. `EPS` (1 nm, KiCad's internal unit) is the margin that keeps a
 * shared boundary, written to six decimals in a board file, from reading as a crossing.
 */
import type { GeometryPoint } from "./board-geometry.ts"

export const EPS = 1e-6

const cross = (o: GeometryPoint, a: GeometryPoint, b: GeometryPoint): number => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)

/** The ring without a repeated closing point. */
export function openRing(ring: readonly GeometryPoint[]): readonly GeometryPoint[] {
  const first = ring[0]
  const last = ring[ring.length - 1]
  if (first !== undefined && last !== undefined && ring.length > 1 && first.x === last.x && first.y === last.y) return ring.slice(0, -1)
  return ring
}

function edges(ring: readonly GeometryPoint[]): readonly (readonly [GeometryPoint, GeometryPoint])[] {
  const pts = openRing(ring)
  return pts.map((p, i): readonly [GeometryPoint, GeometryPoint] => {
    const q = pts[(i + 1) % pts.length]
    if (q === undefined) throw new Error("plan-geometry: a ring has no points")
    return [p, q]
  })
}

/** Distance from `p` to the segment a-b. */
function segmentDistance(p: GeometryPoint, a: GeometryPoint, b: GeometryPoint): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** `p` lies within EPS of the ring's boundary. */
export function onBoundary(p: GeometryPoint, ring: readonly GeometryPoint[]): boolean {
  return edges(ring).some(([a, b]) => segmentDistance(p, a, b) <= EPS)
}

/** `p` strictly inside the ring: even-odd containment, and not on its boundary. */
export function strictlyInside(p: GeometryPoint, ring: readonly GeometryPoint[]): boolean {
  if (onBoundary(p, ring)) return false
  const pts = openRing(ring)
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const a = pts[i]
    const b = pts[j]
    if (a === undefined || b === undefined) continue
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** Segments a-b and c-d cross at a point interior to both (not at an endpoint, not along a shared line). */
function properlyCross(a: GeometryPoint, b: GeometryPoint, c: GeometryPoint, d: GeometryPoint): boolean {
  const d1 = cross(c, d, a)
  const d2 = cross(c, d, b)
  const d3 = cross(a, b, c)
  const d4 = cross(a, b, d)
  const scale = Math.max(Math.hypot(b.x - a.x, b.y - a.y), Math.hypot(d.x - c.x, d.y - c.y), 1)
  const tol = EPS * scale
  return ((d1 > tol && d2 < -tol) || (d1 < -tol && d2 > tol)) && ((d3 > tol && d4 < -tol) || (d3 < -tol && d4 > tol))
}

/** Midpoints of each edge, nudged nowhere: a probe set for overlap along shared or collinear edges. */
const midpoints = (ring: readonly GeometryPoint[]): readonly GeometryPoint[] =>
  edges(ring).map(([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }))

/**
 * The two rings share area. True when an edge of one properly crosses an edge of the other, or a vertex, an edge
 * midpoint or the centroid of one lies strictly inside the other. Two rings that only touch return false.
 */
export function polygonsOverlap(p: readonly GeometryPoint[], q: readonly GeometryPoint[]): boolean {
  for (const [a, b] of edges(p)) {
    for (const [c, d] of edges(q)) if (properlyCross(a, b, c, d)) return true
  }
  const probes = (ring: readonly GeometryPoint[]): readonly GeometryPoint[] => {
    const pts = openRing(ring)
    const n = pts.length === 0 ? 1 : pts.length
    const centroid = { x: pts.reduce((s, v) => s + v.x, 0) / n, y: pts.reduce((s, v) => s + v.y, 0) / n }
    return [...pts, ...midpoints(ring), centroid]
  }
  return probes(p).some((v) => strictlyInside(v, q)) || probes(q).some((v) => strictlyInside(v, p))
}

/** Any ring of `a` shares area with any ring of `b`. */
export function ringsOverlap(a: readonly (readonly GeometryPoint[])[], b: readonly (readonly GeometryPoint[])[]): boolean {
  return a.some((p) => b.some((q) => polygonsOverlap(p, q)))
}

/** A circle as a closed 32-gon circumscribing it, so the polygon never cuts inside the circle. */
export function circleRing(centre: GeometryPoint, radius: number): readonly GeometryPoint[] {
  const n = 32
  const r = radius / Math.cos(Math.PI / n)
  const pts = Array.from({ length: n }, (_, k) => ({ x: centre.x + r * Math.cos((2 * Math.PI * k) / n), y: centre.y + r * Math.sin((2 * Math.PI * k) / n) }))
  const first = pts[0]
  if (first === undefined) throw new Error("plan-geometry: circleRing made no points")
  return [...pts, first]
}

export interface PlanRect {
  readonly xMin: number
  readonly xMax: number
  readonly yMin: number
  readonly yMax: number
}

/** A point's distance inward from the nearest side of `rect`; negative outside it. */
export function insetFrom(p: GeometryPoint, rect: PlanRect): number {
  return Math.min(p.x - rect.xMin, rect.xMax - p.x, p.y - rect.yMin, rect.yMax - p.y)
}

/**
 * A footprint-local point placed on the board in KiCad's convention (circuits/h7-seed-prototype/layout/pose.ts, checked
 * there against pcbnew): rotation counter-clockwise seen from above with y down, and a bottom-side footprint first
 * mirrored about its own x axis (v to -v).
 */
export function placeLocalPoint(origin: GeometryPoint, rotationDegrees: number, local: GeometryPoint, flipped: boolean): GeometryPoint {
  const v = flipped ? -local.y : local.y
  const rad = (rotationDegrees * Math.PI) / 180
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  return { x: origin.x + local.x * c + v * s, y: origin.y - local.x * s + v * c }
}
