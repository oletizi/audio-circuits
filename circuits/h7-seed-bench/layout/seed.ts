/**
 * THE DAISY SEED ON THE BENCH BOARD'S TOP FACE (h7 Seed bench board plan, Task 7): its socket pair J1 and J2, where
 * the Seed plugged into them sits, and the check that a pair is one the Seed mates with.
 *
 * The Seed's figures are `./seed-model.ts` (transcribed with citations from the box version's Seed measurements, not
 * imported); its z is `./seat.ts`.
 *
 * HANDEDNESS, CR-BENCH-SEED-HANDEDNESS (docs/h7-seed-bench/decisions.md has the derivation step by step). The Seed
 * plugs CHIP SIDE UP into sockets on the top face, so seen from above its pins are the chip-side view itself: USB end
 * at pin 1's end, pins 1-20 along one row, pins 21-40 back along the other, and pin 40 opposite pin 1 a quarter turn
 * COUNTER-CLOCKWISE (seen from above, y down the screen) from the direction pin 1 to pin 20. The box version's
 * underside Seed is the mirror of this, a quarter turn clockwise; laid on the top face that pattern puts every pad on
 * its right net and plugs the Seed in mirrored, so `checkBenchSocketPair` refuses it (Review Focus 3).
 *
 * THE CONTRACT (the bench model's `blocks/seed.ts`): J1 pad n is contract pin n (1-20), J2 pad n is contract pin
 * n + 20, and contract pin n is the Seed's own pin n. So J2's pad 1 (pin 21) is opposite J1's pad 20 (pin 20) and J2's
 * pad 20 (pin 40) opposite J1's pad 1: J2 is J1 turned half a turn, on the same face.
 *
 * THE POSE IS NOT THIS FILE'S. Every Seed-dependent position here is a function of J1's pose; the layout step chooses
 * it and locks it before the engine runs (CR-BENCH-SEED-POSE, Task 8).
 */
import { placeLocal, type Point, type Pose, type Rotation } from "./pose.ts"
import { BENCH_SEATED } from "./seat.ts"
import { FIRST_PIN_Y, PIN1_ROW_X, PIN40_ROW_X, PITCH, seedPinModel, type Point3 } from "./seed-model.ts"

export { SEED, seedPinModel, type Point3 } from "./seed-model.ts"

/** J1's footprint pose, which is where the Seed goes; J2's follows from it (`benchSocketPoses`). */
export type SocketPose = Pose

export interface SocketPair {
  readonly J1: SocketPose
  readonly J2: SocketPose
}

const SOCKET_FP = "Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical: pad n at (0, 2.54(n-1)), so pad 1 is the origin and the pads run along local +y"
/** The two socket rows' spacing: the Seed's own (SM:65), and the sockets' (the contract's J_MOD_B 15.24 from J_MOD_A). */
const ROW_SPACING = 15.24
if (Math.abs(PIN1_ROW_X - PIN40_ROW_X - ROW_SPACING) > 1e-6) {
  throw new Error(`circuits/h7-seed-bench/layout/seed.ts: the Seed's row spacing ${PIN1_ROW_X - PIN40_ROW_X} (SM:65) is not the sockets' ${ROW_SPACING}; one of them is mistranscribed`)
}

/**
 * How far apart two positions in the pair check may be and still count as the same, in mm. KiCad writes positions to
 * 6 decimals (1 nm units), and sums of 2.54 steps add float error well under that; 1e-3 admits both and is 240 times
 * smaller than the smallest fault the check exists for (rows 15.00 apart instead of 15.24).
 */
export const PAIR_TOLERANCE = 1e-3

const HOW = "The Seed's pose is the layout step's (CR-BENCH-SEED-POSE, circuits/h7-seed-bench/layout/); fix it there and re-run the geometry step"
const f3 = (v: number): string => v.toFixed(3)
const at = (p: Point): string => `(${f3(p.x)}, ${f3(p.y)})`
const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y })
const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y
const cross = (a: Point, b: Point): number => a.x * b.y - a.y * b.x
const unit = (a: Point): Point => {
  const n = Math.hypot(a.x, a.y)
  return { x: a.x / n, y: a.y / n }
}
const mm = (v: number): number => Math.round(v * 1e6) / 1e6

/** Where pad n (1..20) of a socket at `pose` lands. */
export function socketPad(pose: SocketPose, n: number): Point {
  if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error(`socket pad ${n} is not 1..20; ${SOCKET_FP}`)
  return placeLocal(pose, { x: 0, y: (n - 1) * PITCH })
}

/**
 * The direction pin 1 to pin 20 (J1's pads, local +y) and the direction from pin 1 across to pin 40, a quarter turn
 * counter-clockwise as seen from above: on the screen (y down) a vector (a, b) turned so is (b, -a). Refuses a pose
 * that is not on the top face: an underside Seed has the other handedness and is the box version's, not this board's.
 */
function frame(j1: SocketPose): { readonly pin1: Point; readonly along: Point; readonly across: Point } {
  if (j1.side !== "top") {
    throw new Error(
      `circuits/h7-seed-bench/layout/seed.ts: J1's pose is on the ${j1.side} side. On the bench board the Seed plugs chip side up into ` +
        "sockets on the top face (spec ruling 6), and CR-BENCH-SEED-HANDEDNESS is derived for that face; an underside pose is not read " +
        "as its mirror image. " + HOW + ".",
    )
  }
  const pin1 = placeLocal(j1, { x: 0, y: 0 })
  const next = placeLocal(j1, { x: 0, y: 1 })
  const along = { x: next.x - pin1.x, y: next.y - pin1.y }
  return { pin1, along, across: { x: along.y, y: -along.x } }
}

const HALF_TURN: Readonly<Record<Rotation, Rotation>> = { 0: 180, 90: 270, 180: 0, 270: 90 }

/** J1 at `j1`, and J2 derived from it: J1 turned half a turn, its pad 1 15.24 across from J1's pad 20 (counter-clockwise). */
export function benchSocketPoses(j1: SocketPose): SocketPair {
  const f = frame(j1)
  const span = 19 * PITCH
  return {
    J1: { x: j1.x, y: j1.y, rotation: j1.rotation, side: j1.side },
    J2: { x: mm(f.pin1.x + span * f.along.x + ROW_SPACING * f.across.x), y: mm(f.pin1.y + span * f.along.y + ROW_SPACING * f.across.y), rotation: HALF_TURN[j1.rotation], side: j1.side },
  }
}

/**
 * A point of the Seed's model frame on the bench board, with the sockets at `j1`, plugged chip side up: model y (from
 * the USB end) runs along J1 from pin 1 to pin 20; model x (from the pin-40 row toward the pin-1 row) runs from J2's
 * row back to J1's; model z (toward the chips) is the board's +z, from the Seed's seated PCB bottom.
 */
export function benchSeedToBoard(j1: SocketPose, p: Point3): Point3 {
  const { pin1, along, across } = frame(j1)
  const dx = p.x - PIN1_ROW_X
  const dy = p.y - FIRST_PIN_Y
  return { x: pin1.x - dx * across.x + dy * along.x, y: pin1.y - dx * across.y + dy * along.y, z: BENCH_SEATED.zPcbBottom + p.z }
}

/** Where the Seed's own pin n lands on the board, plugged chip side up into sockets at `j1`. */
export function benchSeedPinPosition(j1: SocketPose, pin: number): Point {
  const p = benchSeedToBoard(j1, seedPinModel(pin))
  return { x: p.x, y: p.y }
}

/**
 * Refuses unless `pair` is the pair a chip-side-up Seed plugs into: both sockets on the top face (F.Cu); the rows
 * parallel and 15.24 apart; J1's pad 1 (pin 1) directly across from J2's pad 20 (pin 40) and J1's pad 20 from J2's
 * pad 1; and J2's row a quarter turn counter-clockwise, seen from above, from J1's pad 1 to pad 20
 * (CR-BENCH-SEED-HANDEDNESS). Each refusal names the pads' positions.
 */
export function checkBenchSocketPair(pair: SocketPair, where: string): void {
  const { J1, J2 } = pair
  const p1 = socketPad(J1, 1)
  const p20 = socketPad(J1, 20)
  const q1 = socketPad(J2, 1)
  const q20 = socketPad(J2, 20)
  const pads = `J1 pad 1 ${at(p1)}, pad 20 ${at(p20)}; J2 pad 1 ${at(q1)}, pad 20 ${at(q20)}`
  if (J1.side !== "top" || J2.side !== "top") {
    throw new Error(
      `${where}: J1 is on the ${J1.side} side and J2 on the ${J2.side} (${pads}). On the bench board the Seed plugs chip side up into sockets on ` +
        `the top face, F.Cu (spec ruling 6), and CR-BENCH-SEED-HANDEDNESS is derived for that face only. ${HOW}.`,
    )
  }
  const a = unit(sub(p20, p1))
  const b = unit(sub(q20, q1))
  const span = Math.hypot(p20.x - p1.x, p20.y - p1.y)
  if (Math.abs(cross(a, b)) * span > PAIR_TOLERANCE) {
    throw new Error(`${where}: the rows are not parallel (${pads}). The Seed's two pin rows are parallel (SM:65). ${HOW}.`)
  }
  if (dot(a, b) > 0) {
    throw new Error(
      `${where}: J2 runs the same way as J1 (${pads}), so contract pin 1 faces pin 21 and pin 20 faces pin 40. On the Seed pin 40 is opposite ` +
        `pin 1 and pin 21 opposite pin 20: turn J2 half a turn. ${HOW}.`,
    )
  }
  const across = { x: a.y, y: -a.x }
  const along = dot(a, sub(q20, p1))
  if (Math.abs(along) > PAIR_TOLERANCE) {
    throw new Error(`${where}: J2's pad 20 (pin 40) is ${f3(along)} along the row from opposite J1's pad 1 (pin 1) (${pads}); on the Seed pin 40 is directly opposite pin 1. ${HOW}.`)
  }
  const apart = dot(across, sub(q20, p1))
  if (Math.abs(Math.abs(apart) - ROW_SPACING) > PAIR_TOLERANCE) {
    throw new Error(`${where}: the rows are ${f3(Math.abs(apart))} apart, not 15.24 (the Seed's row spacing, SM:65) (${pads}). ${HOW}.`)
  }
  if (apart < 0) {
    throw new Error(
      `${where}: J2's row is on the wrong side of J1's: a quarter turn clockwise, seen from above, from J1's pad 1 ${at(p1)} to pad 20 ${at(p20)} ` +
        `(J2 pad 1 ${at(q1)}, pad 20 ${at(q20)}). That is the mirror image of the chip-side-up Seed (CR-BENCH-SEED-HANDEDNESS) - the box version's ` +
        "underside handedness laid on the top face. Every pad is on its contract net and the Seed would still plug in mirrored, its pins meeting " +
        `the wrong contract pins. Put J2's row on the other side of J1's, or turn the pair half a turn as one. ${HOW}.`,
    )
  }
  // The check above and benchSocketPoses must agree; a disagreement is a defect here, not in the board.
  const derived = benchSocketPoses(J1).J2
  if (Math.hypot(derived.x - J2.x, derived.y - J2.y) > PAIR_TOLERANCE || derived.rotation !== J2.rotation) {
    throw new Error(`${where}: J2 ${at(J2)} at ${J2.rotation} passes the pad checks but benchSocketPoses(J1) puts it at ${at(derived)} at ${derived.rotation}; seed.ts disagrees with itself about the rule`)
  }
}
