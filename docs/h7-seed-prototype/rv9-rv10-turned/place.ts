/**
 * Every pot's rotation as a variable, for the owner's question "can you rotate rv9 and rv10 cw to clear the seed
 * headers?" A configuration gives each of RV5..RV10 a KiCad rotation, the front row (POS4-POS6) a move d toward the
 * rear wall, and the Seed (J1, J2) a move s toward the rear wall. Pads are turned about their pot's shaft (pose.ts
 * placeLocal's convention, ../front-row-moved/pot-shapes.ts turnVec) and then moved. Nothing here edits anchors.ts or
 * the board; the board's pads (pcbnew, ../front-row-moved/board-copper.py) are the starting point.
 */
import type { Point } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import type { Copper } from "../front-row-moved/geom.ts"
import { FRONT, MAIN_PADS, MOVED_REFS, REAR, axisOf, type Pad } from "../front-row-moved/measure.ts"
import { potShape, turnVec, type PotShape, type Quarter } from "../front-row-moved/pot-shapes.ts"

export const POT_REFS = ["RV5", "RV6", "RV7", "RV8", "RV9", "RV10"] as const
export type PotRef = (typeof POT_REFS)[number]
export type Rots = Readonly<Record<PotRef, Quarter>>
export interface Config { readonly rots: Rots; readonly d: number; readonly s: number }

export const POTS = [...REAR, ...FRONT].filter((a) => a.ref.startsWith("RV"))
const quarter = (v: number): Quarter => {
  const q = ([0, 90, 180, 270] as const).find((r) => r === v)
  if (q === undefined) throw new Error(`rv9-rv10-turned place.ts: rotation ${v} is not a quarter turn`)
  return q
}
const anchorOf = (ref: string) => need(POTS.find((a) => a.ref === ref), `${ref}'s anchor`)
/** Today's rotations: anchors.ts (RV5, RV6, RV9, RV10 turned under G324). */
export const TODAY: Rots = {
  RV5: quarter(anchorOf("RV5").rotation), RV6: quarter(anchorOf("RV6").rotation), RV7: quarter(anchorOf("RV7").rotation),
  RV8: quarter(anchorOf("RV8").rotation), RV9: quarter(anchorOf("RV9").rotation), RV10: quarter(anchorOf("RV10").rotation),
}
const isPotRef = (r: string): r is PotRef => POT_REFS.some((p) => p === r)
export const SOCK: ReadonlySet<string> = new Set(["J1", "J2"])
export const isFront = (ref: string): boolean => MOVED_REFS.has(ref)
export const turned = (ref: string, rots: Rots): boolean => isPotRef(ref) && rots[ref] !== TODAY[ref]

const box = (poly: readonly Point[]): Copper["box"] => ({
  xMin: Math.min(...poly.map((p) => p.x)), xMax: Math.max(...poly.map((p) => p.x)), yMin: Math.min(...poly.map((p) => p.y)), yMax: Math.max(...poly.map((p) => p.y)),
})
/** One pad at a configuration. */
export function place(p: Pad, c: Config): Pad {
  let f = (q: Point): Point => q
  if (isPotRef(p.ref) && turned(p.ref, c.rots)) {
    const delta = c.rots[p.ref] - TODAY[p.ref]
    const o = axisOf(anchorOf(p.ref))
    f = (q) => { const v = turnVec({ x: q.x - o.x, y: q.y - o.y }, delta); return { x: o.x + v.x, y: o.y + v.y } }
  }
  const dy = isFront(p.ref) ? -c.d : SOCK.has(p.ref) ? -c.s : 0
  const g = (q: Point): Point => { const r = f(q); return { x: r.x, y: r.y + dy } }
  const poly = p.copper.poly.map(g)
  return { ...p, at: g(p.at), copper: { poly, box: box(poly) } }
}
export const padsAt = (c: Config): readonly Pad[] => MAIN_PADS.map((p) => place(p, c))
export const shapesAt = (c: Config): readonly PotShape[] =>
  POTS.map((a) => { const o = axisOf(a); return potShape(a.ref, { x: o.x, y: o.y - (isFront(a.ref) ? c.d : 0) }, isPotRef(a.ref) ? c.rots[a.ref] : a.rotation) })
