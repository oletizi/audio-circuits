/**
 * A BOARD'S NAMED REQUIRED RULES IN A SHARED POLICY: `acceptance_predicate.rules_required_per_board`, a map of board
 * basename to the rule names its grade must have run, e.g. `{ "h7-seed-stack-io": ["zone_exclusive"] }`.
 *
 * WHY NAMES AND NOT A PER-BOARD COUNT. The predicate's shared `rules_run` minimum (6) cannot hold the io and seed boards,
 * which run seven with zone_exclusive; a per-board minimum of 7 would still pass a board that lost zone_exclusive and
 * gained any other rule (an envelope or edge connector declared, both skipped today). The grader names the rules it ran
 * in its `--json` findings (`rules_run`, a list; its JSON_SUMMARY carries only the count), so naming the rule is the
 * same size of entry and checks the thing the count stands in for.
 *
 * A key that is no board of the policy (`./policy-boards.ts`), a list that is empty or holds anything but distinct
 * non-empty names, or anything but an object is refused by name. A board the entry does not name requires no named
 * rule; the shared count still applies to it. A missing or unreadable findings file fails the board, never passes it.
 */
import fs from "node:fs"
import { policyBoards } from "./policy-boards.ts"

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

/** The rule names `board`'s grade must run, as the policy states them; the whole entry is validated, not only the board's. */
export function requiredRulesFor(policyPath: string, board: string): readonly string[] {
  const raw: unknown = JSON.parse(fs.readFileSync(policyPath, "utf8"))
  const predicate = isRecord(raw) ? raw["acceptance_predicate"] : undefined
  const entry = isRecord(predicate) ? predicate["rules_required_per_board"] : undefined
  if (entry === undefined) return []
  const where = `${policyPath} acceptance_predicate.rules_required_per_board`
  if (!isRecord(entry)) throw new Error(`${where} must be an object of board basename to a list of rule names`)
  const boards = policyBoards(policyPath)
  let mine: readonly string[] = []
  for (const [key, value] of Object.entries(entry)) {
    if (!boards.includes(key)) throw new Error(`${where} names "${key}", which is not a board of this policy (${boards.join(", ")}); a key naming no board requires nothing of anything`)
    if (!Array.isArray(value) || value.length === 0) throw new Error(`${where}.${key} must be a non-empty list of rule names`)
    const names = value.map((n: unknown, i): string => {
      if (typeof n !== "string" || n === "") throw new Error(`${where}.${key}[${i}] is not a rule name`)
      return n
    })
    const twice = names.find((n, i) => names.indexOf(n) !== i)
    if (twice !== undefined) throw new Error(`${where}.${key} names ${twice} twice`)
    if (key === board) mine = names
  }
  return mine
}

/** Every way the grade's `--json` findings fail `required`; empty when each named rule ran (or none is required). */
export function requiredRulesHeld(required: readonly string[], findingsPath: string): readonly string[] {
  if (required.length === 0) return []
  if (!fs.existsSync(findingsPath)) return [`no grader findings at ${findingsPath}, so the rules the policy requires on this board (${required.join(", ")}) cannot be shown to have run`]
  const raw: unknown = JSON.parse(fs.readFileSync(findingsPath, "utf8"))
  const run = isRecord(raw) ? raw["rules_run"] : undefined
  if (!Array.isArray(run)) return [`the grader findings at ${findingsPath} carry no rules_run list of names; an incomplete report is a failure`]
  const skipped = isRecord(raw) && isRecord(raw["rules_skipped"]) ? raw["rules_skipped"] : {}
  return required.filter((r) => !run.includes(r)).map((r) => {
    const why = skipped[r]
    return `the grade did not run ${r}, which the policy requires on this board${typeof why === "string" ? ` (skipped: ${why})` : ""}`
  })
}
