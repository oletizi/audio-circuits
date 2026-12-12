// Adds the Nelder-Mead convergence status of every stage to circuits/cat22/fit/cat35-fit-result.json,
// read from the done line each band stage printed to its stdout (build/cat22-fit/stage-<s>-band<n>.out;
// run.ts's summary(): converged, performed, replayed and nmEvaluations per point). The stage logs
// (.jsonl) do not carry these figures, so extract.ts cannot reproduce this field: run this after
// extract.ts, against the same run's .out files. It evaluates nothing. It also prints the tables
// docs/cat22/fit-convergence.md carries.
//   bun tools/cat22-fit/convergence.ts --dir build/cat22-fit --result circuits/cat22/fit/cat35-fit-result.json
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { assertNotRefit } from "./refit-artifact.ts"

type StageName = "a" | "b" | "c"

interface PointStatus {
  readonly vto: number
  readonly beta: number
  readonly idss: number
  readonly converged: boolean
  readonly performed: number
  readonly replayed: number
  readonly nmEvaluations: number
  readonly feasible: boolean
  readonly violation: number
}

const STAGES: readonly StageName[] = ["a", "b", "c"]
const BANDS: readonly number[] = [1, 2, 3, 4]

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function num(o: Record<string, unknown>, key: string, where: string): number {
  const v = o[key]
  if (typeof v !== "number") throw new Error(`${where}: ${key} is not a number`)
  return v
}

function bool(o: Record<string, unknown>, key: string, where: string): boolean {
  const v = o[key]
  if (typeof v !== "boolean") throw new Error(`${where}: ${key} is not a boolean`)
  return v
}

function doneLine(path: string, stage: StageName, band: number): readonly PointStatus[] {
  const lines = readFileSync(path, "utf-8").split("\n").filter((l) => l.startsWith('{"done":true'))
  if (lines.length !== 1) throw new Error(`${path}: expected one done line, found ${lines.length}`)
  const parsed: unknown = JSON.parse(lines[0] ?? "")
  if (!isRecord(parsed)) throw new Error(`${path}: done line is not an object`)
  if (parsed.stage !== stage || parsed.band !== band) throw new Error(`${path}: done line is for another stage or band`)
  const points = parsed.points
  if (!Array.isArray(points)) throw new Error(`${path}: done line has no points`)
  return points.map((p: unknown, i: number) => {
    const where = `${path} point ${i}`
    if (!isRecord(p) || !isRecord(p.fet)) throw new Error(`${where}: malformed`)
    const vto = num(p.fet, "vto", where)
    const beta = num(p.fet, "beta", where)
    return {
      vto, beta, idss: beta * vto * vto,
      converged: bool(p, "converged", where), performed: num(p, "performed", where),
      replayed: num(p, "replayed", where), nmEvaluations: num(p, "nmEvaluations", where),
      feasible: bool(p, "feasible", where), violation: num(p, "violation", where),
    }
  })
}

function main(dir: string, resultPath: string): void {
  assertNotRefit(resultPath)
  const status: Record<string, Record<string, readonly PointStatus[]>> = { a: {}, b: {}, c: {} }
  for (const stage of STAGES) {
    for (const band of BANDS) {
      status[stage][String(band)] = doneLine(join(dir, `stage-${stage}-band${band}.out`), stage, band)
    }
  }
  const result: unknown = JSON.parse(readFileSync(resultPath, "utf-8"))
  if (!isRecord(result)) throw new Error(`${resultPath}: not an object`)
  const convergence = {
    note: "Nelder-Mead status per stage, band and point, from the done line of each band stage's " +
      "stdout (build/cat22-fit/stage-<s>-band<n>.out), added by tools/cat22-fit/convergence.ts. " +
      "extract.ts reads the .jsonl logs, which do not carry it. Budgets: 300 evaluations (a, c), " +
      "100 per grid point (b); tolerance 1e-3 (stage-config.ts).",
    stages: status,
  }
  writeFileSync(resultPath, JSON.stringify({ ...result, convergence }, null, 2) + "\n")
  console.log(`wrote ${resultPath}`)
  for (const stage of STAGES) {
    console.log(`\nstage ${stage}`)
    console.log("| Band | VTO (V) | IDSS (mA) | Converged | NM evaluations | Performed | Replayed | Feasible | Violation |")
    for (const band of BANDS) {
      for (const p of status[stage][String(band)]) {
        console.log(`| ${band} | ${p.vto} | ${(p.idss * 1e3).toFixed(3)} | ${p.converged ? "yes" : "no"} | ` +
          `${p.nmEvaluations} | ${p.performed} | ${p.replayed} | ${p.feasible ? "F" : "x"} | ${p.violation.toPrecision(4)} |`)
      }
    }
  }
}

const argv = process.argv.slice(2)
const at = (name: string): string => {
  const i = argv.indexOf(`--${name}`)
  const v = i >= 0 ? argv[i + 1] : undefined
  if (v === undefined) throw new Error(`convergence.ts: --${name} is required`)
  return v
}
if (import.meta.main) main(at("dir"), at("result"))
