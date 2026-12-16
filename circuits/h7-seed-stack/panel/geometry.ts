/**
 * Shapes and poses for the h7 Seed stack panel (plan 3 Task 3).
 *
 * THE FRAMES. A part's frame has its origin on the axis the panel hole is drilled on, x to the right and y down, seen
 * from the front of the panel. The panel frame (`case.ts`) is the same orientation with its origin at the panel's
 * top-left corner. A footprint's frame is KiCad's: seen from the board's front (F.Cu), y down. The controls board's front
 * faces the back of the panel, so looking at the panel from the front is looking at the board's front through it, and
 * the two frames have the same handedness: no mirror. (Plan 4 decides which side of the board faces the panel; if it is
 * the back, it mirrors x before using a pose from here.)
 *
 * ROTATION is KiCad's: an angle in degrees, positive counter-clockwise as seen in that y-down frame. A point (x, y) of a
 * footprint at position p and angle a lies on the board at p + (x cos a + y sin a, -x sin a + y cos a).
 */

export interface Point {
  readonly x: number
  readonly y: number
}

/** A shape in a part's frame. A hex is a nut, held by its across-flats figure; its corners point along the y axis. */
export type Shape =
  | { readonly kind: "circle"; readonly at: Point; readonly d: number }
  | { readonly kind: "rect"; readonly at: Point; readonly w: number; readonly h: number }
  | { readonly kind: "hex"; readonly at: Point; readonly acrossFlats: number }

/** A shape placed on the panel: a circle stays a circle; a rect or hex becomes its polygon. */
export type PlacedShape =
  | { readonly kind: "circle"; readonly at: Point; readonly d: number }
  | { readonly kind: "polygon"; readonly points: readonly Point[] }

const RAD = Math.PI / 180

/** Rotate `p` about the origin by `deg`, in KiCad's convention. */
export function rotate(p: Point, deg: number): Point {
  const c = Math.cos(deg * RAD)
  const s = Math.sin(deg * RAD)
  return { x: tidy(p.x * c + p.y * s), y: tidy(-p.x * s + p.y * c) }
}

/** Rounds away the 1e-16 residue of a sine at a right angle, so poses compare exactly at 0.001 mm. */
function tidy(v: number): number {
  return Math.round(v * 1e9) / 1e9
}

const add = (a: Point, b: Point): Point => ({ x: tidy(a.x + b.x), y: tidy(a.y + b.y) })
const sub = (a: Point, b: Point): Point => ({ x: tidy(a.x - b.x), y: tidy(a.y - b.y) })

/** Across corners of a hexagon from its across flats. */
export function hexAcrossCorners(acrossFlats: number): number {
  return acrossFlats / Math.cos(30 * RAD)
}

/** The diameter of the smallest circle about the part's axis that holds `shape`. */
export function reachFromAxis(shape: Shape): number {
  const off = Math.hypot(shape.at.x, shape.at.y)
  if (shape.kind === "circle") return 2 * off + shape.d
  if (shape.kind === "hex") return 2 * off + hexAcrossCorners(shape.acrossFlats)
  return 2 * Math.max(...corners(shape).map((p) => Math.hypot(p.x, p.y)))
}

function corners(shape: Shape): Point[] {
  if (shape.kind === "rect") {
    const [hw, hh] = [shape.w / 2, shape.h / 2]
    return [
      { x: shape.at.x - hw, y: shape.at.y - hh },
      { x: shape.at.x + hw, y: shape.at.y - hh },
      { x: shape.at.x + hw, y: shape.at.y + hh },
      { x: shape.at.x - hw, y: shape.at.y + hh },
    ]
  }
  if (shape.kind === "hex") {
    const r = hexAcrossCorners(shape.acrossFlats) / 2
    return [90, 150, 210, 270, 330, 30].map((a) => ({ x: shape.at.x + r * Math.cos(a * RAD), y: shape.at.y + r * Math.sin(a * RAD) }))
  }
  return []
}

/** `shape`, given in a part's frame, placed with the part's axis at `axis` and turned by `deg` about that axis. */
export function placeShape(shape: Shape, axis: Point, deg: number): PlacedShape {
  if (shape.kind === "circle") return { kind: "circle", at: add(axis, rotate(shape.at, deg)), d: shape.d }
  return { kind: "polygon", points: corners(shape).map((p) => add(axis, rotate(p, deg))) }
}

/** A footprint's pose: its origin's position and its KiCad angle. */
export interface Pose {
  readonly at: Point
  readonly rotation: number
}

/**
 * The footprint pose that puts a part's axis, which lies at `axisInFootprint` in the footprint's own frame, on
 * `holeCentre` with the footprint turned by `rotation`. The turn is about the hole, not the footprint's origin.
 */
export function axisToFootprintPose(axisInFootprint: Point, holeCentre: Point, rotation: number): Pose {
  return { at: sub(holeCentre, rotate(axisInFootprint, rotation)), rotation }
}

/** The inverse: where a footprint at `pose` puts the part's axis. */
export function footprintPoseToAxis(axisInFootprint: Point, pose: Pose): Point {
  return add(pose.at, rotate(axisInFootprint, pose.rotation))
}

function segmentPointDistance(a: Point, b: Point, p: Point): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const len2 = dx * dx + dy * dy
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** True when `p` lies inside or on the convex polygon `poly` (either winding). */
function insideConvex(poly: readonly Point[], p: Point): boolean {
  let sign = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    if (a === undefined || b === undefined) continue
    const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
    if (Math.abs(cross) < 1e-12) continue
    const s = Math.sign(cross)
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return true
}

function edges(poly: readonly Point[]): Array<readonly [Point, Point]> {
  return poly.flatMap((a, i) => {
    const b = poly[(i + 1) % poly.length]
    return b === undefined ? [] : [[a, b] as const]
  })
}

/** Distance from `p` to the convex polygon's boundary, 0 when `p` is inside it. */
function pointPolygonDistance(poly: readonly Point[], p: Point): number {
  if (insideConvex(poly, p)) return 0
  return Math.min(...edges(poly).map(([a, b]) => segmentPointDistance(a, b, p)))
}

/**
 * The clear gap between two placed shapes: 0 when they touch or overlap, else the least distance between them. Every
 * polygon here is convex (a rectangle or a hexagon), and two convex shapes that do not overlap are nearest at a vertex.
 */
export function shapeGap(a: PlacedShape, b: PlacedShape): number {
  if (a.kind === "circle" && b.kind === "circle") return Math.max(0, Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y) - (a.d + b.d) / 2)
  if (a.kind === "circle" && b.kind === "polygon") return Math.max(0, pointPolygonDistance(b.points, a.at) - a.d / 2)
  if (a.kind === "polygon" && b.kind === "circle") return shapeGap(b, a)
  if (a.kind === "polygon" && b.kind === "polygon") {
    if (a.points.some((p) => insideConvex(b.points, p)) || b.points.some((p) => insideConvex(a.points, p))) return 0
    const crossing = edges(a.points).some(([p, q]) => edges(b.points).some(([r, s]) => segmentsCross(p, q, r, s)))
    if (crossing) return 0
    return Math.min(...a.points.map((p) => pointPolygonDistance(b.points, p)), ...b.points.map((p) => pointPolygonDistance(a.points, p)))
  }
  return 0
}

function segmentsCross(p: Point, q: Point, r: Point, s: Point): boolean {
  const o = (a: Point, b: Point, c: Point): number => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))
  return o(p, q, r) !== o(p, q, s) && o(r, s, p) !== o(r, s, q)
}

/** The axis-aligned extent of a placed shape. */
export function extent(s: PlacedShape): { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number } {
  if (s.kind === "circle") return { minX: s.at.x - s.d / 2, maxX: s.at.x + s.d / 2, minY: s.at.y - s.d / 2, maxY: s.at.y + s.d / 2 }
  const xs = s.points.map((p) => p.x)
  const ys = s.points.map((p) => p.y)
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) }
}
