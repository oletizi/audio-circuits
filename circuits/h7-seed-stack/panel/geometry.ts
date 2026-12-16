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
