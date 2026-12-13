/**
 * THE OWNER'S HAND PLACEMENT OF THE SEED SOCKETS J1 AND J2 (plan 2, Task 6b), read back from the board they returned,
 * checked to be a face-down Seed's pair, and recorded here as owner-placed poses.
 *
 * WHOSE: the owner's. Plan 2's amendment gave the Seed's placement to them ("Then I will place the daisy seed by
 * hand", docs/known-gaps.md G317); they placed J1 and J2 in KiCad and returned the board (G319: "I've placed the daisy
 * seed headers in a place that looks to me has plenty of room, assuming the usb port is oriented on the right side").
 * The poses below are the bytes of that board as committed in 9b6bc524, read by `readSocketPair`; the test
 * tests/circuits/h7-seed-prototype-owner-placement.test.ts re-reads the committed board and holds it equal to them.
 * They are NOT enclosure anchors (`./anchors.ts`): the geometry step checks them and never moves, locks or parks them
 * (`ownerPlaced` in `./board-geometry.ts`, `ownerPlacedMismatches` in tools/pcb/place-anchors.ts), and the placer
 * places only the parts that are neither anchored nor owner-placed.
 *
 * WHICH ROW MUST BE J1, from CR-SEED-SEED-HANDEDNESS (docs/h7-seed-prototype/decisions.md) and nothing else:
 * 1. J1 holds contract pins 1-20 (pad n is pin n) and J2 pins 21-40 (pad n is pin n + 20) (blocks/seed.ts).
 * 2. The Seed plugs face-down into the underside; turned over, its pin pattern seen from above is the mirror image of
 *    the chip-side view, so pin 40 sits opposite pin 1 a quarter turn CLOCKWISE, seen from above with y down the
 *    screen, from J1's direction pin 1 to pin 20 (`socketPoses` in `./seed.ts`).
 * 3. The USB-C end is at pin 1's end of the Seed (SM:89-91; model y from the USB end, `SEED` in `./seed.ts`).
 * 4. So with the USB end at the right (G319): pin 1 is J1's right-hand end, J1 runs pin 1 to pin 20 toward -x, and a
 *    quarter turn clockwise from -x on screen is -y, toward the rear wall. J2's row is behind J1's: J1 must be the
 *    FRONT row and J2 the rear one. The owner's board has exactly that: J1 at y 71.983054 with pad 1 at x 80.137 and
 *    pad 20 at x 31.877, J2 at y 56.743054 (15.24 behind) with pad 1 at x 31.877 (opposite J1's pad 20) and pad 20
 *    at x 80.137 (opposite J1's pad 1). Cross-checked against pcbnew's own pad positions for both footprints.
 *
 * A full exchange of J1's and J2's poses is NOT a fault: it is the same pair turned half a turn about its centre, and
 * the Seed turned with it plugs in the same way with its USB end at the other side. What the check refuses is the
 * rows exchanged with each socket keeping its direction, which is the mirror image.
 *
 * THE OWNER MOVED THE SEED SINCE (docs/known-gaps.md G331): "the Seed module (J1, J2) moves 3.834 toward the rear wall,
 * clear of the hung footswitch boards". `OWNER_SOCKETS` stays the read-back of 9b6bc524, which is what the committed
 * board still holds until it is regenerated; `SEED_SOCKETS` is that pair moved by G331, and it is the pose everything
 * else takes (`ownerSocketPose`, the board geometry's owner-placed parts, the Seed's volumes).
 */
import { seedVolumes, type MechanicalVolume } from "./clearances.ts"
import type { Point, Rotation } from "./pose.ts"
import { socketPad, socketPoses, type SocketPose } from "./seed.ts"
import { seedUsbPlugOptions, type BoxDirection } from "./usb-plug.ts"
import { writtenPoses } from "../../../tools/pcb/place-anchors.ts"

export interface SocketPair {
  readonly J1: SocketPose
  readonly J2: SocketPose
}

export interface OwnerPlacedSocket extends SocketPose {
  readonly ref: "J1" | "J2"
  readonly placedBy: "owner"
  readonly source: string
}

const SOURCE =
  "the owner's hand placement in KiCad, drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pcb as committed in 9b6bc524 " +
  "(their own save, not re-saved), read back by plan 2 Task 6b (`readSocketPair`); docs/known-gaps.md G317 (the owner places the Seed by " +
  "hand) and G319 (the sockets placed, USB-C to the right side)"

/** J1 and J2 where the owner put them: the board's (at x y angle) on B.Cu, the angle normalised to 0..359. */
export const OWNER_SOCKETS: Readonly<Record<"J1" | "J2", OwnerPlacedSocket>> = {
  J1: { ref: "J1", x: 80.137, y: 71.983054, rotation: 90, side: "bottom", placedBy: "owner", source: SOURCE },
  J2: { ref: "J2", x: 31.877, y: 56.743054, rotation: 270, side: "bottom", placedBy: "owner", source: `${SOURCE}; the board writes J2's angle as -90` },
}

/** G331: the Seed (J1, J2 and the module as one) moves 3.834 toward the rear wall, y decreasing in the box frame. */
export const SEED_MOVE_G331 = 3.834

const moved = (s: OwnerPlacedSocket): OwnerPlacedSocket => ({
  ...s, y: Math.round((s.y - SEED_MOVE_G331) * 1e6) / 1e6,
  source: `${s.source}; moved ${SEED_MOVE_G331} toward the rear wall by docs/known-gaps.md G331 (the owner's adoption of the small-pots layout, panel 1)`,
})

/** J1 and J2 where the owner's decisions put them now: the hand placement, moved by G331. */
export const SEED_SOCKETS: Readonly<Record<"J1" | "J2", OwnerPlacedSocket>> = { J1: moved(OWNER_SOCKETS.J1), J2: moved(OWNER_SOCKETS.J2) }

/**
 * How far apart two positions in the pair check may be and still count as the same, in mm. KiCad holds positions in
 * 1 nm internal units and writes them to the file in mm to 6 decimals, so a pair placed in KiCad is exact to 1e-6;
 * the arithmetic here (sums of 2.54 steps) adds float error well under that. 1e-3 admits both with three orders to
 * spare, and is 240 times smaller than the smallest fault the check exists for (rows 15.00 apart instead of 15.24),
 * so no offset that could be a different placement passes as this one.
 */
export const PAIR_TOLERANCE = 1e-3

const ROW_SPACING = 15.24
const HOW = "Fix it in KiCad on drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pcb (HAND-PLACEMENT.md), then re-run plan 2 Task 6b's read-back"
const f3 = (v: number): string => v.toFixed(3)
const at = (p: Point): string => `(${f3(p.x)}, ${f3(p.y)})`
const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y })
const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y
const cross = (a: Point, b: Point): number => a.x * b.y - a.y * b.x
const unit = (a: Point): Point => {
  const n = Math.hypot(a.x, a.y)
  return { x: a.x / n, y: a.y / n }
}

/**
 * Refuses unless `pair` is the pair a face-down Seed plugs into: both on the underside; the rows parallel and 15.24
 * apart; J1's pad 1 (pin 1) directly across from J2's pad 20 (pin 40) and J1's pad 20 (pin 20) from J2's pad 1
 * (pin 21); and J2's row on the side CR-SEED-SEED-HANDEDNESS puts it, a quarter turn clockwise from J1's pad 1 to pad
 * 20 as seen from above. Each refusal names the fault with the pads' positions.
 */
export function checkSocketPair(pair: SocketPair, where: string): void {
  const { J1, J2 } = pair
  if (J1.side !== "bottom" || J2.side !== "bottom") {
    throw new Error(
      `${where}: J1 is on the ${J1.side} side and J2 on the ${J2.side}. The Seed plugs face-down into sockets on the main board's underside ` +
        `(MC:62), and CR-SEED-SEED-HANDEDNESS is derived for that face only; a top-side pair is not read as its mirror image. Flip both to B.Cu. ${HOW}.`,
    )
  }
  const p1 = socketPad(J1, 1)
  const p20 = socketPad(J1, 20)
  const q1 = socketPad(J2, 1)
  const q20 = socketPad(J2, 20)
  const a = unit(sub(p20, p1))
  const b = unit(sub(q20, q1))
  const span = Math.hypot(p20.x - p1.x, p20.y - p1.y)
  if (Math.abs(cross(a, b)) * span > PAIR_TOLERANCE) {
    throw new Error(`${where}: the rows are not parallel: J1 runs pad 1 ${at(p1)} to pad 20 ${at(p20)}, J2 runs pad 1 ${at(q1)} to pad 20 ${at(q20)}. The Seed's two pin rows are parallel (SM:65). ${HOW}.`)
  }
  if (dot(a, b) > 0) {
    throw new Error(
      `${where}: J2 runs the same way as J1 (J1 pad 1 ${at(p1)} to pad 20 ${at(p20)}; J2 pad 1 ${at(q1)} to pad 20 ${at(q20)}), so contract pin 1 faces pin 21 ` +
        `and pin 20 faces pin 40. On the Seed pin 40 is opposite pin 1 and pin 21 opposite pin 20: turn J2 half a turn. ${HOW}.`,
    )
  }
  const across = { x: -a.y, y: a.x }
  const along = dot(a, sub(q20, p1))
  if (Math.abs(along) > PAIR_TOLERANCE) {
    throw new Error(
      `${where}: J2's pad 20 (pin 40) at ${at(q20)} is ${f3(along)} along the row from opposite J1's pad 1 (pin 1) at ${at(p1)}; on the Seed pin 40 is directly ` +
        `opposite J1's pad 1 and pin 21 opposite pin 20. ${HOW}.`,
    )
  }
  const apart = dot(across, sub(q20, p1))
  if (Math.abs(Math.abs(apart) - ROW_SPACING) > PAIR_TOLERANCE) {
    throw new Error(`${where}: the rows are ${f3(Math.abs(apart))} apart, not 15.24 (the Seed's row spacing, SM:65; the contract's, MC:198): J1 pad 1 ${at(p1)}, J2 pad 20 ${at(q20)}. ${HOW}.`)
  }
  if (apart < 0) {
    throw new Error(
      `${where}: J2's row is on the wrong side of J1's - a quarter turn counter-clockwise, seen from above, from J1's pad 1 ${at(p1)} to pad 20 ${at(p20)}. That is the ` +
        `mirror image of the face-down Seed (CR-SEED-SEED-HANDEDNESS): plugged in, its pins would not meet the contract's, and VIN would land on a signal pin ` +
        `(architecture.md line 128). Exchange the two rows, or turn the pair half a turn as one. ${HOW}.`,
    )
  }
  // The check above and seed.ts's rule must agree; a disagreement is a defect here, not in the board.
  const derived = socketPoses(J1).J2
  if (Math.hypot(derived.x - J2.x, derived.y - J2.y) > PAIR_TOLERANCE || derived.rotation !== J2.rotation) {
    throw new Error(`${where}: J2 ${at(J2)} at ${J2.rotation} passes the pad checks but socketPoses(J1) puts it at ${at(derived)} at ${derived.rotation}; owner-placement.ts and seed.ts disagree about the rule`)
  }
}

const ROTATIONS: readonly Rotation[] = [0, 90, 180, 270]

/** J1's and J2's poses as `boardText` states them. Refuses a socket that is absent, repeated, or not at a quarter turn. */
export function readSocketPair(boardText: string, where: string): SocketPair {
  const poses = writtenPoses(boardText, where)
  const one = (ref: "J1" | "J2"): SocketPose => {
    const found = poses.filter((p) => p.ref === ref)
    const p = found[0]
    if (found.length !== 1 || p === undefined) throw new Error(`${where}: ${found.length} footprints carry the reference ${ref}, not one; the Seed's sockets are read by reference`)
    const rotation = ROTATIONS.find((r) => r === p.rotation)
    if (rotation === undefined) {
      throw new Error(`${where}: ${ref} is at ${p.rotation} degrees, not a quarter turn. The socket rows run along x or y; a pose at another angle is not rounded to one. ${HOW}.`)
    }
    return { x: p.x, y: p.y, rotation, side: p.side }
  }
  return { J1: one("J1"), J2: one("J2") }
}

const pose = (s: OwnerPlacedSocket): SocketPose => ({ x: s.x, y: s.y, rotation: s.rotation, side: s.side })

/** J1's pose as the owner's decisions put it (`SEED_SOCKETS`), after the pair passes the check. The Seed's placement follows from it. */
export function ownerSocketPose(): SocketPose {
  checkSocketPair({ J1: pose(SEED_SOCKETS.J1), J2: pose(SEED_SOCKETS.J2) }, "owner-placement.ts SEED_SOCKETS")
  return pose(SEED_SOCKETS.J1)
}

/** The Seed's own volumes (debug cable connector, body, underside) at the owner's pose; plan 2 Task 9 checks them. */
export const OWNER_SEED_VOLUMES: readonly MechanicalVolume[] = seedVolumes(ownerSocketPose())

/**
 * The Seed's right-angle USB-C plug at the owner's pose (G320), one entry per cable turn the main board does not block.
 * None of them is in OWNER_SEED_VOLUMES. SINCE G325 (docs/known-gaps.md: "you should stop worrying about the usb
 * plug.") NO PLACEMENT INTENT, RULE, POLICY OR CHECK REFUSES OR REPORTS A LAYOUT FOR THE PLUG: these volumes stay
 * only for the committed USB-plug studies (docs/h7-seed-prototype/usb-plug-at-seed/), and Task 9 does not read them.
 */
export const OWNER_USB_PLUG_OPTIONS: Readonly<Partial<Record<BoxDirection, readonly MechanicalVolume[]>>> = seedUsbPlugOptions(ownerSocketPose())
