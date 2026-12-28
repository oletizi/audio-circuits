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
import { buildSelection, type BoardSelectionInput, type Selection } from "./selection.ts"
import { chooseSitePlan, type SitePlan } from "./site-plan.ts"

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

/** The offline search select runs, with nothing struck: its plan and the selection it searched, or why it did not run. */
export type OfflineSitePlan =
  | { readonly ok: true; readonly plan: SitePlan; readonly selection: Selection }
  | { readonly ok: false; readonly reason: string }

export function offlineSitePlan(input: CheaperInput): OfflineSitePlan {
  if (!input.complete) return { ok: false, reason: "the list is incomplete (see above)" }
  const selection = buildSelection(input.inputs, input.catalog, new Set(), input.exists)
  if (selection.empty.length > 0) {
    return {
      ok: false,
      reason: `${selection.empty.length} line(s) have no qualifying candidate now ` +
        `(${selection.empty.map((line) => line.lineId).join(", ")}); run make select to see why`,
    }
  }
  try {
    return { ok: true, selection, plan: chooseSitePlan(selection.lines, selection.couplings, input.purchasing, input.sets) }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { ok: false, reason: `the search refused: ${message}` }
  }
}

export function cheaperNote(input: CheaperInput, offline: OfflineSitePlan = offlineSitePlan(input)): readonly string[] {
  if (!offline.ok) return [`cheaper-part comparison not run: ${offline.reason}.`]
  const lines = cheaperLines(input.recorded, offline.plan)
  return lines === 0 ? [] : [`cheaper qualifying parts now in the catalog: ${lines} lines (run make select)`]
}
