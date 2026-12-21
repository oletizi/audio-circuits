/**
 * The jack clearances re-measured in the other way of building the pots that the report puts to
 * the owner (finding F1): the pots' pins straight into their pads, so each pot moves by
 * `pinsShift` in the board's plane. That is the build state with only that change, measured by
 * the same geometric pass. Only the jack-to-face-part distances are taken; nothing else of the
 * fit is re-run in that state, and every sentence written from it says so.
 *
 * (The tab-kept alternative measured here until 2026-12-20 is gone: the owner removes the tabs,
 * docs/known-gaps.md G351.)
 */
import path from "node:path"
import type { Assembly } from "./assemble.ts"
import { measureGeometry, type FitMeasurement } from "./fit.ts"
import { faceParts, r3, type Ctx } from "./fit-checks.ts"
import { buildMoves, jackClearanceLimit, jackPairs, pinsShift } from "./fit-reach.ts"
import { stack } from "./tolerance.ts"

/** Part -> its nearest jack and the distance, with its pins straight in their pads. */
export type AltClearances = Map<string, { jack: string; mm: number }>

export function altClearances(c: Ctx, a: Assembly, bodies: readonly string[]): AltClearances {
  const moves = buildMoves(c, bodies)
  const moved = faceParts(c).flatMap((p) => {
    const s = pinsShift(c, p)
    const mv = moves[p.ref]
    if (s === null || mv === undefined) return []
    mv[0] += s.v[0]
    mv[1] += s.v[1]
    mv[2] += s.v[2]
    return [p.ref]
  })
  const out: AltClearances = new Map()
  if (moved.length === 0) return out
  const g = measureGeometry(a.step, { distances: jackPairs(c), moves }, path.join(path.dirname(a.step), "fit-pins"))
  for (const ref of moved) {
    const d = g.distances.filter((x) => x.b === ref).sort((x, y) => x.mm - y.mm)[0]
    if (d !== undefined) out.set(ref, { jack: d.a, mm: d.mm })
  }
  return out
}

function verdict(c: Ctx, model: string, mm: number): string {
  const L = jackClearanceLimit(c, model)
  const s = stack(L.stack)
  const need = r3((L.value_mm ?? 0) + s.mm)
  const gaps = s.missing.length + (L.stackMissing?.length ?? 0)
  // a least distance of zero says the solids meet; it cannot say by how much they overlap
  return `${r3(mm)} mm${mm <= 0 ? " (the solids touch or overlap; a distance cannot tell which)" : ""}, against the ${need} its check-1 row needs${gaps > 0 ? ` with ${gaps} contributor(s) MISSING` : ""} (${mm > need ? "it would pass on the known contributors" : "it would FAIL"}; measured with only this change, not judged as a row)`
}

/** Write the pins-straight-in clearances into the F1 row's other position and the jack clearance row itself. */
export function annotateAlternatives(c: Ctx, rows: readonly FitMeasurement[], alt: AltClearances): FitMeasurement[] {
  const models = new Map(faceParts(c).map((p) => [p.ref, p.model]))
  return rows.map((r) => {
    const ref = r.subject.split(" ")[0]
    const a = ref === undefined ? undefined : alt.get(ref)
    const model = ref === undefined ? undefined : models.get(ref)
    if (a !== undefined && model !== undefined && r.altPosition !== undefined) {
      return { ...r, altPosition: { ...r.altPosition, reading: `${r.altPosition.reading}; there its nearest jack (${a.jack}) is ${verdict(c, model, a.mm)}` } }
    }
    const m = /^(\S+) to the nearest face part \((\S+)\)/.exec(r.subject)
    if (r.check !== 1 || m === null || m[2] === undefined) return r
    const part = m[2]
    const pa = alt.get(part)
    const pm = models.get(part)
    if (pa === undefined || pm === undefined) return r
    return { ...r, note: `${r.note}; with ${part}'s pins straight in their pads instead (finding F1), its nearest jack (${pa.jack}) is ${verdict(c, pm, pa.mm)}` }
  })
}
