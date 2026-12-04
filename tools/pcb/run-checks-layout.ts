/**
 * THE CHECKS PLAN 2 TASK 9 ADDS TO THE RUN REGISTRY (`./run-checks.ts`, controller ruling R31): each runs on the
 * final routed board of every candidate and records `pass`, `fail` or `refused`, never anything a reader could take
 * for a pass when it did not run.
 *
 * - `anchors-unmoved`: every anchor and owner-placed part at its recorded pose, exactly (`./anchors-check.ts`, R37).
 * - `kept-parts`: every not-fitted and alternative part keeps its footprint, its nets and its reserved space
 *   (`./kept-parts-check.ts`).
 * - `heights`: heights fit their rooms (`./height-check.ts`, R38).
 * - `volumes`: no part body inside a mechanical volume (`./volume-check.ts`, R35, R36).
 * - `policy`: the approved placement policy's acceptance predicate on a fresh grade (`./policy-check.ts`).
 * - `model-parity-drc`: whole-board DRC without KiCad's schematic parity and the board against the model in its place
 *   (`./drc.ts`, `parity: "model"`), under the routed policy with the panel's cross-board allowance.
 *
 * The height and volume findings are long on a full board, so each run writes them whole to its log directory
 * (`heights.json`, `volumes.json`, `kept-parts.txt`) and the check's detail carries the counts and the first few.
 */
import fs from "node:fs"
import path from "node:path"
import { anchorsUnmoved, declaredAnchors } from "./anchors-check.ts"
import { runDrc, verdictOf as drcVerdictOf } from "./drc.ts"
import { loadBoardGeometry } from "./geometry-source.ts"
import { heightsFit, heightVerdict } from "./height-check.ts"
import { keptRefs, notFittedKept } from "./kept-parts-check.ts"
import { layoutCheckInputs, type LayoutCheckInputs } from "./layout-check-inputs.ts"
import { loadModelBoardInputs } from "./model-source.ts"
import { policyHolds } from "./policy-check.ts"
import type { CheckContext, CheckResult, CheckStatus } from "./run-checks.ts"
import { volumesClear, volumeVerdict } from "./volume-check.ts"

const message = (error: unknown): string => (error instanceof Error ? error.message : String(error))

async function guarded(name: string, run: () => Promise<CheckResult> | CheckResult): Promise<CheckResult> {
  try {
    return await run()
  } catch (error) {
    return { name, status: "refused", detail: message(error) }
  }
}

const first = (items: readonly string[], n = 6): string => `${items.slice(0, n).join("; ")}${items.length > n ? `; and ${items.length - n} more` : ""}`

async function anchors(ctx: CheckContext): Promise<CheckResult> {
  const all = await declaredAnchors(ctx.config.dir)
  const moved = anchorsUnmoved(ctx.final, all)
  return moved.length === 0
    ? { name: "anchors-unmoved", status: "pass", detail: `${all.length} anchor(s) and owner-placed part(s) at their recorded poses, exactly` }
    : { name: "anchors-unmoved", status: "fail", detail: first(moved) }
}

function keptParts(ctx: CheckContext, inputs: LayoutCheckInputs): CheckResult {
  const refs = keptRefs(inputs.population, inputs.model.designators)
  const findings = notFittedKept(ctx.final, refs, inputs.model, inputs.population, inputs.crossBoard !== undefined ? { boards: inputs.crossBoard } : {})
  fs.writeFileSync(path.join(ctx.logDir, "kept-parts.txt"), `${findings.join("\n")}\n`)
  return findings.length === 0
    ? { name: "kept-parts", status: "pass", detail: `${refs.length} kept part(s) keep their footprints, nets and reserved space` }
    : { name: "kept-parts", status: "fail", detail: `${findings.length} finding(s) over ${refs.length} kept part(s) (kept-parts.txt): ${first(findings)}` }
}

const statusOf = (verdict: "pass" | "fail" | "refused"): CheckStatus => verdict

function heights(ctx: CheckContext, inputs: LayoutCheckInputs): CheckResult {
  const findings = heightsFit(ctx.final, inputs.rules, inputs.box, inputs.data.volumes, { related: inputs.related, ...(inputs.mainBoard !== undefined ? { mainBoard: inputs.mainBoard } : {}) })
  fs.writeFileSync(path.join(ctx.logDir, "heights.json"), `${JSON.stringify(findings, null, 2)}\n`)
  const tally = (s: string): number => findings.filter((f) => f.status === s).length
  const problems = findings.filter((f) => f.status === "exceeds" || f.status === "open" || f.status === "unchecked").map((f) => `${f.status} ${f.ref} (${f.region}): ${f.detail}`)
  return {
    name: "heights", status: statusOf(heightVerdict(findings)),
    detail: `${tally("fits")} fit, ${tally("exceeds")} exceed, ${tally("open")} open, ${tally("unchecked")} unchecked, ${tally("exempt")} exempt by owner decision (heights.json)${problems.length > 0 ? `: ${first(problems)}` : ""}`,
  }
}

function volumes(ctx: CheckContext, inputs: LayoutCheckInputs): CheckResult {
  const findings = volumesClear(ctx.final, inputs.data.volumes, inputs.rules, inputs.box, inputs.mainBoard !== undefined ? { mainBoard: inputs.mainBoard } : {})
  fs.writeFileSync(path.join(ctx.logDir, "volumes.json"), `${JSON.stringify(findings, null, 2)}\n`)
  return {
    name: "volumes", status: statusOf(volumeVerdict(findings)),
    detail: `${inputs.data.volumes.length} volume(s) (${inputs.data.volumes.map((v) => v.name).join(", ")}); ${findings.length} finding(s) (volumes.json)${findings.length > 0 ? `: ${first(findings.map((f) => `${f.status} ${f.ref} / ${f.volume}`))}` : ""}`,
  }
}

async function policy(ctx: CheckContext): Promise<CheckResult> {
  const result = await policyHolds(ctx.final, ctx.config, ctx.repoRoot)
  return result.status === "pass"
    ? { name: "policy", status: "pass", detail: "the approved acceptance_predicate holds on a fresh grade of the final board" }
    : { name: "policy", status: "fail", detail: first([...result.reasons]) }
}

async function modelParityDrc(ctx: CheckContext): Promise<CheckResult> {
  const model = await loadModelBoardInputs(ctx.config)
  const report = runDrc(ctx.final, { parity: "model", model })
  const crossBoard = ctx.config.geometry === undefined ? undefined : (await loadBoardGeometry(ctx.config)).crossBoard
  const verdict = drcVerdictOf(report, { routed: true, ...(crossBoard !== undefined ? { crossBoard } : {}) })
  return {
    name: "model-parity-drc", status: verdict.pass ? "pass" : "fail",
    detail: `${JSON.stringify(verdict.counts)} against ${report.modelParts} model part(s), KiCad parity not run (report ${report.reportPath})${verdict.failures.length > 0 ? `; ${first([...verdict.failures])}` : ""}`,
  }
}

/** Task 9's checks on the final board, in `TASK_9_CHECKS`' order. */
export async function layoutChecks(ctx: CheckContext): Promise<readonly CheckResult[]> {
  let inputs: Promise<LayoutCheckInputs> | undefined
  const layout = (): Promise<LayoutCheckInputs> => (inputs ??= layoutCheckInputs(ctx.config))
  return [
    await guarded("anchors-unmoved", () => anchors(ctx)),
    await guarded("kept-parts", async () => keptParts(ctx, await layout())),
    await guarded("heights", async () => heights(ctx, await layout())),
    await guarded("volumes", async () => volumes(ctx, await layout())),
    await guarded("policy", () => policy(ctx)),
    await guarded("model-parity-drc", () => modelParityDrc(ctx)),
  ]
}
