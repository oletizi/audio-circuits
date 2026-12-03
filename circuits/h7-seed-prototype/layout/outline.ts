/**
 * The three board outlines (plan 2, Task 3), closed polygons in the box frame (`./box.ts`); the first point is
 * repeated at the end.
 *
 * - MAIN_OUTLINE: the inside plan at the top panel (MC:141), less the four 9.58 corner allowances (MC:142,
 *   SVG:119-122), less WALL_CLEARANCE from the left, right and front walls and REAR_EDGE_CLEARANCE from the rear
 *   wall. Controller rulings CR-SEED-WALL-CLEARANCE and CR-SEED-REAR-EDGE (docs/h7-seed-prototype/decisions.md):
 *   the clearance is 0.5 plus the 1 mm tolerance (MC:285), except at the rear, where it is the tolerance alone so
 *   layout B's relays keep the fab standard's copper-to-edge; it is not added to the corner allowances, which are
 *   already the provisional room for the bosses (centre + 5.0).
 * - FSW1_OUTLINE, FSW2_OUTLINE: MC §5's hung boards, 24 x 15, at layout B's positions (MC:277; SVG:145-148).
 */
import { BOX } from "./box.ts"
import type { Point } from "./pose.ts"

export const WALL_CLEARANCE = {
  value: 0.5 + BOX.tolerance.value,
  source: "controller ruling CR-SEED-WALL-CLEARANCE: 0.5 plus the 1 mm tolerance (MC:285)",
} as const

export const REAR_EDGE_CLEARANCE = {
  value: BOX.tolerance.value,
  source: "controller ruling CR-SEED-REAR-EDGE: the 1 mm tolerance alone (MC:285), so K1 and K2's pads clear the rear edge by the fab standard's 0.5",
} as const

const X = BOX.insideX.value
const Y = BOX.insideY.value
const C = BOX.cornerAllowance.value
const W = WALL_CLEARANCE.value
const RW = REAR_EDGE_CLEARANCE.value

const close = (pts: readonly Point[]): readonly Point[] => {
  const first = pts[0]
  if (first === undefined) throw new Error("an outline needs points")
  return [...pts, first]
}

/** Clockwise as seen from above (y down): the rear edge, then down the right wall, the front, the left. */
export const MAIN_OUTLINE: readonly Point[] = close([
  { x: C, y: RW }, { x: X - C, y: RW }, { x: X - C, y: C }, { x: X - W, y: C },
  { x: X - W, y: Y - C }, { x: X - C, y: Y - C }, { x: X - C, y: Y - W }, { x: C, y: Y - W },
  { x: C, y: Y - C }, { x: W, y: Y - C }, { x: W, y: C }, { x: C, y: C },
].map((p) => ({ x: Math.round(p.x * 1e4) / 1e4, y: Math.round(p.y * 1e4) / 1e4 })))

const rect = (xMin: number, xMax: number, yMin: number, yMax: number): readonly Point[] =>
  close([{ x: xMin, y: yMin }, { x: xMax, y: yMin }, { x: xMax, y: yMax }, { x: xMin, y: yMax }])

/** MC:277: FSW1_BOARD x 13.5..37.5, y 70.5..85.5 (24 x 15, provisional, MC:397). */
export const FSW1_OUTLINE: readonly Point[] = rect(13.5, 37.5, 70.5, 85.5)
/** MC:277: FSW2_BOARD x 75.16..99.16, y 70.5..85.5. */
export const FSW2_OUTLINE: readonly Point[] = rect(75.16, 99.16, 70.5, 85.5)
