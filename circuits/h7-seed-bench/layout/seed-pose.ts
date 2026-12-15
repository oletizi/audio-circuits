/**
 * THE SEED'S POSE ON THE BENCH BOARD, AS A FUNCTION OF THE OUTLINE (CR-BENCH-SEED-POSE, h7 Seed bench board plan
 * Task 8; docs/h7-seed-bench/decisions.md). The layout step computes it before the engine runs and locks the socket
 * pair there as anchors (`./board-geometry.ts`); the engine never moves it.
 *
 * - The pair's long axis is perpendicular to the RIGHT edge, the Seed's USB end toward it, and the Seed's board end
 *   (its USB-end edge, model y 0) flush with Edge.Cuts at x = width. The panel faces the LEFT edge (controller ruling
 *   R2), so the USB end is at the rear, reached through the owner's open-back rack (G336). The USB-C receptacle's
 *   1.30 overhang (SM:66) is then out past the edge, where the plug comes from.
 * - The pose's one coordinate the plan's ruling leaves free, its position along the right edge, is the board's
 *   height centre: the Seed's 18.00 width centred on height / 2. Proposed at Task 8, adopted by the controller as ruling
 *   R12 (recorded with CR-BENCH-SEED-POSE).
 *
 * The arithmetic: at rotation 270 J1's pads run toward -x (KiCad's convention, `./pose.ts`: local (0, 1) turns to
 * (sin 270, cos 270) = (-1, 0)), so the Seed's model y (from the USB end) runs toward -x and, a quarter turn
 * counter-clockwise from that seen from above (`./seed.ts`), J2's row lies toward +y. J1's pad 1 is the Seed's pin 1,
 * `FIRST_PIN_Y` from the USB-end edge along the row and at `PIN1_ROW_X` across it (SM:65), so it sits `FIRST_PIN_Y`
 * left of the edge and `PIN1_ROW_X - width / 2` above the centre line. `integration/circuits/h7-seed-bench-geometry.test.ts`
 * checks the result through Task 7's placement (`benchSeedToBoard`), not through this arithmetic.
 */
import type { SocketPose } from "./seed.ts"
import { FIRST_PIN_Y, PIN1_ROW_X, SEED } from "./seed-model.ts"

const mm = (v: number): number => Math.round(v * 1e6) / 1e6

function dimension(value: number, name: "width" | "height"): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(
      `circuits/h7-seed-bench/layout/seed-pose.ts: the board ${name} ${value} is not a positive finite number of mm. The Seed's pose is ` +
        "a function of the outline (CR-BENCH-SEED-POSE); pass the outline's size (OUTLINE_SIZE, ./outline-size.ts, or a size-search candidate).",
    )
  }
  return value
}

/** J1's pose on a `width` x `height` board (origin top-left): the Seed's USB end flush with the right edge, centred on the height. */
export function seedPose(width: number, height: number): SocketPose {
  const w = dimension(width, "width")
  const h = dimension(height, "height")
  return { x: mm(w - FIRST_PIN_Y), y: mm(h / 2 - (PIN1_ROW_X - SEED.board.width / 2)), rotation: 270, side: "top" }
}
