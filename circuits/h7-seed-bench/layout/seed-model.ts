/**
 * The Daisy Seed Rev7 as checked data, in its own model frame: the figures the bench board's Seed placement, seating
 * and volumes are built from (h7 Seed bench board plan, Task 7).
 *
 * TRANSCRIBED WITH CITATIONS, NOT IMPORTED (the plan's Global Constraints). Every figure is the box version's reading
 * of Electrosmith's Rev7 STEP model:
 * - SM = docs/h7-seed-prototype/seed-measurements.md, the measurements table (lines 62-70) and the pin-1 note
 *   (lines 89-91);
 * - SOL = docs/h7-seed-prototype/tools/seed-rev7-solids.txt, every solid's tight box in the model frame, which those
 *   rows were read from (line 1 the whole model, lines 2-3 the header strips, line 4 the largest bottom-side part,
 *   line 116 the USB-C receptacle, lines 216-220 and 299-303 the debug header's pins, line 467 its body).
 * The same figures are the box version's `layout/seed.ts` `SEED` at the fork point 62f46517; each was re-read here from
 * SM and SOL by line, not copied from that object.
 *
 * MODEL FRAME (SM:58-60): x across the board 0..18.00, y along it from the USB end 0..51.15, z up from the board's
 * bottom face, chips on +z. Where a photo and the model differ, the model binds (SM:72-74, the box version's
 * controller ruling).
 *
 * WHICH ROW IS PIN 1 (SM:89-91): with the chip side up and the USB end on the left, "1" is printed at the bottom-left
 * pin and "40" at the top-left. Seen from +z with +y pointing right, a right-handed frame has +x pointing down the
 * page, so the lower row is the row at the larger x: pin 1 is at (16.649, 1.429). SOL agrees: the square-pad strip
 * `1X20_NO_SILK_SQR` (SOL:3) is at x 15.379..17.919, the plain strip (SOL:2) at x 0.139..2.679.
 */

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

export const PITCH = 2.54
export const FIRST_PIN_Y = 1.429
export const PIN1_ROW_X = 16.649
export const PIN40_ROW_X = 1.409

export const SEED = {
  frame: "model frame (SM:58-60): x across 0..18.00, y along from the USB end 0..51.15, z up from the board's bottom face, chips on +z",
  revision: "Rev7, 'Seed 1.2' (SM:32)",
  board: { width: 18.0, length: 51.15, thickness: 1.115, source: "SM:64 (18.00 x 51.15 x 1.115 thick); SOL:1 (x 0..18.0, y 0..51.15)" },
  pins: {
    pitch: PITCH, rowSpacing: PIN1_ROW_X - PIN40_ROW_X, firstPinY: FIRST_PIN_Y, pin1RowX: PIN1_ROW_X, pin40RowX: PIN40_ROW_X,
    source: "SM:65 (first pin centre 1.429 from the USB-end edge; rows at x 1.409 and 16.649, 15.24 apart); pin 1's row by SM:89-91 and SOL:2-3",
  },
  insulator: 2.54,
  pinLength: 8.04,
  insulatorSource: "SM:69 (insulator z -2.541..0; pins 8.04 below the board's bottom face); SOL:2-3 (header strips z -8.041..3.300)",
  usbC: { xMin: 4.675, xMax: 13.325, yMin: -1.301, yMax: 4.593, zMin: 0.59, zMax: 3.904, source: "SM:66 (USB-C on the chip side, x 4.675..13.325, y -1.301..4.593, 1.30 past the USB-end edge, z 0.59..3.90); SOL:116 (z 0.590..3.904)" } satisfies Box3,
  debugHeader: {
    body: { xMin: 7.31, xMax: 10.755, yMin: 8.601, yMax: 14.751, zMin: 1.634, zMax: 3.134, source: "SM:67 (body x 7.31..10.76, y 8.60..14.75, top at z 3.134); SOL:467 (x 7.310..10.755, y 8.601..14.751, z 1.634..3.134)" } satisfies Box3,
    pins: { xMin: 6.285, xMax: 11.785, yMin: 8.936, yMax: 14.416, zMin: 1.134, zMax: 6.934, source: "SM:67 (pins x 6.285..11.785 to z 6.934); SOL:216-220 and SOL:299-303 (two rows of five pin solids, x 6.285..8.600 and 9.470..11.785, y 8.936..14.416, z 1.134..6.934)" } satisfies Box3,
  },
  bottomSide: {
    depth: 1.97,
    source: "SM:68 (parts down to 1.97 below the board; the largest 6.23 x 5.00 at x 4.08..10.32, y 11.58..16.58); SOL:4 reads z -1.969, and SM's 1.97 is the deeper of the two",
  },
  tallestZ: { value: 6.934, source: "SOL:1, the whole model's z max (the debug header's pin tops, SM:67)" },
} as const

/** The Seed's own pin n, 1..40, in the model frame: 1-20 along the pin-1 row from the USB end, 21-40 back along the other. */
export function seedPinModel(n: number): Point3 {
  if (!Number.isInteger(n) || n < 1 || n > 40) throw new Error(`circuits/h7-seed-bench/layout/seed-model.ts: Seed pin ${n} is not 1..40; the Seed and the contract have 40 pins`)
  return n <= 20
    ? { x: PIN1_ROW_X, y: FIRST_PIN_Y + (n - 1) * PITCH, z: 0 }
    : { x: PIN40_ROW_X, y: FIRST_PIN_Y + (40 - n) * PITCH, z: 0 }
}
