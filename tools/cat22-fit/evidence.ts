// The band 2 evidence run (docs/cat22/band2-evidence.md, "Pre-registration"): the band 2
// diagnostic map and the shared-point refinement. Every parameter here is the pre-registered
// one; the gate is the fit's own (objective.ts against CAT35_P57).
//   bun tools/cat22-fit/evidence.ts --kind map --log <map.jsonl>
//   bun tools/cat22-fit/evidence.ts --kind refine --band <n> --idss-ma <1|1.5|2|2.5|3> --start <S1|S2|S3> \
//     --stage-b <stage-b-band<n>.jsonl> --log <refine.jsonl>
// A restart with the same arguments resumes from the log. A refinement writes
// `<log>.done.json` (Nelder-Mead's converged flag and evaluation count) when it ends.
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { BAND_AOT } from "../../circuits/cat22/fit/cat35.ts"
import type { FetCandidate } from "../../circuits/cat22/fit/fet-candidate.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { appendRecord, keyString, openLog, readLog } from "./log.ts"
import type { CandidateKey, LogRecord } from "./log.ts"
import { isCandidateFailure, runStage } from "./run.ts"
import { bestRecord, sameFet } from "./select.ts"
import { cat35Evaluator, evidenceManifest, STAGE_OPTIONS, stageAPoint } from "./stage-config.ts"

const REPO_ROOT = join(import.meta.dir, "..", "..")
const VTO = -3

export const REFINE_IDSS_MA: readonly number[] = [1, 1.5, 2, 2.5, 3]
export type RefineStart = "S1" | "S2" | "S3"
export const REFINE_STARTS: readonly RefineStart[] = ["S1", "S2", "S3"]

// BETA = IDSS / VTO², as select.ts's FET_GRID computes it, so IDSS 1 and 3 mA equal the grid points.
export function refineFet(idssMa: number): FetCandidate {
  const idss = idssMa / 1000
  return { vto: VTO, beta: idss / (VTO * VTO) }
}

export function logSpace(low: number, high: number, n: number): readonly number[] {
  const a = Math.log(low)
  const step = (Math.log(high) - a) / (n - 1)
  return Array.from({ length: n }, (_, i) => Math.exp(a + i * step))
}

export const MAP_EQUIVALENT_OHMS = logSpace(50, 5e6, 10) // R201‖R202, with R201 = R202 = 2 × it
export const MAP_R217_OHMS = logSpace(100, 1e7, 10)
export const MAP_FET = refineFet(1) // the chosen point

// Band 2's stage-c R211 and R212 (ln ohms) from the committed fit result's originalFit: the result
// the evidence run held them at, which the refit's published bands no longer carry.
export function heldBand2Gate(resultPath: string): readonly [number, number] {
  const root: unknown = JSON.parse(readFileSync(resultPath, "utf-8"))
  const parsed = typeof root === "object" && root !== null && "originalFit" in root ? root.originalFit : undefined
  const bands = typeof parsed === "object" && parsed !== null && "bands" in parsed ? parsed.bands : undefined
  const b2 = typeof bands === "object" && bands !== null && "2" in bands ? bands["2"] : undefined
  const x = typeof b2 === "object" && b2 !== null && "x" in b2 ? b2.x : undefined
  if (!Array.isArray(x)) throw new Error(`${resultPath}: no originalFit.bands.2.x`)
  const r211: unknown = x[2]
  const r212: unknown = x[3]
  if (typeof r211 !== "number" || typeof r212 !== "number") throw new Error(`${resultPath}: originalFit.bands.2.x[2..3] are not numbers`)
  return [r211, r212]
}

export function mapCells(held: readonly [number, number]): readonly (readonly number[])[] {
  const cells: number[][] = []
  for (const eq of MAP_EQUIVALENT_OHMS) {
    for (const r217 of MAP_R217_OHMS) cells.push([Math.log(2 * eq), Math.log(2 * eq), held[0], held[1], Math.log(r217)])
  }
  return cells
}

// The start of one refinement search (S1, S2: the band's stage-b best at VTO -3 V, IDSS 1 or 3 mA).
export function refineStart(start: RefineStart, band: BandNumber, stageB: readonly LogRecord[]): readonly number[] {
  if (start === "S3") return stageAPoint(band).x0
  const fet = refineFet(start === "S1" ? 1 : 3)
  const best = bestRecord(stageB.filter((r) => r.key.stage === "b" && r.key.band === band && sameFet(r.key.fet, fet)))
  if (best === undefined) throw new Error(`band ${band}: no stage-b record at VTO ${fet.vto} V, BETA ${fet.beta} for ${start}`)
  return best.key.x
}

async function refine(band: BandNumber, idssMa: number, start: RefineStart, stageBPath: string, log: string): Promise<void> {
  if (!REFINE_IDSS_MA.includes(idssMa)) throw new Error(`evidence: --idss-ma must be one of ${REFINE_IDSS_MA.join(", ")}`)
  const stageB = readLog(stageBPath, (m) => console.warn(m))
  if (stageB.records.length === 0) throw new Error(`${stageBPath}: no stage-b records`)
  const fet = refineFet(idssMa)
  const x0 = refineStart(start, band, stageB.records)
  const options = STAGE_OPTIONS.c
  const manifest = evidenceManifest(band, {
    kind: "refine", band, idssMa, start, fet: { vto: fet.vto, beta: fet.beta }, x0: [...x0],
    initialStep: [...options.initialStep], maxEvaluations: options.maxEvaluations, tolerance: options.tolerance,
    lower: [...options.lower], upper: [...options.upper],
  })
  const outcome = await runStage({
    logPath: log, manifest, stage: "r", band, points: [{ fet, x0 }], options,
    evaluate: cat35Evaluator(band), warn: (m) => console.warn(m),
  })
  const p = outcome.points[0]
  if (p === undefined) throw new Error("evidence: the refinement produced no point")
  const done = {
    band, idssMa, start, converged: p.nelderMead.converged, evaluations: p.nelderMead.evaluations,
    best: { x: p.best.key.x, violation: p.best.violation, feasible: p.best.feasible, cost: p.best.cost },
  }
  writeFileSync(`${log}.done.json`, JSON.stringify(done, null, 2) + "\n")
  console.log(JSON.stringify({ done: true, ...done }))
}

async function map(log: string): Promise<void> {
  const held = heldBand2Gate(join(REPO_ROOT, "circuits/cat22/fit/cat35-fit-result.json"))
  const cells = mapCells(held)
  const manifest = evidenceManifest(2, {
    kind: "map", band: 2, fet: { vto: MAP_FET.vto, beta: MAP_FET.beta }, held: [...held],
    equivalentOhms: [...MAP_EQUIVALENT_OHMS], r217Ohms: [...MAP_R217_OHMS], designators: [...BAND_AOT[2]],
  })
  const logged = new Set(openLog(log, manifest, (m) => console.warn(m)).map((r) => keyString(r.key)))
  const evaluate = cat35Evaluator(2)
  let n = 0
  for (const x of cells) {
    n++
    const key: CandidateKey = { stage: "m", band: 2, x: [...x], fet: MAP_FET }
    if (logged.has(keyString(key))) continue
    let record: LogRecord
    try {
      const s = await evaluate(x, MAP_FET)
      record = { kind: "evaluated", key, cost: s.cost, violation: s.violation, feasible: s.feasible, measures: s.measures }
    } catch (e) {
      if (!isCandidateFailure(e)) throw e
      record = { kind: "candidate-failed", key, error: e.message, cost: Infinity, violation: Infinity, feasible: false, measures: [] }
    }
    appendRecord(log, record)
    console.log(JSON.stringify({ n, ohms: x.map(Math.exp), violation: record.violation, feasible: record.feasible }))
  }
  console.log(JSON.stringify({ done: true, kind: "map", cells: cells.length }))
}

function args(argv: readonly string[]): ReadonlyMap<string, string> {
  const out = new Map<string, string>()
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i]
    const v = argv[i + 1]
    if (k === undefined || !k.startsWith("--") || v === undefined) throw new Error(`usage: evidence.ts --kind <map|refine> ... (bad argument ${k})`)
    out.set(k.slice(2), v)
  }
  return out
}

function need(a: ReadonlyMap<string, string>, name: string): string {
  const v = a.get(name)
  if (v === undefined) throw new Error(`evidence.ts: --${name} is required`)
  return v
}

function startArg(v: string): RefineStart {
  if (v === "S1" || v === "S2" || v === "S3") return v
  throw new Error(`evidence.ts: --start must be S1, S2 or S3, got ${v}`)
}

function bandArg(v: string): BandNumber {
  const b = Number(v)
  if (b === 1 || b === 2 || b === 3 || b === 4) return b
  throw new Error(`evidence.ts: --band must be 1-4, got ${v}`)
}

async function main(argv: readonly string[]): Promise<void> {
  const a = args(argv)
  const kind = need(a, "kind")
  if (kind === "map") return map(need(a, "log"))
  if (kind === "refine") {
    return refine(bandArg(need(a, "band")), Number(need(a, "idss-ma")), startArg(need(a, "start")), need(a, "stage-b"), need(a, "log"))
  }
  throw new Error(`evidence.ts: --kind must be map or refine, got ${kind}`)
}

if (import.meta.main) await main(process.argv.slice(2))
