/**
 * Round 2's figures for the page: the 16 combinations of RV7's and RV8's quarter turns (./turns.ts), each with what
 * blocks it, and today's rotations (RV7 0, RV8 180, anchors.ts) at the smallest d for the Seed's 3.8341 move.
 */
import { need } from "../pot-legs-at-seed/parts-data.ts"
import type { Copper } from "./geom.ts"
import { QUARTERS, type Quarter } from "./pot-shapes.ts"
import { evaluate, shapesAt, type Fig, type Result, type Turns } from "./turns.ts"

export const TODAY: Turns = { RV7: 0, RV8: 180 }
export const R1: Result = evaluate(TODAY)
export const ALL: readonly Result[] = QUARTERS.flatMap((r7: Quarter) => QUARTERS.map((r8: Quarter) => evaluate({ RV7: r7, RV8: r8 })))

/** A pot's leg (1..3 across the pins, 2 the middle) at today's rotations with the front row moved d. */
export function slabOf(ref: string, leg: number, d: number): Copper {
  const s = need(shapesAt(TODAY, d).find((p) => p.ref === ref), `${ref}'s shape`)
  return need(s.legs[leg - 1], `${ref} leg ${leg}`)
}

/** The failing figures of one result, one per kind (legs 1..3 and the mirrored pair counted once). */
export function blockers(r: Result): readonly Fig[] {
  const seen = new Set<string>()
  return r.figs.filter((f) => f.value < -1e-9).filter((f) => {
    const k = f.what.replace(/(leg|strip) \d/g, "$1").replace(/RV\d+ (leg|strip|frame tab) to RV\d+ frame tab/, "tab").replace(/RV\d+ frame tab to RV\d+ (leg|strip)/, "tab")
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

/** One line per combination: the figures that refuse it (a negative figure is how far past its limit). */
export function round2Lines(): readonly string[] {
  return ALL.map((r) => {
    const b = blockers(r)
    const head = `RV7 ${r.turns.RV7}, RV8 ${r.turns.RV8}, d ${r.d === undefined ? "none" : r.d.toFixed(3)}:`
    return `${head} ${r.pass ? "passes" : b.slice(0, 3).map((f) => `${f.what} ${f.value.toFixed(3)}`).join("; ")}`
  })
}
