/**
 * Check 1 rows that a collision verdict would misreport, rewritten to say what they are.
 *
 * - A face part's bushing grazing its hole's wall: the row points at the check-2 spacing finding
 *   that explains it, since no board offset centres every part of that kind.
 *
 * The pots' anti-rotation tab against the face, an owner decision until 2026-12-20, is no longer
 * a row: the owner removes the tabs (docs/known-gaps.md G351), the pot model has none, and the
 * part set cites the decision (part-set.ts).
 */
import type { FitMeasurement } from "./fit.ts"
import { ENCLOSURE_BODY, faceParts, type Ctx } from "./fit-checks.ts"

/** Check 1, rewritten where a collision verdict would misreport the row (see the module comment). */
export function refineCheck1(c: Ctx, rows: readonly FitMeasurement[], check2: readonly FitMeasurement[]): FitMeasurement[] {
  const parts = new Map(faceParts(c).map((p) => [p.ref, p]))
  const spacing = check2.filter((r) => r.subject.startsWith("template spacing"))
  return rows.map((r) => {
    const o = r.overlap
    if (o === undefined) return r
    const ref = o.a === ENCLOSURE_BODY ? o.b : o.b === ENCLOSURE_BODY ? o.a : undefined
    const p = ref === undefined ? undefined : parts.get(ref)
    if (p === undefined) return r
    const mine = spacing.filter((s) => new RegExp(`\\b${p.ref}\\b`).test(s.subject))
    if (mine.length === 0) return r
    const sameKind = mine.filter((s) => s.subject.includes("the same part"))
    const cite = (sameKind.length > 0 ? sameKind : mine).map((s) => `"${s.subject}" ${s.measured_mm} mm`)
    return { ...r, note: `${r.note}; ${p.ref}'s bushing meets its hole's wall because no board offset centres every part of its kind: see the check-2 template spacing finding ${cite.join("; ")}, and ${p.ref}'s check-2 row for its offset against its play` }
  })
}
