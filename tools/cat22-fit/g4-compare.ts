// The offset-invariant metrics of the held-out G4 comparison (fitting plan, Task 5).
// G4's input reference is not known, so no axis offset is fitted. Each metric is read from
// one curve on its own input axis:
// - B0: the low-level boost, the mean of the boost over the lowest 10 dB of the curve's input
//   (every point within 10 dB of its lowest input).
// - The 50% point: the input where the boost first falls to B0/2, by linear interpolation.
// - Width: the input span from the 90% boost point to the 10% boost point (each the first
//   input where the boost falls to that fraction of B0, by linear interpolation).
// - dB at an offset: the boost at the 50% point plus the offset, by linear interpolation,
//   wherever the curve covers it (DELTA_OFFSETS_DB: -20, -10, 0 and +10 dB).
// Points are given in strictly increasing input order; anything else throws.

export interface BoostPoint {
  readonly inputDb: number
  readonly boostDb: number
}

export interface BoostMetrics {
  readonly b0Db: number
  readonly halfInputDb: number
  readonly widthDb: number
  readonly ninetyInputDb: number
  readonly tenInputDb: number
}

export const LOW_LEVEL_SPAN_DB = 10
export const DELTA_OFFSETS_DB: readonly number[] = [-20, -10, 0, 10]

function assertCurve(points: readonly BoostPoint[]): void {
  if (points.length < 2) throw new Error(`boost curve: need at least 2 points, got ${points.length}`)
  for (let i = 0; i < points.length; i++) {
    const p = points[i]
    if (p === undefined || !Number.isFinite(p.inputDb) || !Number.isFinite(p.boostDb)) {
      throw new Error(`boost curve: point ${i} is not finite`)
    }
    const prev = points[i - 1]
    if (prev !== undefined && !(p.inputDb > prev.inputDb)) {
      throw new Error(`boost curve: inputs must be strictly increasing, point ${i} at ${p.inputDb} dB follows ${prev.inputDb} dB`)
    }
  }
}

// The first input at which the boost falls to `level`, interpolated between the bracketing
// points; undefined if it never does.
function firstFallTo(points: readonly BoostPoint[], level: number): number | undefined {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (a === undefined || b === undefined) continue
    if (a.boostDb > level && b.boostDb <= level) {
      return a.inputDb + ((a.boostDb - level) / (a.boostDb - b.boostDb)) * (b.inputDb - a.inputDb)
    }
  }
  return undefined
}

export function lowLevelBoost(points: readonly BoostPoint[]): number {
  assertCurve(points)
  const first = points[0]
  if (first === undefined) throw new Error("boost curve: empty")
  const low = points.filter((p) => p.inputDb <= first.inputDb + LOW_LEVEL_SPAN_DB)
  return low.reduce((sum, p) => sum + p.boostDb, 0) / low.length
}

export function boostMetrics(points: readonly BoostPoint[]): BoostMetrics {
  const b0Db = lowLevelBoost(points)
  if (!(b0Db > 0)) throw new Error(`boost curve: B0 is ${b0Db} dB; the metrics need a positive low-level boost`)
  const halfInputDb = firstFallTo(points, b0Db / 2)
  if (halfInputDb === undefined) throw new Error(`boost curve: no 50% point (B0 ${b0Db.toFixed(3)} dB; the boost never falls to ${(b0Db / 2).toFixed(3)} dB)`)
  const ninetyInputDb = firstFallTo(points, 0.9 * b0Db)
  if (ninetyInputDb === undefined) throw new Error(`boost curve: no 90% point (B0 ${b0Db.toFixed(3)} dB)`)
  const tenInputDb = firstFallTo(points, 0.1 * b0Db)
  if (tenInputDb === undefined) throw new Error(`boost curve: no 10% point (B0 ${b0Db.toFixed(3)} dB; the boost never falls to ${(0.1 * b0Db).toFixed(3)} dB)`)
  return { b0Db, halfInputDb, widthDb: tenInputDb - ninetyInputDb, ninetyInputDb, tenInputDb }
}

// The boost at `inputDb` by linear interpolation; undefined outside the curve's input span.
export function boostAt(points: readonly BoostPoint[], inputDb: number): number | undefined {
  assertCurve(points)
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (a === undefined || b === undefined) continue
    if (inputDb >= a.inputDb && inputDb <= b.inputDb) {
      return a.boostDb + ((inputDb - a.inputDb) / (b.inputDb - a.inputDb)) * (b.boostDb - a.boostDb)
    }
  }
  return undefined
}

// The boost at each of DELTA_OFFSETS_DB from the curve's own 50% point (undefined where the
// curve does not cover it).
export function boostAtOffsets(points: readonly BoostPoint[]): readonly { offsetDb: number; boostDb: number | undefined }[] {
  const { halfInputDb } = boostMetrics(points)
  return DELTA_OFFSETS_DB.map((offsetDb) => ({ offsetDb, boostDb: boostAt(points, halfInputDb + offsetDb) }))
}
