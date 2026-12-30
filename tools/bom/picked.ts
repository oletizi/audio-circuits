/**
 * The order bom.json's recorded picks make (spec Settled 1): each pick - a line's, or an extra's - is
 * its line's one candidate, and the whole is priced by `assignmentCost` (tools/bom/plan-cost.ts), the
 * same procedure select searched with. So `make bom` re-derives exactly the buys select chose, and the
 * BOM.md totals and the upload files are both read off one plan.
 *
 * A pick whose catalog entry is missing, or has no source at its site, has nothing to price and is
 * left out here; tools/bom/report.ts reports it, and the upload gate withholds the files meanwhile.
 * Whether a priced pick still fits and qualifies is also the report's to say, not this file's.
 */
import type { BoardBom, Pick, Purchasing } from "./board-bom.ts"
import { sourceKey, type Candidate } from "./candidates.ts"
import type { CatalogEntry } from "./catalog.ts"
import { assignmentCost, type Assignment, type PlanCost, type SelectionLine } from "./plan-cost.ts"
import { extraSelectionId, lineSelectionId } from "./selection.ts"
import type { SetPart } from "./set.ts"
import type { SitePlan } from "./site-plan.ts"
import type { BomLine } from "./types.ts"

/** One board's picks, with what they are read against. */
export interface PickedBoard {
  readonly board: string
  readonly lines: readonly BomLine[]
  readonly bom: BoardBom
  readonly catalog: ReadonlyMap<string, CatalogEntry>
}

export interface PickedOrder {
  readonly lines: readonly SelectionLine[]
  readonly assignment: Assignment
  readonly cost: PlanCost
}

/** The candidate a recorded pick stands for, or undefined when its entry or site source is missing. */
export function pickCandidate(pick: { readonly part: string; readonly site: string }, catalog: ReadonlyMap<string, CatalogEntry>): Candidate | undefined {
  const entry = catalog.get(pick.part)
  if (entry === undefined) return undefined
  const sourceIndex = entry.sources.findIndex((source) => source.supplier === pick.site)
  const source = entry.sources[sourceIndex]
  if (source === undefined) return undefined
  return { entry, site: pick.site, sourceIndex, nrnd: source.status?.lifecycle === "nrnd" }
}

export function pickedOrder(boards: readonly PickedBoard[], purchasing: Purchasing, sets: number): PickedOrder {
  const lines: SelectionLine[] = []
  const assignment = new Map<string, Candidate>()
  const add = (line: Omit<SelectionLine, "candidates">, candidate: Candidate | undefined): void => {
    if (candidate === undefined) return
    lines.push({ ...line, candidates: [candidate] })
    assignment.set(line.id, candidate)
  }
  for (const { board, lines: required, bom, catalog } of boards) {
    for (const line of required) {
      const pick = bom.lines[line.key]
      if (pick === undefined || bom.excluded.some((exclusion) => exclusion.line === line.key)) continue
      const id = lineSelectionId(board, line.key)
      add({ id, board, label: line.designators.join(", "), need: line.quantity, spares: true }, pickCandidate(pick, catalog))
    }
    bom.extras.forEach((extra, index) => {
      const id = extraSelectionId(board, index)
      add({ id, board, label: extra.why, need: extra.quantity, spares: extra.spares }, pickCandidate(extra, catalog))
    })
  }
  return { lines, assignment, cost: assignmentCost(lines, assignment, purchasing, sets) }
}

/** The bought part a pick is priced as, or undefined when the pick was not priced (see the module comment). */
export function pickedPart(order: PickedOrder, pick: Pick | { readonly part: string; readonly site: string }): SetPart | undefined {
  const id = sourceKey(pick.part, pick.site)
  return order.cost.parts.find((part) => part.entry.id === id)
}

/**
 * The lines an offline search, with nothing struck, would pick differently, when its order costs less
 * than the recorded one: what `make bom` reports as "cheaper qualifying parts now in the catalog". It
 * never changes a pick (spec Settled 1). Zero when the recorded order is as cheap or cheaper.
 */
export function cheaperLines(recorded: PickedOrder, offline: SitePlan): number {
  if (offline.cost.totalMicros >= recorded.cost.totalMicros) return 0
  let differing = 0
  for (const [id, candidate] of offline.assignment) {
    const was = recorded.assignment.get(id)
    if (was === undefined || was.entry.id !== candidate.entry.id || was.site !== candidate.site) differing += 1
  }
  return differing
}
