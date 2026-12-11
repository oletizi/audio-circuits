/**
 * THE RUNNER'S CLOSING STEP (controller rulings R34f and R34h; docs/h7-seed-bench/decisions.md CR-BENCH-ROUTE-CLOSING),
 * the code ./run-layout.ts runs after the whole-board pass. It decides, in this order:
 *
 *  1. NO GRID (R34h): the approved policy states no --grid-step, so a closing pass would repeat the whole-board pass's
 *     own grid. Recorded NOT RUN, and the whole-board pass's summary is NOT READ (the box version's case).
 *  2. REFUSED (review I-1, n-3): the whole-board pass's summary cannot say which nets are open - no JSON_SUMMARY_MIN
 *     line, a line that is not JSON, a missing name list, or a list route.py capped at 20 names - or the closing scope
 *     cannot be built (an open net not on the board, a "!"-led name, a board that does not parse). The closing pass is refused by
 *     name, the run carries on to refill and every check on the whole-board pass's board, and the run's verdict is
 *     "fail" (./run-layout.ts passes `refused` to verdictOf). It does not throw: a thrown refusal lost the routed board
 *     and its grade, and the size search then recorded the seed as refused rather than failed.
 *  3. NOT RUN: the summary names no open net.
 *  4. RUN: only the open nets, every other net on the board as a "!" pattern (./route-closing.ts), at the policy's grid.
 *
 * The engine step and the argv builder are passed in, so the decision is tested on the runner's own code without the
 * engine (tests/pcb/run-closing.test.ts).
 */
import fs from "node:fs"
import path from "node:path"
import type { StepResult } from "./engine-invocations.ts"
import { boardNets, closingPassNets, openNetsOf } from "./route-closing.ts"
import { GRID_STEP_FLAG } from "./route-order.ts"

export const CLOSING_STEP = "route-closing"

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
  /** The whole-board pass's output board, and its log text and log path. */
  readonly routed: string
  readonly routeOutput: string
  readonly routeLog: string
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
}

export interface ClosingOutcome {
  /** The board the run carries on with: the closing pass's output when it ran, else the whole-board pass's. */
  readonly board: string
  readonly step: ClosingRecord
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
  const skip = (why: string, refused: string | null = null): ClosingOutcome =>
    ({ board: inputs.routed, step: refused === null ? notRun(inputs, why) : { ...notRun(inputs, why), deviation: `REFUSED: ${why}` }, ran: null, refused, stoppedAt: null })
  if (inputs.gridStep === null) {
    return skip(`placement-policy.json route.allowed states no ${GRID_STEP_FLAG}, so a closing pass would repeat the whole-board pass's grid; the whole-board pass's summary was not read (R34h)`)
  }
  let open: readonly string[]
  let nets: readonly string[] = []
  try {
    open = openNetsOf(inputs.routeOutput, inputs.routeLog)
    // Inside the refusal path too (review n-3): the scope builder refuses a "!"-led name or an open net not on the
    // board, and the board reader refuses a board it cannot parse; none of these may end the run.
    if (open.length > 0) nets = closingPassNets(open, boardNets(inputs.routed))
  } catch (e) {
    const why = `${e instanceof Error ? e.message : String(e)} The run goes on to refill and the checks on the whole-board pass's board, and its verdict is "fail" (review I-1)`
    return skip(why, why)
  }
  if (open.length === 0) return skip("the whole-board pass left no net open (its JSON_SUMMARY_MIN) (R34f)")
  const out = path.join(inputs.steps, "routed-closing.kicad_pcb")
  const argv = deps.argvFor(inputs.routed, out, nets, [GRID_STEP_FLAG, inputs.gridStep])
  const result = deps.run(CLOSING_STEP, argv, inputs.cwd, inputs.logDir)
  const note = `CLOSING PASS (R34f, tools/pcb/run-closing.ts): the template's "--nets {net1} {net2}" is the ${open.length} net(s) the whole-board pass left open (${open.join(", ")}, from its JSON_SUMMARY_MIN), and every other net on the board as a "!" pattern route.py never rips; "${GRID_STEP_FLAG} ${inputs.gridStep}" and "--fab-overrides <fab floor>" are appended, placement-policy.json route.allowed and route.required`
  const step: ClosingRecord = {
    name: result.name, argv: result.argv, cwd: result.cwd, exit: result.exit, log: result.log, template: inputs.template,
    deviation: [note, inputs.keepNote].filter((n) => n !== null).join("; "),
  }
  const ran = { output: result.output, project: out.replace(/\.kicad_pcb$/, ".kicad_pro") }
  if (result.exit !== 0 || !fs.existsSync(out)) return { board: inputs.routed, step, ran, refused: null, stoppedAt: `${CLOSING_STEP}: route.py exited ${String(result.exit)}` }
  return { board: out, step, ran, refused: null, stoppedAt: null }
}
