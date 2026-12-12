/**
 * A footprint pose in the box frame (`./box.ts`), and where a point of the footprint's own (library) coordinates
 * lands under it. The convention is KiCad's, so a pose written into a `.kicad_pcb` as `(at x y rotation)` on the
 * pose's side puts every pad where this module says:
 *
 * - rotation is KiCad's angle: counter-clockwise as seen from above, with y growing down the screen, so a local
 *   (u, v) turns to (u cos t + v sin t, -u sin t + v cos t);
 * - a bottom-side footprint is first mirrored about its own x axis (v -> -v), which is what KiCad's flip does to
 *   the footprint's geometry (the flip then shows as 180 degrees added to its angle in a left-right flip).
 *
 * Checked against pcbnew itself on 2026-12-02 (KiCad 10, `FOOTPRINT.Flip` then `SetOrientationDegrees(270)` on
 * `PinSocket_1x20_P2.54mm_Vertical` at (32.05, 13.22) put pad 1 at (32.05, 13.22), pad 2 at (34.59, 13.22) and
 * pad 20 at (80.31, 13.22)), the same as `placeLocal` gives.
 */

export type Rotation = 0 | 90 | 180 | 270

export interface Point {
  readonly x: number
  readonly y: number
}

export interface Pose {
  readonly x: number
  readonly y: number
  readonly rotation: Rotation
  readonly side: "top" | "bottom"
}

export interface Rect {
  readonly xMin: number
  readonly xMax: number
  readonly yMin: number
  readonly yMax: number
}

const COS: Readonly<Record<Rotation, number>> = { 0: 1, 90: 0, 180: -1, 270: 0 }
const SIN: Readonly<Record<Rotation, number>> = { 0: 0, 90: 1, 180: 0, 270: -1 }

/** Where a point in the footprint's library coordinates lands in the box frame. */
export function placeLocal(pose: Pose, local: Point): Point {
  const u = local.x
  const v = pose.side === "bottom" ? -local.y : local.y
  const c = COS[pose.rotation]
  const s = SIN[pose.rotation]
  return { x: pose.x + u * c + v * s, y: pose.y - u * s + v * c }
}

/** A local axis-aligned rectangle placed; a quarter-turn rotation keeps it axis-aligned. */
export function placeRect(pose: Pose, r: Rect): Rect {
  const a = placeLocal(pose, { x: r.xMin, y: r.yMin })
  const b = placeLocal(pose, { x: r.xMax, y: r.yMax })
  return { xMin: Math.min(a.x, b.x), xMax: Math.max(a.x, b.x), yMin: Math.min(a.y, b.y), yMax: Math.max(a.y, b.y) }
}
