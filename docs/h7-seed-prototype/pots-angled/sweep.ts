/**
 * The joint sweep: RV7, RV9 and RV10 each over the full circle in `step`-degree angles, at front-row move d and Seed
 * move s. Every test is either one pot against what does not move with another swept pot (`unary`, tabulated per pot
 * and angle) or two swept pots against each other (`pair`, tabulated per pair and angle pair), so a combination's
 * worst margin is the least of three unary and three pair entries: the whole 3-way grid is searched from the tables.
 * RV7 and RV9 are 38.8 apart, shaft to shaft, past twice the 16.25 a leg reaches plus a can, so their pair table is
 * empty of anything under 3; it is still computed rather than assumed.
 */
import { least, pair, unary, type Ctx } from "./margins.ts"

export const SWEPT = ["RV7", "RV9", "RV10"] as const
export type Swept = (typeof SWEPT)[number]
export interface Tables {
  readonly angles: readonly number[]
  readonly u: Readonly<Record<Swept, readonly number[]>>
  readonly p: Readonly<Record<"RV7|RV10" | "RV9|RV10" | "RV7|RV9", readonly (readonly number[])[]>>
}
export const anglesFrom = (centre: number, half: number, step: number): number[] => {
  const out: number[] = []
  for (let a = centre - half; a <= centre + half + 1e-9; a += step) out.push(((Math.round(a * 1e6) / 1e6) % 360 + 360) % 360)
  return [...new Set(out)]
}
export const FULL = (step: number): number[] => anglesFrom(180, 180 - step, step).concat([0]).filter((a, i, all) => all.indexOf(a) === i).sort((a, b) => a - b)

export function tables(c: Ctx, angles: Readonly<Record<Swept, readonly number[]>>): Tables & { readonly by: Readonly<Record<Swept, readonly number[]>> } {
  const u = { RV7: angles.RV7.map((a) => least(unary("RV7", a, c)).value), RV9: angles.RV9.map((a) => least(unary("RV9", a, c)).value), RV10: angles.RV10.map((a) => least(unary("RV10", a, c)).value) }
  const tab = (x: Swept, y: Swept) => angles[x].map((ax) => angles[y].map((ay) => least(pair(x, ax, y, ay, c)).value))
  return { angles: angles.RV7, by: angles, u, p: { "RV7|RV10": tab("RV7", "RV10"), "RV9|RV10": tab("RV9", "RV10"), "RV7|RV9": tab("RV7", "RV9") } }
}
export interface Combo { readonly RV7: number; readonly RV9: number; readonly RV10: number; readonly margin: number }
const at = (t: readonly (readonly number[])[], i: number, j: number): number => t[i]?.[j] ?? -Infinity
/** Every combination's angle-dependent worst margin. */
export function combos(t: ReturnType<typeof tables>): Combo[] {
  const out: Combo[] = []
  t.by.RV7.forEach((a7, i7) => t.by.RV10.forEach((a10, i10) => {
    const m710 = Math.min(t.u.RV7[i7] ?? -Infinity, t.u.RV10[i10] ?? -Infinity, at(t.p["RV7|RV10"], i7, i10))
    t.by.RV9.forEach((a9, i9) => {
      const m = Math.min(m710, t.u.RV9[i9] ?? -Infinity, at(t.p["RV9|RV10"], i9, i10), at(t.p["RV7|RV9"], i7, i9))
      out.push({ RV7: a7, RV9: a9, RV10: a10, margin: m })
    })
  }))
  return out
}
