/**
 * The Daisy Seed Rev7 as checked data (plan 2, Task 3), and where it sits plugged face-down into the sockets J1 and
 * J2 on the main board's underside.
 *
 * GEOMETRY: Electrosmith's Rev7 STEP model as `docs/h7-seed-prototype/seed-measurements.md` (SM) reads it, and the
 * solids listing that reading came from, `docs/h7-seed-prototype/tools/seed-rev7-solids.txt` (SOL). Model frame
 * (SM:58-60): x across the board 0..18.00, y along it from the USB end 0..51.15, z up from the board's bottom face,
 * chips on +z. Where a photo and the model differ, the model binds (SM:72-74, controller ruling).
 *
 * WHICH ROW IS PIN 1 IN THE MODEL FRAME. SM:89-91: with the chip side up and the USB end on the left, "1" is printed
 * at the bottom-left pin and "40" at the top-left. Seen from +z (chip side up) with +y pointing right, a right-handed
 * frame has +x pointing down the page, so the lower row is the row at the larger x: pin 1 is at (16.649, 1.429).
 * The STEP itself agrees (Task 3 review, read with STEPCAFControl): its pin-1 strip, the square-pad
 * `1X20_NO_SILK_SQR`, sits at x 15.379..17.919 (row x 16.649) and the plain `1X20_NO_SILK` at x 0.139..2.679; its
 * PWR LED `DIODE_0603:DPWR` is at x 2.996..3.796, the low-x side, where photo 6 prints PWR (the pin-40 side). So
 * the frame is not mirrored. What was reversed is SM:70's first button naming: BOOT is the x 12.27..15.47 button,
 * beside the pin-1 row as photo 6 prints it, and RESET the x 2.62..5.82 one (SM:70 now says so).
 *
 * HANDEDNESS (CR-SEED-SEED-HANDEDNESS in decisions.md, as amended 2026-12-02). Take the chip-side view (USB end
 * left, pin 1 bottom-left, pins 1-20 left to right along the lower row, 21-40 right to left along the upper). Turn
 * the Seed over so its chips face the back plate: a rotation, so seen from above the pin pattern is that view's
 * mirror image - pins 1-20 run along one row, and pin 40 sits opposite pin 1 a quarter turn CLOCKWISE (as seen from
 * above, y down the screen) from the direction pin 1 to pin 20. That rule stands wherever the sockets go.
 *
 * WHERE THE SOCKETS GO IS THE OWNER'S, NOT THIS FILE'S. Until 2026-12-02 this file fixed J1 and J2 at layout B's
 * socket rows (MC:253). The owner then took the Seed's placement for himself ("Then I will place the daisy seed by
 * hand", plan 2's amendment), so every Seed-dependent position here is a function of J1's pose (`SocketPose`), and
 * J2's pose is derived from J1's by the rule above (`socketPoses`). Plan 2 Task 6b reads his pose back from the board
 * he returns; until then `ownerSocketPose()` refuses, and nothing in production code stands in a pose for his.
 */
import { BOX } from "./box.ts"
import { placeLocal, type Point, type Pose, type Rotation } from "./pose.ts"

export interface Point3 {
  readonly x: number
  readonly y: number
  readonly z: number
}

export interface Box3 {
  readonly xMin: number
  readonly xMax: number
  readonly yMin: number
  readonly yMax: number
  readonly zMin: number
  readonly zMax: number
  readonly source: string
}

const PITCH = 2.54
const FIRST_PIN_Y = 1.429
const PIN1_ROW_X = 16.649
const PIN40_ROW_X = 1.409

export const SEED = {
  frame: "model frame (SM:58-60): x across 0..18.00, y along from the USB end 0..51.15, z up from the board's bottom face, chips on +z",
  revision: "Rev7, 'Seed 1.2' (SM:32)",
  board: { width: 18.0, length: 51.15, thickness: 1.115, source: "SM:64; SOL board solid x 0..18.000, y 0..51.150, z 0..1.116" },
  pins: {
    pitch: PITCH, rowSpacing: PIN1_ROW_X - PIN40_ROW_X, firstPinY: FIRST_PIN_Y, pin1RowX: PIN1_ROW_X, pin40RowX: PIN40_ROW_X,
    source: "SM:65 (first pin centre 1.429 from the USB-end edge; rows at x 1.409 and 16.649, 15.24 apart); pin 1's row by SM:89-91 and this module's comment",
  },
  insulator: 2.54,
  pinLength: 8.04,
  insulatorSource: "SM:69 (insulator z -2.541..0; pins 8.04 below the board's bottom face); SOL:2-3 (header solids z -8.041..3.300)",
  usbC: { xMin: 4.675, xMax: 13.325, yMin: -1.301, yMax: 4.593, zMin: 0.59, zMax: 3.904, source: "SM:66 (USB-C on the chip side, 1.30 past the USB-end edge); SOL:116 for z 3.904" } satisfies Box3,
  debugHeader: {
    body: { xMin: 7.31, xMax: 10.755, yMin: 8.601, yMax: 14.751, zMin: 1.634, zMax: 3.134, source: "SM:67; SOL:467 (2 x 5 header body)" } satisfies Box3,
    pins: { xMin: 6.285, xMax: 11.785, yMin: 8.936, yMax: 14.416, zMin: 1.134, zMax: 6.934, source: "SOL:216-220 and SOL:299-303 (two rows of five pin solids, x 6.285..8.600 and 9.470..11.785, 5.80 tall at 1.27 pitch, to z 6.934, the Seed's tallest point, SOL:1 'whole'); SM:67 (corrected in fix round 1 to carry the pin top as well as the body top 3.134)" } satisfies Box3,
  },
  bottomSide: {
    envelope: { zMin: -1.969, zMax: 0, source: "SM:68 (parts down to 1.97 below the board); SOL:4" },
    largest: { xMin: 4.081, xMax: 10.316, yMin: 11.583, yMax: 16.583, zMin: -1.969, zMax: 0.155, source: "SM:68; SOL:4" } satisfies Box3,
  },
  buttons: { source: "SM:70 as corrected: RESET x 2.62..5.82, BOOT x 12.27..15.47 (beside the pin-1 row, photo 6), y 9.69..13.89, caps to z 3.82 (SOL:6-7)" },
  tallestZ: { value: 6.934, source: "SOL:1, the whole model's z max" },
} as const

/** Contract (and Seed) pin n, 1..40, in the model frame: 1-20 along the pin-1 row from the USB end, 21-40 back. */
export function seedPinModel(n: number): Point3 {
  if (!Number.isInteger(n) || n < 1 || n > 40) throw new Error(`seed pin ${n} is not 1..40; the Seed and the contract have 40 pins`)
  return n <= 20
    ? { x: PIN1_ROW_X, y: FIRST_PIN_Y + (n - 1) * PITCH, z: 0 }
    : { x: PIN40_ROW_X, y: FIRST_PIN_Y + (40 - n) * PITCH, z: 0 }
}

/** The socket the Seed sits in (MC:216): Mill-Max 801-43-020-10-012000, insulator 4.19 tall, 3.71 bore. */
const SOCKET = { height: 4.19, bore: 3.71, source: "MC:216 (Mill-Max 801-43-020-10-012000: insulator 4.19, clip 2.24 down a 3.71 bore)" } as const

export interface SeatingInputs {
  readonly socketHeight: number
  readonly bore: number
  readonly insulator: number
  readonly pinLength: number
}

/**
 * How far the module's PCB bottom face sits below the main board's underside (MC:241's method). The exposed post is
 * the pin length less the insulator; a post longer than the bore bottoms in it and holds the insulator proud by the
 * difference; a post no longer than the bore lets the insulator seat flush on the socket.
 */
export function seatedDepthBelowUnderside(i: SeatingInputs): number {
  const post = i.pinLength - i.insulator
  return i.socketHeight + Math.max(0, post - i.bore) + i.insulator
}

const SEATED_INPUTS: SeatingInputs = { socketHeight: SOCKET.height, bore: SOCKET.bore, insulator: SEED.insulator, pinLength: SEED.pinLength }
const BELOW = seatedDepthBelowUnderside(SEATED_INPUTS)

/** The Seed's z: its PCB bottom (the pin side, toward the board) 8.52 below the underside. Confirmed at bring-up (MODULE-SOCKET-MATE). */
export const SEED_SEATED = {
  socket: SOCKET,
  belowUnderside: BELOW,
  proud: SEED.pinLength - SEED.insulator - SOCKET.bore,
  flushBelowUnderside: SOCKET.height + SEED.insulator,
  zPcbBottom: BOX.z.underside.value - BELOW,
  source: "post 8.04 - 2.54 = 5.50 > 3.71 bore, so it bottoms: 4.19 - 3.71 + 8.04 = 8.52 below the underside (z -10.12), against 6.73 flush; plan 2 Task 3 brief, MC:216, SM:69",
} as const


/**
 * J1's footprint pose, which is where the Seed goes: the pose of `PinSocket_1x20_P2.54mm_Vertical` holding contract
 * pins 1-20, in KiCad's convention (`./pose.ts`). J2's follows from it (`socketPoses`).
 */
export type SocketPose = Pose

const SOCKET_FP = "Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical: pad n at (0, 2.54(n-1)) (lines 185-318), so pad 1 is the origin and the pads run along local +y"
/** The two socket rows' spacing, the Seed's own (SM:65) and the contract's (MC:198, J_MOD_B at x 15.24). */
const ROW_SPACING = 15.24
if (Math.abs(PIN1_ROW_X - PIN40_ROW_X - ROW_SPACING) > 1e-6) {
  throw new Error(`layout/seed.ts: the Seed's row spacing ${PIN1_ROW_X - PIN40_ROW_X} (SM:65) is not the sockets' ${ROW_SPACING} (MC:198); one of them is mistranscribed`)
}

const mm = (v: number): number => Math.round(v * 1e4) / 1e4

/**
 * The direction pin 1 to pin 20 (J1's pads, local +y) and the direction from pin 1 across to pin 40, a quarter turn
 * clockwise as seen from above (CR-SEED-SEED-HANDEDNESS). Refuses a top-side pose: the Seed plugs face-down into the
 * UNDERSIDE (EC-SOCKET-AND-HEADER, MC:62), and a top-side socket would need its own handedness derivation, which
 * nobody has made.
 */
function frame(j1: SocketPose): { readonly pin1: Point; readonly along: Point; readonly across: Point } {
  if (j1.side !== "bottom") {
    throw new Error(
      `layout/seed.ts: J1's pose is on the ${j1.side} side. The Seed plugs face-down into sockets on the main board's ` +
        "underside (MC:62), and CR-SEED-SEED-HANDEDNESS is derived for that face only. A top-side Seed is not defaulted " +
        "to a mirror image: it needs its own derivation in docs/h7-seed-prototype/decisions.md first.",
    )
  }
  const pin1 = placeLocal(j1, { x: 0, y: 0 })
  const next = placeLocal(j1, { x: 0, y: 1 })
  const along = { x: next.x - pin1.x, y: next.y - pin1.y }
  return { pin1, along, across: { x: -along.y, y: along.x } }
}

/**
 * J1 at `j1`, and J2 derived from it: J2's pad 1 is contract pin 21, opposite pin 20 one row-spacing across, and its
 * pads run back toward pin 40 opposite pin 1 - the same footprint turned half a turn, on the same face.
 */
export function socketPoses(j1: SocketPose): { readonly J1: SocketPose; readonly J2: SocketPose; readonly source: string } {
  const f = frame(j1)
  const span = 19 * PITCH
  const rotation: Rotation = j1.rotation === 0 ? 180 : j1.rotation === 90 ? 270 : j1.rotation === 180 ? 0 : 90
  return {
    J1: { x: j1.x, y: j1.y, rotation: j1.rotation, side: j1.side },
    J2: { x: mm(f.pin1.x + span * f.along.x + ROW_SPACING * f.across.x), y: mm(f.pin1.y + span * f.along.y + ROW_SPACING * f.across.y), rotation, side: j1.side },
    source: `${SOCKET_FP}; J1 pad n is contract pin n, J2 pad n is contract pin n + 20 (blocks/seed.ts); J2 is J1 turned half a turn with its pad 1 ${ROW_SPACING} across from J1's pad 20, a quarter turn clockwise from J1's pad direction (CR-SEED-SEED-HANDEDNESS)`,
  }
}

/**
 * The face-down placement for the sockets at `j1`, as a matrix on model coordinates plus a translation, in the box
 * frame: model y (from the USB end) runs along J1 from pin 1 to pin 20, model x (from the pin-40 row toward the pin-1
 * row) runs from J2's row back to J1's, and model z runs down (chips toward the back plate). In the right-handed copy
 * (x, -y, z) of the box frame this is a proper rotation for every quarter-turn pose; the test checks its determinant.
 */
export function seedPlacement(j1: SocketPose): { readonly matrix: readonly (readonly number[])[]; readonly translation: Point3 } {
  const { pin1, along, across } = frame(j1)
  const matrix = [[-across.x, along.x, 0], [-across.y, along.y, 0], [0, 0, -1]] as const
  return {
    matrix,
    translation: {
      x: pin1.x - (matrix[0][0] * PIN1_ROW_X + matrix[0][1] * FIRST_PIN_Y),
      y: pin1.y - (matrix[1][0] * PIN1_ROW_X + matrix[1][1] * FIRST_PIN_Y),
      z: SEED_SEATED.zPcbBottom,
    },
  }
}

/** A point of the Seed's model frame in the box frame, with the sockets at `j1`. */
export function seedToBox(j1: SocketPose, p: Point3): Point3 {
  const { matrix, translation: t } = seedPlacement(j1)
  const row = (i: number): readonly number[] => {
    const r = matrix[i]
    if (r === undefined) throw new Error(`layout/seed.ts: the placement matrix has no row ${i}`)
    return r
  }
  const dot = (r: readonly number[]): number => (r[0] ?? NaN) * p.x + (r[1] ?? NaN) * p.y + (r[2] ?? NaN) * p.z
  return { x: t.x + dot(row(0)), y: t.y + dot(row(1)), z: t.z + dot(row(2)) }
}

/** Where contract pin n (the Seed's own pin n) lands in the box frame, the Seed plugged face-down into sockets at `j1`. */
export function seedPinPosition(j1: SocketPose, contractPin: number): Point {
  const p = seedToBox(j1, seedPinModel(contractPin))
  return { x: p.x, y: p.y }
}

/**
 * The owner's pose for J1. HE PLACES THE SEED BY HAND (plan 2's amendment, 2026-12-02), and plan 2 Task 6b reads his
 * placement back from the board he returns and records it here. Until it does this refuses: a pose stood in for his,
 * layout B's or any other, would put the Seed's volumes and the routing somewhere he has not put the Seed.
 */
export function ownerSocketPose(): SocketPose {
  throw new Error(
    "layout/seed.ts: J1/J2's pose is the owner's and is not recorded yet. He places the Seed's sockets by hand on " +
      "drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pcb (HAND-PLACEMENT.md beside it says how), and plan 2 Task 6b reads his placement " +
      "back from that board and records it in ownerSocketPose(). Nothing stands in for it before Task 6b: not layout " +
      "B's pose, and not any other.",
  )
}
