/**
 * A footprint pose on the bench board, and where a point of the footprint's own (library) coordinates lands under it.
 * The convention is KiCad's, so a pose written into a `.kicad_pcb` as `(at x y rotation)` on the pose's side puts
 * every pad where this module says:
 *
 * - rotation is KiCad's angle: counter-clockwise as seen from above, with y growing down the screen, so a local
 *   (u, v) turns to (u cos t + v sin t, -u sin t + v cos t);
 * - a bottom-side footprint is first mirrored about its own x axis (v -> -v), which is what KiCad's flip does to the
 *   footprint's geometry.
 *
 * TRANSCRIBED, NOT IMPORTED (the plan's Global Constraints: nothing of the bench reads the box version). The rule is
 * the box version's `circuits/h7-seed-prototype/layout/pose.ts` at the fork point 62f46517, which checked it against
 * pcbnew itself on 2026-12-02 (KiCad 10: `PinSocket_1x20_P2.54mm_Vertical` flipped and turned to 270 at
 * (32.05, 13.22) put pad 1 at (32.05, 13.22), pad 2 at (34.59, 13.22), pad 20 at (80.31, 13.22)). On the bench's top
 * face no flip is involved; `tests/circuits/h7-seed-bench-seed.test.ts` holds the top-face case.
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

const COS: Readonly<Record<Rotation, number>> = { 0: 1, 90: 0, 180: -1, 270: 0 }
const SIN: Readonly<Record<Rotation, number>> = { 0: 0, 90: 1, 180: 0, 270: -1 }

/** Where a point in the footprint's library coordinates lands on the board. */
export function placeLocal(pose: Pose, local: Point): Point {
  const u = local.x
  const v = pose.side === "bottom" ? -local.y : local.y
  const c = COS[pose.rotation]
  const s = SIN[pose.rotation]
  return { x: pose.x + u * c + v * s, y: pose.y - u * s + v * c }
}
