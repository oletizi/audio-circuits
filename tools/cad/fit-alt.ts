/**
 * The jack clearances re-measured in the two other ways of building the pots that the report puts
 * to the owner, so that each option says what it does to them:
 *
 * - "tab": the pot's anti-rotation tab kept and no tab hole drilled, so the pot sits its
 *   tab_protrusion lower (fit-owner.ts, option 3);
 * - "pins": the pot's pins straight into their pads (finding F1), so the pot moves by
 *   `pinsShift` in the board's plane.
 *
 * Each is the build state with only that change, measured by the same geometric pass. Only the
 * jack-to-face-part distances are taken; nothing else of the fit is re-run in those states, and
 * every sentence written from them says so.
 */
import path from "node:path"
import type { Assembly } from "./assemble.ts"
import { measureGeometry, type FitMeasurement } from "./fit.ts"
import { datumOf, faceParts, r3, type Ctx } from "./fit-checks.ts"
import { buildMoves, jackClearanceLimit, jackPairs, pinsShift } from "./fit-reach.ts"
import { stack } from "./tolerance.ts"

export type Variant = "tab" | "pins"

/** Part -> variant -> its nearest jack and the distance. */
export type AltClearances = Map<string, Partial<Record<Variant, { jack: string; mm: number }>>>

function nearest(distances: readonly { a: string; b: string; mm: number }[], part: string): { jack: string; mm: number } | undefined {
  const d = distances.filter((x) => x.b === part).sort((x, y) => x.mm - y.mm)[0]
  return d === undefined ? undefined : { jack: d.a, mm: d.mm }
}

export function altClearances(c: Ctx, a: Assembly, bodies: readonly string[]): AltClearances {
  const pairs = jackPairs(c)
  const parts = faceParts(c)
  const out: AltClearances = new Map()
  const variants: [Variant, (moves: Record<string, [number, number, number]>) => string[]][] = [
    ["tab", (m) => parts.flatMap((p) => {
      const proud = datumOf(p.model, "tab_protrusion")
      const mv = m[p.ref]
      if (typeof proud !== "number" || mv === undefined) return []
      mv[2] -= proud
      return [p.ref]
    })],
    ["pins", (m) => parts.flatMap((p) => {
      const s = pinsShift(c, p)
      const mv = m[p.ref]
      if (s === null || mv === undefined) return []
      mv[0] += s.v[0]
      mv[1] += s.v[1]
      mv[2] += s.v[2]
      return [p.ref]
    })],
  ]
  for (const [name, change] of variants) {
    const moves = buildMoves(c, bodies)
    const moved = change(moves)
    if (moved.length === 0) continue
    const g = measureGeometry(a.step, { distances: pairs, moves }, path.join(path.dirname(a.step), `fit-${name}`))
    for (const ref of moved) {
      const n = nearest(g.distances, ref)
      if (n !== undefined) out.set(ref, { ...out.get(ref), [name]: n })
    }
  }
  return out
}

function verdict(c: Ctx, model: string, mm: number): string {
  const L = jackClearanceLimit(c, model)
  const s = stack(L.stack)
  const need = r3((L.value_mm ?? 0) + s.mm)
  // a least distance of zero says the solids meet; it cannot say by how much they overlap
  return `${r3(mm)} mm${mm <= 0 ? " (the solids touch or overlap; a distance cannot tell which)" : ""}, against the ${need} its check-1 row needs (${mm > need ? "it would pass" : "it would FAIL"}; measured with only this change, not judged as a row)`
}

/**
 * Write the alternative clearances into the rows the owner reads them from: the tab decision's
 * "keep the tab" option, the F1 row's other position, and the jack clearance row itself.
 */
export function annotateAlternatives(c: Ctx, rows: readonly FitMeasurement[], alt: AltClearances): FitMeasurement[] {
  const models = new Map(faceParts(c).map((p) => [p.ref, p.model]))
  return rows.map((r) => {
    const ref = r.subject.split(" ")[0] ?? ""
    const a = alt.get(ref)
    const model = models.get(ref)
    if (a !== undefined && model !== undefined && r.ownerDecision !== undefined && a.tab !== undefined) {
      const t = a.tab
      const options = r.ownerDecision.options.map((o) => (o.choice.startsWith("keep the tab") ? { ...o, consequence: `${o.consequence}; its nearest jack (${t.jack}) is then ${verdict(c, model, t.mm)}` } : o))
      return { ...r, ownerDecision: { ...r.ownerDecision, options } }
    }
    if (a !== undefined && model !== undefined && r.altPosition !== undefined && a.pins !== undefined) {
      const p = a.pins
      return { ...r, altPosition: { ...r.altPosition, reading: `${r.altPosition.reading}; there its nearest jack (${p.jack}) is ${verdict(c, model, p.mm)}` } }
    }
    const m = /^(\S+) to the nearest face part \((\S+)\)/.exec(r.subject)
    if (r.check === 1 && m !== null && m[2] !== undefined) {
      const part = m[2]
      const pa = alt.get(part)
      const pm = models.get(part)
      if (pa === undefined || pm === undefined) return r
      const said = [
        ...(pa.tab === undefined ? [] : [`with ${part}'s tab kept and no tab hole (${part} lower by its tab), ${part}'s nearest jack (${pa.tab.jack}) is ${verdict(c, pm, pa.tab.mm)}`]),
        ...(pa.pins === undefined ? [] : [`with ${part}'s pins straight in their pads (finding F1), its nearest jack (${pa.pins.jack}) is ${verdict(c, pm, pa.pins.mm)}`]),
      ]
      return said.length === 0 ? r : { ...r, note: `${r.note}; the other ways to build ${part}: ${said.join("; ")}` }
    }
    return r
  })
}
