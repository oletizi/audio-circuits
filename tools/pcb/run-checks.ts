/**
 * THE CHECKS A LAYOUT RUN RECORDS ON ITS FINAL ROUTED BOARD, through one registry (controller ruling R31).
 *
 * Each check returns `pass`, `fail` or `refused` (it could not establish that it ran: a missing input, a tool that
 * would not run). The checks that exist run for real. Each check plan 2 Task 9 adds is listed by name with status
 * `not-implemented` and the text "added by plan 2 Task 9", so a manifest written before Task 9 carries an entry for
 * it and can never be read as a pass; Task 9 replaces each entry with its check in `TASK_9_CHECKS`' place.
 *
 * `verdictOf`: `fail` if any check failed; otherwise `incomplete` while any check is `not-implemented` or `refused`;
 * `pass` only when every check passed. A refusal is never a pass.
 */
import fs from "node:fs"
import path from "node:path"
import type { PcbBoardConfig } from "./board-config.ts"
import { boardAgainstModel } from "./board-model-check.ts"
import { runDrc, verdictOf as drcVerdictOf, DrcRefusal, type DrcReport } from "./drc.ts"
import { verifyFabStandard } from "./fab-standard.ts"
import { loadBoardGeometry } from "./geometry-source.ts"
import { GRADER_EXITS, grade } from "./grade-cli.ts"
import { loadModelBoardInputs } from "./model-source.ts"
import type { PanelSelection } from "./panel-intent.ts"
import { belowFloor, copperGeometry, movedParts, partPoses, readFabFloor } from "./routed-survey.ts"
import { runStep } from "./engine-invocations.ts"

export type CheckStatus = "pass" | "fail" | "refused" | "not-implemented"

export interface CheckResult {
  readonly name: string
  readonly status: CheckStatus
  readonly detail: string
}

export type Verdict = "pass" | "fail" | "incomplete"

/** The checks plan 2 Task 9 adds (its interfaces and Review Focus 1, 4, 5, 6 and ruling 2's model-parity DRC). */
export const TASK_9_CHECKS = ["anchors-unmoved", "kept-parts", "heights", "volumes", "policy", "model-parity-drc"] as const

export const NOT_IMPLEMENTED = "added by plan 2 Task 9"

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

async function drcChecks(ctx: CheckContext): Promise<readonly CheckResult[]> {
  const schematic = path.join(path.dirname(ctx.final), `${ctx.config.basename}.kicad_sch`)
  let report: DrcReport
  try {
    report = runDrc(ctx.final, { schematicPath: schematic })
  } catch (error) {
    if (!(error instanceof DrcRefusal)) throw error
    const detail = `DRC refused: ${error.message}`
    return [{ name: "drc-routed", status: "refused", detail }, { name: "schematic-parity", status: "refused", detail }]
  }
  const crossBoard = ctx.config.geometry === undefined ? undefined : (await loadBoardGeometry(ctx.config)).crossBoard
  const verdict = drcVerdictOf(report, { routed: true, ...(crossBoard !== undefined ? { crossBoard } : {}) })
  const counts = JSON.stringify(verdict.counts)
  return [
    { name: "drc-routed", status: verdict.pass ? "pass" : "fail", detail: `${counts}${verdict.failures.length > 0 ? `; ${verdict.failures.join("; ")}` : ""} (report ${report.reportPath})` },
    { name: "schematic-parity", status: report.counts.schematicParity === 0 ? "pass" : "fail", detail: `${report.counts.schematicParity} parity finding(s) against ${report.netlistComponents} schematic components` },
  ]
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

/** Every check on the final board, the existing ones run and Task 9's listed. */
export async function runChecks(ctx: CheckContext): Promise<readonly CheckResult[]> {
  const out: CheckResult[] = []
  out.push(await guarded("grade", () => gradeCheck(ctx)))
  try {
    out.push(...(await drcChecks(ctx)))
  } catch (error) {
    out.push({ name: "drc-routed", status: "refused", detail: message(error) }, { name: "schematic-parity", status: "refused", detail: message(error) })
  }
  out.push(await guarded("model", () => modelCheck(ctx)))
  out.push(await guarded("fab-floor-not-relaxed", () => fabFloorNotRelaxed(ctx)))
  out.push(await guarded("engine-project-fab-standard", () => engineProjects(ctx)))
  out.push(await guarded("engine-connected", () => engineConnected(ctx)))
  out.push(await guarded("routed-survey", () => routedSurvey(ctx)))
  out.push(...notImplemented())
  return out
}

export const notImplemented = (): readonly CheckResult[] =>
  TASK_9_CHECKS.map((name): CheckResult => ({ name, status: "not-implemented", detail: NOT_IMPLEMENTED }))

/** Every check `refused` with the reason the run stopped before the final board existed, then Task 9's listed. */
export function stoppedChecks(reason: string): readonly CheckResult[] {
  const names = ["grade", "drc-routed", "schematic-parity", "model", "fab-floor-not-relaxed", "engine-project-fab-standard", "engine-connected", "routed-survey"]
  return [...names.map((name): CheckResult => ({ name, status: "refused", detail: `not run: ${reason}` })), ...notImplemented()]
}

export function verdictOf(checks: readonly CheckResult[], runFailed: boolean): Verdict {
  if (runFailed || checks.some((c) => c.status === "fail")) return "fail"
  if (checks.some((c) => c.status !== "pass")) return "incomplete"
  return "pass"
}
