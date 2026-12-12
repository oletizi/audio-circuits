/**
 * The search for round 3: RV9 and RV10 turned clockwise seen from above (owner: "can you rotate rv9 and rv10 cw to clear
 * the seed headers?"). From G324's 270, a clockwise quarter turn is KiCad 180 (pins 16 rearward); the half turn, 90, is
 * measured as a second reading. Two cases: A, the front row not moved (d 0); B, the front row moved the smallest d that
 * lets the Seed move S_TOL (the overlap depth plus the 1 mm tolerance). RV7 and RV8 take each of their quarter turns
 * (G318). Each combination reports the Seed's room toward the rear (./room.ts) and the figures of ./evaluate.ts at the
 * Seed move S_TOL (or S_CLEAR, or the room, whichever it reaches first).
 */
import { D_KNOB_MAX, S_CLEAR, S_TOL } from "../front-row-moved/measure.ts"
import { QUARTERS, type Quarter } from "../front-row-moved/pot-shapes.ts"
import { evaluate, type Eval } from "./evaluate.ts"
import { TODAY, type Rots } from "./place.ts"
import { seedRoom, smallestD, type Limit } from "./room.ts"

export const CW: readonly Quarter[] = [180, 90]
export interface Row {
  readonly case: "A" | "B"
  readonly rots: Rots
  readonly d: number | undefined
  readonly dPair: string
  readonly room: Limit
  readonly e: Eval | undefined
  /** Passes every rule with the Seed moved S_TOL. */
  readonly pass: boolean
}
const sAt = (room: number): number => (room >= S_TOL ? S_TOL : room >= S_CLEAR ? S_CLEAR : room)
export function row(kase: "A" | "B", rots: Rots): Row {
  if (kase === "A") {
    const room = seedRoom({ rots, d: 0, s: 0 })
    const e = evaluate({ rots, d: 0, s: sAt(room.value) })
    return { case: "A", rots, d: 0, dPair: "", room, e, pass: room.value >= S_TOL && e.pass }
  }
  const sd = smallestD({ rots, d: 0, s: S_TOL }, D_KNOB_MAX)
  if (sd === undefined) return { case: "B", rots, d: undefined, dPair: `no d up to the knob limit ${D_KNOB_MAX.toFixed(3)} (or a socket pad meets a part that does not move)`, room: { value: 0, pair: "" }, e: undefined, pass: false }
  const room = seedRoom({ rots, d: sd.value, s: 0 })
  const e = evaluate({ rots, d: sd.value, s: S_TOL })
  return { case: "B", rots, d: sd.value, dPair: sd.pair, room, e, pass: room.value >= S_TOL && e.pass }
}
export function allRows(): readonly Row[] {
  const out: Row[] = []
  for (const k of ["A", "B"] as const) for (const cw of CW) for (const r7 of QUARTERS) for (const r8 of QUARTERS) {
    out.push(row(k, { ...TODAY, RV7: r7, RV8: r8, RV9: cw, RV10: cw }))
  }
  return out
}
/** Fewest pots turned away from today's rotations, then d 0 before d > 0. */
export const change = (r: Row): number => (["RV7", "RV8"] as const).filter((p) => r.rots[p] !== TODAY[p]).length + (r.d !== undefined && r.d > 0 ? 10 : 0)
