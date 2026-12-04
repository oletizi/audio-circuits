/**
 * THE ENGINE A LAYOUT RUN DRIVES, AND THE COMMAND LINES IT IS ALLOWED TO USE.
 *
 * `loadEngine` refuses unless the pinned engine is built (its stamp, `tools/krt/acquire.ts`) and
 * `build/krt/invocations.json` - the command lines `make krt-preflight` proved on that same engine - is present and
 * was recorded against the stamped commit. A run's argv starts from a template there, never from a command line
 * written here; `fill` substitutes the template's placeholders and refuses a placeholder it was not given, and every
 * change a run makes to a template (an added flag, a replaced list) is recorded beside the argv as a deviation with
 * its reason, so a reader can hold the run to the proof.
 *
 * `runStep` runs one command with `PYTHONHOME`/`PYTHONPATH` removed (`engineEnv`; KiCad's shell sets them) and writes
 * its log: the command, its cwd, its output and its exit.
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { builtCommit, engineDir, engineEnv, venvPython } from "../krt/acquire.ts"

export const INVOCATIONS_FILE = path.join("build", "krt", "invocations.json")

export interface Template {
  readonly operation: string
  readonly label: string
  readonly template: readonly string[]
  /** Relative to the repository root. */
  readonly cwd: string
}

export interface Engine {
  readonly repoRoot: string
  readonly commit: string
  readonly dir: string
  readonly python: string
  readonly templates: readonly Template[]
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

export function loadEngine(repoRoot: string): Engine {
  const commit = builtCommit(repoRoot)
  const python = venvPython(repoRoot)
  if (commit === undefined || !fs.existsSync(python)) {
    throw new Error(
      `the pinned routing engine is not built at ${engineDir(repoRoot)} (no stamp, or no venv interpreter at ${python}). ` +
        "Run `make krt`. A layout run refuses rather than placing or routing with anything else: a candidate is only worth the engine that made it.",
    )
  }
  const file = path.join(repoRoot, INVOCATIONS_FILE)
  if (!fs.existsSync(file)) {
    throw new Error(`${file} does not exist. Run \`make krt-preflight\`: a layout run uses only the command lines the preflight proved, and there is no record of any.`)
  }
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (!isRecord(raw) || typeof raw["engineCommit"] !== "string" || !Array.isArray(raw["operations"])) {
    throw new Error(`${file} is not an invocation record (engineCommit, operations[]); re-run \`make krt-preflight\`.`)
  }
  if (raw["engineCommit"] !== commit) {
    throw new Error(
      `${file} was recorded against engine ${raw["engineCommit"]}, and the engine built at ${engineDir(repoRoot)} is ${commit}. ` +
        "Run `make krt-preflight` so the command lines are proven on the engine that will run them.",
    )
  }
  const templates: Template[] = []
  for (const op of raw["operations"]) {
    if (!isRecord(op) || typeof op["operation"] !== "string" || !Array.isArray(op["invocations"])) throw new Error(`${file}: an operation is malformed`)
    for (const inv of op["invocations"]) {
      if (!isRecord(inv) || typeof inv["label"] !== "string" || typeof inv["cwd"] !== "string" || !Array.isArray(inv["template"])) {
        throw new Error(`${file}: an invocation of ${op["operation"]} is malformed`)
      }
      const template = inv["template"].map((t: unknown) => {
        if (typeof t !== "string") throw new Error(`${file}: ${inv["label"]}: a template element is not a string`)
        return t
      })
      templates.push({ operation: op["operation"], label: inv["label"], template, cwd: inv["cwd"] })
    }
  }
  return { repoRoot, commit, dir: engineDir(repoRoot), python, templates }
}

export function template(engine: Engine, operation: string, label: string): Template {
  const found = engine.templates.find((t) => t.operation === operation && t.label === label)
  if (found === undefined) {
    throw new Error(`${INVOCATIONS_FILE} records no "${label}" invocation of ${operation}; the run uses only recorded command lines. Re-run \`make krt-preflight\`.`)
  }
  return found
}

/**
 * The template with each `{name}` replaced by `values[name]`. argv[0] (the interpreter) resolves against the
 * repository root, as the record's pathRules say. A placeholder with no value, or a value no placeholder uses, refuses.
 */
export function fill(engine: Engine, t: Template, values: Readonly<Record<string, string>>): readonly string[] {
  const used = new Set<string>()
  const argv = t.template.map((token, i) => {
    const match = token.match(/^\{(\w+)\}$/)
    if (match === null) return i === 0 && !path.isAbsolute(token) ? path.join(engine.repoRoot, token) : token
    const name = match[1] ?? ""
    const value = values[name]
    if (value === undefined) throw new Error(`${t.operation} "${t.label}": no value for {${name}}`)
    used.add(name)
    return value
  })
  const unused = Object.keys(values).filter((k) => !used.has(k))
  if (unused.length > 0) throw new Error(`${t.operation} "${t.label}": its template has no {${unused.join("}, {")}}`)
  return argv
}

export interface StepResult {
  readonly name: string
  readonly argv: readonly string[]
  readonly cwd: string
  readonly log: string
  readonly exit: number | null
  readonly output: string
}

/** Runs one command with the engine's environment and writes `<logDir>/<name>.log`. */
export function runStep(name: string, argv: readonly string[], cwd: string, logDir: string): StepResult {
  const [command, ...args] = argv
  if (command === undefined) throw new Error(`step ${name}: an empty command line`)
  fs.mkdirSync(logDir, { recursive: true })
  const done = spawnSync(command, args, { cwd, encoding: "utf8", env: { ...engineEnv(process.env) }, maxBuffer: 1 << 28 })
  if (done.error !== undefined) throw new Error(`step ${name}: could not run ${command}: ${done.error.message}`)
  const output = `${done.stdout ?? ""}${done.stderr ?? ""}`
  const log = path.join(logDir, `${name}.log`)
  fs.writeFileSync(log, `$ ${argv.join(" ")}\n(cwd ${cwd})\n\n${output}\nEXIT=${String(done.status)}\n`)
  return { name, argv, cwd, log, exit: done.status, output }
}
