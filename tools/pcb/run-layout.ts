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
 *  4. pour GND on B.Cu (`route_planes.py`); 5. route every net with the fab floor (`route.py`);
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
import { runChecks, stoppedChecks, verdictOf, type CheckResult, type Verdict } from "./run-checks.ts"
import { layoutCheckNames } from "./run-checks-layout.ts"
import { panelFor, prepareSeedInput, seedPlacement, stageBoard, type PreparedInput } from "./run-stage.ts"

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
}

const record = (s: StepResult, t: { operation: string; label: string } | null, deviation: string | null): StepRecord =>
  ({ name: s.name, argv: s.argv, cwd: s.cwd, exit: s.exit, log: s.log, template: t === null ? null : { operation: t.operation, label: t.label }, deviation })

interface Chain {
  readonly steps: StepRecord[]
  placementGrade: LayoutRun["placementGrade"]
  stoppedAt: string | null
  checks: readonly CheckResult[]
  candidate: string | null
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

  const steps = path.join(dir, "steps")
  fs.mkdirSync(steps, { recursive: true })
  const zonePolicy = operationPolicy(policy, "zone-refill")
  const pourT = template(engine, "zone-refill", "create an unfilled pour on B.Cu")
  const poured = path.join(steps, "poured.kicad_pcb")
  const net = pourNet(config)
  const pourArgv = fill(engine, pourT, { input: placement, output: poured, net, layer: POUR_LAYER })
  checkArgv(zonePolicy, pourArgv.slice(2), policy, false)
  const pour = runStep("pour", pourArgv, path.join(engine.repoRoot, pourT.cwd), logDir)
  chain.steps.push(record(pour, pourT, null))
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
  const routeArgv = [...fill(engine, { ...routeT, template: routeT.template.slice(0, netsAt) }, { input: poured, output: routed }), "--nets", "*", "--fab-overrides", config.fabFloor]
  checkArgv(operationPolicy(policy, "route"), routeArgv.slice(2), policy, true)
  const route = runStep("route", routeArgv, path.join(engine.repoRoot, routeT.cwd), logDir)
  chain.steps.push(record(route, routeT, 'the template\'s "--nets {net1} {net2}" (the preflight fixture\'s two nets) is "--nets *", every net; "--fab-overrides <fab floor>" is appended, placement-policy.json route.required'))
  if (route.exit !== 0 || !fs.existsSync(routed)) {
    chain.stoppedAt = `route: route.py exited ${String(route.exit)}`
    return
  }

  const final = stageBoard(config, routed, path.join(dir, "final"))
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
    engineProjects: [{ label: "pour", project: path.join(steps, "poured.kicad_pro") }, { label: "route", project: path.join(steps, "routed.kicad_pro") }],
    engineLogs: [{ label: "pour", output: pour.output }, { label: "route", output: route.output }],
    enginePython: engine.python, engineDir: engine.dir,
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

/** A run's engine half: from a preflighted seed input to the run's record. `runLayout` writes the record as `run.json`. */
export type EngineHalf = (config: PcbBoardConfig, preflight: LayoutPreflight) => Promise<LayoutRun>

/** The pinned engine's half: seed, grade, pour, route, refill and the checks (steps 2-7 of the module comment). */
export function engineHalfOf(engine: Engine): EngineHalf {
  return async (config, pre) => {
    const chain: Chain = { steps: [], placementGrade: null, stoppedAt: null, checks: [], candidate: null }
    const seeded = await seedPlacement(config, pre.prepared, pre.seed, pre.dir, engine.repoRoot)
    chain.steps.push(record(seeded.step, { operation: "seeding", label: "seed from the intent, discarding the existing placement" }, seeded.deviation))
    await routeAndCheck(config, engine, seeded.board, pre.dir, chain)
    const checks = chain.stoppedAt === null ? chain.checks : stoppedChecks(chain.stoppedAt, await layoutCheckNames(config))
    return {
      schema: 1, board: config.dir, seed: pre.seed, dir: pre.dir, engineCommit: engine.commit, kicadCli: defaultKicadCli(), approval: pre.approval,
      seedInputBoard: pre.seedInputBoard,
      prepared: { ownerPlacedLocked: pre.prepared.ownerPlaced, flippedToBlockSide: pre.prepared.flipped },
      inputs: chain.candidate === null ? pre.inputs.roles : withBoard(pre.inputs, chain.candidate),
      steps: chain.steps, placementGrade: chain.placementGrade, stoppedAt: chain.stoppedAt,
      checks, verdict: verdictOf(checks, chain.stoppedAt !== null), candidate: chain.candidate,
    }
  }
}

/**
 * One candidate per seed: `preflightLayout`, then the engine half, then `run.json`. The engine is loaded and the
 * approval and every seed checked before any seed's directory is written. `options.engineHalf` replaces the engine
 * half (the size search's tests pass a stub; the engine is then not loaded); without it the pinned engine runs.
 */
export async function runLayout(config: PcbBoardConfig, seeds: readonly number[], options: RunOptions = {}): Promise<LayoutRun[]> {
  const half = options.engineHalf ?? engineHalfOf(loadEngine(options.repoRoot ?? REPO_ROOT))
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
