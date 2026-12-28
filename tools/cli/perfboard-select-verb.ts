/**
 * Dispatch for the CLI's `select` verb (`make select`): choose every line's part by rule, check stock
 * and status live at the supplier sites, and write the picks into bom.json with BOM.md and the upload
 * files regenerated (tools/bom/select.ts). It is the ONE verb that touches the network and writes
 * bom.json; `bom` and `check` stay offline.
 *
 * A directory holding `bom-set.json` and no perfboard.json selects the SET as one order; a directory
 * holding both refuses, as `bom` does. Like every other single-board verb, the directory you are
 * standing in (or -C) is the board - unless a set lists it, when the board's select refuses and names
 * the set to run it in (tools/bom/select.ts, tools/bom/membership.ts).
 *
 * Supplier clients are built through tools/suppliers/clients.ts, which alone reads the key files. A
 * refusal - a line with nothing to buy, a pin that no longer fits, a supplier that refused a lookup -
 * exits 1 with the reason, and nothing was written.
 */
import fs from "node:fs"
import path from "node:path"
import { boardHere, reportLines } from "./perfboard-support.ts"
import { holdsBomSet } from "../bom/run-set.ts"
import { selectBoard, selectSet, type SelectDeps, type SelectResult } from "../bom/select.ts"
import { fromMicros } from "../bom/quantity.ts"
import { realClientDeps, safeErrorMessage, supplierClients, type ClientDeps } from "../suppliers/clients.ts"

function summary(result: SelectResult): readonly string[] {
  const { plan } = result
  const away = plan.away.length === 0
    ? ["every line is ordered there"]
    : plan.away.map((line) => `${line.lineId} goes to the other site: ${line.why}`)
  const perSite = [...plan.cost.perSite].map(([site, micros]) => `${site} ${fromMicros(micros).toFixed(2)}`)
  const struck = [...result.reasons].map(([key, why]) => `  struck ${key}: ${why}`)
  const failed = plan.failedSites.map((failure) => `  site ${failure.site} passed over, its plan failed: ${failure.reason}`)
  return [
    `primary site: ${plan.primary}; ${away.join("; ")}`,
    ...failed,
    `order cost, in each site's currency: ${perSite.join(", ")}`,
    `live check: ${liveText(result)}`,
    ...struck,
  ]
}

function liveText(result: SelectResult): string {
  const { date, sites } = result.liveCheck
  const struck = result.struck.size === 0 ? "nothing struck" : `${result.struck.size} source(s) struck and the plan recomputed`
  return `${date} (${sites.join(", ")}), ${struck}`
}

export async function dispatchSelect(
  cwd: string,
  args: readonly string[],
  selectDeps: SelectDeps | undefined,
  repoRoot: string | undefined,
  log: (line: string) => void,
  error: (line: string) => void,
): Promise<number> {
  if (args[0] !== undefined) {
    error(`unknown flag "${args[0]}" for "select". It takes none: run it from the board's or the set's directory.`)
    return 1
  }
  let file = cwd
  // The real access layer is opened here, for this verb only, and closed when it finishes.
  let real: ClientDeps | undefined
  try {
    let deps: SelectDeps
    if (selectDeps === undefined) {
      real = await realClientDeps()
      deps = { repoRoot, clients: supplierClients(real) }
    } else {
      deps = selectDeps
    }
    const withRoot: SelectDeps = { ...deps, repoRoot: deps.repoRoot ?? repoRoot }
    let result: SelectResult
    if (holdsBomSet(cwd, withRoot)) {
      if (fs.existsSync(path.join(cwd, "perfboard.json"))) {
        error(
          `${cwd} holds both a perfboard.json and a bom-set.json, so "select" cannot tell whether to buy the ` +
            "board or the set. A set lives in its own directory beside its boards; move bom-set.json there.",
        )
        return 1
      }
      result = await selectSet(cwd, withRoot)
    } else {
      const declaration = boardHere(cwd, "select", error)
      if (declaration === null) return 1
      file = declaration.file
      result = await selectBoard(declaration, withRoot)
    }
    for (const line of [...summary(result), "", ...result.output.split("\n"), ...result.written.map((written) => `wrote ${written}`)]) log(line)
    return 0
  } catch (caught) {
    error(`FAIL ${file}`)
    // safeErrorMessage: a refusal carrying a supplier's error text never prints a key or token.
    for (const line of reportLines(safeErrorMessage(caught))) error(line)
    return 1
  } finally {
    await real?.access.close()
  }
}
