/**
 * THE CLOSING PASS'S SCOPE: WHICH NETS ARE OPEN, FROM KICAD DRC (h7 Seed bench board plan, Task 10, controller ruling
 * R36; docs/h7-seed-bench/decisions.md CR-BENCH-ROUTE-CLOSING-SCOPE). The closing pass (./run-closing.ts, R34f) routes
 * only the nets the whole-board pass left open. Until R36 it read them from that pass's JSON_SUMMARY_MIN, whose name
 * lists route.py caps at 20 ("+N more", py_router/route_summary.py summary_min name_cap); a capped list was refused, so
 * on every candidate with more than 20 open nets - the G341 runs, 36 unconnected items - the pass that should
 * reconnect them never ran. route.py's uncapped summary (--json-out) is not in placement-policy.json route.allowed.
 *
 * NOW: `kicad-cli pcb drc --refill-zones` on the whole-board pass's board, staged beside the canonical project as the
 * final board is (./run-stage.ts stageBoard), and the nets of its `unconnected_items`. That list has no cap, and it is
 * the authority the run is graded by (drc-routed reads the same key on the final board), so a net KiCad finds open is
 * in scope whether or not route.py's own summary named it.
 *
 * REFUSED BY NAME, never narrowed to a partial list: a DRC that exits non-zero, writes no report, writes one that is
 * not a complete report (./drc-report.ts parseReport), comes from another KiCad (the item-description format below was
 * measured on the pinned one, review m-1), or ignored the unconnected_items check (./drc-policy.ts unconnectedIgnored,
 * review I-1: its empty list is not a count of zero); an unconnected item that names no item; an item end whose description names no board net, or more than one; and an item whose two ends are on two
 * nets. Each would leave an open net unnamed, and a closing pass that leaves one out ships it open.
 */
import fs from "node:fs"
import path from "node:path"
import { kicadVersionAccepted, kicadVersionRange, runKicadCli, type KicadInvoker } from "./drc.ts"
import { unconnectedIgnored } from "./drc-policy.ts"
import { DrcRefusal } from "./drc-refusal.ts"
import { parseReport, type ParsedReport } from "./drc-report.ts"

/** The report the scope DRC writes, beside the staged board it was run on. */
export const SCOPE_REPORT = "closing-scope-drc.json"

const WHY =
  "The closing pass's scope must name every open net (R36): one left out is shipped open, and the list is not " +
  "narrowed to the nets that can be read."

/**
 * A board net as KiCad DRC prints it in an item description. MEASURED on the 405 x 108 runs: the board file (and so
 * route.py and `boardNets`) writes "Net-(U15-NR{slash}SS)", and DRC prints "[Net-(U15-NR/SS)]". Only {slash} is
 * translated, because it is the only escape measured; a net carrying another KiCad escape matches nothing here and is
 * refused by name below rather than guessed at.
 */
export const asDrcPrints = (net: string): string => net.split("{slash}").join("/")

/** The one board net whose "[<net>]" appears in `description`, as the board names it; refused when none or several do. */
function netOf(description: string, allNets: readonly string[], where: string): string {
  const hits = allNets.filter((n) => description.includes(`[${asDrcPrints(n)}]`))
  if (hits.length === 1 && hits[0] !== undefined) return hits[0]
  if (hits.length === 0) {
    throw new Error(
      `${where}: an unconnected item end "${description}" names no net on the board the DRC ran on, as KiCad prints it ` +
        `(tools/pcb/closing-scope.ts asDrcPrints translates the {slash} escape only; a net carrying another KiCad escape ` +
        `is read here once that escape is measured and added there). ${WHY}`,
    )
  }
  throw new Error(`${where}: an unconnected item end "${description}" names more than one board net (${hits.join(", ")}). ${WHY}`)
}

/** The nets of a parsed report's unconnected items, each once, sorted; refused where an item's net cannot be read. */
export function openNetsOfReport(report: ParsedReport, allNets: readonly string[], where: string): readonly string[] {
  const open = new Set<string>()
  report.unconnectedItems.forEach((item, index) => {
    const ends = item.items ?? []
    if (ends.length === 0) {
      throw new Error(
        `${where}: unconnected_items[${index}] names no item, so its net is unknown. Nothing in this repository writes ` +
          "that list: inspect the item in the report, and tools/pcb/drc-report.ts itemRefs, which drops an item ref " +
          `that carries no string description. ${WHY}`,
      )
    }
    const nets = new Set(ends.map((e) => netOf(e.description, allNets, `${where} unconnected_items[${index}]`)))
    if (nets.size !== 1) {
      throw new Error(`${where}: unconnected_items[${index}] joins two different nets (${[...nets].join(", ")}), which KiCad does not report as unconnected; the report is not read as a scope. ${WHY}`)
    }
    for (const n of nets) open.add(n)
  })
  return [...open].sort()
}

export interface ClosingScope {
  /** Every net KiCad DRC finds unconnected, sorted. */
  readonly nets: readonly string[]
  readonly reportPath: string
  /** The kicad-cli arguments and exit, for the run's record of the scope DRC as a step (review m-7). */
  readonly argv: readonly string[]
  readonly exit: number | null
}

/**
 * Runs KiCad DRC with a refill on `board` (staged beside its project by the caller) and returns the nets of its
 * unconnected items. `allNets` are the board's nets (./route-closing.ts boardNets), which an item's net must be one of.
 */
export function drcOpenNets(board: string, allNets: readonly string[], invoke: KicadInvoker = runKicadCli): ClosingScope {
  if (!fs.existsSync(board)) throw new DrcRefusal("invocation", `no board at ${board} to read the closing pass's scope from. ${WHY}`)
  const reportPath = path.join(path.dirname(board), SCOPE_REPORT)
  fs.rmSync(reportPath, { force: true })
  const argv = ["pcb", "drc", "--format", "json", "--severity-all", "--refill-zones", "-o", reportPath, board]
  const result = invoke(argv)
  if (result.status !== 0) {
    throw new DrcRefusal("process-exit", `kicad-cli pcb drc exited ${String(result.status)} on ${board}; any report at ${reportPath} is not read. ${WHY}\n${result.stderr.trim()}`)
  }
  if (!fs.existsSync(reportPath)) throw new DrcRefusal("report-unreadable", `kicad-cli exited 0 but wrote no report at ${reportPath}. ${WHY}`)
  const parsed = parseReport(fs.readFileSync(reportPath, "utf8"), reportPath)
  if (!kicadVersionAccepted(parsed.kicadVersion)) {
    throw new DrcRefusal(
      "kicad-version",
      `${reportPath} was written by KiCad ${parsed.kicadVersion}, outside draughting/tools.lock.json's ${kicadVersionRange()} ` +
        "for kicad-cli; the closing scope's reading of item descriptions was measured on 10.0.5 (\"Pad 6 [<net>] of U15\", " +
        `"Zone [<net>] on B.Cu", the {slash} escape printed as "/"). Re-measure that format on the new KiCad, then widen the range. ${WHY}`,
    )
  }
  const ignored = unconnectedIgnored(parsed)
  if (ignored !== null) throw new DrcRefusal("ignored-checks", `${reportPath}: ${ignored} ${WHY}`)
  return { nets: openNetsOfReport(parsed, allNets, reportPath), reportPath, argv, exit: result.status }
}
