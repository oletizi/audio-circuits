/**
 * THE APPROVED PLACEMENT POLICY'S FLAG LISTS, APPLIED TO A RUN'S ARGV BEFORE THE COMMAND RUNS.
 *
 * `placement-policy.json` lists, per operation, the flags that are `required`, `allowed` and `forbidden`, and its
 * principle is that a flag it does not list is refused. This module reads those lists and holds an argv to them:
 * - every `--flag` in the argv is required or allowed for that operation, and not forbidden outright;
 * - with `requireAll`, every `--flag` the policy requires is in the argv;
 * - `literalRequired` gives the required flags whose value is a literal number (the h7 policy's `--clearance 0.25` on
 *   `place`), which the runner appends exactly as the policy states them. A required flag whose value is prose (the
 *   intent path, the fab floor file) is one the runner supplies itself and is only checked for presence.
 *
 * A flag listed as both required and forbidden (h7's `--clearance`: required at 0.25, forbidden at any other value)
 * is allowed at the required value and refused at any other. An ALLOWED flag whose entries all state a literal number
 * (the bench's `--grid-step 0.05` on `route`) is likewise allowed at that number only.
 *
 * It does not interpret a qualifier written as prose ("on the first pass only"); those are the reviewer's to hold a
 * run to, and the runner's single first pass is what they describe.
 */
import fs from "node:fs"

export interface PolicyFlag {
  readonly flag: string
  readonly value?: string
}

export interface OperationPolicy {
  readonly operation: string
  readonly required: readonly PolicyFlag[]
  readonly allowed: readonly PolicyFlag[]
  readonly forbidden: readonly PolicyFlag[]
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function flags(list: unknown, where: string): readonly PolicyFlag[] {
  if (list === undefined) return []
  if (!Array.isArray(list)) throw new Error(`${where} is not a list`)
  return list.map((entry: unknown, i) => {
    if (!isRecord(entry) || typeof entry["flag"] !== "string") throw new Error(`${where}[${i}] has no "flag"`)
    const value = entry["value"]
    return typeof value === "string" ? { flag: entry["flag"], value } : { flag: entry["flag"] }
  })
}

export function operationPolicy(policyPath: string, operation: string): OperationPolicy {
  const raw: unknown = JSON.parse(fs.readFileSync(policyPath, "utf8"))
  const ops = isRecord(raw) ? raw["operations"] : undefined
  const op = isRecord(ops) ? ops[operation] : undefined
  if (!isRecord(op)) throw new Error(`${policyPath} has no operations.${operation}; a run does not perform an operation the approved policy does not govern`)
  const where = `${policyPath} operations.${operation}`
  return {
    operation,
    required: flags(op["required"], `${where}.required`),
    allowed: flags(op["allowed"], `${where}.allowed`),
    forbidden: flags(op["forbidden"], `${where}.forbidden`),
  }
}

/** The `--flag` tokens of one policy entry ("--refill-zones --save-board" is two). */
const tokens = (f: PolicyFlag): readonly string[] => f.flag.split(/\s+/).filter((t) => t.startsWith("-"))

const LITERAL = /^-?\d+(\.\d+)?$/

/** Required flags with a literal numeric value, as `[flag, value]` argv pairs. */
export function literalRequired(policy: OperationPolicy): readonly string[] {
  return policy.required.filter((f) => f.value !== undefined && LITERAL.test(f.value) && tokens(f).length === 1).flatMap((f) => [f.flag, f.value ?? ""])
}

/** Refuses an argv that uses a flag the policy does not list, a forbidden one, or (with `requireAll`) misses a required one. */
export function checkArgv(policy: OperationPolicy, argv: readonly string[], policyPath: string, requireAll: boolean): void {
  const problems = argvProblems(policy, argv, requireAll)
  if (problems.length > 0) {
    throw new Error(
      `the argv for ${policy.operation} is out of the approved policy (${policyPath}), so it is not run:\n  ${problems.join("\n  ")}\n  argv: ${argv.join(" ")}\n` +
        "A flag the policy does not list is a criterion nobody approved; change the policy through its approval, not the run.",
    )
  }
}

/** Every way the argv departs from the policy's lists, as `checkArgv` would state it; empty when it holds. */
export function argvProblems(policy: OperationPolicy, argv: readonly string[], requireAll: boolean): readonly string[] {
  const required = new Set(policy.required.flatMap(tokens))
  const allowed = new Set(policy.allowed.flatMap(tokens))
  const problems: string[] = []
  argv.forEach((token, i) => {
    if (!token.startsWith("--")) return
    const next = argv[i + 1]
    const requiredEntry = policy.required.find((f) => tokens(f).includes(token))
    if (requiredEntry !== undefined) {
      if (requiredEntry.value !== undefined && LITERAL.test(requiredEntry.value) && next !== requiredEntry.value) {
        problems.push(`${token} ${String(next)}: the policy requires ${token} ${requiredEntry.value}`)
      }
      return
    }
    if (policy.forbidden.some((f) => tokens(f).includes(token) && f.value === undefined)) problems.push(`${token} is forbidden`)
    else if (!allowed.has(token)) problems.push(`${token} ${UNLISTED}`)
    else {
      // An allowed flag whose every entry states a literal number is allowed at those numbers only (the bench's
      // `--grid-step 0.05` on `route`, G338): the number is what was approved, not the flag at any value.
      const entries = policy.allowed.filter((f) => tokens(f).includes(token))
      const literals = entries.flatMap((f) => (f.value !== undefined && LITERAL.test(f.value) ? [f.value] : []))
      if (literals.length > 0 && literals.length === entries.length && (next === undefined || !literals.includes(next))) {
        problems.push(`${token} ${String(next)}: the policy allows ${token} only at ${literals.join(" or ")}`)
      }
    }
  })
  if (requireAll) for (const flag of required) if (!argv.includes(flag)) problems.push(`${flag} is required and missing`)
  return problems
}

/** The suffix `argvProblems` gives a flag that is merely unlisted, as opposed to forbidden, misvalued or missing. */
export const UNLISTED = "is neither required nor allowed"
