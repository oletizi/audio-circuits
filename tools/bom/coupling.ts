/**
 * The requirements of a pair (spec §2c): a regulator is stable only with an output capacitor
 * inside the capacitance and ESR window its datasheet states. Qualifying each member alone
 * proves nothing about the pair, so the pair is checked against the selected combination
 * whenever either member changes - including a swap of the capacitor alone.
 *
 * The regulator's catalog entry states the window as parameters `cout-min-farads`,
 * `cout-esr-min-ohms` and `cout-esr-max-ohms`; the capacitor's entry states `specs.farads`
 * and `specs.esrOhms`. A value the check needs and the entry does not state fails the
 * coupling, naming what is missing: an unstated window or ESR is not assumed to pass.
 */
import type { Candidate } from "./candidates.ts"
import type { Coupling } from "./requirements.ts"
import type { Assignment } from "./plan-cost.ts"

/** One declared coupling, bound to the selection lines its two positions became. */
export interface CouplingCheck {
  readonly board: string
  readonly coupling: Coupling
  /** `SelectionLine.id` of the regulator's line. */
  readonly regulatorLine: string
  /** `SelectionLine.id` of the capacitor's line. */
  readonly capacitorLine: string
}

export interface CouplingFailure {
  readonly coupling: Coupling
  readonly board: string
  readonly reason: string
}

const WINDOW_PARAMETERS = ["cout-min-farads", "cout-esr-min-ohms", "cout-esr-max-ohms"] as const

function describe(lineId: string, chosen: Candidate): string {
  return `line "${lineId}" (${chosen.entry.id}@${chosen.site})`
}

/**
 * Every reason the pair fails, empty when it passes. Exported for the search's starting step,
 * which compares every pair of the two lines' candidates.
 */
export function pairReasons(check: CouplingCheck, regulator: Candidate, capacitor: Candidate): readonly string[] {
  const reg = `regulator ${describe(check.regulatorLine, regulator)}`
  const cap = `capacitor ${describe(check.capacitorLine, capacitor)}`
  const reasons: string[] = []
  const window = new Map<string, number>()
  for (const name of WINDOW_PARAMETERS) {
    const value = regulator.entry.parameters[name]
    if (typeof value !== "number") {
      reasons.push(
        `${reg} states no numeric parameter "${name}" (found ${value === undefined ? "nothing" : `"${value}"`}), ` +
          `so ${cap} cannot be checked against its output-capacitor window. Add it, with evidence, to the ` +
          `regulator's catalog entry; an unstated window is not assumed to pass.`,
      )
    } else {
      window.set(name, value)
    }
  }
  const farads = capacitor.entry.specs.farads
  const esr = capacitor.entry.specs.esrOhms
  if (farads === undefined) {
    reasons.push(`${cap} states no specs.farads, so it cannot be checked against ${reg}. Add it, with evidence.`)
  }
  if (esr === undefined) {
    reasons.push(
      `${cap} states no specs.esrOhms, so it cannot be checked against ${reg}'s ESR window. Add it, with ` +
        "evidence; an unstated ESR is not assumed to pass.",
    )
  }
  const minFarads = window.get("cout-min-farads")
  if (farads !== undefined && minFarads !== undefined && farads < minFarads) {
    reasons.push(`${cap} is ${farads} F, below ${reg}'s cout-min-farads ${minFarads} F.`)
  }
  const minEsr = window.get("cout-esr-min-ohms")
  if (esr !== undefined && minEsr !== undefined && esr < minEsr) {
    reasons.push(`${cap} has ESR ${esr} ohm, below ${reg}'s cout-esr-min-ohms ${minEsr} ohm.`)
  }
  const maxEsr = window.get("cout-esr-max-ohms")
  if (esr !== undefined && maxEsr !== undefined && esr > maxEsr) {
    reasons.push(`${cap} has ESR ${esr} ohm, above ${reg}'s cout-esr-max-ohms ${maxEsr} ohm.`)
  }
  return reasons
}

function assigned(assignment: Assignment, lineId: string, check: CouplingCheck): Candidate {
  const chosen = assignment.get(lineId)
  if (chosen === undefined) {
    throw new Error(
      `checkCouplings: the ${check.coupling.regulator}/${check.coupling.capacitor} coupling on board ` +
        `"${check.board}" names line "${lineId}", which the assignment does not assign. A coupling is checked ` +
        "against a complete assignment; an unassigned member is not skipped.",
    )
  }
  return chosen
}

export function checkCouplings(couplings: readonly CouplingCheck[], assignment: Assignment): readonly CouplingFailure[] {
  const failures: CouplingFailure[] = []
  for (const check of couplings) {
    const regulator = assigned(assignment, check.regulatorLine, check)
    const capacitor = assigned(assignment, check.capacitorLine, check)
    for (const reason of pairReasons(check, regulator, capacitor)) {
      failures.push({ coupling: check.coupling, board: check.board, reason })
    }
  }
  return failures
}
