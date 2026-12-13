/**
 * The 64 rows of ./search.ts grouped for the page and the report: per case (A: d 0; B: smallest d for the S_TOL Seed
 * move) and per RV9/RV10 rotation, the Seed's room and its limiting pair, then what each RV7 rotation (RV8 at today's
 * 180) and each RV8 rotation (RV7 at today's 0) is refused by.
 */
import { S_CLEAR, S_TOL } from "../front-row-moved/measure.ts"
import { QUARTERS } from "../front-row-moved/pot-shapes.ts"
import { blockers } from "./evaluate.ts"
import { TODAY } from "./place.ts"
import { CW, allRows, type Row } from "./search.ts"

export const ROWS: readonly Row[] = allRows()
const f3 = (v: number): string => v.toFixed(3)
const find = (k: "A" | "B", cw: number, r7: number, r8: number): Row | undefined =>
  ROWS.find((r) => r.case === k && r.rots.RV9 === cw && r.rots.RV7 === r7 && r.rots.RV8 === r8)
const refusal = (r: Row | undefined, pot: string): string => {
  if (r === undefined || r.e === undefined) return r?.dPair ?? "not measured"
  const b = blockers(r.e).filter((f) => f.what.includes(`${pot} `))
  return b.length === 0 ? "nothing of its own" : b.slice(0, 2).map((f) => `${f.what} ${f3(f.value)}`).join("; ")
}
export function summaryLines(): readonly string[] {
  const out: string[] = []
  for (const k of ["A", "B"] as const) for (const cw of CW) {
    const base = find(k, cw, TODAY.RV7, TODAY.RV8)
    if (base === undefined) throw new Error("summary.ts: the row with today's RV7 and RV8 is missing")
    const reach = `${base.room.value >= S_TOL ? "reaches" : "does not reach"} ${f3(S_TOL)}, ${base.room.value >= S_CLEAR ? "reaches" : "does not reach"} ${f3(S_CLEAR)}`
    const dText = k === "A" ? "d 0" : base.d === undefined ? base.dPair : `d ${f3(base.d)} (set by ${base.dPair})`
    const own = base.e === undefined ? [] : blockers(base.e).filter((f) => !f.what.includes("RV7 ") && !f.what.includes("RV8 "))
    out.push(`Case ${k}, RV9/RV10 at ${cw}: ${dText}; Seed room ${f3(base.room.value)} (limit ${base.room.pair}), ${reach}.${own.length > 0 ? ` Refused whatever RV7/RV8 do: ${own.slice(0, 3).map((f) => `${f.what} ${f3(f.value)}`).join("; ")}.` : ""}`)
    out.push(`    RV7 (RV8 at 180): ${QUARTERS.map((q) => `${q}: ${refusal(find(k, cw, q, TODAY.RV8), "RV7")}`).join(" | ")}`)
    out.push(`    RV8 (RV7 at 0): ${QUARTERS.map((q) => `${q}: ${refusal(find(k, cw, TODAY.RV7, q), "RV8")}`).join(" | ")}`)
  }
  return out
}
export const PASSING: readonly Row[] = ROWS.filter((r) => r.pass)
