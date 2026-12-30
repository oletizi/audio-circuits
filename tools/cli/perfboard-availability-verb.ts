/**
 * Dispatch for the CLI's `availability` verb (`make availability`; owner directive G394): look up every
 * pick of the approved BOM at its supplier site and say which are no longer available, by the strike
 * rules `make select` uses (tools/bom/availability.ts). It writes nothing - no bom.json, BOM.md, upload
 * file or catalog entry - and nothing else runs it, so a BOM is not looked up on every build (G393).
 *
 * In a SET's directory it checks every member's picks at the set's combined buy quantities; on a board
 * a set lists it refuses, as `select` does, since its picks are bought as the set's order.
 *
 * Exit codes: 0 every pick is available, 1 at least one is not, 2 the check did not complete (a refused
 * lookup, a missing key, no network, a pick the catalog cannot resolve). Exit 2 never says "available".
 *
 * Supplier clients are built through tools/suppliers/clients.ts; the access layer opened here is
 * closed when the verb finishes, including on error.
 */
import fs from "node:fs"
import path from "node:path"
import { boardHere, reportLines } from "./perfboard-support.ts"
import { buysOf, checkAvailability, type AvailabilityReport } from "../bom/availability.ts"
import { evaluate } from "../bom/run.ts"
import { isComplete, reportText } from "../bom/report.ts"
import { holdsBomSet, setPickedOrder } from "../bom/run-set.ts"
import type { SelectDeps } from "../bom/select.ts"
import { realClientDeps, safeErrorMessage, supplierClients, type ClientDeps } from "../suppliers/clients.ts"

function merge(reports: readonly AvailabilityReport[]): AvailabilityReport {
  return {
    unavailable: reports.flatMap((report) => report.unavailable),
    failures: reports.flatMap((report) => report.failures),
  }
}

/** Why a list that `make bom` would refuse is not an order whose availability can be asked of. */
function notApproved(report: string): string {
  return (
    "the BOM is not an approved, complete order, so there are no approved picks to look up: a required line has no pick, " +
    `or bom.json names a line the circuit no longer has, or a pick no longer fits. Run make bom to see why:\n${report}`
  )
}

async function checkBoard(cwd: string, deps: SelectDeps, error: (line: string) => void): Promise<AvailabilityReport | undefined> {
  const declaration = boardHere(cwd, "availability", error)
  if (declaration === null) return undefined
  const evaluation = await evaluate(declaration, deps)
  if (evaluation.chosenFor !== undefined) {
    error(
      `${declaration.dir}: these picks were chosen for the order in ${evaluation.chosenFor}, so their buy quantities are that ` +
        `set's, not this board's. Run "make availability" in ${evaluation.chosenFor} instead.`,
    )
    return undefined
  }
  if (!isComplete(evaluation.report)) {
    return { unavailable: [], failures: [notApproved(reportText(evaluation.report))] }
  }
  return checkAvailability(evaluation.bom, evaluation.catalog, buysOf(evaluation.order), deps.clients)
}

async function checkSet(cwd: string, deps: SelectDeps): Promise<AvailabilityReport> {
  const { boards, order, incomplete } = await setPickedOrder(cwd, deps)
  if (incomplete.length > 0) {
    return {
      unavailable: [],
      failures: incomplete.map((member) => `${member.board}: ${notApproved(member.report)}`),
    }
  }
  const buys = buysOf(order)
  const reports: AvailabilityReport[] = []
  for (const board of boards) {
    const report = await checkAvailability(board.bom, board.catalog, buys, deps.clients)
    reports.push({
      unavailable: report.unavailable.map((item) => ({ ...item, line: `${board.board}: ${item.line}` })),
      failures: report.failures.map((failure) => `${board.board}: ${failure}`),
    })
    if (report.failures.length > 0) break
  }
  return merge(reports)
}

export async function dispatchAvailability(
  cwd: string,
  args: readonly string[],
  availabilityDeps: SelectDeps | undefined,
  repoRoot: string | undefined,
  log: (line: string) => void,
  error: (line: string) => void,
): Promise<number> {
  if (args[0] !== undefined) {
    error(`unknown flag "${args[0]}" for "availability". It takes none: run it from the board's or the set's directory.`)
    return 2
  }
  let real: ClientDeps | undefined
  try {
    let deps: SelectDeps
    if (availabilityDeps === undefined) {
      real = await realClientDeps()
      deps = { repoRoot, clients: supplierClients(real) }
    } else deps = availabilityDeps
    const withRoot: SelectDeps = { ...deps, repoRoot: deps.repoRoot ?? repoRoot }
    let report: AvailabilityReport | undefined
    if (holdsBomSet(cwd, withRoot)) {
      if (fs.existsSync(path.join(cwd, "perfboard.json"))) {
        error(
          `${cwd} holds both a perfboard.json and a bom-set.json, so "availability" cannot tell whether to check the ` +
            "board or the set. A set lives in its own directory beside its boards; move bom-set.json there.",
        )
        return 2
      }
      report = await checkSet(cwd, withRoot)
    } else report = await checkBoard(cwd, withRoot, error)
    if (report === undefined) return 2
    for (const item of report.unavailable) log(`UNAVAILABLE ${item.line}: ${item.part} at ${item.site}: ${item.why}`)
    if (report.failures.length > 0) {
      error("availability check DID NOT COMPLETE; nothing here says whether the BOM is available. Nothing was written.")
      for (const failure of report.failures) for (const line of reportLines(safeErrorMessage(failure))) error(line)
      return 2
    }
    if (report.unavailable.length > 0) {
      log(`${report.unavailable.length} pick(s) no longer available. Run make select to choose again.`)
      return 1
    }
    log("every pick is still available at the buy quantity the approved order makes.")
    return 0
  } catch (caught) {
    error(`availability check DID NOT COMPLETE in ${cwd}; nothing here says whether the BOM is available. Nothing was written.`)
    for (const line of reportLines(safeErrorMessage(caught))) error(line)
    return 2
  } finally {
    await real?.access.close()
  }
}
