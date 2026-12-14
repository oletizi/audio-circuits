// The refined G4 sweep (plan item O1): the stock and direct-path g4-refined logs (1 kHz,
// -50 to -40 dBV in 0.5 dB steps) as a boost curve, and that curve merged into the refit's
// 2.5 dB sweep. Pure. Simulated.
import type { BoostPoint } from "../cat22-fit/g4-compare.ts"
import type { JobRecord } from "./job-log.ts"

export interface RefinedRecord {
  readonly config: "on" | "off" // on: stock (bandsOff []); off: direct path (bandsOff [1, 2, 3, 4])
  readonly levelDbv: number
  readonly point: JobRecord["point"]
}

// One boost point per level: inputDb = 20 log10(stock pin 10 RMS / 1 V), boostDb = 20 log10
// of stock over direct-path pin 4 RMS. Every point must have settled; an unsettled one throws.
export function refinedCurve(stock: readonly JobRecord[], direct: readonly JobRecord[]): {
  readonly records: readonly RefinedRecord[]
  readonly points: readonly BoostPoint[]
} {
  if (stock.length === 0) throw new Error("refined G4: no stock records")
  const records: RefinedRecord[] = []
  const points: BoostPoint[] = []
  const sorted = [...stock].sort((a, b) => a.level - b.level)
  for (const on of sorted) {
    const off = direct.find((d) => d.level === on.level)
    if (off === undefined) throw new Error(`refined G4: no direct-path record at ${on.level} dBV`)
    for (const [name, r] of [["stock", on], ["direct path", off]] as const) {
      if (!r.point.settled) {
        throw new Error(`refined G4: the ${name} point at ${r.level} dBV did not settle (relative change ${r.point.relativeChange})`)
      }
    }
    records.push({ config: "on", levelDbv: on.level, point: on.point }, { config: "off", levelDbv: off.level, point: off.point })
    points.push({ inputDb: 20 * Math.log10(on.point.inputRms), boostDb: 20 * Math.log10(on.point.outputRms / off.point.outputRms) })
  }
  if (direct.length !== stock.length) throw new Error(`refined G4: ${stock.length} stock records against ${direct.length} direct-path`)
  return { records, points }
}

// Within this many dB of input two points are taken as the same nominal level.
const SAME_LEVEL_DB = 0.05

// The coarse sweep with its points inside the refined span (widened by SAME_LEVEL_DB)
// replaced by the refined points.
export function mergeCurves(coarse: readonly BoostPoint[], refined: readonly BoostPoint[]): readonly BoostPoint[] {
  const first = refined[0]
  const last = refined[refined.length - 1]
  if (first === undefined || last === undefined) throw new Error("mergeCurves: no refined points")
  const lo = first.inputDb - SAME_LEVEL_DB
  const hi = last.inputDb + SAME_LEVEL_DB
  const merged = [...coarse.filter((p) => p.inputDb < lo || p.inputDb > hi), ...refined].sort((a, b) => a.inputDb - b.inputDb)
  for (let i = 1; i < merged.length; i++) {
    const a = merged[i - 1]
    const b = merged[i]
    if (a !== undefined && b !== undefined && !(b.inputDb > a.inputDb)) {
      throw new Error(`mergeCurves: inputs not strictly increasing at ${b.inputDb} dB`)
    }
  }
  return merged
}

export interface OverlapPoint {
  readonly inputDb: number
  readonly coarseBoostDb: number
  readonly refinedBoostDb: number
  readonly difference: number // refined - coarse
}

// The coarse and refined boosts at the levels both sweeps hold.
export function overlap(coarse: readonly BoostPoint[], refined: readonly BoostPoint[]): readonly OverlapPoint[] {
  return coarse.flatMap((c) => {
    const r = refined.find((x) => Math.abs(x.inputDb - c.inputDb) <= SAME_LEVEL_DB)
    return r === undefined ? [] : [{ inputDb: c.inputDb, coarseBoostDb: c.boostDb, refinedBoostDb: r.boostDb, difference: r.boostDb - c.boostDb }]
  })
}
