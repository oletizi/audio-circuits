/**
 * The one-site rule (spec §5): the whole order goes to one supplier site where possible. For each
 * site among the candidates, every line is restricted to that site's candidates; a line with none
 * there keeps its other-site candidates and is listed in `away`. Each restricted plan is searched
 * by `searchAssignment`, and plans are compared by lines away, then total cost, then site name.
 * `splitCost` is the search with no restriction, so the saving a split order would make is visible.
 *
 * A site whose restricted search throws (a coupling its candidates cannot meet, say) is recorded
 * with its reason and passed over: the plan is chosen among the sites whose search succeeded. Only
 * when every site's search fails does this refuse, naming each site and its reason, so no site is
 * skipped silently. A split search that fails propagates, saying it was the split search.
 */
import type { Purchasing } from "./board-bom.ts"
import type { SiteName } from "./candidates.ts"
import type { CouplingCheck } from "./coupling.ts"
import type { Assignment, PlanCost, SelectionLine } from "./plan-cost.ts"
import { searchAssignment } from "./search.ts"

export interface AwayLine {
  readonly lineId: string
  readonly why: string
}

export interface SitePlan {
  readonly primary: SiteName
  readonly away: readonly AwayLine[]
  readonly assignment: Assignment
  readonly cost: PlanCost
  readonly splitCost: PlanCost
  /** Sites whose restricted search failed, with why; the plan was chosen among the others. */
  readonly failedSites: readonly { readonly site: SiteName; readonly reason: string }[]
}

interface Restricted {
  readonly site: SiteName
  readonly lines: readonly SelectionLine[]
  readonly away: readonly AwayLine[]
}

function restrict(lines: readonly SelectionLine[], site: SiteName): Restricted {
  const away: AwayLine[] = []
  const restricted = lines.map((line) => {
    const here = line.candidates.filter((candidate) => candidate.site === site)
    if (here.length > 0) return { ...line, candidates: here }
    away.push({ lineId: line.id, why: `no qualifying part at ${site}` })
    return line
  })
  return { site, lines: restricted, away }
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

interface SiteFailure {
  readonly site: SiteName
  readonly error: unknown
}

type Searched = Restricted & { readonly result: ReturnType<typeof searchAssignment> }

function refuseEverySite(failures: readonly SiteFailure[]): never {
  const errors = failures.map((failure) => failure.error)
  throw new Error(
    [
      "chooseSitePlan: no site's plan succeeded, so there is no order to choose:",
      ...failures.map((failure) => `  - the plan for site "${failure.site}" failed: ${errorText(failure.error)}`),
    ].join("\n"),
    { cause: errors.length === 1 ? errors[0] : new AggregateError(errors, "every site's plan failed") },
  )
}

export function chooseSitePlan(
  lines: readonly SelectionLine[], couplings: readonly CouplingCheck[], purchasing: Purchasing, sets: number,
): SitePlan {
  for (const line of lines) {
    if (line.candidates.length === 0) {
      throw new Error(
        `chooseSitePlan: line "${line.id}" has no candidate - no catalog part fits it and qualifies at any ` +
          "site. Add a qualifying part to the catalog; a line is never left out of the order or priced as zero.",
      )
    }
  }
  const sites = [...new Set(lines.flatMap((line) => line.candidates.map((candidate) => candidate.site)))].sort()
  if (sites.length === 0) {
    throw new Error(
      "chooseSitePlan: no line has a candidate at any site. Add a qualifying part to the catalog; " +
        "an empty order is not planned.",
    )
  }
  let chosen: Searched | undefined
  const failures: SiteFailure[] = []
  for (const site of sites) {
    const plan = restrict(lines, site)
    let result: ReturnType<typeof searchAssignment>
    try {
      result = searchAssignment(plan.lines, couplings, purchasing, sets)
    } catch (error) {
      failures.push({ site, error })
      continue
    }
    const better = chosen === undefined ||
      plan.away.length < chosen.away.length ||
      (plan.away.length === chosen.away.length && result.cost.totalMicros < chosen.result.cost.totalMicros)
    if (better) chosen = { ...plan, result }
  }
  if (chosen === undefined) return refuseEverySite(failures)
  let split: ReturnType<typeof searchAssignment>
  try {
    split = searchAssignment(lines, couplings, purchasing, sets)
  } catch (error) {
    throw new Error(`chooseSitePlan: the split search (every line free to go to either site) failed: ${errorText(error)}`, { cause: error })
  }
  return {
    primary: chosen.site, away: chosen.away, assignment: chosen.result.assignment,
    cost: chosen.result.cost, splitCost: split.cost,
    failedSites: failures.map((failure) => ({ site: failure.site, reason: errorText(failure.error) })),
  }
}
