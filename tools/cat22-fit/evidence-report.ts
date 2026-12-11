// Summarizes the band 2 evidence run (docs/cat22/band2-evidence.md, "Reading") from its logs.
// Evaluates nothing.
//   bun tools/cat22-fit/evidence-report.ts --dir build/cat22-fit/evidence --out <summary.json>
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { readLog } from "./log.ts"
import type { LogRecord } from "./log.ts"
import { MAP_EQUIVALENT_OHMS, MAP_R217_OHMS, REFINE_IDSS_MA, REFINE_STARTS } from "./evidence.ts"
import type { RefineStart } from "./evidence.ts"
import { bestRecord } from "./select.ts"

const BANDS: readonly BandNumber[] = [1, 2, 3, 4]
const sig = (v: number): number => (Number.isFinite(v) ? Number(v.toPrecision(4)) : v)

interface StartResult {
  readonly start: RefineStart
  readonly finished: boolean
  readonly converged: boolean | undefined
  readonly evaluations: number
  readonly bestViolation: number
  readonly feasible: boolean
  readonly bestCost: number
  readonly bestOhms: readonly number[]
}

function doneField(path: string): boolean | undefined {
  if (!existsSync(path)) return undefined
  const parsed: unknown = JSON.parse(readFileSync(path, "utf-8"))
  const c = typeof parsed === "object" && parsed !== null && "converged" in parsed ? parsed.converged : undefined
  if (typeof c !== "boolean") throw new Error(`${path}: no boolean converged`)
  return c
}

function startResult(dir: string, band: BandNumber, idss: number, start: RefineStart): StartResult {
  const log = join(dir, `refine-band${band}-idss${idss}-${start}.jsonl`)
  const records = readLog(log, (m) => console.warn(m)).records
  const best = bestRecord(records)
  const converged = doneField(`${log}.done.json`)
  return {
    start, finished: converged !== undefined, converged, evaluations: records.length,
    bestViolation: best === undefined ? Infinity : sig(best.violation), feasible: best?.feasible ?? false,
    bestCost: best === undefined ? Infinity : sig(best.cost), bestOhms: best === undefined ? [] : best.key.x.map((v) => sig(Math.exp(v))),
  }
}

function refinement(dir: string): unknown {
  return REFINE_IDSS_MA.map((idss) => {
    const bands = BANDS.map((band) => {
      const starts = REFINE_STARTS.map((s) => startResult(dir, band, idss, s))
      return {
        band, feasible: starts.some((s) => s.feasible), bestViolation: Math.min(...starts.map((s) => s.bestViolation)), starts,
      }
    })
    const finished = bands.every((b) => b.starts.every((s) => s.finished))
    return { idssMa: idss, jointlyFeasible: bands.every((b) => b.feasible), finished, bands }
  })
}

function mapSummary(dir: string): unknown {
  const records: readonly LogRecord[] = readLog(join(dir, "map-band2.jsonl"), (m) => console.warn(m)).records
  const best = bestRecord(records)
  const grid = MAP_EQUIVALENT_OHMS.map((eq) => MAP_R217_OHMS.map((r217) => {
    const r = records.find((rec) => Math.abs(Math.exp(rec.key.x[0] ?? NaN) - 2 * eq) < 1e-6 * eq && Math.abs(Math.exp(rec.key.x[4] ?? NaN) - r217) < 1e-6 * r217)
    return r === undefined ? null : sig(r.violation)
  }))
  return {
    cells: records.length, feasibleCells: records.filter((r) => r.feasible).length,
    best: best === undefined ? null : {
      violation: sig(best.violation), feasible: best.feasible,
      r201r202EquivalentOhms: sig(Math.exp(best.key.x[0] ?? NaN) / 2), r217Ohms: sig(Math.exp(best.key.x[4] ?? NaN)),
      measures: best.measures,
    },
    equivalentOhms: MAP_EQUIVALENT_OHMS.map(sig), r217Ohms: MAP_R217_OHMS.map(sig), violationGrid: grid,
  }
}

function main(argv: readonly string[]): void {
  const dirAt = argv.indexOf("--dir")
  const outAt = argv.indexOf("--out")
  const dir = dirAt >= 0 ? argv[dirAt + 1] : undefined
  const out = outAt >= 0 ? argv[outAt + 1] : undefined
  if (dir === undefined || out === undefined) throw new Error("usage: evidence-report.ts --dir <evidence dir> --out <summary.json>")
  const summary = { map: mapSummary(dir), refinement: refinement(dir) }
  writeFileSync(out, JSON.stringify(summary, null, 2) + "\n")
  console.log(JSON.stringify({ done: true, out }))
}

if (import.meta.main) main(process.argv.slice(2))
