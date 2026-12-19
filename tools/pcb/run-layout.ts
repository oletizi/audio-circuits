/**
 * THE COMMITTED LAYOUT RUNNER (plan 2 Task 8), in place of the phase-1 probe scripts
 * (`docs/superpowers/plans/2026-11-12-agent-pcb-place-and-route-phase-1-execution/task-10-probe/scripts/run-probe.py`,
 * whose logic this ports). `runLayout(config, seeds)` makes one candidate per seed under `<board-dir>/runs/<seed>/`
 * (gitignored, controller ruling R32) and writes its `run.json` manifest:
 *
 *  1. seed input: the committed, anchored board staged, its owner-placed parts locked (R30) and its side-declaring
 *     blocks' parts put on their side (R33) (`./run-stage.ts`);
 *  2. seed: `place_seed.py` against the intent resolved on that input, unlocked parts only;
 *  3. grade the placement: an EARLY REPORT, recorded and deciding nothing (the probe's gate is Task 9's policy check);
 *     then, on a board whose pcb-board.json declares `routeKeepouts`, the KEEP-OUT STEP (G370, `./route-keepouts.ts`):
 *     a rule area forbidding tracks and vias over each named placed part, drawn on a copy of the placement that the
 *     pour and route start from, refused before anything is written unless the policy lists `route-keepout`;
 *  4. pour GND on B.Cu (`route_planes.py`); 5. route with the fab floor (`route.py`): the fine-pitch parts' ties,
 *     then their other nets (`./route-order.ts`), then every net, then a closing pass over only the nets still open,
 *     as KiCad DRC finds them on the whole-board pass's board (`./run-closing.ts`, `./closing-scope.ts`, R34f, R36);
 *  6. refill (`kicad-cli pcb drc --refill-zones --save-board`) on the routed board staged beside the canonical project;
 *  7. the checks on the final routed board (`./run-checks.ts`), Task 9's listed as not implemented (R31).
 *
 * BEFORE ANYTHING IS WRITTEN it refuses: an engine with no stamp (`make krt`), an invocation record from another
 * engine (`make krt-preflight`), and an approval record that does not match the criteria files (`./approval-record.ts`).
 * Every argv starts from `build/krt/invocations.json`'s template for that operation and is held to the approved
 * policy's flag lists (`./policy-flags.ts`); each change to a template is recorded in the manifest with its reason.
 *
 * TWO HALVES (h7 Seed bench board plan, Task 10). `preflightLayout` is everything before the placement engine's own
 * call - the approval, the seed's directory, step 1 and the input set - and `engineHalfOf(engine)` is steps 2-7.
 * `runLayout` runs the one, then the other, then writes `run.json`; `RunOptions.engineHalf` replaces the second, which
 * is how the size search's tests run this runner's own pre-engine code without the engine.
 *
 * A seed whose `run.json` exists is refused rather than overwritten; `./run-layout-cli.ts` skips such seeds, which is
 * what makes a batch resumable. A seed directory without one is an interrupted run and is replaced.
 *
 * NOTHING HERE IS A VERDICT ON A LAYOUT. `verdict` is the conjunction of the checks; whether a layout is acceptable is
 * the owner's (EVALUATING-DRAWINGS.md).
 */
import fs from "node:fs"
import path from "node:path"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { APPROVAL_FILE, verifyApproval } from "./approval-record.ts"
import type { PcbBoardConfig } from "./board-config.ts"
import { fill, loadEngine, runStep, template, type Engine, type StepResult } from "./engine-invocations.ts"
import { GRADER_EXITS, grade } from "./grade-cli.ts"
import { inputSet, seedInputBoard, sha256Text, withBoard, type InputEntry, type InputSet, type PresentInput } from "./input-set.ts"
import { argvProblems, checkArgv, operationPolicy, UNLISTED } from "./policy-flags.ts"
import { declaredRunCheckNames, runChecks, stoppedChecks, verdictOf, type CheckResult, type Verdict } from "./run-checks.ts"
import { layoutCheckNames } from "./run-checks-layout.ts"
import { FINE_PITCH_FLOOR_KEY, finePassGridStep, finePasses, firstPassVerdict, GRID_STEP_FLAG, literalNetPattern, routeOrder, secondPassNets } from "./route-order.ts"
import { drcOpenNets } from "./closing-scope.ts"
import { closingStep, CLOSING_STEP } from "./run-closing.ts"
import { panelFor, prepareSeedInput, seedPlacement, stageBoard, type PreparedInput } from "./run-stage.ts"
import { runVias } from "./select-candidate.ts"
import { preflightPolicyChecks } from "./policy-preflight.ts"
import { effectiveRouteFlags, literalRouteNote, routeArgv as heldRouteArgv, wholeBoardRouteFlags } from "./route-argv.ts"
import { drawRouteKeepouts, requireRouteKeepoutPolicy, ROUTE_KEEPOUT_STEP, type AppliedRouteKeepout } from "./route-keepouts.ts"

export { prepareSeedInput, requireSeedLocks, seedPlacement } from "./run-stage.ts"
export { TASK_9_CHECKS } from "./run-checks.ts"

const REPO_ROOT = path.resolve(import.meta.dir, "../..")
export const RUNS_DIR = "runs"
export const MANIFEST_FILE = "run.json"
/** The pour the brief names: the board's ground net on the back copper. */
const POUR_LAYER = "B.Cu"

/**
 * THE POUR NET FOR A BOARD THAT DECLARES NO `pourSubject`, NAMED BOARD BY BOARD (h7 Seed bench board plan, Task 10
 * fix round 3). Until then the runner poured a hard-coded "GND" on every board; the bench's ground net is "/GND", so
 * route_planes.py found no such net, wrote nothing and every check after the pour refused.
 *
 * The pour net is now `pourSubject.groundNet` from the board's `pcb-board.json`. The h7 Seed prototype (the box
 * version) declares no `pourSubject`, and its files may not be edited on this branch (the bench plan's Global
 * Constraints), so its pour net is stated HERE, as an explicit per-board choice, and is the "GND" it was always given,
 * so its runner behaviour does not change. NOTE: the box board's ground net is also "/GND", so a box run still finds
 * no "GND" and stops at the pour, as it did before this change; declaring `pourSubject` in its `pcb-board.json`
 * (when the box is resumed) supersedes this entry, which should then be deleted. Any other board without a
 * `pourSubject` is refused by name: no pour net is defaulted.
 */
export const POUR_NET_WITHOUT_POUR_SUBJECT: Readonly<Record<string, string>> = { "h7-seed-prototype": "GND" }

/**
 * THE ENGINE FLAGS THAT KEEP THE FAB STANDARD (controller ruling R27). `--no-fix-drc-settings` stops route.py and
 * route_planes.py (both take it: py_router/fix_kicad_drc_settings.py add_drc_fix_args, a store_true flag) from rewriting
 * the .kicad_pro beside their output down to what they routed, which relaxes the board's fab floors. The runner passes
 * such a flag on an engine step ONLY when the board's approved placement-policy.json lists it for that step's operation
 * (`required` or `allowed`): the policy decides, board by board, and a board whose policy does not list it is run as
 * before. This names the class of flag, not any board.
 */
export const FAB_STANDARD_KEEPING_FLAGS = ["--no-fix-drc-settings"] as const

/** The fab-standard-keeping flags the policy lists for `operation`, in `FAB_STANDARD_KEEPING_FLAGS` order. */
export function fabKeepingFlags(policy: string, operation: string): readonly string[] {
  const listed = operationPolicy(policy, operation)
  const names = new Set([...listed.required, ...listed.allowed].map((f) => f.flag))
  return FAB_STANDARD_KEEPING_FLAGS.filter((flag) => names.has(flag))
}

const keepingNote = (flags: readonly string[], operation: string): string | null =>
  flags.length === 0 ? null : `appended ${flags.join(" ")}: the approved placement-policy.json lists it for ${operation}, and it keeps the engine from relaxing the project's fab floors (ruling R27)`

/** The net the run pours on B.Cu: the board's declared ground net, or its named entry above; otherwise refused. */
export function pourNet(config: PcbBoardConfig): string {
  if (config.pourSubject !== undefined) return config.pourSubject.groundNet
  const named = POUR_NET_WITHOUT_POUR_SUBJECT[config.basename]
  if (named !== undefined) return named
  throw new Error(
    `${config.dir}/pcb-board.json declares no "pourSubject", so the run has no ground net to pour on ${POUR_LAYER}. Declare ` +
      '"pourSubject": { "groundNet", "supplyNet", "icReference" } with the net named as the board names it (e.g. "/GND"). ' +
      "It is not defaulted: a guessed net that is not on the board makes the pour write nothing and every later check refuse.",
  )
}

export interface RunOptions {
  /** The repository root the engine and its invocation record are under. Tests point it elsewhere. */
  readonly repoRoot?: string
  /** Replaces the engine half of `runLayout` (`EngineHalf`); the size search's tests pass a stub. */
  readonly engineHalf?: EngineHalf
  /**
   * A board already placed (a `placement/` board of an earlier run): the engine half then does not seed, and runs the
   * grade, pour, route, refill and checks on this board instead (Task 10 fix round 4, for proving the post-placement
   * steps without hours of seeding). One seed only; the run's record names the board and its sha256 in place of the
   * seeding step. Not with `engineHalf`.
   */
  readonly fromPlacement?: string
}

export interface StepRecord {
  readonly name: string
  readonly argv: readonly string[]
  readonly cwd: string
  readonly exit: number | null
  readonly log: string
  /** The `build/krt/invocations.json` template the argv was made from. */
  readonly template: { readonly operation: string; readonly label: string } | null
  /** What the argv changes from that template, and why; `null` when it is the template filled in. */
  readonly deviation: string | null
}

export interface LayoutRun {
  readonly schema: 1
  readonly board: string
  readonly seed: number
  readonly dir: string
  readonly engineCommit: string
  readonly kicadCli: string
  readonly approval: { readonly record: string; readonly sha256: string; readonly bound: Readonly<Record<string, string>> }
  readonly seedInputBoard: PresentInput
  readonly prepared: { readonly ownerPlacedLocked: readonly string[]; readonly flippedToBlockSide: readonly string[] }
  readonly inputs: Readonly<Record<string, InputEntry>>
  readonly steps: readonly StepRecord[]
  readonly placementGrade: { readonly exit: number | null; readonly meaning: string; readonly log: string } | null
  readonly stoppedAt: string | null
  readonly checks: readonly CheckResult[]
  readonly verdict: Verdict
  readonly candidate: string | null
  /** The keep-outs drawn before routing (G370, `./route-keepouts.ts`): empty when the board declares none. */
  readonly routeKeepouts: readonly AppliedRouteKeepout[]
  /**
   * G371: the vias on the final board (`./select-candidate.ts` runVias), whatever the verdict; null only when there is
   * no final board or it could not be counted, and `viasNote` says which.
   */
  readonly vias: number | null
  readonly viasNote: string
  /** G376: the board's effective literal route flags and whole-board flags (`./route-argv.ts`), null with no policy. */
  readonly routeFlags: ReturnType<typeof effectiveRouteFlags> | null
}

const record = (s: StepResult, t: { operation: string; label: string } | null, deviation: string | null): StepRecord =>
  ({ name: s.name, argv: s.argv, cwd: s.cwd, exit: s.exit, log: s.log, template: t === null ? null : { operation: t.operation, label: t.label }, deviation })

interface Chain {
  readonly steps: StepRecord[]
  placementGrade: LayoutRun["placementGrade"]
  stoppedAt: string | null
  /** A step refused by name while the run carried on (the closing pass, review I-1): the verdict is "fail". */
  refused: string | null
  checks: readonly CheckResult[]
  candidate: string | null
  routeKeepouts: readonly AppliedRouteKeepout[]
}

const meaningOf = (exit: number | null): string => (exit === null ? "the grader did not run" : GRADER_EXITS[exit] ?? "unknown exit")

/** Steps 3-7 on a seeded board. Fills `chain`; returns early, with `stoppedAt` set, at the first step that fails. */
async function routeAndCheck(config: PcbBoardConfig, engine: Engine, seeded: string, dir: string, chain: Chain): Promise<void> {
  const { intent, rules, policy } = config
  if (intent === undefined || rules === undefined || policy === undefined) throw new Error(`${config.dir}: intent, rules and policy are required`)
  const logDir = path.join(dir, "logs")
  const placement = stageBoard(config, seeded, path.join(dir, "placement"))

  const early = grade(engine.repoRoot, placement, intent, rules, path.join(dir, "placement-grade"), [], await panelFor(config, placement))
  fs.writeFileSync(path.join(logDir, "placement-grade.log"), early.output)
  chain.placementGrade = { exit: early.status, meaning: meaningOf(early.status), log: path.join(logDir, "placement-grade.log") }

  // THE KEEP-OUT STEP (G370, ./route-keepouts.ts): on a copy of the placement, before the pour and the route.
  let pourInput = placement
  if ((config.routeKeepouts ?? []).length > 0) {
    requireRouteKeepoutPolicy(config)
    const kept = stageBoard(config, placement, path.join(dir, ROUTE_KEEPOUT_STEP))
    try {
      const drawn = drawRouteKeepouts(config, kept, logDir)
      const note = `NOT AN ENGINE TEMPLATE: the keep-out step (G370), KiCad's pcbnew deriving the region from the placed board; its argv is held to placement-policy.json operations.route-keepout, and the rule area is written onto ${kept}`
      for (const r of drawn.runs) chain.steps.push({ ...r, template: null, deviation: note })
      chain.routeKeepouts = drawn.applied
    } catch (error) {
      chain.stoppedAt = `${ROUTE_KEEPOUT_STEP}: ${error instanceof Error ? error.message : String(error)}`
      return
    }
    pourInput = kept
  }

  const steps = path.join(dir, "steps")
  fs.mkdirSync(steps, { recursive: true })
  const zonePolicy = operationPolicy(policy, "zone-refill")
  const pourT = template(engine, "zone-refill", "create an unfilled pour on B.Cu")
  const poured = path.join(steps, "poured.kicad_pcb")
  const net = pourNet(config)
  const pourKeep = fabKeepingFlags(policy, "zone-refill")
  const pourArgv = [...fill(engine, pourT, { input: pourInput, output: poured, net, layer: POUR_LAYER }), ...pourKeep]
  checkArgv(zonePolicy, pourArgv.slice(2), policy, false)
  const pour = runStep("pour", pourArgv, path.join(engine.repoRoot, pourT.cwd), logDir)
  chain.steps.push(record(pour, pourT, keepingNote(pourKeep, "zone-refill")))
  if (pour.exit !== 0 || !fs.existsSync(poured)) {
    // route_planes.py exits 0 having written nothing when the net is not on the board, so the net is named here.
    const absent = fs.existsSync(poured) ? "" : `, wrote no board; the pour net "${net}" on ${POUR_LAYER}${pour.output.includes(`Net '${net}' not found`) ? " is not on the board" : ""} (see ${pour.log})`
    chain.stoppedAt = `pour: route_planes.py exited ${String(pour.exit)}${absent}`
    return
  }

  const routeT = template(engine, "routing", "route the fixture nets")
  const netsAt = routeT.template.indexOf("--nets")
  if (netsAt < 0 || routeT.template.slice(netsAt).join(" ") !== "--nets {net1} {net2}") {
    throw new Error(`${routeT.label}: the recorded template no longer ends "--nets {net1} {net2}"; the runner's one change to it is to route every net, and it will not guess another`)
  }
  const routed = path.join(steps, "routed.kicad_pcb")
  const routeKeep = fabKeepingFlags(policy, "route")
  // Every pass's argv (fine-pitch, whole-board, closing) carries the route policy's literal required flags, G371's
  // --via-cost 1500 among them (./route-argv.ts), and each pass's record says so through `keepRoute`.
  const routeArgvFor = (input: string, output: string, nets: readonly string[], extra: readonly string[]): string[] =>
    heldRouteArgv(policy, config.basename, fill(engine, { ...routeT, template: routeT.template.slice(0, netsAt) }, { input, output }), nets, config.fabFloor, routeKeep, extra)
  const literalNote = literalRouteNote(policy, config.basename).replace(/^; /, "")
  const keepRoute = [literalNote === "" ? null : literalNote, keepingNote(routeKeep, "route")].filter((n) => n !== null).join("; ") || null
  // FINE-PITCH NETS FIRST (ruling R33 step 5, ./route-order.ts): the nets on the board's fine-pitch parts, measured
  // from the placed board, are routed before the rest so their escapes are not walled in. The whole-board pass routes
  // every OTHER net on their output: each net a fine-pitch pass fully connected is excluded by a "!" pattern, which
  // route.py treats as hands-off (ruling R33c, ./route-order.ts firstPassVerdict / secondPassNets).
  // TIES FIRST (CR-BENCH-ROUTE-TIES): a fine-pitch net that ties two of a part's pads round another pad is routed in a
  // pass of its own, and then the fine-pitch pass routes ALL the fine-pitch nets, the ties among them: a tie already
  // connected is in that pass's scope, so its summary accounts for it whether the pass left it alone or ripped and
  // re-routed it, and that summary alone decides what the whole-board pass excludes. The fine-pitch passes carry the
  // approved policy's grid step when it lists one (CR-BENCH-ROUTE-GRID, G338).
  const order = routeOrder(poured, config.fabFloor, net)
  const gridStep = finePassGridStep(policy)
  const gridArgs = gridStep === null ? [] : [GRID_STEP_FLAG, gridStep]
  const parts = order.fineParts.map((p) => `${p.ref} ${p.pitchMm}`).join(", ")
  let routeInput = poured
  let secondNets: readonly string[] = ["*"]
  let secondNote = `; no fine-pitch pass, the board has no part with a pad pitch below ${order.thresholdMm} mm and a routable net`
  const routeLogs: { readonly label: string; readonly output: string }[] = []
  const routeProjects: { readonly label: string; readonly project: string }[] = []
  for (const pass of finePasses(order)) {
    const out = path.join(steps, `routed-${pass.name.replace(/^route-/, "")}.kicad_pcb`)
    const argv = routeArgvFor(routeInput, out, pass.nets.map(literalNetPattern), gridArgs)
    const result = runStep(pass.name, argv, path.join(engine.repoRoot, routeT.cwd), logDir)
    const which = pass.name === "route-fine-pitch-ties"
      ? `the ${pass.nets.length} fine-pitch net(s) that tie two pads of one part round another of its pads (tools/pcb/route-order.ts tiesOf, CR-BENCH-ROUTE-TIES)`
      : `the ${pass.nets.length} net(s) on the board's fine-pitch parts${order.tieNets.length > 0 ? ", the ties included" : ""}`
    const passNote = `FINE-PITCH PASS: the template's "--nets {net1} {net2}" is ${which} (pad pitch below the fab floor's ${FINE_PITCH_FLOOR_KEY} ${order.thresholdMm} mm: ${parts}), less the pour net; "--fab-overrides <fab floor>" is appended, placement-policy.json route.required${gridStep === null ? "" : `; "${GRID_STEP_FLAG} ${gridStep}" is appended here, as on every fine-pitch pass and the closing pass (the whole-board pass only where route.per_board names this board, G376), placement-policy.json route.allowed`}`
    chain.steps.push(record(result, routeT, [passNote, keepRoute].filter((n) => n !== null).join("; ")))
    routeLogs.push({ label: pass.name, output: result.output })
    routeProjects.push({ label: pass.name, project: out.replace(/\.kicad_pcb$/, ".kicad_pro") })
    if (result.exit !== 0 || !fs.existsSync(out)) {
      chain.stoppedAt = `${pass.name}: route.py exited ${String(result.exit)}`
      return
    }
    routeInput = out
    // The last fine-pitch pass routes every fine-pitch net, so its own summary is the verdict the exclusions come from.
    const verdict = firstPassVerdict(pass.nets, result.output, result.log)
    secondNets = secondPassNets(verdict.connected)
    secondNote = `, on the fine-pitch passes' output, less the ${verdict.connected.length} net(s) the last of them fully connected (from its JSON_SUMMARY_MIN), each a "!" pattern route.py leaves untouched (R33c); the ${verdict.open.length} it left open are routed here${verdict.open.length > 0 ? ` (${verdict.open.join(", ")})` : ""}`
  }
  // G376: a board's own whole-board flags (the seed board's --grid-step 0.05), from the policy's per_board entry.
  const wholeBoard = wholeBoardRouteFlags(policy, config.basename)
  const routeArgv = routeArgvFor(routeInput, routed, secondNets, wholeBoard)
  const route = runStep("route", routeArgv, path.join(engine.repoRoot, routeT.cwd), logDir)
  const routeNote = `the template's "--nets {net1} {net2}" (the preflight fixture's two nets) is "--nets *", every net${secondNote}; "--fab-overrides <fab floor>" is appended, placement-policy.json route.required${wholeBoard.length === 0 ? "" : `; "${wholeBoard.join(" ")}" is appended to this whole-board pass, placement-policy.json route.per_board.${config.basename}.whole_board (its reason names the owner decision)`}`
  chain.steps.push(record(route, routeT, [routeNote, keepRoute].filter((n) => n !== null).join("; ")))
  routeLogs.push({ label: "route", output: route.output })
  routeProjects.push({ label: "route", project: path.join(steps, "routed.kicad_pro") })
  if (route.exit !== 0 || !fs.existsSync(routed)) {
    chain.stoppedAt = `route: route.py exited ${String(route.exit)}`
    return
  }

  // THE CLOSING PASS (R34f, R34h, R36, ./run-closing.ts): no grid - not run, open nets unread; open nets that cannot all
  // be named - refused by name, and the run carries on to the checks with verdict "fail"; nothing open - not run; else
  // only the open nets, at the policy's grid, every other net hands-off. The open nets are KiCad DRC's on the
  // whole-board pass's board, staged beside the canonical project as the final board is (./closing-scope.ts).
  const closing = closingStep(
    { routed, gridStep, steps, cwd: path.join(engine.repoRoot, routeT.cwd), logDir, template: { operation: routeT.operation, label: routeT.label }, keepNote: keepRoute },
    { argvFor: routeArgvFor, run: runStep, openNets: (board, all) => drcOpenNets(stageBoard(config, board, path.join(dir, "closing-scope")), all) },
  )
  if (closing.scopeStep !== null) chain.steps.push(closing.scopeStep)
  chain.steps.push(closing.step)
  if (closing.ran !== null) {
    routeLogs.push({ label: CLOSING_STEP, output: closing.ran.output })
    routeProjects.push({ label: CLOSING_STEP, project: closing.ran.project })
  }
  chain.refused = closing.refused
  if (closing.stoppedAt !== null) {
    chain.stoppedAt = closing.stoppedAt
    return
  }
  const closed = closing.board

  const final = stageBoard(config, closed, path.join(dir, "final"))
  const refillT = template(engine, "zone-refill", "refill zones and save the board (kicad-cli, not the engine)")
  const refillArgv = [...fill(engine, refillT, { report: path.join(dir, "final", "refill-drc.rpt"), board: final })]
  const cli = defaultKicadCli()
  const recorded = refillArgv[0]
  refillArgv[0] = cli
  // Held to zone-refill's lists like every other step. A flag the policy only fails to LIST (the template's
  // `--output {report}`, which writes the report the isolated-copper check reads) is run and recorded as a named
  // deviation on this step; anything else - a forbidden flag, a wrong value, a required flag missing - refuses.
  const refillProblems = argvProblems(zonePolicy, refillArgv.slice(1), true)
  const blocking = refillProblems.filter((p) => !p.endsWith(UNLISTED))
  if (blocking.length > 0) throw new Error(`the refill argv is out of the approved policy (${policy} zone-refill):\n  ${blocking.join("\n  ")}`)
  const refill = runStep("refill", refillArgv, path.join(engine.repoRoot, refillT.cwd), logDir)
  const refillDeviations = [
    ...refillProblems.map((p) => `OUT OF POLICY: ${p} in placement-policy.json operations.zone-refill; it is build/krt/invocations.json's template flag, kept because it writes the refill report the isolated-copper check reads, and only the owner's approval path can list it`),
    ...(recorded === cli ? [] : [`argv[0] is this machine's kicad-cli (${cli}), not the recorded ${String(recorded)}`]),
  ]
  chain.steps.push(record(refill, refillT, refillDeviations.length === 0 ? null : refillDeviations.join("; ")))
  if (refill.exit !== 0) {
    chain.stoppedAt = `refill: kicad-cli exited ${String(refill.exit)}`
    return
  }
  chain.candidate = final
  chain.checks = await runChecks({
    config, repoRoot: engine.repoRoot, final, placement, panel: await panelFor(config, final), logDir,
    engineProjects: [{ label: "pour", project: path.join(steps, "poured.kicad_pro") }, ...routeProjects],
    engineLogs: [{ label: "pour", output: pour.output }, ...routeLogs],
    enginePython: engine.python, engineDir: engine.dir, routeKeepouts: chain.routeKeepouts,
  })
}

/**
 * A RUN'S PRE-ENGINE HALF, everything up to the placement engine's own call (h7 Seed bench board plan, Task 10):
 * the approval verified, the seed's directory made, the committed board staged and prepared (`prepareSeedInput`:
 * owner-placed parts locked, sides and rotations set, then the lock check), and the input set bound. The size
 * search's integration test runs this, the runner's own code, at two candidate sizes.
 */
export interface LayoutPreflight {
  readonly seed: number
  /** `<board-dir>/runs/<seed>`, emptied and made. */
  readonly dir: string
  readonly approval: LayoutRun["approval"]
  readonly seedInputBoard: PresentInput
  /** The staged, prepared seed input (`seedInput` is `prepared.board`). */
  readonly prepared: PreparedInput
  readonly seedInput: string
  readonly inputs: InputSet
}

function requireSeedsRunnable(config: PcbBoardConfig, seeds: readonly number[]): void {
  if (seeds.length === 0) throw new Error("no seeds given; a run makes one candidate per seed")
  if (new Set(seeds).size !== seeds.length) throw new Error(`seeds ${seeds.join(" ")} repeat one; each seed is one candidate directory`)
  for (const seed of seeds) {
    if (!Number.isInteger(seed) || seed < 0) throw new Error(`seed ${seed} is not a non-negative integer`)
    const manifest = path.join(config.dir, RUNS_DIR, String(seed), MANIFEST_FILE)
    if (fs.existsSync(manifest)) throw new Error(`${manifest} exists; a finished run is not overwritten. Remove ${path.dirname(manifest)} to run seed ${seed} again.`)
  }
}

export async function preflightLayout(config: PcbBoardConfig, seed: number, options: RunOptions = {}): Promise<LayoutPreflight> {
  const bound = verifyApproval(config)
  // Refused here, before hours of seeding, rather than at the pour.
  pourNet(config)
  preflightPolicyChecks(config)
  requireSeedsRunnable(config, [seed])
  const inputs = await inputSet(config)
  const record = path.join(config.dir, APPROVAL_FILE)
  const approval = { record, sha256: sha256Text(fs.readFileSync(record)), bound: Object.fromEntries(bound) }
  const dir = path.join(config.dir, RUNS_DIR, String(seed))
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(path.join(dir, "logs"), { recursive: true })
  const seedInput = seedInputBoard(config)
  const prepared = await prepareSeedInput(config, dir, options.repoRoot ?? REPO_ROOT)
  return { seed, dir, approval, seedInputBoard: seedInput, prepared, seedInput: prepared.board, inputs }
}

/** `runVias`, with a board that cannot be counted recorded as such rather than losing the run's record. */
function viasOf(final: string | null, stoppedAt: string | null): { readonly vias: number | null; readonly viasNote: string } {
  try {
    return runVias(final, stoppedAt)
  } catch (error) {
    return { vias: null, viasNote: `the final board ${String(final)} could not be counted: ${error instanceof Error ? error.message : String(error)}` }
  }
}

/** A run's engine half: from a preflighted seed input to the run's record. `runLayout` writes the record as `run.json`. */
export type EngineHalf = (config: PcbBoardConfig, preflight: LayoutPreflight) => Promise<LayoutRun>

/** The pinned engine's half: seed, grade, pour, route, refill and the checks (steps 2-7 of the module comment). */
export function engineHalfOf(engine: Engine, fromPlacement?: string): EngineHalf {
  return async (config, pre) => {
    const chain: Chain = { steps: [], placementGrade: null, stoppedAt: null, refused: null, checks: [], candidate: null, routeKeepouts: [] }
    let placed: string | null
    if (fromPlacement === undefined) {
      const seeded = await seedPlacement(config, pre.prepared, pre.seed, pre.dir, engine.repoRoot)
      const seedingT = { operation: "seeding", label: "seed from the intent, discarding the existing placement" }
      if ("refused" in seeded) {
        // The seeder's own named refusal, carried to run.json (fix round 2, M-a); nothing after seeding runs.
        chain.steps.push(record(seeded.step, seedingT, null))
        chain.stoppedAt = `place-seed: REFUSED: ${seeded.refused}`
        placed = null
      } else {
        chain.steps.push(record(seeded.step, seedingT, seeded.deviation))
        placed = seeded.board
      }
    } else {
      if (!fs.existsSync(fromPlacement)) throw new Error(`fromPlacement ${fromPlacement} does not exist; pass a placed board (an earlier run's placement/<basename>.kicad_pcb)`)
      const sha = sha256Text(fs.readFileSync(fromPlacement))
      chain.steps.push({
        name: "place-seed", argv: [], cwd: pre.dir, exit: null, log: "", template: null,
        deviation: `NOT RUN: the placement was taken from ${fromPlacement} (sha256 ${sha}), RunOptions.fromPlacement; this run proves the steps after seeding, not a placement`,
      })
      placed = fromPlacement
    }
    if (placed !== null) await routeAndCheck(config, engine, placed, pre.dir, chain)
    const counted = viasOf(chain.candidate, chain.stoppedAt)
    const checks = chain.stoppedAt === null ? chain.checks : stoppedChecks(chain.stoppedAt, [...declaredRunCheckNames(config), ...(await layoutCheckNames(config))])
    return {
      schema: 1, board: config.dir, seed: pre.seed, dir: pre.dir, engineCommit: engine.commit, kicadCli: defaultKicadCli(), approval: pre.approval,
      seedInputBoard: pre.seedInputBoard,
      prepared: { ownerPlacedLocked: pre.prepared.ownerPlaced, flippedToBlockSide: pre.prepared.flipped },
      inputs: chain.candidate === null ? pre.inputs.roles : withBoard(pre.inputs, chain.candidate),
      steps: chain.steps, placementGrade: chain.placementGrade, stoppedAt: chain.stoppedAt,
      checks, verdict: verdictOf(checks, chain.stoppedAt !== null || chain.refused !== null), candidate: chain.candidate,
      routeKeepouts: chain.routeKeepouts, vias: counted.vias, viasNote: counted.viasNote,
      routeFlags: config.policy === undefined ? null : effectiveRouteFlags(config.policy, config.basename),
    }
  }
}

/**
 * One candidate per seed: `preflightLayout`, then the engine half, then `run.json`. The engine is loaded and the
 * approval and every seed checked before any seed's directory is written. `options.engineHalf` replaces the engine
 * half (the size search's tests pass a stub; the engine is then not loaded); without it the pinned engine runs.
 */
export async function runLayout(config: PcbBoardConfig, seeds: readonly number[], options: RunOptions = {}): Promise<LayoutRun[]> {
  if (options.fromPlacement !== undefined && (options.engineHalf !== undefined || seeds.length !== 1)) {
    throw new Error("fromPlacement runs the engine's own steps after seeding on one placed board: pass exactly one seed and no engineHalf")
  }
  const half = options.engineHalf ?? engineHalfOf(loadEngine(options.repoRoot ?? REPO_ROOT), options.fromPlacement)
  verifyApproval(config)
  requireSeedsRunnable(config, seeds)
  const runs: LayoutRun[] = []
  for (const seed of seeds) {
    const pre = await preflightLayout(config, seed, options)
    const run = await half(config, pre)
    fs.writeFileSync(path.join(pre.dir, MANIFEST_FILE), `${JSON.stringify(run, null, 2)}\n`)
    runs.push(run)
  }
  return runs
}
