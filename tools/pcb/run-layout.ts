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
import { panelFor, prepareSeedInput, seedPlacement, stageBoard } from "./run-stage.ts"

export { prepareSeedInput, requireSeedLocks, seedPlacement } from "./run-stage.ts"
export { TASK_9_CHECKS } from "./run-checks.ts"

const REPO_ROOT = path.resolve(import.meta.dir, "../..")
export const RUNS_DIR = "runs"
export const MANIFEST_FILE = "run.json"
/** The pour the brief names: GND on the back copper. */
const POUR = { net: "GND", layer: "B.Cu" } as const

export interface RunOptions {
  /** The repository root the engine and its invocation record are under. Tests point it elsewhere. */
  readonly repoRoot?: string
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
  const pourArgv = fill(engine, pourT, { input: placement, output: poured, net: POUR.net, layer: POUR.layer })
  checkArgv(zonePolicy, pourArgv.slice(2), policy, false)
  const pour = runStep("pour", pourArgv, path.join(engine.repoRoot, pourT.cwd), logDir)
  chain.steps.push(record(pour, pourT, null))
  if (pour.exit !== 0 || !fs.existsSync(poured)) {
    chain.stoppedAt = `pour: route_planes.py exited ${String(pour.exit)}`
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

async function runOne(config: PcbBoardConfig, engine: Engine, seed: number, set: InputSet, approval: LayoutRun["approval"]): Promise<LayoutRun> {
  const dir = path.join(config.dir, RUNS_DIR, String(seed))
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(path.join(dir, "logs"), { recursive: true })
  const seedInput = seedInputBoard(config)
  const prepared = await prepareSeedInput(config, dir, engine.repoRoot)
  const chain: Chain = { steps: [], placementGrade: null, stoppedAt: null, checks: [], candidate: null }
  const seeded = await seedPlacement(config, prepared, seed, dir, engine.repoRoot)
  chain.steps.push(record(seeded.step, { operation: "seeding", label: "seed from the intent, discarding the existing placement" }, seeded.deviation))
  await routeAndCheck(config, engine, seeded.board, dir, chain)
  const checks = chain.stoppedAt === null ? chain.checks : stoppedChecks(chain.stoppedAt, await layoutCheckNames(config))
  const run: LayoutRun = {
    schema: 1, board: config.dir, seed, dir, engineCommit: engine.commit, kicadCli: defaultKicadCli(), approval, seedInputBoard: seedInput,
    prepared: { ownerPlacedLocked: prepared.ownerPlaced, flippedToBlockSide: prepared.flipped },
    inputs: chain.candidate === null ? set.roles : withBoard(set, chain.candidate),
    steps: chain.steps, placementGrade: chain.placementGrade, stoppedAt: chain.stoppedAt,
    checks, verdict: verdictOf(checks, chain.stoppedAt !== null), candidate: chain.candidate,
  }
  fs.writeFileSync(path.join(dir, MANIFEST_FILE), `${JSON.stringify(run, null, 2)}\n`)
  return run
}

export async function runLayout(config: PcbBoardConfig, seeds: readonly number[], options: RunOptions = {}): Promise<LayoutRun[]> {
  const engine = loadEngine(options.repoRoot ?? REPO_ROOT)
  const bound = verifyApproval(config)
  if (seeds.length === 0) throw new Error("no seeds given; a run makes one candidate per seed")
  if (new Set(seeds).size !== seeds.length) throw new Error(`seeds ${seeds.join(" ")} repeat one; each seed is one candidate directory`)
  for (const seed of seeds) {
    if (!Number.isInteger(seed) || seed < 0) throw new Error(`seed ${seed} is not a non-negative integer`)
    const manifest = path.join(config.dir, RUNS_DIR, String(seed), MANIFEST_FILE)
    if (fs.existsSync(manifest)) throw new Error(`${manifest} exists; a finished run is not overwritten. Remove ${path.dirname(manifest)} to run seed ${seed} again.`)
  }
  const set = await inputSet(config)
  const record = path.join(config.dir, APPROVAL_FILE)
  const approval = { record, sha256: sha256Text(fs.readFileSync(record)), bound: Object.fromEntries(bound) }
  const runs: LayoutRun[] = []
  for (const seed of seeds) runs.push(await runOne(config, engine, seed, set, approval))
  return runs
}
