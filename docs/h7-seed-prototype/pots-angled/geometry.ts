/**
 * Pots at any angle about their own shaft (G318, docs/known-gaps.md: a pot's rotation about its shaft is free for
 * layout), for the owner's question "have you tried rotating them 45 degrees or less?". An angle is a KiCad footprint
 * rotation in degrees: positive is counter-clockwise seen from above (KiCad +90 is G324's "ccw 90"), so a turn from
 * today's pose of -15 is 15 clockwise. The whole footprint turns about the shaft: pads (the board's pcbnew outlines,
 * ../front-row-moved/board-copper.py), legs, strips, frame tab and can (../front-row-moved/pot-shapes.ts's figures,
 * taken here with exact trigonometry rather than quarter turns). The front row moves d toward the rear wall and the
 * Seed s, as in rounds 1-3. Nothing here edits anchors.ts or the board.
 */
import type { Point } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { DIMENSIONED, SCALED } from "../pot-terminals/catalogue.ts"
import { copperOf, type Copper } from "../front-row-moved/geom.ts"
import { FRONT, MAIN_PADS, MOVED_REFS, POT_BODY_R, REAR, axisOf, type Pad } from "../front-row-moved/measure.ts"

export const POTS = [...REAR, ...FRONT].filter((a) => a.ref.startsWith("RV"))
export const anchorOf = (ref: string) => need(POTS.find((a) => a.ref === ref), `${ref}'s anchor`)
export const todayAngle = (ref: string): number => anchorOf(ref).rotation
export const isFront = (ref: string): boolean => MOVED_REFS.has(ref)
export const SOCK: ReadonlySet<string> = new Set(["J1", "J2"])
export const shaftOf = (ref: string, d: number): Point => {
  const o = axisOf(anchorOf(ref))
  return { x: o.x, y: o.y - (isFront(ref) ? d : 0) }
}

/** pose.ts placeLocal's rotation, at any angle: local (u, v) to (u c + v s, -u s + v c). */
export function turn(v: Point, deg: number): Point {
  const a = (deg * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  return { x: v.x * c + v.y * s, y: -v.x * s + v.y * c }
}
const boxOf = (poly: readonly Point[]): Copper["box"] => ({
  xMin: Math.min(...poly.map((p) => p.x)), xMax: Math.max(...poly.map((p) => p.x)), yMin: Math.min(...poly.map((p) => p.y)), yMax: Math.max(...poly.map((p) => p.y)),
})
/** A pad of the board moved d (front row) or s (sockets), and, if it is a pot's, turned to `angle` about its shaft. */
export function placePad(p: Pad, d: number, s: number, angle: number | undefined): Pad {
  const dy = isFront(p.ref) ? -d : SOCK.has(p.ref) ? -s : 0
  let f = (q: Point): Point => ({ x: q.x, y: q.y + dy })
  if (angle !== undefined) {
    const o = axisOf(anchorOf(p.ref))
    const delta = angle - todayAngle(p.ref)
    f = (q) => { const v = turn({ x: q.x - o.x, y: q.y - o.y }, delta); return { x: o.x + v.x, y: o.y + v.y + dy } }
  }
  const poly = p.copper.poly.map(f)
  return { ...p, at: f(p.at), copper: { poly, box: boxOf(poly) } }
}
export const padsOf = (ref: string): readonly Pad[] => MAIN_PADS.filter((p) => p.ref === ref)

const PIN_R = 16
const PIN_PITCH = 5
const LEG_T = DIMENSIONED.legThickness.value
const LEG_W = SCALED.legWidth.value
const STRIP_FROM = SCALED.legStartRadius.value
const TAB_R = SCALED.frameTabRadius.value
const TAB_HW = SCALED.frameTabHalfWidth.value
export interface Shape { readonly ref: string; readonly angle: number; readonly shaft: Point; readonly can: Copper; readonly parts: readonly (readonly [string, Copper])[]; readonly legs: readonly Copper[] }
const CIRCLE_N = 96
/** A pot at `angle` (KiCad degrees) with its shaft at `shaft`; at angle 0 its pins are 16 toward +y (anchors.ts rearPot). */
export function shape(ref: string, shaft: Point, angle: number): Shape {
  const r = turn({ x: 0, y: 1 }, angle)
  const t = { x: -r.y, y: r.x }
  const at = (rr: number, tt: number): Point => ({ x: shaft.x + rr * r.x + tt * t.x, y: shaft.y + rr * r.y + tt * t.y })
  const quad = (r0: number, r1: number, t0: number, t1: number): Copper => copperOf([at(r0, t0), at(r1, t0), at(r1, t1), at(r0, t1)])
  const offs = [-PIN_PITCH, 0, PIN_PITCH]
  const ro = POT_BODY_R / Math.cos(Math.PI / CIRCLE_N)
  const can = copperOf(Array.from({ length: CIRCLE_N }, (_, i) => ({ x: shaft.x + ro * Math.cos((2 * Math.PI * i) / CIRCLE_N), y: shaft.y + ro * Math.sin((2 * Math.PI * i) / CIRCLE_N) })))
  const legs = offs.map((o) => quad(PIN_R - LEG_T / 2, PIN_R + LEG_T / 2, o - LEG_W / 2, o + LEG_W / 2))
  const strips = offs.map((o) => quad(STRIP_FROM, PIN_R + LEG_T / 2, o - LEG_W / 2, o + LEG_W / 2))
  return {
    ref, angle, shaft, can, legs,
    parts: [...legs.map((c, i): [string, Copper] => [`leg ${i + 1}`, c]), ...strips.map((c, i): [string, Copper] => [`strip ${i + 1}`, c]), ["frame tab", quad(0, TAB_R, -TAB_HW, TAB_HW)]],
  }
}
/** Seen from above: a turn of `delta` KiCad degrees, in words. */
export const sense = (delta: number): string => (Math.abs(delta) < 1e-9 ? "as today" : `${Math.abs(delta)} degrees ${delta > 0 ? "counter-clockwise" : "clockwise"}`)
