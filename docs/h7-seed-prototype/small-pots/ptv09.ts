/**
 * The Bourns PTV09A-6 (horizontal/rear mount, metal threaded M9 x 0.75 bushing; G329 and the controller's ruling for
 * this survey) as figures, each read from the owner-supplied datasheet (Bourns PTV09 Series, REV. 01/25,
 * https://www.mouser.com/datasheet/3/40/1/ptv09.pdf; the copy read here has sha256 411cdb6a...28558). "DS p. n" is its
 * page. "Not on record" marks a figure the datasheet does not print; none is supplied from memory.
 *
 * Plan frame of one pot: r runs from the shaft axis toward the pin row, t across it (pin 1 at t -2.5, pin 3 at t
 * +2.5, the KiCad library's numbering, ./footprint.ts). Nothing here edits the board, anchors.ts or the footprints.
 */
import type { Point } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { copperOf, type Copper } from "../front-row-moved/geom.ts"

export interface Fig { readonly value: number; readonly source: string }
const f = (value: number, source: string): Fig => ({ value, source })

/** The RECOMMENDED PCB LAYOUT (HORIZONTAL/REAR MOUNT), DS p. 1 (repeated on p. 2 under PTV09A-1). */
export const LAYOUT = {
  pinHole: f(1.0, "DS p. 1 layout: 1.0 +0.2/-0.0, 3 PLCS."),
  pinSpan: f(5.0, "DS p. 1 layout: 5.0 pin 1 to pin 3 (pitch 2.5)"),
  rowToLugLine: f(7.0, "DS p. 1 layout: 7.0 from the lug-slot centre line to the pin row; the shaft axis is on the lug line (centre tick)"),
  slotOuterSpan: f(10.6, "DS p. 1 layout: 10.6 over the two slots' outer edges"),
  slotAcross: f(1.8, "DS p. 1 layout: 1.8 +0.2/-0.0, 2 PLCS., the slot's extent along the 10.6 line"),
  slotAlong: f(2.2, "DS p. 1 layout: 2.2 +0.2/-0.0, 2 PLCS., the slot's extent toward the pin row"),
} as const
/** Slot centres +-4.4 from the axis: (10.6 - 1.8) / 2. */
export const LUG_T = (LAYOUT.slotOuterSpan.value - LAYOUT.slotAcross.value) / 2
export const PIN_R = LAYOUT.rowToLugLine.value
export const PIN_PITCH = LAYOUT.pinSpan.value / 2

/** PTV09A-6 product dimensions, DS p. 3. */
export const BODY = {
  width: f(10.0, "DS p. 3 PTV09A-6 front view: 10.0 across"),
  farSide: f(5.5, "DS p. 3 PTV09A-6 front view: 5.5 from the axis to the side away from the pins"),
  pinSide: f(6.5, "DS p. 3 PTV09A-6 front view: 6.5 from the axis to the pin side"),
  rearToBushingRoot: f(8.4, "DS p. 3 PTV09A-6 side view: 8.4 from the rear plane (the L datum) to the body's front face, where the threaded bushing starts; no tolerance printed"),
  thread: f(5.0, "DS p. 3 PTV09A-6 side view: 5.0 of M9 x 0.75 thread from the front face"),
  pinTail: f(3.0, "DS p. 3 PTV09A-6 side view: 3.0 +-0.3, the pins' tails behind the rear plane"),
  boss: f(3.5, "DS p. 3 PTV09A-6 side view: 3.5 +-0.3, a round boss on the axis behind the rear plane, Ø2.0 +-0.15; NO HOLE for it in the recommended layout (DS p. 1)"),
  bossDia: f(2.0, "DS p. 3 PTV09A-6 side view: 2.0 +-0.15"),
  tabsAcross: f(11.4, "DS p. 3 PTV09A-6 bottom view: 11.4 +0/-0.5 over the flared mounting tabs behind the rear plane"),
} as const
/** Mounting hardware, DS p. 3; one washer and one nut supplied with the bushing version (DS p. 1, Hardware). */
export const HARDWARE = {
  nutThick: f(2.0, "DS p. 3 Mounting Hardware: hex nut 2.0 +-0.2 thick"),
  nutThickMax: f(2.2, "DS p. 3: 2.0 + 0.2"),
  nutAcrossFlats: f(11.0, "DS p. 3: 11.0 +-0.5 across the flats"),
  washerThick: f(0.4, "DS p. 3: washer 0.4 THICKNESS (no tolerance printed)"),
  washerOD: f(15.0, "DS p. 3: washer Ø15.0 +-1.0"),
  washerID: f(9.1, "DS p. 3: washer bore Ø9.1 +-0.3"),
} as const

/** Pad copper: tools/pcb/fab-standard.ts sets no component-hole ring; docs/standards/pcbway-fab-rules.md:71-80 gives 0.254. */
export const RING = 0.254
/** Pad diameters rounded up to 0.01 so the ring is at least RING. */
const up = (v: number): number => Math.ceil(v * 100 - 1e-9) / 100
export const PIN_PAD = up(LAYOUT.pinHole.value + 2 * RING)
export const LUG_PAD = { along: up(LAYOUT.slotAlong.value + 2 * RING), across: up(LAYOUT.slotAcross.value + 2 * RING) }

/** pose.ts placeLocal's rotation at any angle (KiCad degrees, positive counter-clockwise seen from above). */
export function turn(v: Point, deg: number): Point {
  const a = (deg * Math.PI) / 180
  return { x: v.x * Math.cos(a) + v.y * Math.sin(a), y: -v.x * Math.sin(a) + v.y * Math.cos(a) }
}
/** A frame at `shaft`, angle 0 putting the pin row toward +y (the rear row's pins facing the front row). */
export function frame(shaft: Point, angle: number): (r: number, t: number) => Point {
  const r = turn({ x: 0, y: 1 }, angle)
  const t = { x: -r.y, y: r.x }
  return (rr, tt) => ({ x: shaft.x + rr * r.x + tt * t.x, y: shaft.y + rr * r.y + tt * t.y })
}
const N = 32
/** A circle as an N-gon circumscribing it (a gap is never overstated). */
const disc = (at: (r: number, t: number) => Point, r0: number, t0: number, rad: number): Copper => {
  const ro = rad / Math.cos(Math.PI / N)
  return copperOf(Array.from({ length: N }, (_, i) => at(r0 + ro * Math.cos((2 * Math.PI * i) / N), t0 + ro * Math.sin((2 * Math.PI * i) / N))))
}
/** A stadium (oval pad) long along r, circumscribed. */
const stadium = (at: (r: number, t: number) => Point, r0: number, t0: number, along: number, across: number): Copper => {
  const rad = across / 2
  const half = (along - across) / 2
  const ro = rad / Math.cos(Math.PI / N)
  const pts: Point[] = []
  for (let i = 0; i <= N / 2; i++) { const a = (Math.PI * i) / (N / 2); pts.push(at(r0 + half + ro * Math.sin(a), t0 + ro * Math.cos(a))) }
  for (let i = 0; i <= N / 2; i++) { const a = Math.PI + (Math.PI * i) / (N / 2); pts.push(at(r0 - half + ro * Math.sin(a), t0 + ro * Math.cos(a))) }
  return copperOf(pts)
}
export interface PotPad { readonly ref: string; readonly pad: string; readonly at: Point; readonly copper: Copper }
export interface PotShape { readonly ref: string; readonly angle: number; readonly shaft: Point; readonly pads: readonly PotPad[]; readonly body: Copper }
/** The PTV09A-6 at a shaft and angle: three pins, two lug slots ("MP"), and the body plan (on the top face). */
export function ptv09(ref: string, shaft: Point, angle: number): PotShape {
  const at = frame(shaft, angle)
  const pins = [-PIN_PITCH, 0, PIN_PITCH].map((t, i): PotPad => ({ ref, pad: String(i + 1), at: at(PIN_R, t), copper: disc(at, PIN_R, t, PIN_PAD / 2) }))
  const lugs = [-LUG_T, LUG_T].map((t, i): PotPad => ({ ref, pad: `MP${i + 1}`, at: at(0, t), copper: stadium(at, 0, t, LUG_PAD.along, LUG_PAD.across) }))
  const w = BODY.width.value / 2
  const body = copperOf([at(-BODY.farSide.value, -w), at(BODY.pinSide.value, -w), at(BODY.pinSide.value, w), at(-BODY.farSide.value, w)])
  return { ref, angle, shaft, pads: [...pins, ...lugs], body }
}
