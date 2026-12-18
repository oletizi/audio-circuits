/**
 * THE CHECKS A LAYOUT RUN RECORDS ON ITS FINAL ROUTED BOARD, through one registry (controller ruling R31).
 *
 * Each check returns `pass`, `fail` or `refused` (it could not establish that it ran: a missing input, a tool that
 * would not run). Every check runs for real: the ones plan 2 Task 8 ported from the phase-1 probe, here, and the six
 * plan 2 Task 9 added (`TASK_9_CHECKS`), in `./run-checks-layout.ts`. Until Task 9 those six were listed with status
 * `not-implemented`; that status is gone with them, since nothing is listed that does not run (R31).
 *
 * `verdictOf`: `fail` if any check failed; otherwise `incomplete` while any check is `refused`; `pass` only when every
 * check passed. A refusal is never a pass.
 */
import fs from "node:fs"
import path from "node:path"
import type { PcbBoardConfig } from "./board-config.ts"
import { boardAgainstModel } from "./board-model-check.ts"
import { runDrc, verdictOf as drcVerdictOf, DrcRefusal, type DrcReport } from "./drc.ts"
import { checkStatusOf } from "./drc-policy.ts"
import { verifyFabStandard } from "./fab-standard.ts"
import { loadBoardGeometry } from "./geometry-source.ts"
import { GRADER_EXITS, grade } from "./grade-cli.ts"
import { loadModelBoardInputs } from "./model-source.ts"
import { measurePour, PourRefusal } from "./pour.ts"
import type { PanelSelection } from "./panel-intent.ts"
import { belowFloor, copperGeometry, movedParts, partPoses, readFabFloor } from "./routed-survey.ts"
import { runStep } from "./engine-invocations.ts"
import { layoutChecks } from "./run-checks-layout.ts"
import { excuseParity } from "./parity-excuse.ts"
import type { ReportItem } from "./drc-report.ts"
import { keepoutVerdict, ROUTE_KEEPOUT_CHECK, surveyRouteKeepouts, type AppliedRouteKeepout } from "./route-keepouts.ts"

export type CheckStatus = "pass" | "fail" | "refused"

export interface CheckResult {
  readonly name: string
  readonly status: CheckStatus
  readonly detail: string
}

export type Verdict = "pass" | "fail" | "incomplete"

/** The checks plan 2 Task 9 added (its interfaces and Review Focus 1, 4, 5, 6 and ruling 2's model-parity DRC). */
export const TASK_9_CHECKS = ["anchors-unmoved", "kept-parts", "heights", "volumes", "policy", "model-parity-drc"] as const

/**
 * The layout checks under the bench profile (h7 Seed bench board plan, Task 6): the box's, with `faces` after `volumes`,
 * and `orientations` after `faces` (Task 9 fix round 1: the rotations the approved rules require, ./orientation.ts).
 */
export const BENCH_LAYOUT_CHECKS = ["anchors-unmoved", "kept-parts", "heights", "volumes", "faces", "orientations", "policy", "model-parity-drc"] as const

/** The three checks one KiCad DRC report answers. */
const DRC_CHECKS = ["drc-routed", "drc-unrouted", "schematic-parity"] as const

/**
 * Every check the phase-1 probe ran on a final board that this registry runs, by name. The probe's courtyard-rule
 * check is NOT ported: it held pt2399-core's .kicad_dru to the 2 mm rule, which the owner withdrew on that board (G316)
 * and which G326/R25 replaced on the h7 board with KiCad's courtyards_overlap, already in `drc-routed`
 * (docs/h7-seed-prototype/decisions.md, CR-SEED-RUN-CHECKS-LISTED).
 */
export const PORTED_PROBE_CHECKS = [
  "grade", ...DRC_CHECKS, "engine-drc", "isolated-copper", "pour", "fab-floor-not-relaxed", "engine-project-fab-standard",
  "engine-connected", "routed-survey",
] as const

export interface CheckContext {
  readonly config: PcbBoardConfig
  readonly repoRoot: string
  /** The final, refilled board, beside its staged siblings. */
  readonly final: string
  /** The seeded placement the router started from, for the moved-parts survey. */
  readonly placement: string
  readonly panel: PanelSelection | undefined
  readonly logDir: string
  /** The engine's own project files, beside the pour and route outputs, for the policy's post-conditions. */
  readonly engineProjects: readonly { readonly label: string; readonly project: string }[]
  /** The pour and route logs, for the FAB FLOOR RELAXED post-condition. */
  readonly engineLogs: readonly { readonly label: string; readonly output: string }[]
  readonly enginePython: string
  readonly engineDir: string
  /**
   * The keep-outs the run drew before routing (G370, `./route-keepouts.ts`). Only a layout run has them; a board that
   * declares keep-outs and a context without them refuses the `route-keepouts` check rather than skipping it.
   */
  readonly routeKeepouts?: readonly AppliedRouteKeepout[]
}

const message = (error: unknown): string => (error instanceof Error ? error.message : String(error))

async function guarded(name: string, run: () => Promise<CheckResult> | CheckResult): Promise<CheckResult> {
  try {
    return await run()
  } catch (error) {
    return { name, status: "refused", detail: message(error) }
  }
}

function gradeCheck(ctx: CheckContext): CheckResult {
  const { intent, rules } = ctx.config
  if (intent === undefined || rules === undefined) return { name: "grade", status: "refused", detail: "the board declares no intent or rules" }
  const out = path.join(path.dirname(ctx.final), "grade")
  const result = grade(ctx.repoRoot, ctx.final, intent, rules, out, ["--json", path.join(out, "findings.json")], ctx.panel)
  fs.writeFileSync(path.join(ctx.logDir, "final-grade.log"), result.output)
  const meaning = result.status === null ? "the grader did not run" : GRADER_EXITS[result.status] ?? "unknown exit"
  const status: CheckStatus = result.status === 0 ? "pass" : result.status === 4 ? "fail" : "refused"
  return { name: "grade", status, detail: `check_floorplan exit ${String(result.status)}: ${meaning} (log final-grade.log)` }
}

async function drcChecks(ctx: CheckContext): Promise<{ readonly checks: readonly CheckResult[]; readonly capped: readonly string[] }> {
  const schematic = path.join(path.dirname(ctx.final), `${ctx.config.basename}.kicad_sch`)
  let report: DrcReport
  try {
    report = runDrc(ctx.final, { parity: "kicad", schematicPath: schematic })
  } catch (error) {
    if (!(error instanceof DrcRefusal)) throw error
    const detail = `DRC refused: ${error.message}`
    return { checks: DRC_CHECKS.map((name): CheckResult => ({ name, status: "refused", detail })), capped: [] }
  }
  // R40 (CR-SEED-PARITY-PER-FINDING): each parity finding is excused only by the model, pad by pad; a board that
  // declares no model has nothing to excuse one with, so every finding stands.
  const judged = ctx.config.model === undefined
    ? { excused: [], unexcused: report.schematicParity }
    : excuseParity(report.schematicParity, ctx.final, await loadModelBoardInputs(ctx.config))
  fs.writeFileSync(path.join(ctx.logDir, "parity-excused.txt"), `${judged.excused.map((e) => e.reason).join("\n")}\n`)
  const standing = { ...report, schematicParity: judged.unexcused }
  const crossBoard = ctx.config.geometry === undefined ? undefined : (await loadBoardGeometry(ctx.config)).crossBoard
  const verdict = drcVerdictOf(standing, { routed: true, ...(crossBoard !== undefined ? { crossBoard } : {}) })
  const counts = JSON.stringify(verdict.counts)
  const unrouted = drcVerdictOf(standing, { routed: false, ...(crossBoard !== undefined ? { crossBoard } : {}) })
  const excusedNote = `${judged.excused.length} parity finding(s) excused by model parity, each in parity-excused.txt`
  const checks: readonly CheckResult[] = [
    { name: "drc-routed", status: checkStatusOf(verdict), detail: `${counts}${verdict.failures.length > 0 ? `; ${verdict.failures.join("; ")}` : ""}; ${excusedNote} (report ${report.reportPath})` },
    { name: "drc-unrouted", status: checkStatusOf(unrouted), detail: `the same report under the unrouted policy: ${JSON.stringify(unrouted.counts)}${unrouted.failures.length > 0 ? `; ${unrouted.failures.join("; ")}` : ""}` },
    {
      name: "schematic-parity", status: judged.unexcused.length === 0 ? "pass" : "fail",
      detail: `${report.counts.schematicParity} parity finding(s) against ${report.netlistComponents} schematic components: ${excusedNote}; ${judged.unexcused.length} standing${judged.unexcused.length > 0 ? `: ${judged.unexcused.slice(0, 4).map((i) => `${i.type} ${i.items?.[0]?.description ?? i.description}`).join("; ")}` : ""}`,
    },
  ]
  return { checks, capped: cappedTypes(report.schematicParity) }
}

async function modelCheck(ctx: CheckContext): Promise<CheckResult> {
  if (ctx.config.model === undefined) {
    return { name: "model", status: "refused", detail: `${ctx.config.dir}/pcb-board.json declares no "model", so the board cannot be checked against the model` }
  }
  const inputs = await loadModelBoardInputs(ctx.config)
  const check = boardAgainstModel(ctx.final, inputs.network, inputs.designators, inputs.refs, inputs.context)
  const findings = Object.entries(check).filter(([, list]) => Array.isArray(list) && list.length > 0)
  return findings.length === 0
    ? { name: "model", status: "pass", detail: `no finding against ${inputs.refs.length} model part(s)` }
    : { name: "model", status: "fail", detail: findings.map(([k, v]) => `${k} ${Array.isArray(v) ? v.length : "?"}`).join(", ") }
}

function fabFloorNotRelaxed(ctx: CheckContext): CheckResult {
  const relaxed = ctx.engineLogs.filter((l) => l.output.includes("FAB FLOOR RELAXED")).map((l) => l.label)
  return relaxed.length === 0
    ? { name: "fab-floor-not-relaxed", status: "pass", detail: `no FAB FLOOR RELAXED in the ${ctx.engineLogs.map((l) => l.label).join(" and ")} logs` }
    : { name: "fab-floor-not-relaxed", status: "fail", detail: `FAB FLOOR RELAXED in the ${relaxed.join(" and ")} log(s)` }
}

function engineProjects(ctx: CheckContext): CheckResult {
  const problems: string[] = []
  for (const { label, project } of ctx.engineProjects) {
    try {
      verifyFabStandard(project)
    } catch (error) {
      problems.push(`${label}: ${message(error)}`)
    }
  }
  return problems.length === 0
    ? { name: "engine-project-fab-standard", status: "pass", detail: "the project the pour and the route each left beside its output equals the fabrication standard" }
    : { name: "engine-project-fab-standard", status: "fail", detail: problems.join(" | ") }
}

function engineConnected(ctx: CheckContext): CheckResult {
  const step = runStep("engine-check-connected", [ctx.enginePython, "py_router/check_connected.py", ctx.final], ctx.engineDir, ctx.logDir)
  return { name: "engine-connected", status: step.exit === 0 ? "pass" : "fail", detail: `check_connected.py exit ${String(step.exit)} (log ${path.basename(step.log)})` }
}

function routedSurvey(ctx: CheckContext): CheckResult {
  const under = belowFloor(copperGeometry(ctx.final), readFabFloor(ctx.config.fabFloor))
  const moved = movedParts(partPoses(ctx.placement), partPoses(ctx.final)).map((d) => `${d.ref}: ${d.what}`)
  const problems = [...under.map((u) => `below floor: ${u}`), ...moved.map((m) => `moved by routing: ${m}`)]
  return problems.length === 0
    ? { name: "routed-survey", status: "pass", detail: "no copper below the fab floor; no part moved between the placement and the final board" }
    : { name: "routed-survey", status: "fail", detail: problems.join("; ") }
}

/** The probe's engine DRC (`py_router/check_drc.py`): a non-zero exit failed the board there and fails it here. */
function engineDrc(ctx: CheckContext): CheckResult {
  const step = runStep("engine-check-drc", [ctx.enginePython, "py_router/check_drc.py", ctx.final], ctx.engineDir, ctx.logDir)
  return { name: "engine-drc", status: step.exit === 0 ? "pass" : "fail", detail: `check_drc.py exit ${String(step.exit)} (log ${path.basename(step.log)})` }
}

/**
 * Dead copper, read off the report KiCad wrote for the refill: its `isolated_copper` check. The probe recorded the flag;
 * here an isolated island fails the board. A missing report refuses (the check could not run), never passes.
 */
export function isolatedCopper(reportPath: string): CheckResult {
  if (!fs.existsSync(reportPath)) return { name: "isolated-copper", status: "refused", detail: `no refill report at ${reportPath}` }
  const found = fs.readFileSync(reportPath, "utf8").includes("[isolated_copper]")
  return found
    ? { name: "isolated-copper", status: "fail", detail: `the refill report names [isolated_copper]: an island of fill on no connection (${reportPath})` }
    : { name: "isolated-copper", status: "pass", detail: `no [isolated_copper] in the refill report (${reportPath})` }
}

/**
 * The pour measurement (`./pour.ts`), as the probe ran `pour-cli.ts --json`: the figures are recorded and judge
 * nothing (G314), and a board that REFUSES measurement fails, as it failed the board there. A board that declares no
 * `pourSubject` is refused by name: measuring another board's subject would be a figure about nothing.
 */
export function pourMeasurement(config: PcbBoardConfig, board: string): CheckResult {
  if (config.pourSubject === undefined) {
    return { name: "pour", status: "refused", detail: `${config.dir}/pcb-board.json declares no "pourSubject" (groundNet, supplyNet, icReference), so the pour was not measured` }
  }
  try {
    const metrics = measurePour(board, config.pourSubject)
    return { name: "pour", status: "pass", detail: `measured (figures only, no threshold - G314): regions by layer ${JSON.stringify(Object.fromEntries(metrics.regionsByLayer))}` }
  } catch (error) {
    if (error instanceof PourRefusal) return { name: "pour", status: "fail", detail: `the pour measurement refused the board: ${error.message}` }
    throw error
  }
}

/** The run-only checks a board's declarations add, in `runChecks` order: `route-keepouts` when it declares keep-outs. */
export function declaredRunCheckNames(config: PcbBoardConfig): readonly string[] {
  return (config.routeKeepouts ?? []).length > 0 ? [ROUTE_KEEPOUT_CHECK] : []
}

/** G370: every keep-out the run drew is still on the final board as drawn, and no track or via of any net is in it. */
export function routeKeepoutsCheck(ctx: CheckContext): CheckResult {
  const declared = ctx.config.routeKeepouts ?? []
  const applied = ctx.routeKeepouts
  if (applied === undefined) return { name: ROUTE_KEEPOUT_CHECK, status: "refused", detail: `the board declares ${declared.length} keep-out(s) and the run recorded none it drew` }
  if (applied.length !== declared.length) return { name: ROUTE_KEEPOUT_CHECK, status: "fail", detail: `the board declares ${declared.length} keep-out(s) and the run drew ${applied.length}` }
  const verdict = keepoutVerdict(surveyRouteKeepouts(ctx.final, applied, ctx.logDir))
  return { name: ROUTE_KEEPOUT_CHECK, ...verdict }
}

/** KiCad 10.0.5's per-type finding cap (drc_engine.cpp ERROR_LIMIT; decisions.md's Task 6d findings measured it). */
export const KICAD_PER_TYPE_CAP = 199

export const PARITY_CAP_NOTE = `KiCad reported ${KICAD_PER_TYPE_CAP}, its per-type cap; the rest are judged by model-parity-drc`

/** The parity finding types that came back at exactly the cap, so are known to be truncated. */
export function cappedTypes(items: readonly ReportItem[]): readonly string[] {
  const counts = new Map<string, number>()
  for (const item of items) counts.set(item.type, (counts.get(item.type) ?? 0) + 1)
  return [...counts].filter(([, n]) => n === KICAD_PER_TYPE_CAP).map(([type]) => type)
}

/**
 * Controller ruling R44 (CR-SEED-PARITY-CAP): when a parity type came back at the cap, `schematic-parity` passes only if
 * its detail states the truncation and `model-parity-drc` ran and passed on the same board, which the model check
 * does over every pad; otherwise it is `refused`. A failing parity stays failing. With nothing capped, nothing changes.
 */
export function applyParityCap(checks: readonly CheckResult[], capped: readonly string[]): readonly CheckResult[] {
  if (capped.length === 0) return checks
  const model = checks.find((c) => c.name === "model-parity-drc")
  return checks.map((c): CheckResult => {
    if (c.name !== "schematic-parity") return c
    const note = `${PARITY_CAP_NOTE} (${capped.join(", ")})`
    if (c.status !== "pass") return { ...c, detail: `${c.detail}; ${note}` }
    if (model?.status === "pass") return { ...c, detail: `${c.detail}; ${note}` }
    return { ...c, status: "refused", detail: `${c.detail}; ${note}, and model-parity-drc ${model === undefined ? "did not run" : `is ${model.status}`}, so the findings past the cap are judged by nothing (R44)` }
  })
}

/** Every check on the final board, the existing ones run and Task 9's listed. */
export async function runChecks(ctx: CheckContext): Promise<readonly CheckResult[]> {
  const out: CheckResult[] = []
  let capped: readonly string[] = []
  out.push(await guarded("grade", () => gradeCheck(ctx)))
  try {
    const drc = await drcChecks(ctx)
    out.push(...drc.checks)
    capped = drc.capped
  } catch (error) {
    out.push(...DRC_CHECKS.map((name): CheckResult => ({ name, status: "refused", detail: message(error) })))
  }
  out.push(await guarded("engine-drc", () => engineDrc(ctx)))
  out.push(await guarded("isolated-copper", () => isolatedCopper(path.join(path.dirname(ctx.final), "refill-drc.rpt"))))
  out.push(await guarded("pour", () => pourMeasurement(ctx.config, ctx.final)))
  out.push(await guarded("model", () => modelCheck(ctx)))
  out.push(await guarded("fab-floor-not-relaxed", () => fabFloorNotRelaxed(ctx)))
  out.push(await guarded("engine-project-fab-standard", () => engineProjects(ctx)))
  out.push(await guarded("engine-connected", () => engineConnected(ctx)))
  out.push(await guarded("routed-survey", () => routedSurvey(ctx)))
  for (const name of declaredRunCheckNames(ctx.config)) out.push(await guarded(name, () => routeKeepoutsCheck(ctx)))
  out.push(...(await layoutChecks(ctx)))
  return applyParityCap(out, capped)
}

/**
 * Every check `refused` with the reason the run stopped before the final board existed. `layout` is the board's layout
 * checks as `layoutCheckNames` (`./run-checks-layout.ts`) lists them for its profile, so a stopped bench run lists
 * `faces` too (controller ruling R7, docs/h7-seed-bench/decisions.md): a check that never ran is listed as refused,
 * never left out.
 */
export function stoppedChecks(reason: string, layout: readonly string[]): readonly CheckResult[] {
  const names = ["grade", ...DRC_CHECKS, "engine-drc", "isolated-copper", "pour", "model", "fab-floor-not-relaxed", "engine-project-fab-standard", "engine-connected", "routed-survey", ...layout]
  return names.map((name): CheckResult => ({ name, status: "refused", detail: `not run: ${reason}` }))
}

export function verdictOf(checks: readonly CheckResult[], runFailed: boolean): Verdict {
  if (runFailed || checks.some((c) => c.status === "fail")) return "fail"
  if (checks.some((c) => c.status !== "pass")) return "incomplete"
  return "pass"
}
