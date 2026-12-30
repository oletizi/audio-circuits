/**
 * The fail-closed schematic-parity and DRC check: `runDrc(boardPath, opts)`
 * returns a `DrcReport` or throws a `DrcRefusal` naming the guard that refused.
 * `verdictOf` (drc-policy.ts) turns a report into pass/fail.
 *
 * THE TRAP THIS MODULE EXISTS FOR. Run against a board whose schematic cannot
 * be fetched, `kicad-cli pcb drc --schematic-parity` prints
 * `Failed to fetch schematic netlist for parity tests` to stderr, EXITS 0, and
 * writes `"schematic_parity": []` - an empty array, not a missing key. A check
 * that only refuses an absent key reads "zero parity violations" off a parity
 * test that never ran. Requiring a successful exit does not catch it.
 *
 * KiCad offers no affirmative "parity ran" signal, so one is built from two
 * independent legs, each exercised separately by integration/pcb/drc.test.ts against
 * the real pinned kicad-cli:
 *
 *  LEG 1, independent of any message text. Before DRC, export the NAMED
 *  schematic's netlist and require at least one component. That export exits 0
 *  even on an empty schematic, so the component count is the check, not the
 *  exit code.
 *
 *  LEG 2, a diagnostic, and version-coupled: the stderr line above is KiCad's
 *  wording and a release could change it. It is pinned by a test that runs the
 *  real tool, so a reworded message fails that test instead of silently
 *  disabling the guard. Leg 1 names the schematic explicitly while DRC finds the
 *  board's schematic by project/basename convention, so a basename mismatch
 *  passes leg 1 and fires leg 2 - the only way to reach it.
 *
 * `--exit-code-violations` IS DELIBERATELY NOT USED. This module reads the
 * report, because the exit code cannot tell the classes of finding apart. That
 * omission is also what makes "exit 0" mean "ran to completion": adding the
 * flag later would make an ordinary violation exit non-zero and silently invert
 * the process check into a refusal. Do not "simplify" it back in.
 *
 * `--refill-zones` IS PASSED so DRC never evaluates stale copper-pour fills, and `--save-board` IS
 * DELIBERATELY NOT: the refill stays in memory, so the check never mutates the board under test.
 *
 * The version is checked here, at the gate, from the report's own `kicad_version`, because the wording of leg 2
 * is version-coupled and a test suite is the easiest place in this repository to miss a new failure.
 *
 * The report goes to a FRESH directory per run: a stale report at a reused path
 * is readable, self-consistent and wrong.
 *
 * Before any result is read, the project file beside the board must still equal
 * the fabrication standard (fab-standard.ts), because the autorouter rewrites
 * it and relaxes floors.
 */

import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { DrcRefusal } from "./drc-refusal.ts"
import { parseReport } from "./drc-report.ts"
import type { ParsedReport } from "./drc-report.ts"
import { verifyFabStandard } from "./fab-standard.ts"
import { boardAgainstModel, type ModelCheck } from "./board-model-check.ts"
import { readLock } from "../draught/toolchain.ts"
import { satisfiesRange } from "../draught/version-range.ts"
import { modelFindingsAsItems } from "./drc-model.ts"
import type { ModelBoardInputs } from "./model-source.ts"

export { DrcRefusal } from "./drc-refusal.ts"
export type { DrcGuard } from "./drc-refusal.ts"
export { verdictOf } from "./drc-policy.ts"

/** The wording is KiCad's (10.0.5), not ours; see LEG 2 above. */
export const PARITY_FETCH_DIAGNOSTIC = "Failed to fetch schematic netlist for parity tests"

export interface KicadResult {
  readonly status: number | null
  readonly stderr: string
}

/** Runs kicad-cli with the given arguments. Injectable so report handling can be tested without the tool. */
export type KicadInvoker = (args: readonly string[]) => KicadResult

/**
 * WHICH PARITY THE DRC CARRIES (plan 2 Task 9), and it is never defaulted: a caller names it.
 * - `"kicad"`: KiCad's own `--schematic-parity` against the named schematic, with the two legs above.
 * - `"model"`: whole-board DRC WITHOUT `--schematic-parity`, and the board checked against the canonical model
 *   (`./board-model-check.ts`) in its place (the plan's ruling 2: the model-level check stands where KiCad's parity
 *   cannot). The model's findings fill the report's parity slot (`./drc-model.ts`), so KiCad's empty parity list -
 *   which is what a parity check that never ran looks like - is never read as one that passed.
 */
export type RunDrcOptions = KicadParityOptions | ModelParityOptions

export interface KicadParityOptions {
  readonly parity: "kicad"
  /**
   * The schematic this board is meant to match. Named by the caller, and then REQUIRED to be the one DRC
   * compares against: same directory and basename as the board, since DRC finds it by that convention.
   */
  readonly schematicPath: string
  readonly invoke?: KicadInvoker
}

export interface ModelParityOptions {
  readonly parity: "model"
  readonly model: ModelBoardInputs
  readonly invoke?: KicadInvoker
}

/** The report of a model-parity run: `schematicParity` holds the model check's findings, as `./drc-model.ts` says. */
export interface ModelParityDrcReport extends ParsedReport {
  readonly parity: "model"
  readonly reportPath: string
  /** The model parts checked: the model leg's evidence that it compared against something. */
  readonly modelParts: number
  readonly model: ModelCheck
  readonly counts: {
    readonly schematicParity: number
    readonly violations: number
    readonly unconnectedItems: number
  }
}

export interface DrcReport extends ParsedReport {
  readonly parity: "kicad"
  readonly reportPath: string
  /** Components in the named schematic's netlist: leg 1's evidence. */
  readonly netlistComponents: number
  readonly counts: {
    readonly schematicParity: number
    readonly violations: number
    readonly unconnectedItems: number
  }
}

/** The real kicad-cli, as `runDrc` runs it when no invoker is injected; exported so a test can wrap it and see the arguments. */
export function runKicadCli(args: readonly string[]): KicadResult {
  const cli = defaultKicadCli()
  if (!fs.existsSync(cli)) {
    throw new DrcRefusal(
      "invocation",
      `kicad-cli not found at ${cli}. It is not on PATH; set KICAD_CLI or install KiCad (lib/kicad/install.ts).`,
    )
  }
  const result = spawnSync(cli, [...args], { encoding: "utf8" })
  if (result.error !== undefined) {
    throw new DrcRefusal("invocation", `could not run ${cli}: ${result.error.message}`)
  }
  return { status: result.status, stderr: result.stderr }
}

/** Leg 1: the number of components in the named schematic's exported netlist. */
function netlistComponentCount(schematicPath: string, scratch: string, invoke: KicadInvoker): number {
  if (!fs.existsSync(schematicPath)) {
    throw new DrcRefusal(
      "leg1-netlist-components",
      `no schematic at ${schematicPath}: there is nothing to export, so parity has nothing to compare against.`,
    )
  }
  const netlist = path.join(scratch, "netlist.xml")
  const result = invoke(["sch", "export", "netlist", "--format", "kicadxml", "-o", netlist, schematicPath])
  if (result.status !== 0 || !fs.existsSync(netlist)) {
    throw new DrcRefusal(
      "leg1-netlist-components",
      `exporting the netlist of ${schematicPath} failed (exit ${result.status}): ${result.stderr.trim()}`,
    )
  }
  const count = (fs.readFileSync(netlist, "utf8").match(/<comp /g) ?? []).length
  if (count === 0) {
    throw new DrcRefusal(
      "leg1-netlist-components",
      `${schematicPath} exports a netlist with no components (kicad-cli exits 0 on that). ` +
        "Parity against an empty schematic is not a parity check.",
    )
  }
  return count
}

/**
 * The KiCad versions this module reads reports from: `draughting/tools.lock.json`'s kicad-cli range, the one place the
 * repository states it (an npm range, docs/known-gaps.md G351). The diagnostic wording and report keys were measured on
 * 10.0.5; that a version inside the range words them the same is held by this file's INTEGRATION tests, which run the
 * real kicad-cli and fail if leg 2's parity-fetch diagnostic or the closing scope's item text stops parsing.
 */
export function kicadVersionRange(): string {
  const spec = readLock()["kicad-cli"]
  if (spec === undefined) throw new Error("draughting/tools.lock.json has no kicad-cli entry; tools/pcb/drc.ts reads its range there.")
  return spec.version
}

/** Whether a report's KiCad version is inside the lock's range. */
export function kicadVersionAccepted(version: string): boolean {
  return satisfiesRange(version, kicadVersionRange())
}

/**
 * Evidence about the named schematic (leg 1's component count) is only evidence about the comparison if DRC
 * compared against that same file. DRC resolves the schematic by directory and basename, so those must agree.
 */
function requirePaired(boardPath: string, schematicPath: string): void {
  const stem = (p: string): string => path.join(path.dirname(path.resolve(p)), path.basename(p, path.extname(p)))
  if (stem(boardPath) !== stem(schematicPath)) {
    throw new DrcRefusal(
      "schematic-pairing",
      `the board ${boardPath} and the named schematic ${schematicPath} are not the same directory and basename. ` +
        "DRC compares the board against the schematic it finds beside it, so any component count taken from a " +
        "differently placed file is evidence about the wrong artifact. Put them side by side with one basename.",
    )
  }
}

/** The KiCad report of a whole-board DRC without parity, refused unless complete and from the pinned version. */
function runModelParity(boardPath: string, opts: ModelParityOptions): ModelParityDrcReport {
  const invoke = opts.invoke ?? runKicadCli
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "pcb-drc-"))
  const reportPath = path.join(scratch, "drc.json")
  const result = invoke(["pcb", "drc", "--format", "json", "--severity-all", "--refill-zones", "-o", reportPath, boardPath])
  if (result.status !== 0) {
    throw new DrcRefusal("process-exit", `kicad-cli pcb drc exited ${result.status}. Any report at ${reportPath} is not read.\n${result.stderr.trim()}`)
  }
  if (!fs.existsSync(reportPath)) throw new DrcRefusal("report-unreadable", `kicad-cli exited 0 but wrote no report at ${reportPath}.`)
  const parsed = parseReport(fs.readFileSync(reportPath, "utf8"), reportPath)
  requirePinnedVersion(parsed)
  if (parsed.schematicParity.length > 0) {
    throw new DrcRefusal("report-shape", `${reportPath} carries ${parsed.schematicParity.length} schematic-parity item(s) from a run made without --schematic-parity; the report is not what this mode asked for.`)
  }
  const { network, designators, refs, context } = opts.model
  if (refs.length === 0) {
    throw new DrcRefusal("invocation", `the model names no parts for ${boardPath}; a model check over nothing would fill the parity slot with nothing and read as a pass.`)
  }
  const model = boardAgainstModel(boardPath, network, designators, refs, context)
  const findings = modelFindingsAsItems(model)
  return {
    ...parsed,
    schematicParity: findings,
    parity: "model",
    reportPath,
    modelParts: refs.length,
    model,
    counts: { schematicParity: findings.length, violations: parsed.violations.length, unconnectedItems: parsed.unconnectedItems.length },
  }
}

function requirePinnedVersion(parsed: ParsedReport): void {
  if (!kicadVersionAccepted(parsed.kicadVersion)) {
    throw new DrcRefusal(
      "kicad-version",
      `the report was written by KiCad ${parsed.kicadVersion}, outside draughting/tools.lock.json's ${kicadVersionRange()} ` +
        "for kicad-cli. A release outside it may have reworded the parity-fetch diagnostic, which would disable leg 2 " +
        "without a sound. Re-measure on it (integration/pcb/drc.test.ts's INTEGRATION tests), then widen the range.",
    )
  }
}

// The kicad overload is last so `ReturnType<typeof runDrc>` is the kicad report, as it was before the model mode.
export function runDrc(boardPath: string, opts: ModelParityOptions): ModelParityDrcReport
export function runDrc(boardPath: string, opts: KicadParityOptions): DrcReport
export function runDrc(boardPath: string, opts: RunDrcOptions): DrcReport | ModelParityDrcReport {
  if (!fs.existsSync(boardPath)) {
    throw new DrcRefusal("invocation", `no board at ${boardPath}.`)
  }

  verifyFabStandard(boardPath.replace(/\.kicad_pcb$/, ".kicad_pro"))
  if (opts.parity === "model") return runModelParity(boardPath, opts)
  const invoke = opts.invoke ?? runKicadCli

  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "pcb-drc-"))
  const netlistComponents = netlistComponentCount(opts.schematicPath, scratch, invoke)

  const reportPath = path.join(scratch, "drc.json")
  const result = invoke([
    "pcb", "drc", "--schematic-parity", "--format", "json", "--severity-all", "--refill-zones", "-o", reportPath, boardPath,
  ])
  if (result.status !== 0) {
    throw new DrcRefusal(
      "process-exit",
      `kicad-cli pcb drc exited ${result.status}. Any report at ${reportPath} is not read.\n${result.stderr.trim()}`,
    )
  }
  if (result.stderr.includes(PARITY_FETCH_DIAGNOSTIC)) {
    throw new DrcRefusal(
      "leg2-parity-fetch-diagnostic",
      `kicad-cli reported "${PARITY_FETCH_DIAGNOSTIC}" for ${boardPath} (it still exited 0 and wrote an empty ` +
        `schematic_parity). It found no schematic by the board's project/basename convention, although ` +
        `${opts.schematicPath} has ${netlistComponents} component(s). Name them alike beside the board.`,
    )
  }
  requirePaired(boardPath, opts.schematicPath)
  if (!fs.existsSync(reportPath)) {
    throw new DrcRefusal("report-unreadable", `kicad-cli exited 0 but wrote no report at ${reportPath}.`)
  }

  const parsed = parseReport(fs.readFileSync(reportPath, "utf8"), reportPath)
  requirePinnedVersion(parsed)
  return {
    ...parsed,
    parity: "kicad",
    reportPath,
    netlistComponents,
    counts: {
      schematicParity: parsed.schematicParity.length,
      violations: parsed.violations.length,
      unconnectedItems: parsed.unconnectedItems.length,
    },
  }
}
