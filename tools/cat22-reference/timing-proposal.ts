// Sensitivity-based C6 timing figures (afterDrive is C6's timing basis, operator decision
// 2026-12-11). Over one set of perturbations, the figure is the largest relativeSpread among
// the valid afterDrive times (writerValidTime), rounded up to a whole percent. Pure. Simulated.
// The operator approved neither figure: C6's tolerance is a 10% model-agreement figure. These
// are kept as evidence of hardware uncertainty.
import { cause, groupTimingJobs, NOMINAL_ID, spreadEntry, stepKeys } from "./sensitivity.ts"
import type { SpreadEntry, TimingJob } from "./sensitivity.ts"
import type { Threshold } from "./timing.ts"

const THRESHOLDS: readonly Threshold[] = ["t10", "t90"]
export const PROPOSAL_STATUS = "not approved (operator decision 2026-12-11: C6's tolerance is a 10% model-agreement "
  + "figure); kept as evidence of hardware uncertainty"

export interface ProposalSpread {
  readonly at: string // "<variant> <frequency> Hz <sequence>/<step> <threshold>"
  readonly spread: number
  readonly perturbation: string // the one whose time sets the spread
  readonly perturbedValid: number
  readonly perturbedTotal: number
}

export interface TimingProposal {
  readonly id: string
  readonly status: typeof PROPOSAL_STATUS
  readonly measure: "afterDrive"
  readonly perturbations: readonly string[] // nominal excluded
  readonly validNominalTimes: number
  readonly nominalTimes: number
  readonly spreadsComputed: number
  readonly spreadsUndefined: number
  readonly spreads: readonly ProposalSpread[] // the computed ones, each with its perturbedValid count
  readonly exclusionsByReason: Readonly<Record<string, number>> // nominal and the set's perturbed times
  readonly maximum: ProposalSpread | null
  readonly proposedPercent: number | null
  readonly reason: string | null // why there is no figure, when proposedPercent is null
}

function where(s: SpreadEntry): string {
  return `${s.variant} ${s.frequencyHz} Hz ${s.sequence}/${s.step} ${s.threshold}`
}

// `allPerturbationIds` is every perturbation the jobs hold (nominal included); `subset` is the
// perturbations this proposal spans (nominal excluded), each of which must be among them.
export function afterDriveProposal(id: string, jobs: readonly TimingJob[], allPerturbationIds: readonly string[],
  subset: readonly string[]): TimingProposal {
  if (subset.length === 0) throw new Error(`timing proposal ${id}: no perturbations`)
  for (const p of subset) {
    if (p === NOMINAL_ID || !allPerturbationIds.includes(p)) {
      throw new Error(`timing proposal ${id}: ${p} is not a perturbation of the jobs`)
    }
  }
  const entries: SpreadEntry[] = []
  for (const g of groupTimingJobs(jobs, allPerturbationIds)) {
    const perturbed = g.perturbed.filter((j) => subset.includes(j.perturbation))
    for (const key of stepKeys(g)) {
      for (const t of THRESHOLDS) entries.push(spreadEntry(g.nominal, perturbed, key, "afterDrive", t))
    }
  }
  const byReason: Record<string, number> = {}
  for (const e of entries) {
    for (const x of e.excluded) {
      const c = cause(x.reason, e.measure, e.threshold)
      byReason[c] = (byReason[c] ?? 0) + 1
    }
  }
  const spreads: ProposalSpread[] = entries.flatMap((e) => (e.spread === null || e.spreadPerturbation === null ? [] : [{
    at: where(e), spread: e.spread, perturbation: e.spreadPerturbation, perturbedValid: e.perturbedValid, perturbedTotal: e.perturbedTotal,
  }]))
  const maximum = spreads.reduce<ProposalSpread | null>((a, b) => (a === null || b.spread > a.spread ? b : a), null)
  return {
    id, status: PROPOSAL_STATUS, measure: "afterDrive", perturbations: [...subset],
    validNominalTimes: entries.filter((e) => e.nominalSeconds !== null).length, nominalTimes: entries.length,
    spreadsComputed: spreads.length, spreadsUndefined: entries.length - spreads.length, spreads,
    exclusionsByReason: byReason, maximum,
    proposedPercent: maximum === null ? null : Math.ceil(maximum.spread * 100 - 1e-9),
    reason: maximum === null ? "no valid afterDrive spread over this perturbation set" : null,
  }
}
