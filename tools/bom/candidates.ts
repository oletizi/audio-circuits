/**
 * Which catalog parts at which supplier sites qualify for a line. A part qualifies when it
 * has no misfit against the line and a source states lifecycle `active` and stocking
 * `normally-stocked`. `nrnd` (normally stocked) qualifies only when no active part qualifies
 * for the line at any site. A source with no captured status never qualifies: availability
 * is not defaulted.
 *
 * `qualifyingSources` is that status rule alone, over entries that already fit; an extra's
 * candidates (tools/bom/extra-candidates.ts) use it too, so a line and an extra qualify alike.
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

/** The key the live check strikes a source by: `${entryId}@${site}`. */
export function sourceKey(entryId: string, site: SiteName): string {
  return `${entryId}@${site}`
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * The qualifying sources of `fitting` (entries already known to fit), sorted by entry id then
 * site. `struck` holds `sourceKey` keys removed by the live check; a struck source is gone
 * before the active-versus-nrnd decision, so striking the last active source lets nrnd qualify.
 */
export function qualifyingSources(fitting: Iterable<CatalogEntry>, struck: ReadonlySet<string>): readonly Candidate[] {
  const active: Candidate[] = []
  const nrnd: Candidate[] = []
  for (const entry of fitting) {
    entry.sources.forEach((source, sourceIndex) => {
      const status = source.status
      if (status === undefined || status.stocking !== "normally-stocked") return
      if (struck.has(sourceKey(entry.id, source.supplier))) return
      if (status.lifecycle === "active") active.push({ entry, site: source.supplier, sourceIndex, nrnd: false })
      else if (status.lifecycle === "nrnd") nrnd.push({ entry, site: source.supplier, sourceIndex, nrnd: true })
    })
  }
  const chosen = active.length > 0 ? active : nrnd
  return [...chosen].sort((a, b) => compareText(a.entry.id, b.entry.id) || compareText(a.site, b.site) || a.sourceIndex - b.sourceIndex)
}

export function candidatesFor(
  line: RequiredLine, catalog: ReadonlyMap<string, CatalogEntry>, allowance: Allowance | undefined,
  struck: ReadonlySet<string>, exists: (repoPath: string) => boolean,
): readonly Candidate[] {
  const fitting = [...catalog.values()].filter((entry) => requiredMisfits(line, entry, allowance, exists).length === 0)
  return qualifyingSources(fitting, struck)
}

/** Why a source does not qualify, in the site's own terms, for a refusal; undefined when it does. */
export function sourceStatusProblem(entry: CatalogEntry, site: SiteName): string | undefined {
  const sources = entry.sources.filter((source) => source.supplier === site)
  if (sources.length === 0) return `${entry.id} has no ${site} source in the catalog`
  const status = sources[0]?.status
  if (status === undefined) return `${entry.id} at ${site} has no captured status, so it does not qualify`
  if (status.stocking !== "normally-stocked" || (status.lifecycle !== "active" && status.lifecycle !== "nrnd")) {
    return `${entry.id} at ${site} is ${status.lifecycle}/${status.stocking} (seen ${status.seen}: "${status.text}")`
  }
  return undefined
}

/**
 * Why `entry` at `site` is not among `candidates` although it fits: its own status there
 * (`sourceStatusProblem`), or - the one other way out of the status rule - it is nrnd while active
 * candidates qualify. Any other case means the caller asked about a source the rule would admit,
 * which is a defect in the caller, and refuses rather than inventing a reason.
 */
export function disqualification(entry: CatalogEntry, site: SiteName, candidates: readonly Candidate[]): string {
  const problem = sourceStatusProblem(entry, site)
  if (problem !== undefined) return problem
  const lifecycle = entry.sources.find((source) => source.supplier === site)?.status?.lifecycle
  const active = candidates.filter((candidate) => !candidate.nrnd)
  if (lifecycle === "nrnd" && active.length > 0) {
    const fits = active.map((candidate) => sourceKey(candidate.entry.id, candidate.site)).join(", ")
    return `${entry.id} at ${site} is nrnd, which qualifies only while no active part fits; active parts fit (${fits})`
  }
  throw new Error(
    `disqualification: ${entry.id} at ${site} states a qualifying status and is not nrnd beside an active part, yet ` +
      "is not among the candidates. The caller passed a source the status rule admits - a defect in the caller.",
  )
}
