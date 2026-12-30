/**
 * THE APPROVED PLACEMENT POLICY'S PASS/FAIL TEST, ENFORCED (plan 2 Task 9, Review Focus 6): `policyHolds` runs the
 * grader on a board (`./grade-cli.ts`, which resolves the approved intent against that board first) and applies the
 * policy's own `acceptance_predicate` to what the grader reports.
 *
 * THE PREDICATE IS READ FROM THE APPROVED FILE, NEVER WRITTEN HERE. Its clauses are prose the reviewer checked and the
 * owner approved; `acceptancePredicate` recognises each clause by its exact form and takes its figures from it (the
 * exits, the rule count, the error count). A clause it does not recognise refuses the whole predicate: an amended
 * policy is applied whole or not at all, never with a clause quietly left out. A policy with no predicate refuses.
 *
 * A missing, malformed or incomplete grader report FAILS the board, never passes it: no `JSON_SUMMARY:` line, a line
 * that does not parse, or a field a clause reads missing from it.
 *
 * What the predicate leaves outside the grader (R25's courtyard spacing, the anchors' poses) is held by `drc-routed`
 * and `anchors-unmoved` beside this check, as the policy's `outside_the_grader` says.
 *
 * `bun tools/pcb/policy-check.ts <board-dir> [<board.kicad_pcb>]`
 */
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig, type PcbBoardConfig } from "./board-config.ts"
import { grade } from "./grade-cli.ts"
import { requiredRulesFor, requiredRulesHeld } from "./required-rules.ts"
import { panelFor } from "./run-stage.ts"

export interface Predicate {
  /** The grader exits that are a grade at all. */
  readonly exits: readonly number[]
  /** The JSON_SUMMARY fields the clauses read, in clause order. */
  readonly requiredFields: readonly string[]
  readonly minRulesRun: number
  readonly maxErrors: number
  /** The resolved intent must be bound to the graded board's sha256. */
  readonly boardBound: boolean
}

export interface PolicyResult {
  readonly status: "pass" | "fail"
  readonly reasons: readonly string[]
  readonly summary?: Readonly<Record<string, unknown>>
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

const EXITS = /^the grader's exit is anything but ([0-9 ,or]+)$/
const SUMMARY = "the output carries no `JSON_SUMMARY:` line, or the line does not parse, or a field named below is missing from it"
const RULES = /^`rules_run` is less than (\d+)$/
const ERRORS = /^`errors` is greater than (\d+)(,|$)/
const BOUND = "the resolved intent's `context.resolved_against.board_sha256` is not the sha256 of the candidate board graded"

/** The policy's `acceptance_predicate`, clause by clause; refuses an absent predicate or an unknown clause. */
export function acceptancePredicate(policy: unknown, where: string): Predicate {
  const predicate = isRecord(policy) ? policy["acceptance_predicate"] : undefined
  if (!isRecord(predicate)) {
    throw new Error(`${where} carries no acceptance_predicate, so there is no approved pass/fail test to apply; the predicate is the owner's to approve and is never the checker's to supply`)
  }
  const clauses = predicate["rejected_if"]
  if (!Array.isArray(clauses) || clauses.length === 0) throw new Error(`${where}: acceptance_predicate.rejected_if is not a non-empty list of clauses`)
  let exits: number[] | undefined
  let summary = false
  let minRulesRun: number | undefined
  let maxErrors: number | undefined
  let boardBound = false
  const fields: string[] = []
  clauses.forEach((clause: unknown, i) => {
    const when = isRecord(clause) ? clause["when"] : undefined
    if (typeof when !== "string") throw new Error(`${where}: acceptance_predicate.rejected_if[${i}] has no "when" text`)
    const exit = EXITS.exec(when)
    const rules = RULES.exec(when)
    const errors = ERRORS.exec(when)
    if (exit?.[1] !== undefined) exits = exit[1].split(/,|or/).map((s) => s.trim()).filter((s) => s !== "").map(Number)
    else if (when === SUMMARY) summary = true
    else if (rules?.[1] !== undefined) { minRulesRun = Number(rules[1]); fields.push("rules_run") }
    else if (errors?.[1] !== undefined) { maxErrors = Number(errors[1]); fields.push("errors") }
    else if (when === BOUND) boardBound = true
    else throw new Error(`${where}: acceptance_predicate.rejected_if[${i}] "${when}" is a clause this check does not know how to apply; an amended predicate is applied whole or not at all, so this refuses until tools/pcb/policy-check.ts learns it`)
  })
  const missing = [exits === undefined ? "the grader's exits" : "", summary ? "" : "the JSON_SUMMARY clause", minRulesRun === undefined ? "the rule count" : "", maxErrors === undefined ? "the error count" : ""].filter((s) => s !== "")
  if (exits === undefined || minRulesRun === undefined || maxErrors === undefined || missing.length > 0) {
    throw new Error(`${where}: acceptance_predicate states no ${missing.join(", ")}; this check applies the approved test whole and will not supply a missing clause`)
  }
  return { exits, requiredFields: fields, minRulesRun, maxErrors, boardBound }
}

const sha256 = (file: string): string => createHash("sha256").update(fs.readFileSync(file)).digest("hex")

function resolvedSha(resolvedPath: string): string | undefined {
  if (!fs.existsSync(resolvedPath)) return undefined
  const raw: unknown = JSON.parse(fs.readFileSync(resolvedPath, "utf8"))
  const context = isRecord(raw) ? raw["context"] : undefined
  const against = isRecord(context) ? context["resolved_against"] : undefined
  const value = isRecord(against) ? against["board_sha256"] : undefined
  return typeof value === "string" ? value : undefined
}

/** The predicate applied to one grader run; every reason it fails is listed. */
export function applyPredicate(predicate: Predicate, run: { readonly status: number | null; readonly output: string }, resolvedPath: string, boardPath: string): PolicyResult {
  const reasons: string[] = []
  if (run.status === null || !predicate.exits.includes(run.status)) {
    reasons.push(`grader exit ${String(run.status)}: not ${predicate.exits.join(" or ")}, so no grade was made (a refusal is not a pass)`)
  }
  const line = run.output.split("\n").find((l) => l.startsWith("JSON_SUMMARY: "))
  let summary: Readonly<Record<string, unknown>> | undefined
  if (line === undefined) reasons.push("the grader's output carries no JSON_SUMMARY: line; a missing report is a failure, never a pass")
  else {
    try {
      const parsed: unknown = JSON.parse(line.slice("JSON_SUMMARY: ".length))
      if (isRecord(parsed)) summary = parsed
      else reasons.push("the JSON_SUMMARY line does not parse to an object")
    } catch {
      reasons.push("the JSON_SUMMARY line does not parse")
    }
  }
  if (summary !== undefined) {
    const value = (field: string): number | undefined => {
      const v = summary?.[field]
      if (typeof v === "number" && Number.isFinite(v)) return v
      reasons.push(`the JSON_SUMMARY line carries no number \`${field}\`; an incomplete report is a failure`)
      return undefined
    }
    const rules = predicate.requiredFields.includes("rules_run") ? value("rules_run") : undefined
    const errors = predicate.requiredFields.includes("errors") ? value("errors") : undefined
    if (rules !== undefined && rules < predicate.minRulesRun) reasons.push(`rules_run ${rules} is less than ${predicate.minRulesRun}: a rule of the approved intent stopped applying`)
    if (errors !== undefined && errors > predicate.maxErrors) {
      reasons.push(`errors ${errors} is greater than ${predicate.maxErrors}: findings by rule ${JSON.stringify(summary["violations_by_rule"] ?? "not reported")}`)
    }
  }
  if (predicate.boardBound) {
    const bound = resolvedSha(resolvedPath)
    const actual = sha256(boardPath)
    if (bound !== actual) reasons.push(`the resolved intent's context.resolved_against.board_sha256 (${bound ?? "absent"}) is not the graded board's sha256 (${actual})`)
  }
  return { status: reasons.length === 0 ? "pass" : "fail", reasons, ...(summary !== undefined ? { summary } : {}) }
}

/** The grader run on `boardPath` and the board's approved predicate applied to it. */
export async function policyHolds(boardPath: string, config: PcbBoardConfig, repoRoot: string = path.resolve(import.meta.dir, "../..")): Promise<PolicyResult> {
  if (config.policy === undefined || config.intent === undefined || config.rules === undefined) {
    throw new Error(`${config.dir}/pcb-board.json declares no policy, intent or rules; the policy check grades against the approved intent and applies the approved predicate, and none is defaulted`)
  }
  const predicate = acceptancePredicate(JSON.parse(fs.readFileSync(config.policy, "utf8")), config.policy)
  // The board's named required rules (./required-rules.ts) are read from the grader's own --json findings, which the
  // policy's check-intent operation allows ("Reporting only").
  const required = requiredRulesFor(config.policy, config.basename)
  const outDir = path.join(path.dirname(boardPath), "policy-grade")
  const findings = path.join(outDir, "findings.json")
  const result = grade(repoRoot, boardPath, config.intent, config.rules, outDir, ["--json", findings], await panelFor(config, boardPath))
  fs.writeFileSync(path.join(outDir, "grade.log"), result.output)
  const applied = applyPredicate(predicate, result, result.resolved, boardPath)
  const named = requiredRulesHeld(required, findings)
  return named.length === 0 ? applied : { ...applied, status: "fail", reasons: [...applied.reasons, ...named] }
}

if (import.meta.main) {
  const [dir, boardArg] = process.argv.slice(2)
  if (dir === undefined) {
    console.error("usage: bun tools/pcb/policy-check.ts <board-dir> [<board.kicad_pcb>]")
    process.exit(2)
  }
  const config = loadPcbBoardConfig(path.resolve(dir))
  const board = boardArg ?? path.join(config.dir, `${config.basename}.kicad_pcb`)
  const result = await policyHolds(board, config)
  for (const r of result.reasons) console.log(`  REJECTED: ${r}`)
  console.log(`policy: ${result.status}`)
  process.exit(result.status === "pass" ? 0 : 1)
}
