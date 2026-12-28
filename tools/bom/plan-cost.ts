/**
 * The cost of a whole assignment of parts to lines, priced the way the buying rule actually
 * buys them: the chosen parts are summed by part and site across every board (tools/bom/set.ts
 * `sumItems`, which applies shrinkage once to the sum), then `planBuys` applies price breaks,
 * minimum order, the prototype stock buy and its caps. Nothing here re-implements any of that.
 *
 * Each chosen entry is narrowed to its one chosen source and given the id `${entryId}@${site}`,
 * so the same part at two sites is two parts, each bought at its own site.
 */
import type { Purchasing } from "./board-bom.ts"
import { planBuys, type BuyItem, type BuyPlan } from "./bulk.ts"
import type { Candidate, SiteName } from "./candidates.ts"
import { toMicros } from "./quantity.ts"
import { sumItems, type SetPart } from "./set.ts"

export interface SelectionLine {
  /** `<board>|<line key>` or `<board>|extra:<n>`. */
  readonly id: string
  readonly board: string
  /** How a reader names the line: its designators, or an extra's reason. It becomes the bought part's
   * cover label and so its upload file's customer reference. */
  readonly label: string
  readonly need: number
  readonly spares: boolean
  readonly candidates: readonly Candidate[]
}

/** The chosen candidate for each line, keyed by `SelectionLine.id`. */
export type Assignment = ReadonlyMap<string, Candidate>

export interface PlanCost {
  readonly totalMicros: number
  readonly perSite: ReadonlyMap<SiteName, number>
  readonly plan: BuyPlan
  readonly parts: readonly SetPart[]
}

function sameCandidate(a: Candidate, b: Candidate): boolean {
  return a.entry.id === b.entry.id && a.site === b.site && a.sourceIndex === b.sourceIndex
}

function itemFor(line: SelectionLine, assignment: Assignment): BuyItem {
  const chosen = assignment.get(line.id)
  if (chosen === undefined) {
    throw new Error(
      `assignmentCost: line "${line.id}" has no candidate in the assignment. Every line must be assigned ` +
        "one of its candidates; a missing one is not priced as zero.",
    )
  }
  if (!line.candidates.some((candidate) => sameCandidate(candidate, chosen))) {
    throw new Error(
      `assignmentCost: the assignment names ${chosen.entry.id}@${chosen.site} (source ${chosen.sourceIndex}) for ` +
        `line "${line.id}", which is not one of that line's candidates.`,
    )
  }
  const source = chosen.entry.sources[chosen.sourceIndex]
  if (source === undefined) {
    throw new Error(
      `assignmentCost: ${chosen.entry.id} has no source at index ${chosen.sourceIndex}, which line "${line.id}" ` +
        "chose; the candidate does not match its catalog entry.",
    )
  }
  const entry = { ...chosen.entry, id: `${chosen.entry.id}@${chosen.site}`, sources: [source] }
  return { id: line.id, key: line.id, label: line.label, entry, catalogId: chosen.entry.id, need: line.need, spares: line.spares }
}

export function assignmentCost(
  lines: readonly SelectionLine[], assignment: Assignment, purchasing: Purchasing, sets: number,
): PlanCost {
  const boards = new Map<string, BuyItem[]>()
  for (const line of lines) {
    const items = boards.get(line.board) ?? []
    boards.set(line.board, items)
    items.push(itemFor(line, assignment))
  }
  const parts = sumItems([...boards].map(([board, items]) => ({ board, items })), sets, purchasing)
  const plan = planBuys(parts.map((part) => part.item), purchasing)
  const perSite = new Map<SiteName, number>()
  let totalMicros = 0
  for (const part of parts) {
    const source = part.entry.sources[0]
    if (source === undefined) throw new Error(`assignmentCost: ${part.entry.id} lost its source - a bug in plan-cost.ts.`)
    const buy = plan.buy(part.item.id, 0)
    const micros = buy.quantity * toMicros(buy.unitPrice)
    totalMicros += micros
    perSite.set(source.supplier, (perSite.get(source.supplier) ?? 0) + micros)
  }
  return { totalMicros, perSite, plan, parts }
}
