/**
 * The two lines `make bom` and `make check` print about the recorded order, beside the report:
 *
 * - `last live check: <date> (<sites>)`, or `no live check yet` - when select last confirmed stock
 *   and status (spec Settled 3), and which sources that check struck.
 * - `cheaper qualifying parts now in the catalog: <n> lines (run make select)` - when the same
 *   search select runs, offline, finds an order cheaper than the recorded picks (spec Settled 1). It
 *   changes no file. The sources the last live check struck are left out of that search until the
 *   next select (final review I3): offering one again would send the reader to a select that strikes
 *   it again. A live check recorded before select wrote its strikes cannot say which to leave out, so
 *   the comparison is not run and says why. When the comparison cannot run (that, an incomplete
 *   list, a line with no candidate, a search that refuses), it says so: a skipped check never looks
 *   like a passing one.
 */
import type { LiveCheck, Purchasing } from "./board-bom.ts"
import { sourceKey } from "./candidates.ts"
import type { CatalogEntry } from "./catalog.ts"
import { cheaperLines, type PickedOrder } from "./picked.ts"
import { buildSelection, type BoardSelectionInput, type Selection } from "./selection.ts"
import { chooseSitePlan, type SitePlan } from "./site-plan.ts"

export function liveCheckNote(liveCheck: LiveCheck | undefined): string {
  if (liveCheck === undefined) return "no live check yet"
  const last = `last live check: ${liveCheck.date} (${liveCheck.sites.join(", ")})`
  const { struck } = liveCheck
  if (struck === undefined) return `${last}; which sources it struck is not recorded (run make select to record them)`
  if (struck.length === 0) return `${last}; it struck nothing`
  const named = struck.map((record) => `${record.entry} at ${record.site}`).join(", ")
  return `${last}; it struck ${struck.length} source(s), left out of the cheaper-part comparison until the next select: ${named}`
}

/** What the offline search leaves out: the sources the last live check struck - or why it cannot say. */
function excludedSources(liveCheck: LiveCheck | undefined): { readonly ok: true; readonly keys: ReadonlySet<string> } | { readonly ok: false; readonly reason: string } {
  if (liveCheck === undefined) return { ok: true, keys: new Set() }
  if (liveCheck.struck === undefined) {
    return {
      ok: false,
      reason: `the ${liveCheck.date} live check did not record which sources it struck, so they cannot be left out ` +
        "and the comparison could offer one again; run make select to record them",
    }
  }
  return { ok: true, keys: new Set(liveCheck.struck.map((record) => sourceKey(record.entry, record.site))) }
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
  /** The live check the recorded picks passed: its struck sources are left out of the search. */
  readonly liveCheck: LiveCheck | undefined
}

/** The offline search select runs, leaving out what the last live check struck: its plan and the selection it searched, or why it did not run. */
export type OfflineSitePlan =
  | { readonly ok: true; readonly plan: SitePlan; readonly selection: Selection }
  | { readonly ok: false; readonly reason: string }

export function offlineSitePlan(input: CheaperInput): OfflineSitePlan {
  if (!input.complete) return { ok: false, reason: "the list is incomplete (see above)" }
  const excluded = excludedSources(input.liveCheck)
  if (!excluded.ok) return { ok: false, reason: excluded.reason }
  const selection = buildSelection(input.inputs, input.catalog, excluded.keys, input.exists)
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
