/**
 * The one-site rule (spec §5): the whole order goes to one supplier site where possible. For each
 * site among the candidates, every line is restricted to that site's candidates; a line with none
 * there keeps its other-site candidates and is listed in `away`. Each restricted plan is searched
 * by `searchAssignment`, and plans are compared by lines away, then total cost, then site name.
 * `splitCost` is the search with no restriction, so the saving a split order would make is visible.
 *
 * A search that throws (an unmeetable coupling, a line with no candidate) propagates, with the
 * site named; no site is skipped silently.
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

function inSite<T>(site: SiteName, run: () => T): T {
  try {
    return run()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`chooseSitePlan: the plan for site "${site}" failed: ${message}`, { cause: error })
  }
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
  let chosen: (Restricted & { readonly result: ReturnType<typeof searchAssignment> }) | undefined
  for (const site of sites) {
    const plan = restrict(lines, site)
    const result = inSite(site, () => searchAssignment(plan.lines, couplings, purchasing, sets))
    const better = chosen === undefined ||
      plan.away.length < chosen.away.length ||
      (plan.away.length === chosen.away.length && result.cost.totalMicros < chosen.result.cost.totalMicros)
    if (better) chosen = { ...plan, result }
  }
  if (chosen === undefined) throw new Error("chooseSitePlan: no plan was chosen - a bug in site-plan.ts.")
  const split = searchAssignment(lines, couplings, purchasing, sets)
  return {
    primary: chosen.site, away: chosen.away, assignment: chosen.result.assignment,
    cost: chosen.result.cost, splitCost: split.cost,
  }
}
