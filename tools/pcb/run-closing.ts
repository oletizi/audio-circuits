/**
 * THE RUNNER'S CLOSING STEP (controller rulings R34f, R34h and R36; docs/h7-seed-bench/decisions.md
 * CR-BENCH-ROUTE-CLOSING and CR-BENCH-ROUTE-CLOSING-SCOPE), the code ./run-layout.ts runs after the whole-board pass.
 * It decides, in this order:
 *
 *  1. NO GRID (R34h): the approved policy states no --grid-step, so a closing pass would repeat the whole-board pass's
 *     own grid. Recorded NOT RUN, and the open-net source is NOT ASKED (the box version's case).
 *  2. REFUSED (review I-1, n-3, R36): the open-net source cannot name every open net (./closing-scope.ts: KiCad DRC on
 *     the whole-board pass's board failed, wrote no complete report, or has an unconnected item whose net cannot be
 *     read), or the closing scope cannot be built (an open net not on the board, a "!"-led name, a board that does not
 *     parse). The closing pass is refused by name, the run carries on to refill and every check on the whole-board
 *     pass's board, and the run's verdict is "fail" (./run-layout.ts passes `refused` to verdictOf). It does not throw:
 *     a thrown refusal lost the routed board and its grade, and the size search then recorded the seed as refused
 *     rather than failed.
 *  3. NOT RUN: KiCad DRC finds no unconnected item.
 *  4. RUN: only the open nets, every other net on the board as a "!" pattern (./route-closing.ts), at the policy's grid.
 *
 * UNTIL R36 the open nets came from the whole-board pass's JSON_SUMMARY_MIN, whose name lists route.py caps at 20, and a
 * capped list refused step 2: every candidate with more than 20 open nets never had its closing pass.
 *
 * The engine step, the argv builder and the open-net source are passed in, so the decision is tested on the runner's
 * own code without the engine or KiCad (tests/pcb/run-closing.test.ts).
 */
import fs from "node:fs"
import path from "node:path"
import type { StepResult } from "./engine-invocations.ts"
import type { ClosingScope } from "./closing-scope.ts"
import { boardNets, closingPassNets } from "./route-closing.ts"
import { GRID_STEP_FLAG } from "./route-order.ts"

export const CLOSING_STEP = "route-closing"
/** The scope DRC's own step in run.json (review m-7): kicad-cli on the whole-board pass's staged board. */
export const SCOPE_STEP = "closing-scope"

/** The scope DRC as a run.json step: no engine template, since it is kicad-cli run by the runner itself. */
export interface ScopeRecord {
  readonly name: string
  readonly argv: readonly string[]
  readonly cwd: string
  readonly exit: number | null
  readonly log: string
  readonly template: null
  readonly deviation: string
}

export interface ClosingRecord {
  readonly name: string
  readonly argv: readonly string[]
  readonly cwd: string
  readonly exit: number | null
  readonly log: string
  readonly template: { readonly operation: string; readonly label: string }
  readonly deviation: string
}

export interface ClosingInputs {
  /** The whole-board pass's output board. */
  readonly routed: string
  /** The policy's grid step (route-order.ts finePassGridStep), or null when it states none. */
  readonly gridStep: string | null
  /** Where the closing pass writes `routed-closing.kicad_pcb`, its cwd and its log directory. */
  readonly steps: string
  readonly cwd: string
  readonly logDir: string
  readonly template: { readonly operation: string; readonly label: string }
  /** Appended to the run's note on the step (the fab-standard-keeping flags note), when there is one. */
  readonly keepNote: string | null
}

export interface ClosingDeps {
  /** The runner's route argv builder, held to the approved policy (run-layout.ts routeArgvFor). */
  readonly argvFor: (input: string, output: string, nets: readonly string[], extra: readonly string[]) => string[]
  /** Runs one engine step (engine-invocations.ts runStep). */
  readonly run: (name: string, argv: readonly string[], cwd: string, logDir: string) => StepResult
  /**
   * Every net open on `routed`, of `allNets` (its pads' nets), or a throw naming why the list cannot be complete
   * (./closing-scope.ts drcOpenNets on the board staged beside its project, R36).
   */
  readonly openNets: (routed: string, allNets: readonly string[]) => ClosingScope
}

export interface ClosingOutcome {
  /** The board the run carries on with: the closing pass's output when it ran, else the whole-board pass's. */
  readonly board: string
  readonly step: ClosingRecord
  /**
   * The scope DRC's step, recorded before the closing pass's (review m-7): its kicad-cli argv, exit and report when it
   * ran; the reason when it could not name every open net, not prefixed "REFUSED: " so that the refusal is counted
   * once, on route-closing; and null when it was not asked (no grid, or a board whose nets could not be read).
   */
  readonly scopeStep: ScopeRecord | null
  /** The closing pass's log and project, for the fab-floor checks, when it ran. */
  readonly ran: { readonly output: string; readonly project: string } | null
  /** Set when the closing pass was refused: the run's verdict is "fail". */
  readonly refused: string | null
  /** Set when route.py ran and failed: the run stops here, as at every other route step. */
  readonly stoppedAt: string | null
}

const notRun = (inputs: ClosingInputs, why: string): ClosingRecord =>
  ({ name: CLOSING_STEP, argv: [], cwd: inputs.cwd, exit: null, log: "", template: inputs.template, deviation: `NOT RUN: ${why}` })

export function closingStep(inputs: ClosingInputs, deps: ClosingDeps): ClosingOutcome {
  let scopeStep: ScopeRecord | null = null
  const skip = (why: string, refused: string | null = null): ClosingOutcome =>
    ({ board: inputs.routed, step: refused === null ? notRun(inputs, why) : { ...notRun(inputs, why), deviation: `REFUSED: ${why}` }, scopeStep, ran: null, refused, stoppedAt: null })
  if (inputs.gridStep === null) {
    return skip(`placement-policy.json route.allowed states no ${GRID_STEP_FLAG}, so a closing pass would repeat the whole-board pass's grid; the open nets were not read (R34h)`)
  }
  let scope: ClosingScope
  let nets: readonly string[] = []
  try {
    // Inside the refusal path (review n-3, R36): the board reader refuses a board it cannot parse, the source refuses a
    // list it cannot complete, and the scope builder refuses a "!"-led name or an open net not on the board; none of
    // these may end the run.
    const all = boardNets(inputs.routed)
    const started = Date.now()
    try {
      scope = deps.openNets(inputs.routed, all)
    } catch (e) {
      scopeStep = { name: SCOPE_STEP, argv: [], cwd: inputs.cwd, exit: null, log: "", template: null, deviation: `COULD NOT NAME EVERY OPEN NET, so route-closing is REFUSED on it (the one REFUSED step size-search.ts refusedStepsOf counts): ${e instanceof Error ? e.message : String(e)}` }
      throw e
    }
    scopeStep = {
      name: SCOPE_STEP, argv: scope.argv, cwd: path.dirname(scope.reportPath), exit: scope.exit, log: scope.reportPath, template: null,
      deviation: `SCOPE DRC (R36, tools/pcb/closing-scope.ts): kicad-cli on the whole-board pass's board staged beside its project, not an engine template; ${scope.nets.length} open net(s) in ${((Date.now() - started) / 1000).toFixed(1)} s, read from its unconnected_items (log is the report)`,
    }
    if (scope.nets.length > 0) nets = closingPassNets(scope.nets, all)
  } catch (e) {
    const why = `${e instanceof Error ? e.message : String(e)} The run goes on to refill and the checks on the whole-board pass's board, and its verdict is "fail" (review I-1)`
    return skip(why, why)
  }
  const open = scope.nets
  if (open.length === 0) return skip(`KiCad DRC finds no unconnected item on the whole-board pass's board (${scope.reportPath}) (R34f, R36)`)
  const out = path.join(inputs.steps, "routed-closing.kicad_pcb")
  const argv = deps.argvFor(inputs.routed, out, nets, [GRID_STEP_FLAG, inputs.gridStep])
  const result = deps.run(CLOSING_STEP, argv, inputs.cwd, inputs.logDir)
  const note = `CLOSING PASS (R34f, tools/pcb/run-closing.ts): the template's "--nets {net1} {net2}" is the ${open.length} net(s) KiCad DRC finds unconnected (${open.join(", ")}) on the whole-board pass's board after a refill (${scope.reportPath}, tools/pcb/closing-scope.ts, R36), and every other net on the board as a "!" pattern route.py never rips; "${GRID_STEP_FLAG} ${inputs.gridStep}" and "--fab-overrides <fab floor>" are appended, placement-policy.json route.allowed and route.required`
  const step: ClosingRecord = {
    name: result.name, argv: result.argv, cwd: result.cwd, exit: result.exit, log: result.log, template: inputs.template,
    deviation: [note, inputs.keepNote].filter((n) => n !== null).join("; "),
  }
  const project = out.replace(/\.kicad_pcb$/, ".kicad_pro")
  const ran = { output: result.output, project }
  if (result.exit !== 0 || !fs.existsSync(out)) return { board: inputs.routed, step, scopeStep, ran, refused: null, stoppedAt: `${CLOSING_STEP}: route.py exited ${String(result.exit)}` }
  if (!fs.existsSync(project)) {
    // R37k (G343 measurement, seed 4): route.py that gains nothing writes its output board byte-identical to its input and
    // no project beside it. The board is then the whole-board pass's, so the run carries that board and its project, which
    // the fab-standard check reads instead of a file that is not there. A CHANGED board with no project is a different
    // case: its copper's settings cannot be checked, so the run stops there by name rather than guess a project for it.
    if (!fs.readFileSync(out).equals(fs.readFileSync(inputs.routed))) {
      return { board: inputs.routed, step, scopeStep, ran, refused: null, stoppedAt: `${CLOSING_STEP}: route.py wrote no project beside a changed board (${out}), so the fab standard of its copper cannot be checked` }
    }
    const kept = inputs.routed.replace(/\.kicad_pcb$/, ".kicad_pro")
    if (!fs.existsSync(kept)) {
      return { board: inputs.routed, step, scopeStep, ran, refused: null, stoppedAt: `${CLOSING_STEP}: route.py wrote no project beside its unchanged output, and there is no project beside the whole-board pass's board either (${kept}), so no project can be checked against the fab standard` }
    }
    const gained = `GAINED NOTHING (R37k): route.py's output is byte-identical to its input and it wrote no project beside it, so the run carries the whole-board pass's board and its project (${kept})`
    const carried: ClosingRecord = { ...step, deviation: [step.deviation, gained].filter((d) => d !== "").join("; ") }
    return { board: inputs.routed, step: carried, scopeStep, ran: { output: result.output, project: kept }, refused: null, stoppedAt: null }
  }
  return { board: out, step, scopeStep, ran, refused: null, stoppedAt: null }
}
