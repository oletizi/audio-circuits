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
 *
 * UNDER THE BENCH PROFILE (h7 Seed bench board plan, Task 6; the board's layout data carries `bench`, not `box`) the
 * same checks run, and one more after the volumes:
 * - `faces`: every part fitted in any configuration on the top face, a surface-mount part fitted only outside
 *   seed-default excepted (`./face-check.ts`, spec ruling 6, controller ruling R6);
 * - `orientations` (Task 9 fix round 1): every rotation the approved rules require, and every silkscreen text angle
 *   they state, on the final board (`./orientation.ts`);
 * and each check whose box judgements are not made names them in its detail ("not judged: ..."), so an absent
 * judgement is never read as a pass (Review Focus 4).
 *
 * WHICH LIST (`layoutCheckNames`, fix round 1 review I-1): the profile is read from the layout data ALONE
 * (`loadLayoutData`), because that is what tells it. A bench board whose other inputs refuse - its model, its geometry,
 * its heights - still lists `faces`, refused with the reason: a refused input shows as a refused check, never as an
 * absent one. Only a board whose layout data cannot be read at all (none declared, a module that does not load, a shape
 * that refuses, both `box` and `bench`) has no profile; it lists the box profile's six, each layout check refused with
 * that reason, which is what it listed before the bench profile existed. A stopped run lists the same names
 * (`stoppedChecks`, `./run-checks.ts`, R7).
 */
import fs from "node:fs"
import path from "node:path"
import { anchorsUnmoved, declaredAnchors } from "./anchors-check.ts"
import { runDrc, verdictOf as drcVerdictOf } from "./drc.ts"
import { checkStatusOf } from "./drc-policy.ts"
import { facesFitted, fittedOnFace } from "./face-check.ts"
import { loadBoardGeometry } from "./geometry-source.ts"
import { heightsFit, heightVerdict, notJudged } from "./height-check.ts"
import { keptRefs, notFittedKept } from "./kept-parts-check.ts"
import { layoutCheckInputs, type LayoutCheckInputs } from "./layout-check-inputs.ts"
import { loadLayoutData } from "./layout-data.ts"
import { loadModelBoardInputs } from "./model-source.ts"
import { orientationFindings, orientationsOf } from "./orientation.ts"
import { policyHolds } from "./policy-check.ts"
import type { PcbBoardConfig } from "./board-config.ts"
import { BENCH_LAYOUT_CHECKS, TASK_9_CHECKS, type CheckContext, type CheckResult, type CheckStatus } from "./run-checks.ts"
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

/** What the height, volume and face checks need of a run: its final board and where to write the findings whole. */
export type FindingsContext = Pick<CheckContext, "final" | "logDir">

export function heightsResult(ctx: FindingsContext, inputs: LayoutCheckInputs): CheckResult {
  const findings = heightsFit(ctx.final, inputs.rules, inputs.profile, inputs.data.volumes, { related: inputs.related, ...(inputs.mainBoard !== undefined ? { mainBoard: inputs.mainBoard } : {}) })
  fs.writeFileSync(path.join(ctx.logDir, "heights.json"), `${JSON.stringify(findings, null, 2)}\n`)
  const tally = (s: string): number => findings.filter((f) => f.status === s).length
  const problems = findings.filter((f) => f.status === "exceeds" || f.status === "open" || f.status === "unchecked").map((f) => `${f.status} ${f.ref} (${f.region}): ${f.detail}`)
  const skipped = notJudged(inputs.profile, { seed: inputs.rules.seed !== null })
  return {
    name: "heights", status: statusOf(heightVerdict(findings)),
    detail: `${tally("fits")} fit, ${tally("exceeds")} exceed, ${tally("open")} open, ${tally("unchecked")} unchecked, ${tally("exempt")} exempt by owner decision (heights.json)${problems.length > 0 ? `: ${first(problems)}` : ""}${skipped.length > 0 ? `; not judged: ${skipped.join("; ")}` : ""}`,
  }
}

export function volumesResult(ctx: FindingsContext, inputs: LayoutCheckInputs): CheckResult {
  const findings = volumesClear(ctx.final, inputs.data.volumes, inputs.rules, inputs.profile, inputs.mainBoard !== undefined ? { mainBoard: inputs.mainBoard } : {})
  fs.writeFileSync(path.join(ctx.logDir, "volumes.json"), `${JSON.stringify(findings, null, 2)}\n`)
  const bench = inputs.profile.kind === "bench" ? `; bench profile: every volume judged in the board's own frame, and there is no enclosure or hung board to judge (G333)` : ""
  return {
    name: "volumes", status: statusOf(volumeVerdict(findings)),
    detail: `${inputs.data.volumes.length} volume(s) (${inputs.data.volumes.map((v) => v.name).join(", ")}); ${findings.length} finding(s) (volumes.json)${findings.length > 0 ? `: ${first(findings.map((f) => `${f.status} ${f.ref} / ${f.volume}`))}` : ""}${bench}`,
  }
}

/** Every part fitted in any configuration on the bench profile's fitted face (spec ruling 6, R6). */
export function facesResult(ctx: FindingsContext, inputs: LayoutCheckInputs): CheckResult {
  if (inputs.profile.kind !== "bench") throw new Error("the faces check is the bench profile's; a board in a box declares no fitted face")
  const face = inputs.profile.fittedFace
  const fitted = facesFitted(inputs.population, inputs.model.designators, inputs.model.refs)
  const findings = fittedOnFace(ctx.final, fitted, face)
  fs.writeFileSync(path.join(ctx.logDir, "faces.txt"), `${findings.join("\n")}\n`)
  const held = `${fitted.seedDefault.length} part(s) fitted in seed-default and ${fitted.otherConfigurations.length} fitted only in ${fitted.others.join(" or ") || "no other configuration"} (held when through-hole)`
  return findings.length === 0
    ? { name: "faces", status: "pass", detail: `${held}, each where it belongs on the ${face} face` }
    : { name: "faces", status: "fail", detail: `${findings.length} finding(s) over ${held} (faces.txt): ${first(findings)}` }
}

/** Every rotation the approved rules require (placement-rules.json orientations.required) on the final board. */
function orientations(ctx: CheckContext): CheckResult {
  if (ctx.config.rules === undefined) return { name: "orientations", status: "refused", detail: `${ctx.config.dir}/pcb-board.json declares no "rules", so no required rotation can be read` }
  const required = orientationsOf(ctx.config.rules)
  if (required.length === 0) return { name: "orientations", status: "pass", detail: `${ctx.config.rules} declares no orientations.required: no rotation is a criterion of this board` }
  const findings = orientationFindings(ctx.final, required)
  return findings.length === 0
    ? { name: "orientations", status: "pass", detail: `${required.length} part(s) at their required rotation, every stated silkscreen angle drawn as required` }
    : { name: "orientations", status: "fail", detail: `${findings.length} finding(s): ${first([...findings])}` }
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
    name: "model-parity-drc", status: checkStatusOf(verdict),
    detail: `${JSON.stringify(verdict.counts)} against ${report.modelParts} model part(s), KiCad parity not run (report ${report.reportPath})${verdict.failures.length > 0 ? `; ${first([...verdict.failures])}` : ""}`,
  }
}

export { BENCH_LAYOUT_CHECKS } from "./run-checks.ts"

/**
 * The board's layout checks by name: `BENCH_LAYOUT_CHECKS` when its layout data reads as the bench profile, else
 * `TASK_9_CHECKS`. Unreadable layout data has no profile and gets the box's list; the reason it is unreadable is each
 * layout check's refusal, which `layoutChecks` reports (see the module comment).
 */
export async function layoutCheckNames(config: PcbBoardConfig): Promise<readonly string[]> {
  const bench = await loadLayoutData(config).then((d) => d.bench !== undefined, () => false)
  return bench ? [...BENCH_LAYOUT_CHECKS] : [...TASK_9_CHECKS]
}

const LAYOUT_CHECKS: Readonly<Record<string, (ctx: CheckContext, layout: () => Promise<LayoutCheckInputs>) => Promise<CheckResult> | CheckResult>> = {
  "anchors-unmoved": (ctx) => anchors(ctx),
  "kept-parts": async (ctx, layout) => keptParts(ctx, await layout()),
  heights: async (ctx, layout) => heightsResult(ctx, await layout()),
  volumes: async (ctx, layout) => volumesResult(ctx, await layout()),
  faces: async (ctx, layout) => facesResult(ctx, await layout()),
  orientations: (ctx) => orientations(ctx),
  policy: (ctx) => policy(ctx),
  "model-parity-drc": (ctx) => modelParityDrc(ctx),
}

/** The layout checks on the final board, in `layoutCheckNames`' order for the board's profile. */
export async function layoutChecks(ctx: CheckContext): Promise<readonly CheckResult[]> {
  let inputs: Promise<LayoutCheckInputs> | undefined
  const layout = (): Promise<LayoutCheckInputs> => (inputs ??= layoutCheckInputs(ctx.config))
  const out: CheckResult[] = []
  for (const name of await layoutCheckNames(ctx.config)) {
    const run = LAYOUT_CHECKS[name]
    if (run === undefined) throw new Error(`layoutChecks: no check is registered under "${name}" (tools/pcb/run-checks-layout.ts LAYOUT_CHECKS); a listed check that cannot run would read as absent`)
    out.push(await guarded(name, () => run(ctx, layout)))
  }
  return out
}
