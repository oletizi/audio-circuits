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
 * HANDEDNESS (CR-SEED-SEED-HANDEDNESS in decisions.md). Take the chip-side view (USB end left, pin 1 bottom-left,
 * pins 1-20 left to right along the lower row, 21-40 right to left along the upper). Turn the Seed over so its
 * chips face the back plate: a rotation, so seen from above the pin pattern is that view's mirror image. Layout B's
 * rear row holds J1 (contract pins 1-20, MC:253). Of the two ways to lay the turned Seed along the rows, only the one
 * with the USB end at the LEFT wall puts pins 1-20 on the rear row; the other puts them on J2's row. So pin 1 is the
 * left end of the rear row, and the USB-C end faces the left wall (J_OUT_L, J_OUT_R, J_EXP). The envelope study's
 * pure rotation (geometry survey §3) put pin 1 at the right end; that is the mirror image (AUDIO-BOARD-MECH-LAYOUT).
 */
import { BOX } from "./box.ts"
import type { Point } from "./pose.ts"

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

/** The socket rows in the box frame (MC:253; SVG:125-127): body x 30.53..81.83; rows y 11.70..14.74 and 26.94..29.98. */
export const SOCKET_ROWS = {
  xCentre: (30.53 + 81.83) / 2,
  rearRowY: (11.7 + 14.74) / 2,
  frontRowY: (26.94 + 29.98) / 2,
  source: "MC:253 (J_MOD_A, rear, contract pins 1-20; J_MOD_B, front, 21-40), SVG:125-127",
} as const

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
 * The face-down placement as a matrix on model coordinates plus a translation, in the box frame: box x = X0 + model
 * y (USB end at the left), box y = Y0 - model x, box z = Z0 - model z (chips down). In the right-handed copy
 * (x, -y, z) of the box frame this is a proper rotation; the test checks its determinant.
 */
const X0 = SOCKET_ROWS.xCentre - (FIRST_PIN_Y + (19 * PITCH) / 2)
const Y0 = SOCKET_ROWS.rearRowY + PIN1_ROW_X
export const SEED_PLACEMENT = {
  matrix: [[0, 1, 0], [-1, 0, 0], [0, 0, -1]] as const,
  translation: { x: X0, y: Y0, z: SEED_SEATED.zPcbBottom },
  usbFaces: "left wall",
} as const

if (Math.abs(Y0 - PIN40_ROW_X - SOCKET_ROWS.frontRowY) > 1e-6) {
  throw new Error(`layout/seed.ts: the Seed's row spacing ${PIN1_ROW_X - PIN40_ROW_X} does not match the socket rows in MC:253; one of SM:65 or MC:253 is mistranscribed`)
}

export function seedToBox(p: Point3): Point3 {
  const [r0, r1, r2] = SEED_PLACEMENT.matrix
  const t = SEED_PLACEMENT.translation
  return {
    x: t.x + r0[0] * p.x + r0[1] * p.y + r0[2] * p.z,
    y: t.y + r1[0] * p.x + r1[1] * p.y + r1[2] * p.z,
    z: t.z + r2[0] * p.x + r2[1] * p.y + r2[2] * p.z,
  }
}

/** Where contract pin n (the Seed's own pin n) lands in the box frame, the Seed plugged face-down. */
export function seedPinPosition(contractPin: number): Point {
  const p = seedToBox(seedPinModel(contractPin))
  return { x: p.x, y: p.y }
}
