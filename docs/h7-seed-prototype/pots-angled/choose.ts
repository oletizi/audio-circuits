/**
 * The search for round 4, run once and cached in memory for the page and the report.
 *
 * 1. d 0: the Seed at S_TOL is refused before any pot turns (`base`: J2's pads against the SW4-SW6 button pads), so no
 *    angle combination can pass at d 0; recorded, not swept further.
 * 2. d = the smallest that clears the base (./margins.ts base, checked here to be >= 0): the 5-degree sweep of RV7, RV9
 *    and RV10 over the full circle (./sweep.ts), the passing region per pot, and the choice.
 * 3. The choice. The overall worst margin of every passing combination is the base's (the d-defining J2/SW4 pair, which
 *    no angle changes), so the brief's "largest worst-case margin" is read on the angle-dependent margin: the largest,
 *    ties (within TIE) to the least total turn from today. The passing combination nearest today, whatever its margin,
 *    is reported beside it (`NEAREST`).
 * 4. Refined to 1 degree: each chosen angle +-5 at 1-degree steps, the same rule.
 * RV7 IS HELD AT TODAY'S POSE (0), as RV8 is, by the owner's follow-up (why does RV7 need rotating?): the choice is made
 * among the combinations with RV7 at 0, and RV7 would be swept only if none of those passed (`RV7_FORCED` says which).
 * The full three-pot sweep is still run, for the passing regions and the largest-margin combination reported beside it.
 */
import { S_TOL } from "../front-row-moved/measure.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { todayAngle } from "./geometry.ts"
import { base, context, least, type M } from "./margins.ts"
import { FULL, SWEPT, anglesFrom, combos, tables, type Combo, type Swept } from "./sweep.ts"

/** The front-row move the base needs: round 3's 0.442 (J2 pad 1 / SW4 pad 2), checked against the base here. */
export const D = 0.442
export const STEP = 5
const circ = (a: number, b: number): number => { const x = Math.abs(((a - b) % 360 + 540) % 360 - 180); return x }
export const delta = (ref: Swept, a: number): number => { const x = ((a - todayAngle(ref)) % 360 + 540) % 360 - 180; return Math.round(x * 1e6) / 1e6 }
const turnSum = (c: Combo): number => SWEPT.reduce((s, r) => s + circ(c[r], todayAngle(r)), 0)
/** The brief's rule: the largest angle-dependent worst margin; margins within TIE of it count as equal (several reach the
 * same cap, a constraint no swept angle changes), and among those the least total turn from today. */
export const TIE = 1e-3
const pick = (cs: readonly Combo[]): Combo | undefined => {
  const ok = cs.filter((c) => c.margin >= 0)
  const mx = Math.max(...ok.map((c) => c.margin))
  return ok.filter((c) => c.margin >= mx - TIE).sort((a, b) => turnSum(a) - turnSum(b) || b.margin - a.margin)[0]
}
/** The passing combination nearest today's poses whatever its margin, reported beside the choice. */
const nearest = (cs: readonly Combo[]): Combo | undefined => [...cs].filter((c) => c.margin >= 0).sort((a, b) => turnSum(a) - turnSum(b) || b.margin - a.margin)[0]

export const BASE0: M = least(base(context(0, S_TOL, SWEPT)))
const ctx = context(D, S_TOL, SWEPT)
export const BASE: M = least(base(ctx))
if (BASE.value < 0) throw new Error(`pots-angled choose.ts: at d ${D} the base still fails (${BASE.what} ${BASE.value}); D is not the smallest d`)
const A5 = FULL(STEP)
const T5 = tables(ctx, { RV7: A5, RV9: A5, RV10: A5 })
export const ALL5: readonly Combo[] = combos(T5)
export const PASS5: readonly Combo[] = ALL5.filter((c) => c.margin >= 0)
/** Each pot's angles that appear in some passing combination, as ranges of consecutive 5-degree steps. */
function regionOf(r: Swept): string {
  const set = [...new Set(PASS5.map((c) => c[r]))].sort((a, b) => a - b)
  const runs: [number, number][] = []
  for (const a of set) { const last = runs[runs.length - 1]; if (last !== undefined && a - last[1] === STEP) last[1] = a; else runs.push([a, a]) }
  const first = runs[0]
  const lastRun = runs[runs.length - 1]
  if (runs.length > 1 && first !== undefined && lastRun !== undefined && first[0] === 0 && lastRun[1] === 360 - STEP) { first[0] = lastRun[0] - 360; runs.pop() }
  return runs.map(([a, b]) => (a === b ? `${a}` : `${a}..${b}`)).join(", ")
}
export const REGION: Readonly<Record<Swept, string>> = { RV7: regionOf("RV7"), RV9: regionOf("RV9"), RV10: regionOf("RV10") }
export const MAXMARGIN5: Combo = need([...PASS5].sort((a, b) => b.margin - a.margin || turnSum(a) - turnSum(b))[0], "a passing combination")
const TODAY7 = todayAngle("RV7")
/** The passing combinations with RV7 at today's pose. */
export const PASS_HELD: readonly Combo[] = PASS5.filter((c) => c.RV7 === TODAY7)
/** Empty when RV7 at today's pose has a passing RV9/RV10 pair, which is when RV7 is not swept for the choice. */
export const RV7_FORCED: string = PASS_HELD.length > 0 ? "" : "no RV9/RV10 pair passes with RV7 at 0; RV7 swept"
const regionHeld = (r: "RV9" | "RV10"): readonly number[] => [...new Set(PASS_HELD.map((c) => c[r]))].sort((a, b) => a - b)
/** With RV7 at today's pose: each of RV9's and RV10's angles (KiCad, 5-degree grid) found in some passing combination. */
export const REGION_HELD: Readonly<Record<"RV9" | "RV10", readonly number[]>> = { RV9: regionHeld("RV9"), RV10: regionHeld("RV10") }
export const MAXMARGIN_HELD: Combo | undefined = [...PASS_HELD].sort((a, b) => b.margin - a.margin || turnSum(a) - turnSum(b))[0]
const C5 = need(pick(PASS_HELD.length > 0 ? PASS_HELD : ALL5), "a passing combination at 5 degrees")
const by1: Record<Swept, number[]> = { RV7: PASS_HELD.length > 0 ? [TODAY7] : anglesFrom(C5.RV7, 5, 1), RV9: anglesFrom(C5.RV9, 5, 1), RV10: anglesFrom(C5.RV10, 5, 1) }
export const CHOSEN5 = C5
export const CHOSEN: Combo = need(pick(combos(tables(ctx, by1))), "a passing combination at 1 degree")
export const turnSumOf = turnSum
export const NEAREST: Combo = need(nearest(combos(tables(ctx, { RV7: [TODAY7], RV9: anglesFrom(need(nearest(PASS_HELD.length > 0 ? PASS_HELD : ALL5), "a passing combination").RV9, 5, 1), RV10: anglesFrom(need(nearest(PASS_HELD.length > 0 ? PASS_HELD : ALL5), "a passing combination").RV10, 5, 1) }))), "the nearest passing combination at 1 degree")
