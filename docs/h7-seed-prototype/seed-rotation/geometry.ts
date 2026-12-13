/**
 * Plan geometry for the Seed rotation study (`./seed-rotation.ts`): convex polygons in the box frame of
 * `circuits/h7-seed-prototype/layout/box.ts` (x from the left wall, y from the rear wall toward the player, seen from
 * above). Nothing here holds a figure; every shape is built from the layout data by `./study.ts`.
 */
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"

export type Poly = readonly Point[]

const EPS = 1e-7

export const rectPoly = (r: Rect): Poly => [
  { x: r.xMin, y: r.yMin }, { x: r.xMax, y: r.yMin }, { x: r.xMax, y: r.yMax }, { x: r.xMin, y: r.yMax },
]

/**
 * Rotate a point about a centre by `deg` degrees COUNTER-CLOCKWISE AS SEEN FROM ABOVE. The box frame has y growing
 * toward the player (down a plan with the rear wall at the top), so a vector along +x turns toward -y: the same
 * convention as KiCad's angle and `layout/pose.ts`.
 */
export function rotateAbout(p: Point, c: Point, deg: number): Point {
  const t = (deg * Math.PI) / 180
  const dx = p.x - c.x
  const dy = p.y - c.y
  return { x: c.x + dx * Math.cos(t) + dy * Math.sin(t), y: c.y - dx * Math.sin(t) + dy * Math.cos(t) }
}

export const rotatePoly = (poly: Poly, c: Point, deg: number): Poly => poly.map((p) => rotateAbout(p, c, deg))

export function signedArea(poly: Poly): number {
  let a = 0
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]
    if (q === undefined) throw new Error("geometry.ts: polygon index out of range")
    a += p.x * q.y - q.x * p.y
  })
  return a / 2
}

/** Keep the part of a convex polygon where f(p) >= 0, f affine. */
function clipBy(poly: Poly, f: (p: Point) => number): Poly {
  const out: Point[] = []
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]
    if (q === undefined) throw new Error("geometry.ts: polygon index out of range")
    const fp = f(p)
    const fq = f(q)
    if (fp >= 0) out.push(p)
    if ((fp >= 0) !== (fq >= 0)) {
      const s = fp / (fp - fq)
      out.push({ x: p.x + s * (q.x - p.x), y: p.y + s * (q.y - p.y) })
    }
  })
  return out
}

/** The intersection of two convex polygons (empty when they only touch). */
export function convexIntersection(a: Poly, b: Poly): Poly {
  const sign = signedArea(b) >= 0 ? 1 : -1
  let r: Poly = a
  b.forEach((p, i) => {
    const q = b[(i + 1) % b.length]
    if (q === undefined) throw new Error("geometry.ts: polygon index out of range")
    r = clipBy(r, (s) => sign * ((q.x - p.x) * (s.y - p.y) - (q.y - p.y) * (s.x - p.x)))
  })
  return r.length >= 3 && Math.abs(signedArea(r)) > 1e-6 ? r : []
}

export const overlaps = (a: Poly, b: Poly): boolean => convexIntersection(a, b).length > 0

/**
 * The first contact along a corridor: the plug section, `halfWidth` either side of a ray from `mouth` along the unit
 * vector `dir`. Returns the distance from the mouth to the nearest point of `obstacle` inside the corridor, 0 when
 * the obstacle already reaches the mouth, or undefined when it is outside the corridor or wholly behind the mouth.
 */
export function corridorContact(mouth: Point, dir: Point, halfWidth: number, obstacle: Poly): number | undefined {
  const local = obstacle.map((p) => {
    const dx = p.x - mouth.x
    const dy = p.y - mouth.y
    return { x: dx * dir.x + dy * dir.y, y: -dx * dir.y + dy * dir.x }
  })
  const inStrip = clipBy(clipBy(local, (p) => halfWidth - p.y), (p) => p.y + halfWidth)
  if (inStrip.length < 3 || Math.abs(signedArea(inStrip)) < 1e-6) return undefined
  const ts = inStrip.map((p) => p.x)
  if (Math.max(...ts) <= EPS) return undefined
  return Math.max(0, Math.min(...ts))
}

function onSegment(p: Point, a: Point, b: Point): boolean {
  const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
  if (Math.abs(cross) > 1e-6) return false
  return p.x >= Math.min(a.x, b.x) - 1e-6 && p.x <= Math.max(a.x, b.x) + 1e-6 && p.y >= Math.min(a.y, b.y) - 1e-6 && p.y <= Math.max(a.y, b.y) + 1e-6
}

/** Point in a (possibly non-convex) closed ring; a point on the boundary counts as inside. */
export function inRing(p: Point, ring: Poly): boolean {
  let inside = false
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    if (a === undefined || b === undefined) throw new Error("geometry.ts: ring index out of range")
    if (onSegment(p, a, b)) return true
    if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + ((p.y - a.y) * (b.x - a.x)) / (b.y - a.y)) inside = !inside
  }
  return inside
}

function properCross(a: Point, b: Point, c: Point, d: Point): boolean {
  const o = (p: Point, q: Point, r: Point): number => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
  const d1 = o(c, d, a)
  const d2 = o(c, d, b)
  const d3 = o(a, b, c)
  const d4 = o(a, b, d)
  return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9))
}

/** Whether a convex polygon lies inside a closed ring (boundary contact allowed). */
export function polyInsideRing(poly: Poly, ring: Poly): boolean {
  if (!poly.every((p) => inRing(p, ring))) return false
  for (let i = 0; i < poly.length; i++) {
    for (let j = 0; j < ring.length; j++) {
      const a = poly[i]
      const b = poly[(i + 1) % poly.length]
      const c = ring[j]
      const d = ring[(j + 1) % ring.length]
      if (a === undefined || b === undefined || c === undefined || d === undefined) throw new Error("geometry.ts: index out of range")
      if (properCross(a, b, c, d)) return false
    }
  }
  return true
}

export function pointInConvex(p: Point, poly: Poly): boolean {
  const sign = signedArea(poly) >= 0 ? 1 : -1
  return poly.every((a, i) => {
    const b = poly[(i + 1) % poly.length]
    if (b === undefined) throw new Error("geometry.ts: polygon index out of range")
    return sign * ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) > 1e-9
  })
}
