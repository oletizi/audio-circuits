/**
 * Which catalog parts at which supplier sites qualify for a line. A part qualifies when it
 * has no misfit against the line and a source states lifecycle `active` and stocking
 * `normally-stocked`. `nrnd` (normally stocked) qualifies only when no active part qualifies
 * for the line at any site. A source with no captured status never qualifies: availability
 * is not defaulted.
 */
import type { CatalogEntry } from "./catalog.ts"
import type { Allowance } from "./board-bom.ts"
import { requiredMisfits } from "./requirement-fit.ts"
import type { RequiredLine } from "./types.ts"

/** A `Source.supplier`; no supplier name is hard-coded. */
export type SiteName = string

export interface Candidate {
  readonly entry: CatalogEntry
  readonly site: SiteName
  readonly sourceIndex: number
  readonly nrnd: boolean
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * `struck` holds `${entryId}@${site}` keys removed by the live check; a struck source is
 * gone before the active-versus-nrnd decision, so striking the last active source lets nrnd
 * qualify.
 */
export function candidatesFor(
  line: RequiredLine, catalog: ReadonlyMap<string, CatalogEntry>, allowance: Allowance | undefined,
  struck: ReadonlySet<string>, exists: (repoPath: string) => boolean,
): readonly Candidate[] {
  const active: Candidate[] = []
  const nrnd: Candidate[] = []
  for (const entry of catalog.values()) {
    if (requiredMisfits(line, entry, allowance, exists).length > 0) continue
    entry.sources.forEach((source, sourceIndex) => {
      const status = source.status
      if (status === undefined || status.stocking !== "normally-stocked") return
      if (struck.has(`${entry.id}@${source.supplier}`)) return
      if (status.lifecycle === "active") active.push({ entry, site: source.supplier, sourceIndex, nrnd: false })
      else if (status.lifecycle === "nrnd") nrnd.push({ entry, site: source.supplier, sourceIndex, nrnd: true })
    })
  }
  const chosen = active.length > 0 ? active : nrnd
  return [...chosen].sort((a, b) => compareText(a.entry.id, b.entry.id) || compareText(a.site, b.site))
}
