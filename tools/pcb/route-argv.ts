/**
 * EVERY route.py ARGV THE RUNNER BUILDS, in one place (`./run-layout.ts` routeArgvFor, which the fine-pitch passes, the
 * whole-board pass and the closing pass all go through). The argv is the recorded template's prefix, the nets, the fab
 * floor (`--fab-overrides`, route.required), then the route policy's LITERAL required flags exactly as the policy
 * states them (G371's `--via-cost 1500`; `literalRequired`, as `./run-stage.ts` appends place's `--clearance`), then
 * the fab-keeping flags and the pass's own extras, and it is held to the policy with every required flag present. A
 * policy that requires a literal the runner did not append is therefore impossible to run past: the flag is appended
 * from the policy itself, never written here.
 *
 * ONE BOARD'S OWN ROUTE FLAGS IN A SHARED POLICY (G376: the h7 Seed stack's seed board alone routes at --via-cost
 * 15000, its whole-board pass at --grid-step 0.05). The route operation may carry
 *
 * ```json
 * "per_board": { "<basename>": { "required": [{ "flag": "--via-cost", "value": "15000", "reason": "..." }],
 *                                "whole_board": [{ "flag": "--grid-step", "value": "0.05", "reason": "..." }] } }
 * ```
 *
 * WHY THIS SHAPE. `required` entries are `./policy-flags.ts` PolicyFlag entries, and each REPLACES the shared required
 * entry of the same flag, so the board's effective route policy is an ordinary OperationPolicy: `literalRequired`
 * appends the board's value and `checkArgv` holds every argv of that board to it, refusing the shared value there (and
 * the board's value on every other board), with no new rule in the checker. An override may only replace a flag the
 * shared policy already requires, with a literal number, so it can change a figure but not add an obligation nobody
 * reviewed in the shared list. `whole_board` entries are flags appended to the WHOLE-BOARD pass alone (the fine-pitch
 * and closing passes take the shared grid already), each of which the shared lists must already allow at that literal
 * value: the override says where an approved flag goes, never which flags are approved.
 *
 * A board is named by its `basename`. A key that is not the basename of a board whose `pcb-board.json` names this
 * policy (the directories beside the policy's own directory) is refused, as is any other malformation.
 */
import fs from "node:fs"
import path from "node:path"
import { argvProblems, checkArgv, literalRequired, operationPolicy, type OperationPolicy, type PolicyFlag } from "./policy-flags.ts"

const LITERAL = /^-?\d+(\.\d+)?$/
const OVERRIDE_KEYS = ["required", "whole_board"] as const

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

/** The basenames of the boards whose `pcb-board.json` names `policyPath`: the directories beside the policy's own. */
export function policyBoards(policyPath: string): readonly string[] {
  const root = path.dirname(path.dirname(path.resolve(policyPath)))
  const out: string[] = []
  for (const d of fs.readdirSync(root).sort()) {
    const file = path.join(root, d, "pcb-board.json")
    if (!fs.existsSync(file)) continue
    const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
    if (!isRecord(raw) || typeof raw["policy"] !== "string" || typeof raw["basename"] !== "string") continue
    if (path.resolve(root, d, raw["policy"]) === path.resolve(policyPath)) out.push(raw["basename"])
  }
  return out
}

function literalEntries(value: unknown, where: string): readonly PolicyFlag[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new Error(`${where} must be a list of { flag, value, reason }`)
  return value.map((e: unknown, i): PolicyFlag => {
    if (!isRecord(e) || typeof e["flag"] !== "string" || !e["flag"].startsWith("--")) throw new Error(`${where}[${i}] has no "--flag"`)
    const v = e["value"]
    if (typeof v !== "string" || !LITERAL.test(v)) throw new Error(`${where}[${i}]: ${e["flag"]} must state a literal number as its value; a board's own route flag is a figure, never prose`)
    return { flag: e["flag"], value: v }
  })
}

interface BoardRoute {
  readonly policy: OperationPolicy
  readonly wholeBoard: readonly string[]
  readonly perBoard: boolean
}

function boardRoute(policyPath: string, board: string): BoardRoute {
  const shared = operationPolicy(policyPath, "route")
  const raw: unknown = JSON.parse(fs.readFileSync(policyPath, "utf8"))
  const route = isRecord(raw) && isRecord(raw["operations"]) ? raw["operations"]["route"] : undefined
  const perBoard = isRecord(route) ? route["per_board"] : undefined
  if (perBoard === undefined) return { policy: shared, wholeBoard: [], perBoard: false }
  const where = `${policyPath} operations.route.per_board`
  if (!isRecord(perBoard)) throw new Error(`${where} must be an object of board basename to { required, whole_board }`)
  const boards = policyBoards(policyPath)
  for (const key of Object.keys(perBoard)) {
    if (!boards.includes(key)) throw new Error(`${where} names "${key}", which is not a board of this policy (${boards.join(", ")}); a key naming no board would be an override nothing applies`)
  }
  let mine: BoardRoute | undefined
  for (const [key, value] of Object.entries(perBoard)) {
    const at = `${where}.${key}`
    if (!isRecord(value)) throw new Error(`${at} must be an object { required, whole_board }`)
    for (const k of Object.keys(value)) {
      if (!OVERRIDE_KEYS.some((o) => o === k)) throw new Error(`${at}: unknown key "${k}"; a board's route override holds only ${OVERRIDE_KEYS.join(" and ")}`)
    }
    const required = literalEntries(value["required"], `${at}.required`)
    required.forEach((r, i) => {
      if (!shared.required.some((s) => s.flag === r.flag)) throw new Error(`${at}.required[${i}]: ${r.flag} is not a required flag of route; an override replaces a shared required figure and adds none`)
    })
    const policy: OperationPolicy = { ...shared, required: shared.required.map((s) => required.find((r) => r.flag === s.flag) ?? s) }
    const whole = literalEntries(value["whole_board"], `${at}.whole_board`)
    whole.forEach((w, i) => {
      const problems = argvProblems(policy, [w.flag, w.value ?? ""], false)
      if (problems.length > 0) throw new Error(`${at}.whole_board[${i}]: ${w.flag} ${String(w.value)} is not allowed by route: ${problems.join("; ")}`)
    })
    if (key === board) mine = { policy, wholeBoard: whole.flatMap((w) => [w.flag, w.value ?? ""]), perBoard: true }
  }
  return mine ?? { policy: shared, wholeBoard: [], perBoard: false }
}

/** The route policy `board`'s argv is held to: the shared lists with the board's own required figures in place. */
export function routePolicyFor(policyPath: string, board: string): OperationPolicy {
  return boardRoute(policyPath, board).policy
}

/** The flags `board`'s whole-board pass alone carries (G376's `--grid-step 0.05` on the seed board); usually none. */
export function wholeBoardRouteFlags(policyPath: string, board: string): readonly string[] {
  return boardRoute(policyPath, board).wholeBoard
}

/** The route policy's literal required flags for `board` as argv pairs, e.g. `["--via-cost", "1500"]`. */
export function literalRouteFlags(policyPath: string, board: string): readonly string[] {
  return literalRequired(routePolicyFor(policyPath, board))
}

/** What `run.json` records: the board's literal route flags, its whole-board flags, and whether an override set them. */
export function effectiveRouteFlags(policyPath: string, board: string): { readonly board: string; readonly perBoard: boolean; readonly required: readonly string[]; readonly wholeBoard: readonly string[] } {
  const r = boardRoute(policyPath, board)
  return { board, perBoard: r.perBoard, required: literalRequired(r.policy), wholeBoard: r.wholeBoard }
}

/** A route.py argv for `board`, held to its effective route policy; refuses one out of it. */
export function routeArgv(
  policyPath: string,
  board: string,
  prefix: readonly string[],
  nets: readonly string[],
  fabFloor: string,
  keep: readonly string[],
  extra: readonly string[],
): string[] {
  const policy = routePolicyFor(policyPath, board)
  const argv = [...prefix, "--nets", ...nets, "--fab-overrides", fabFloor, ...literalRequired(policy), ...keep, ...extra]
  checkArgv(policy, argv.slice(2), policyPath, true)
  return argv
}

/** The deviation-note clause naming the appended literal flags, or "" when the policy requires none. */
export function literalRouteNote(policyPath: string, board: string): string {
  const r = effectiveRouteFlags(policyPath, board)
  if (r.required.length === 0) return ""
  const whose = r.perBoard ? `placement-policy.json route.per_board.${board}.required (this board's own figure, G376)` : "placement-policy.json route.required"
  return `; "${r.required.join(" ")}" is appended, ${whose} (a literal value, appended as the policy states it)`
}
