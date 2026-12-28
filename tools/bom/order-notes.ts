/**
 * The two lines `make bom` and `make check` print about the recorded order, beside the report:
 *
 * - `last live check: <date> (<sites>)`, or `no live check yet` - when select last confirmed stock
 *   and status (spec Settled 3).
 * - `cheaper qualifying parts now in the catalog: <n> lines (run make select)` - when the same
 *   search select runs, offline and with nothing struck, finds an order cheaper than the recorded
 *   picks (spec Settled 1). It changes no file. When the comparison cannot run (an incomplete list,
 *   a line with no candidate, a search that refuses), it says so: a skipped check never looks like
 *   a passing one.
 */
import type { LiveCheck, Purchasing } from "./board-bom.ts"
import type { CatalogEntry } from "./catalog.ts"
import { cheaperLines, type PickedOrder } from "./picked.ts"
import { buildSelection, type BoardSelectionInput } from "./selection.ts"
import { chooseSitePlan } from "./site-plan.ts"

export function liveCheckNote(liveCheck: LiveCheck | undefined): string {
  return liveCheck === undefined ? "no live check yet" : `last live check: ${liveCheck.date} (${liveCheck.sites.join(", ")})`
}

export interface CheaperInput {
  readonly inputs: readonly BoardSelectionInput[]
  readonly catalog: ReadonlyMap<string, CatalogEntry>
  readonly exists: (repoPath: string) => boolean
  readonly purchasing: Purchasing
  readonly sets: number
  readonly recorded: PickedOrder
  /** Whether the recorded list is complete; an incomplete one is not compared. */
  readonly complete: boolean
}

export function cheaperNote(input: CheaperInput): readonly string[] {
  if (!input.complete) return ["cheaper-part comparison not run: the list is incomplete (see above)."]
  const selection = buildSelection(input.inputs, input.catalog, new Set(), input.exists)
  if (selection.empty.length > 0) {
    return [
      `cheaper-part comparison not run: ${selection.empty.length} line(s) have no qualifying candidate now ` +
        `(${selection.empty.map((line) => line.lineId).join(", ")}); run make select to see why.`,
    ]
  }
  try {
    const plan = chooseSitePlan(selection.lines, selection.couplings, input.purchasing, input.sets)
    const lines = cheaperLines(input.recorded, plan)
    return lines === 0 ? [] : [`cheaper qualifying parts now in the catalog: ${lines} lines (run make select)`]
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return [`cheaper-part comparison not run: the search refused: ${message}`]
  }
}
