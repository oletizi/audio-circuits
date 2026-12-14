// The Cat. 35 fit driver (task 3 brief, "Fit stages"; controller ruling R6). One process per
// band and stage, each with its own append-only log (log.ts); `--stage select` ranks the
// shared-FET grid from the four stage-b logs.
//   bun tools/cat22-fit/run.ts --stage a --band <n> --log <a.jsonl>
//   bun tools/cat22-fit/run.ts --stage b --band <n> --log <b.jsonl> --from <a.jsonl>
//   bun tools/cat22-fit/run.ts --stage select --logs <b1>,<b2>,<b3>,<b4> --out <selection.json>
//   bun tools/cat22-fit/run.ts --stage c --band <n> --log <c.jsonl> --from <b.jsonl> --selection <selection.json>
// A restart with the same arguments resumes: logged candidates are not evaluated again.
import { readFileSync, writeFileSync } from "node:fs"
import { nelderMead } from "../../lib/fit/nelder-mead.ts"
import type { NelderMeadOptions, NelderMeadResult } from "../../lib/fit/nelder-mead.ts"
import type { FetCandidate } from "../../circuits/cat22/fit/fet-candidate.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { appendRecord, keyString, openLog, readLog } from "./log.ts"
import type { CandidateKey, LogRecord, LogStage, Manifest, Stage } from "./log.ts"
import { bestRecord, FET_GRID, rankGrid, sameFet } from "./select.ts"
import type { GridRow } from "./select.ts"
import { decodeStageLog, realStageSpec, stageAPoint } from "./stage-config.ts"

export interface Scored { readonly cost: number; readonly violation: number; readonly feasible: boolean; readonly measures: readonly Cat35Measure[] }
export type Evaluate = (x: readonly number[], fet: FetCandidate) => Promise<Scored>
export interface StagePoint { readonly fet: FetCandidate; readonly x0: readonly number[] }

export interface StageSpec {
  readonly logPath: string
  readonly manifest: Manifest
  readonly stage: LogStage
  readonly band: BandNumber
  readonly points: readonly StagePoint[] // stage b: one per grid point; a and c: one
  readonly options: NelderMeadOptions
  readonly evaluate: Evaluate
  readonly warn: (message: string) => void
}

export interface PointOutcome {
  readonly fet: FetCandidate
  readonly best: LogRecord // by compareCandidates over every record logged at this point
  readonly performed: number // evaluations run in this process
  readonly replayed: number // distinct candidates found already logged
  readonly nelderMead: NelderMeadResult
}

export interface StageOutcome { readonly points: readonly PointOutcome[] }

// Ruling R7: the only simulation outcomes that are candidate failures, matched on the
// messages lib/sim and cat35-measure.ts throw.
// - Non-convergence: runTransient's "Simulation error: ..." carrying ngspice's
//   "Timestep too small" (transient) or an operating-point failure ("gmin stepping failed",
//   "source stepping failed", "Transient op failed"), in the filtered part of the message.
// - "not settled": measureSettled's "Cat. 35 band <n> <condition> at <v> V RMS: not settled at".
// - A validateTrace rejection: "Trace <node>: " and one of its defects.
const NON_CONVERGENCE = /Timestep too small|gmin stepping failed|source stepping failed|Transient op failed/i
const NOT_SETTLED = /^Cat\. 35 band [1-4] \S+ at \S+ V RMS: not settled at /
const TRACE_REJECTED = new RegExp("^Trace \\S+: (time has \\d+ samples but volts has|has \\d+ samples, need at least 2|" +
  "non-finite (time|voltage)|timestamps not strictly increasing|sampling gap|first sample at|run ended early)")

export function isCandidateFailure(error: unknown): error is Error {
  if (!(error instanceof Error)) return false
  const m = error.message
  if (m.startsWith("Simulation error: ")) {
    const filtered = m.split(". Full unfiltered engine output:")[0] ?? ""
    return NON_CONVERGENCE.test(filtered)
  }
  return NOT_SETTLED.test(m) || TRACE_REJECTED.test(m)
}

async function runPoint(spec: StageSpec, point: StagePoint, byKey: Map<string, LogRecord>, prior: ReadonlySet<string>): Promise<PointOutcome> {
  let performed = 0
  const replayedKeys = new Set<string>()
  const objective = async (x: readonly number[]): Promise<number> => {
    const key: CandidateKey = { stage: spec.stage, band: spec.band, x: [...x], fet: point.fet }
    const k = keyString(key)
    const logged = byKey.get(k)
    if (logged !== undefined) {
      if (prior.has(k)) replayedKeys.add(k)
      return logged.cost
    }
    let record: LogRecord
    try {
      const s = await spec.evaluate(x, point.fet)
      record = { kind: "evaluated", key, cost: s.cost, violation: s.violation, feasible: s.feasible, measures: s.measures }
    } catch (e) {
      if (!isCandidateFailure(e)) throw e // stops the process unlogged; a restart retries this candidate
      record = { kind: "candidate-failed", key, error: e.message, cost: Infinity, violation: Infinity, feasible: false, measures: [] }
    }
    appendRecord(spec.logPath, record)
    byKey.set(k, record)
    performed++
    return record.cost
  }
  const nm = await nelderMead(objective, point.x0, spec.options)
  const atPoint = [...byKey.values()].filter((r) => r.key.stage === spec.stage && r.key.band === spec.band && sameFet(r.key.fet, point.fet))
  const best = bestRecord(atPoint)
  if (best === undefined) throw new Error(`stage ${spec.stage} band ${spec.band}: no record at VTO ${point.fet.vto}`)
  return { fet: point.fet, best, performed, replayed: replayedKeys.size, nelderMead: nm }
}

export async function runStage(spec: StageSpec): Promise<StageOutcome> {
  const logged = openLog(spec.logPath, spec.manifest, spec.warn)
  const byKey = new Map<string, LogRecord>(logged.map((r) => [keyString(r.key), r]))
  const prior = new Set(byKey.keys())
  const points: PointOutcome[] = []
  for (const point of spec.points) points.push(await runPoint(spec, point, byKey, prior))
  return { points }
}

// ---- the CLI

const incomplete = (path: string): never => {
  throw new Error(`${path}: the log is incomplete (a candidate its stage proposes is not logged); finish that stage first`)
}

// Replays a finished stage's log with the current configuration: the manifest must match and
// every candidate must already be logged, so nothing is evaluated.
async function replay(stage: Stage, path: string): Promise<{ readonly band: BandNumber; readonly outcome: StageOutcome }> {
  const { band, points } = decodeStageLog(readLog(path, (m) => console.warn(m)), path)
  const spec = realStageSpec(stage, band, path, points)
  const outcome = await runStage({ ...spec, evaluate: async () => incomplete(path) })
  return { band, outcome }
}

function args(argv: readonly string[]): ReadonlyMap<string, string> {
  const out = new Map<string, string>()
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i]
    const v = argv[i + 1]
    if (k === undefined || !k.startsWith("--") || v === undefined) throw new Error(`usage: run.ts --stage <a|b|c|select> ... (bad argument ${k})`)
    out.set(k.slice(2), v)
  }
  return out
}

function need(a: ReadonlyMap<string, string>, name: string): string {
  const v = a.get(name)
  if (v === undefined) throw new Error(`run.ts: --${name} is required`)
  return v
}

function bandArg(a: ReadonlyMap<string, string>): BandNumber {
  const b = Number(need(a, "band"))
  if (b === 1 || b === 2 || b === 3 || b === 4) return b
  throw new Error(`run.ts: --band must be 1-4, got ${a.get("band")}`)
}

function summary(stage: Stage, band: BandNumber, outcome: StageOutcome): string {
  return JSON.stringify({
    done: true, stage, band,
    points: outcome.points.map((p) => ({
      fet: p.fet, x: p.best.key.x, ohms: p.best.key.x.map(Math.exp), cost: p.best.cost, violation: p.best.violation,
      feasible: p.best.feasible, performed: p.performed, replayed: p.replayed,
      nmEvaluations: p.nelderMead.evaluations, converged: p.nelderMead.converged,
    })),
  })
}

async function runBandStage(stage: Stage, a: ReadonlyMap<string, string>): Promise<void> {
  const band = bandArg(a)
  const log = need(a, "log")
  let points: readonly StagePoint[]
  if (stage === "a") {
    points = [stageAPoint(band)]
  } else if (stage === "b") {
    const from = await replay("a", need(a, "from"))
    const best = from.outcome.points[0]?.best
    if (from.band !== band || best === undefined) throw new Error(`run.ts: --from is not band ${band}'s stage-a log`)
    points = FET_GRID.map((g) => ({ fet: { vto: g.vto, beta: g.beta }, x0: best.key.x }))
  } else {
    const chosen = readSelection(need(a, "selection"))
    const from = await replay("b", need(a, "from"))
    const at = from.outcome.points.find((p) => sameFet(p.fet, chosen))
    if (from.band !== band || at === undefined) throw new Error(`run.ts: --from is not band ${band}'s stage-b log at the chosen FET`)
    points = [{ fet: chosen, x0: at.best.key.x }]
  }
  const spec = realStageSpec(stage, band, log, points)
  let n = 0
  const evaluate: Evaluate = async (x, fet) => {
    const s = await spec.evaluate(x, fet)
    console.log(JSON.stringify({ n: ++n, stage, band, fet, ohms: x.map(Math.exp), cost: s.cost, violation: s.violation, feasible: s.feasible }))
    return s
  }
  const outcome = await runStage({ ...spec, evaluate, warn: (m) => console.warn(m) })
  console.log(summary(stage, band, outcome))
}

function readSelection(path: string): FetCandidate {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf-8"))
  const chosen = typeof parsed === "object" && parsed !== null && "chosen" in parsed ? parsed.chosen : undefined
  const vto = typeof chosen === "object" && chosen !== null && "vto" in chosen ? chosen.vto : undefined
  const beta = typeof chosen === "object" && chosen !== null && "beta" in chosen ? chosen.beta : undefined
  if (typeof vto !== "number" || typeof beta !== "number") throw new Error(`${path}: no chosen.vto and chosen.beta`)
  const point = FET_GRID.find((g) => g.vto === vto && g.beta === beta)
  if (point === undefined) throw new Error(`${path}: chosen FET (VTO ${vto}, BETA ${beta}) is not a grid point`)
  return { vto, beta }
}

async function select(a: ReadonlyMap<string, string>): Promise<void> {
  const paths = need(a, "logs").split(",")
  const byBand: Partial<Record<BandNumber, readonly LogRecord[]>> = {}
  for (const p of paths) {
    const { band } = await replay("b", p)
    if (byBand[band] !== undefined) throw new Error(`run.ts select: two stage-b logs for band ${band}`)
    byBand[band] = readLog(p, (m) => console.warn(m)).records
  }
  const [r1, r2, r3, r4] = [byBand[1], byBand[2], byBand[3], byBand[4]]
  if (r1 === undefined || r2 === undefined || r3 === undefined || r4 === undefined) {
    throw new Error(`run.ts select: need one stage-b log per band 1-4, got bands ${Object.keys(byBand).join(", ")}`)
  }
  const table: readonly GridRow[] = rankGrid({ 1: r1, 2: r2, 3: r3, 4: r4 }, FET_GRID)
  const top = table[0]
  if (top === undefined) throw new Error("run.ts select: empty grid")
  const out = { chosen: top.point, logs: paths, table }
  writeFileSync(need(a, "out"), JSON.stringify(out, null, 2) + "\n")
  console.log(JSON.stringify({ done: true, stage: "select", chosen: top.point }))
}

async function main(argv: readonly string[]): Promise<void> {
  const a = args(argv)
  const stage = need(a, "stage")
  if (stage === "select") return select(a)
  if (stage === "a" || stage === "b" || stage === "c") return runBandStage(stage, a)
  throw new Error(`run.ts: --stage must be a, b, c or select, got ${stage}`)
}

if (import.meta.main) await main(process.argv.slice(2))
