/**
 * The disclosed local search over part assignments (spec §5). It is NOT a guaranteed
 * optimum, and what it does guarantee is the sentence BOM.md states: "No single line change
 * and no consolidation lowers this order's cost. This is not a claim that it is the cheapest
 * possible order among the catalog's candidates."
 *
 * 1. Start: each line takes its cheapest candidate at its own need (the line priced alone by
 *    `assignmentCost`). Then each coupling whose pair fails is given the cheapest passing pair
 *    of its two lines' candidates (the two lines priced together, alone); none passing is
 *    refused, with every pair's reason.
 * 2. Moves: change one line's candidate; or consolidate - for one (entry id, site), every line
 *    with that entry at that site among its candidates takes it. A move whose assignment fails
 *    `checkCouplings` is not taken.
 * 3. Repeat the move that lowers `totalMicros` most, until none lowers it.
 * 4. Ties go to more `stock: true` parts in the result, then to the lexically smallest list of
 *    chosen ids (per line in the order given: entry id, then site, then source index).
 *
 * Every cost is `assignmentCost`, the one cost procedure; nothing here prices anything itself.
 */
import type { Purchasing } from "./board-bom.ts"
import type { Candidate } from "./candidates.ts"
import { checkCouplings, pairReasons, type CouplingCheck } from "./coupling.ts"
import { assignmentCost, type Assignment, type PlanCost, type SelectionLine } from "./plan-cost.ts"

export interface SearchOptions {
  /** False runs single-line moves only. It exists for the test that shows consolidation is
   * needed to reach a shared price break; every caller of the tool omits it. */
  readonly consolidate: boolean
}

export interface SearchResult {
  readonly assignment: Assignment
  readonly cost: PlanCost
}

interface Scored {
  readonly assignment: Assignment
  readonly cost: PlanCost
  readonly stockParts: number
  readonly ids: readonly (readonly [string, string, number])[]
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function sameCandidate(a: Candidate, b: Candidate): boolean {
  return a.entry.id === b.entry.id && a.site === b.site && a.sourceIndex === b.sourceIndex
}

function score(lines: readonly SelectionLine[], assignment: Assignment, purchasing: Purchasing, sets: number): Scored {
  const cost = assignmentCost(lines, assignment, purchasing, sets)
  const ids = lines.map((line) => {
    const chosen = assignment.get(line.id)
    if (chosen === undefined) throw new Error(`searchAssignment: line "${line.id}" lost its candidate - a bug in search.ts.`)
    return [chosen.entry.id, chosen.site, chosen.sourceIndex] as const
  })
  return { assignment, cost, stockParts: cost.parts.filter((part) => part.entry.stock).length, ids }
}

function compareIds(a: Scored["ids"], b: Scored["ids"]): number {
  for (let index = 0; index < Math.min(a.length, b.length); index += 1) {
    const x = a[index]
    const y = b[index]
    if (x === undefined || y === undefined) break
    const order = compareText(x[0], y[0]) || compareText(x[1], y[1]) || x[2] - y[2]
    if (order !== 0) return order
  }
  return a.length - b.length
}

/** Negative when `a` is preferred: lower cost, then more stock parts, then smaller ids. */
function compareScored(a: Scored, b: Scored): number {
  return a.cost.totalMicros - b.cost.totalMicros || b.stockParts - a.stockParts || compareIds(a.ids, b.ids)
}

function best(options: readonly Scored[]): Scored | undefined {
  let chosen: Scored | undefined
  for (const option of options) if (chosen === undefined || compareScored(option, chosen) < 0) chosen = option
  return chosen
}

function startLine(line: SelectionLine, purchasing: Purchasing, sets: number): Candidate {
  const scored = line.candidates.map((candidate) => score([line], new Map([[line.id, candidate]]), purchasing, sets))
  const chosen = best(scored)?.assignment.get(line.id)
  if (chosen === undefined) throw new Error(`searchAssignment: line "${line.id}" has no candidates - a bug in search.ts.`)
  return chosen
}

function lineById(lines: readonly SelectionLine[], id: string, check: CouplingCheck): SelectionLine {
  const found = lines.find((line) => line.id === id)
  if (found === undefined) {
    throw new Error(
      `searchAssignment: the ${check.coupling.regulator}/${check.coupling.capacitor} coupling on board ` +
        `"${check.board}" names line "${id}", which is not among the lines being searched. A coupling's ` +
        "members must both be selection lines; it is not skipped.",
    )
  }
  return found
}

function repairCoupling(
  lines: readonly SelectionLine[], check: CouplingCheck, start: Map<string, Candidate>,
  purchasing: Purchasing, sets: number,
): void {
  const reg = start.get(check.regulatorLine)
  const cap = start.get(check.capacitorLine)
  if (reg !== undefined && cap !== undefined && pairReasons(check, reg, cap).length === 0) return
  const regLine = lineById(lines, check.regulatorLine, check)
  const capLine = lineById(lines, check.capacitorLine, check)
  const passing: Scored[] = []
  const reasons: string[] = []
  for (const regulator of regLine.candidates) {
    for (const capacitor of capLine.candidates) {
      const failed = pairReasons(check, regulator, capacitor)
      if (failed.length > 0) {
        reasons.push(...failed)
        continue
      }
      const pair = new Map([[regLine.id, regulator], [capLine.id, capacitor]])
      passing.push(score([regLine, capLine], pair, purchasing, sets))
    }
  }
  const chosen = best(passing)
  if (chosen === undefined) {
    throw new Error(
      `searchAssignment: no pair of candidates for regulator "${check.coupling.regulator}" and capacitor ` +
        `"${check.coupling.capacitor}" on board "${check.board}" meets their output-capacitor-stability ` +
        `coupling (${check.coupling.source}). Every pair's reason:\n  ${reasons.join("\n  ")}\n` +
        "Add a catalog part that meets the window, with evidence; a failing pair is never chosen.",
    )
  }
  for (const [id, candidate] of chosen.assignment) start.set(id, candidate)
}

function startAssignment(
  lines: readonly SelectionLine[], couplings: readonly CouplingCheck[], purchasing: Purchasing, sets: number,
): Assignment {
  const start = new Map<string, Candidate>()
  for (const line of lines) start.set(line.id, startLine(line, purchasing, sets))
  for (const check of couplings) repairCoupling(lines, check, start, purchasing, sets)
  const failures = checkCouplings(couplings, start)
  if (failures.length > 0) {
    throw new Error(
      "searchAssignment: repairing each coupling in turn left these failing, because a line is shared by " +
        `couplings that cannot all be met by one choice:\n  ${failures.map((f) => f.reason).join("\n  ")}`,
    )
  }
  return start
}

function moves(lines: readonly SelectionLine[], assignment: Assignment, options: SearchOptions): Assignment[] {
  const out: Assignment[] = []
  for (const line of lines) {
    const current = assignment.get(line.id)
    for (const candidate of line.candidates) {
      if (current !== undefined && sameCandidate(current, candidate)) continue
      out.push(new Map(assignment).set(line.id, candidate))
    }
  }
  if (!options.consolidate) return out
  const seen = new Set<string>()
  for (const line of lines) {
    for (const candidate of line.candidates) {
      const key = JSON.stringify([candidate.entry.id, candidate.site])
      if (seen.has(key)) continue
      seen.add(key)
      const next = new Map(assignment)
      let changed = false
      for (const other of lines) {
        // A line holding this entry at this site under several sources takes the first, in its
        // candidate order; a single-line move can then change the source.
        const match = other.candidates.find((c) => c.entry.id === candidate.entry.id && c.site === candidate.site)
        if (match === undefined) continue
        const held = assignment.get(other.id)
        if (held !== undefined && sameCandidate(held, match)) continue
        next.set(other.id, match)
        changed = true
      }
      if (changed) out.push(next)
    }
  }
  return out
}

/**
 * The move the search takes from `assignment`, or undefined when no move that passes every
 * coupling lowers the cost. Exported so a test can show a cheaper move is rejected by a coupling.
 */
export function improvingMove(
  lines: readonly SelectionLine[], couplings: readonly CouplingCheck[], assignment: Assignment,
  purchasing: Purchasing, sets: number, options: SearchOptions,
): SearchResult | undefined {
  const here = assignmentCost(lines, assignment, purchasing, sets).totalMicros
  const lower = moves(lines, assignment, options)
    .filter((next) => checkCouplings(couplings, next).length === 0)
    .map((next) => score(lines, next, purchasing, sets))
    .filter((scored) => scored.cost.totalMicros < here)
  const chosen = best(lower)
  return chosen === undefined ? undefined : { assignment: chosen.assignment, cost: chosen.cost }
}

export function searchAssignment(
  lines: readonly SelectionLine[], couplings: readonly CouplingCheck[], purchasing: Purchasing, sets: number,
  options: SearchOptions = { consolidate: true },
): SearchResult {
  for (const line of lines) {
    if (line.candidates.length === 0) {
      throw new Error(
        `searchAssignment: line "${line.id}" has no candidate - no catalog part fits it and qualifies at any ` +
          "site. Add a qualifying part to the catalog (the part-researcher agent); a line is never left out of " +
          "the order or priced as zero.",
      )
    }
  }
  let assignment = startAssignment(lines, couplings, purchasing, sets)
  let cost = assignmentCost(lines, assignment, purchasing, sets)
  for (;;) {
    const next = improvingMove(lines, couplings, assignment, purchasing, sets, options)
    if (next === undefined) return { assignment, cost }
    assignment = next.assignment
    cost = next.cost
  }
}
