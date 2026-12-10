// Writes circuits/cat22/fit/cat35-fit-result.json from the finished stage logs (task 3 brief,
// Step 5): per band, the stage-c result (best by compareCandidates, then the shape check),
// its cost, evaluations and residuals; each stage's best; the chosen FET; the grid table.
// Every log's manifest is checked against the current configuration first, so the result is
// read only from logs that match the code as it stands. The result's "convergence" field is
// not written here: the logs do not carry the Nelder-Mead status, which only the stages' .out
// done lines record. Run tools/cat22-fit/convergence.ts after this to add it.
//   bun tools/cat22-fit/extract.ts --dir build/cat22-fit --out circuits/cat22/fit/cat35-fit-result.json
import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { BAND_AOT, CAT35_P57 } from "../../circuits/cat22/fit/cat35.ts"
import { CAT35_FIT_FIXTURE, CAT35_RUN } from "../../circuits/cat22/fit/cat35-harness.ts"
import { acResidual, dcResidual } from "../../circuits/cat22/fit/objective.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { manifestDifferences, readLog } from "./log.ts"
import type { LogRecord, Stage } from "./log.ts"
import { bestRecord, commitAot, FET_GRID, rankGrid, sameFet } from "./select.ts"
import { shapeCheck } from "./shape.ts"
import { decodeStageLog, fitManifest } from "./stage-config.ts"

const BANDS: readonly BandNumber[] = [1, 2, 3, 4]
const threeFigures = (v: number): number => Number(v.toPrecision(3))

function stageRecords(dir: string, stage: Stage, band: BandNumber): readonly LogRecord[] {
  const path = join(dir, `stage-${stage}-band${band}.jsonl`)
  const loaded = readLog(path, (m) => { throw new Error(`${path}: ${m}`) })
  const { band: logged, points } = decodeStageLog(loaded, path)
  if (logged !== band) throw new Error(`${path}: manifest band ${logged}, expected ${band}`)
  if (loaded.manifest === undefined) throw new Error(`${path}: no manifest`)
  const diff = manifestDifferences(loaded.manifest, fitManifest(stage, band, points))
  if (diff.length > 0) throw new Error(`${path}: manifest mismatch in ${diff.join(", ")}`)
  return loaded.records
}

function summary(r: LogRecord): { cost: number | string; violation: number | string; feasible: boolean } {
  const n = (v: number): number | string => (Number.isFinite(v) ? v : String(v))
  return { cost: n(r.cost), violation: n(r.violation), feasible: r.feasible }
}

function residuals(r: LogRecord): readonly object[] {
  return r.measures.map((m) => {
    const t = CAT35_P57[m.condition]
    return {
      condition: m.condition, inputRms: m.inputRms,
      outputAcRms: m.outputAcRms, outputAcRange: t.outputAcRms, acResidual: acResidual(m.outputAcRms, t.outputAcRms),
      outputDc: m.outputDc, outputDcRange: t.outputDc, dcResidual: dcResidual(m.outputDc, t.outputDc),
      controlDc: m.controlDc, controlDcTarget: t.controlDc, controlDcError: m.controlDc - t.controlDc,
    }
  })
}

// The band's result: best by compareCandidates over its stage-c log; if that candidate is
// feasible and fails the shape check while another feasible candidate passes, the best
// passing one is taken and recorded as a G1/G3 influence.
function bandResult(records: readonly LogRecord[], band: BandNumber): { readonly chosen: LogRecord; readonly influence: boolean } {
  const best = bestRecord(records)
  if (best === undefined) throw new Error(`band ${band}: empty stage-c log`)
  if (!best.feasible || shapeCheck(best.measures).passes) return { chosen: best, influence: false }
  const passing = bestRecord(records.filter((r) => r.feasible && r.measures.length === 3 && shapeCheck(r.measures).passes))
  return passing === undefined ? { chosen: best, influence: false } : { chosen: passing, influence: true }
}

function main(dir: string, out: string): void {
  const byBandB = { 1: stageRecords(dir, "b", 1), 2: stageRecords(dir, "b", 2), 3: stageRecords(dir, "b", 3), 4: stageRecords(dir, "b", 4) }
  const grid = rankGrid(byBandB, FET_GRID)
  const top = grid[0]
  if (top === undefined) throw new Error("empty grid")
  const fet = { vto: top.point.vto, beta: top.point.beta }
  const bands: Record<string, object> = {}
  const stages: Record<string, Record<string, object>> = { a: {}, b: {}, c: {} }
  for (const band of BANDS) {
    const a = stageRecords(dir, "a", band)
    const c = stageRecords(dir, "c", band)
    if (!c.every((r) => sameFet(r.key.fet, fet))) throw new Error(`band ${band}: stage-c log is not at the chosen FET`)
    const bestA = bestRecord(a)
    const bestB = bestRecord(byBandB[band].filter((r) => sameFet(r.key.fet, fet)))
    if (bestA === undefined || bestB === undefined) throw new Error(`band ${band}: missing stage a or b records`)
    stages.a[band] = { ...summary(bestA), evaluations: a.length }
    stages.b[band] = { ...summary(bestB), evaluations: byBandB[band].length, evaluationsAtChosen: byBandB[band].filter((r) => sameFet(r.key.fet, fet)).length }
    stages.c[band] = { evaluations: c.length, candidateFailures: c.filter((r) => r.kind === "candidate-failed").length }
    const { chosen, influence } = bandResult(c, band)
    const shape = shapeCheck(chosen.measures)
    bands[band] = {
      designators: BAND_AOT[band], x: chosen.key.x, ohms: chosen.key.x.map(Math.exp), values: commitAot(band, chosen.key.x),
      ...summary(chosen), evaluations: c.length, residuals: residuals(chosen), shape, shapeInfluence: influence,
    }
  }
  const result = {
    note: "Simulated: the Cat. 35 fit (docs/cat22/fitting.md). Optimizer doubles; values are rounded to 3 significant figures.",
    fixture: CAT35_FIT_FIXTURE, run: CAT35_RUN,
    fet: { chosen: top.point, rounded: { vto: threeFigures(fet.vto), beta: threeFigures(fet.beta) } },
    bands, stages,
    grid: grid.map((row) => ({ point: row.point, feasibleBands: row.feasibleBands, infeasibleViolation: row.infeasibleViolation, summedCost: row.summedCost, bands: row.bands })),
  }
  writeFileSync(out, JSON.stringify(result, null, 2) + "\n")
  console.log(`wrote ${out}`)
}

const argv = process.argv.slice(2)
const at = (name: string): string => {
  const i = argv.indexOf(`--${name}`)
  const v = i >= 0 ? argv[i + 1] : undefined
  if (v === undefined) throw new Error(`extract.ts: --${name} is required`)
  return v
}
if (import.meta.main) main(at("dir"), at("out"))
