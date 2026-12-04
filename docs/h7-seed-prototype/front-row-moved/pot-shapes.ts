/**
 * An RV16AF-41's parts in plan, at a shaft and a rotation, for the leg checks in ./turns.ts. Local frame: r runs from
 * the shaft toward the pins, t across them (pin 1 at t -5, pin 3 at t +5 in the footprint's own order is not needed
 * here: the three legs are symmetric about t 0).
 *
 * - the can: the footprint's F.Fab circle, Ø17 (HEIGHT_CHECK_DATA.potBodies), z 1.6..10.7 above the top face;
 * - each leg's vertical run at the pin: 0.5 thick (catalogue.ts DIMENSIONED.legThickness) about r 16 (the 16 the pins
 *   sit off the shaft, anchors.ts POT_FP), SCALED.legWidth 3.57 wide; z from the board up to the strip;
 * - each leg's strip: from SCALED.legStartRadius 6.59 out to the vertical run, 3.57 wide; 3.29..3.77 behind the
 *   mounting face (frameBackDepth..legBackDepth), z 6.93..7.41;
 * - the frame tab: out to SCALED.frameTabRadius 12.29, SCALED.frameTabHalfWidth 7.5 either side, 2.07..3.29 behind the
 *   mounting face (frameFrontDepth..frameBackDepth), z 7.41..8.63.
 * The SCALED figures are pixel readings of the catalogue drawing (catalogue.ts states how they were read, to about 0.1).
 * Every part spans z within 1.6..10.7 or reaches the board, so any two of two pots' parts overlap in z except a
 * vertical leg against nothing; the checks are therefore plan distances.
 */
import type { Point } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { DIMENSIONED, SCALED } from "../pot-terminals/catalogue.ts"
import { copperOf, type Copper } from "./geom.ts"
import { POT_BODY_R } from "./measure.ts"

export type Quarter = 0 | 90 | 180 | 270
export const QUARTERS: readonly Quarter[] = [0, 90, 180, 270]
const PIN_R = 16
const PIN_PITCH = 5
export const LEG_T = DIMENSIONED.legThickness.value
const LEG_W = SCALED.legWidth.value
const STRIP_FROM = SCALED.legStartRadius.value
const TAB_R = SCALED.frameTabRadius.value
const TAB_HW = SCALED.frameTabHalfWidth.value
/** The strips' underside above the top face: the mounting face 10.7 less legBackDepth 3.77 = 6.93; the tab is higher. */
export const STRIP_Z = DIMENSIONED.legToBoard.value - SCALED.legBackDepth.value

/** A footprint rotation (KiCad, top side, pose.ts placeLocal) turns local (u, v) to (u c + v s, -u s + v c). */
export function turnVec(v: Point, deg: number): Point {
  const a = (deg * Math.PI) / 180
  const c = Math.round(Math.cos(a))
  const s = Math.round(Math.sin(a))
  return { x: v.x * c + v.y * s, y: -v.x * s + v.y * c }
}
/** The pin direction (unit r) at a footprint rotation: at rotation 0 the pins are 16 toward +y from the shaft (anchors.ts rearPot). */
export const pinDir = (rot: number): Point => turnVec({ x: 0, y: 1 }, rot)

export interface PotShape { readonly ref: string; readonly shaft: Point; readonly can: Copper; readonly legs: readonly Copper[]; readonly strips: readonly Copper[]; readonly tab: Copper; readonly pins: readonly Point[] }
const circle = (c: Point, r: number): Copper => {
  const n = 96
  const ro = r / Math.cos(Math.PI / n)
  return copperOf(Array.from({ length: n }, (_, i) => ({ x: c.x + ro * Math.cos((2 * Math.PI * i) / n), y: c.y + ro * Math.sin((2 * Math.PI * i) / n) })))
}
export function potShape(ref: string, shaft: Point, rot: number): PotShape {
  const r = pinDir(rot)
  const t = { x: -r.y, y: r.x }
  const at = (rr: number, tt: number): Point => ({ x: shaft.x + rr * r.x + tt * t.x, y: shaft.y + rr * r.y + tt * t.y })
  const quad = (r0: number, r1: number, t0: number, t1: number): Copper => copperOf([at(r0, t0), at(r1, t0), at(r1, t1), at(r0, t1)])
  const offs = [-PIN_PITCH, 0, PIN_PITCH]
  return {
    ref, shaft, can: circle(shaft, POT_BODY_R),
    legs: offs.map((o) => quad(PIN_R - LEG_T / 2, PIN_R + LEG_T / 2, o - LEG_W / 2, o + LEG_W / 2)),
    strips: offs.map((o) => quad(STRIP_FROM, PIN_R + LEG_T / 2, o - LEG_W / 2, o + LEG_W / 2)),
    tab: quad(0, TAB_R, -TAB_HW, TAB_HW),
    pins: offs.map((o) => at(PIN_R, o)),
  }
}
