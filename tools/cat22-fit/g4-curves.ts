// Reading boost curves from JSON files and comparing their metrics (held-out G4 comparison,
// fitting plan Task 5). A curve file holds `points: [{ inputDb, boostDb, ... }]` in
// increasing input order; anything missing throws naming the file and the field.
// The G4 digitizations live in the private sources clone; this module reads them by path and
// prints metrics only, never points.
import { readFileSync } from "node:fs"
import { boostAtOffsets, boostMetrics } from "./g4-compare.ts"
import type { BoostMetrics, BoostPoint } from "./g4-compare.ts"

export interface CurveSummary {
  readonly label: string
  readonly inputSpanDb: readonly [number, number]
  readonly metrics: BoostMetrics
  readonly atOffsets: readonly { offsetDb: number; boostDb: number | undefined }[]
}

function field(record: unknown, key: string, where: string): unknown {
  if (typeof record !== "object" || record === null || !(key in record)) {
    throw new Error(`${where}: missing field "${key}"`)
  }
  return Object.getOwnPropertyDescriptor(record, key)?.value
}

function finite(value: unknown, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${where}: not a finite number`)
  return value
}

export function readCurve(path: string): readonly BoostPoint[] {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"))
  const points = field(parsed, "points", path)
  if (!Array.isArray(points)) throw new Error(`${path}: "points" is not an array`)
  return points.map((p: unknown, i: number) => ({
    inputDb: finite(field(p, "inputDb", `${path} point ${i}`), `${path} point ${i} inputDb`),
    boostDb: finite(field(p, "boostDb", `${path} point ${i}`), `${path} point ${i} boostDb`),
  }))
}

export function summarize(label: string, points: readonly BoostPoint[]): CurveSummary {
  const first = points[0]
  const last = points[points.length - 1]
  if (first === undefined || last === undefined) throw new Error(`${label}: no points`)
  return {
    label, inputSpanDb: [first.inputDb, last.inputDb], metrics: boostMetrics(points), atOffsets: boostAtOffsets(points),
  }
}

export interface MetricDifference {
  readonly metric: string
  readonly a: number | undefined
  readonly b: number | undefined
  readonly difference: number | undefined // a - b, where both exist
}

// a - b for each metric: B0, the 50% point, the width and the boost at each offset.
export function differences(a: CurveSummary, b: CurveSummary): readonly MetricDifference[] {
  const pair = (metric: string, x: number | undefined, y: number | undefined): MetricDifference =>
    ({ metric, a: x, b: y, difference: x !== undefined && y !== undefined ? x - y : undefined })
  const rows: MetricDifference[] = [
    pair("B0 (dB)", a.metrics.b0Db, b.metrics.b0Db),
    pair("50% point (dB input)", a.metrics.halfInputDb, b.metrics.halfInputDb),
    pair("width 90%-10% (dB input)", a.metrics.widthDb, b.metrics.widthDb),
  ]
  for (const ao of a.atOffsets) {
    const bo = b.atOffsets.find((o) => o.offsetDb === ao.offsetDb)
    if (bo === undefined) throw new Error(`differences: ${b.label} has no offset ${ao.offsetDb} dB`)
    rows.push(pair(`boost at 50% ${ao.offsetDb >= 0 ? "+" : ""}${ao.offsetDb} dB (dB)`, ao.boostDb, bo.boostDb))
  }
  return rows
}

const fmt = (v: number | undefined): string => (v === undefined ? "not covered" : v.toFixed(3))

export function formatDifferences(a: CurveSummary, b: CurveSummary): string {
  const lines = [`metric | ${a.label} | ${b.label} | ${a.label} - ${b.label}`]
  for (const r of differences(a, b)) lines.push(`${r.metric} | ${fmt(r.a)} | ${fmt(r.b)} | ${fmt(r.difference)}`)
  return lines.join("\n")
}
