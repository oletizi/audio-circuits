// The figures docs/cat22/gain-stage-sweep.md reports against the operator's acceptance criteria
// for the gain-stage fixture (plan docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md,
// operator decision 6), read from the written fixtures only. This module computes the figures;
// the criteria are the operator's, stated in the plan, and are applied here as written:
// - (a) at the baseline control voltage and -60 dBV, transient gainDb within 0.05 dB of the
//   small-signal AC gain;
// - (b) every planned point recorded; unsettled and limiter-flagged points counted;
// - (c) per band, 30 dB reached, or the stop reason and maximum attenuation recorded.
// Monotonicity of attenuation against control voltage is reported, not judged.
import type { Cell, Fixture, FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { GAIN_STAGE_LEVELS_DBV } from "./gain-stage-jobs.ts"
import { TARGET_ATTENUATION_DB } from "./gain-stage-range.ts"

export const CONSISTENCY_DB = 0.05 // decision 6 (a)
export const CONSISTENCY_LEVEL_DBV = -60 // decision 6 (a)

function column(series: FixtureSeries, name: string): readonly Cell[] {
  const i = series.columns.indexOf(name)
  if (i < 0) throw new Error(`${series.label}: no column ${name}`)
  return series.rows.map((r) => {
    const c = r[i]
    if (c === undefined) throw new Error(`${series.label}: a row has no ${name}`)
    return c
  })
}

function numbers(series: FixtureSeries, name: string): readonly number[] {
  return column(series, name).map((c, i) => {
    if (typeof c !== "number") throw new Error(`${series.label} row ${i}: ${name} is ${String(c)}, not a number`)
    return c
  })
}

function flags(series: FixtureSeries, name: string): readonly boolean[] {
  return column(series, name).map((c, i) => {
    if (typeof c !== "boolean") throw new Error(`${series.label} row ${i}: ${name} is ${String(c)}, not a boolean`)
    return c
  })
}

// values[i], or a throw naming `what` when there is no such element.
function at<T>(values: readonly T[], i: number, what: string): T {
  const v = values[i]
  if (v === undefined) throw new Error(`${what}: no element ${i}`)
  return v
}

function coordinate(series: FixtureSeries, name: string): number {
  const v = series.coordinates[name]
  if (v === undefined) throw new Error(`${series.label}: no coordinate ${name}`)
  return v
}

function rangeFor(range: Fixture, band: number): FixtureSeries {
  const found = range.series.filter((s) => coordinate(s, "band") === band)
  const [only] = found
  if (found.length !== 1 || only === undefined) throw new Error(`expected one range series for band ${band}, found ${found.length}`)
  return only
}

export interface ConsistencyRow {
  readonly band: number
  readonly frequencyHz: number
  readonly controlVolts: number
  readonly transientGainDb: number
  readonly acGainDb: number
  readonly differenceDb: number
  readonly met: boolean
}

export function consistency(sweep: Fixture, range: Fixture): readonly ConsistencyRow[] {
  return sweep.series.map((s) => {
    const band = coordinate(s, "band")
    const [baselineVolts] = numbers(rangeFor(range, band), "controlVolts")
    const cv = numbers(s, "controlVolts")
    const level = numbers(s, "inputDbv")
    const rows = cv.flatMap((v, i) => (v === baselineVolts && at(level, i, `${s.label} inputDbv`) === CONSISTENCY_LEVEL_DBV ? [i] : []))
    const [i] = rows
    if (rows.length !== 1 || i === undefined || baselineVolts === undefined) {
      throw new Error(`${s.label}: expected one row at the baseline and ${CONSISTENCY_LEVEL_DBV} dBV, found ${rows.length}`)
    }
    const transientGainDb = at(numbers(s, "gainDb"), i, `${s.label} gainDb`)
    const acGainDb = at(numbers(s, "baselineSmallSignalGainDb"), i, `${s.label} baselineSmallSignalGainDb`)
    const differenceDb = transientGainDb - acGainDb
    return {
      band, frequencyHz: coordinate(s, "frequencyHz"), controlVolts: baselineVolts, transientGainDb, acGainDb, differenceDb,
      met: Math.abs(differenceDb) <= CONSISTENCY_DB,
    }
  })
}

export interface CoverageRow {
  readonly band: number
  readonly frequencyHz: number
  readonly plannedJobs: number
  readonly recordedJobs: number
  readonly points: number
  readonly walkComplete: boolean // every job's levels are the planned walk, once each
  readonly unsettled: number
  readonly largestUnsettledChange: number | null
  readonly limiterActive: number
  readonly limiterAbsoluteActive: number
  readonly absoluteOnly: number
  readonly fullWalks: number // jobs that reached -10 dBV without the limiter flag
}

function walkOk(levels: readonly number[], active: readonly boolean[]): boolean {
  const planned = GAIN_STAGE_LEVELS_DBV.slice(0, levels.length)
  if (levels.length === 0 || levels.some((l, k) => l !== planned[k])) return false
  if (active.slice(0, -1).some((a) => a)) return false
  return at(active, active.length - 1, "walkOk limiterActive") || levels.length === GAIN_STAGE_LEVELS_DBV.length
}

export function coverage(sweep: Fixture, range: Fixture): readonly CoverageRow[] {
  return sweep.series.map((s) => {
    const band = coordinate(s, "band")
    const planned = numbers(rangeFor(range, band), "controlVolts")
    const cv = numbers(s, "controlVolts")
    const level = numbers(s, "inputDbv")
    const settled = flags(s, "settled")
    const change = numbers(s, "relativeChange")
    const active = flags(s, "limiterActive")
    const absolute = flags(s, "limiterAbsoluteActive")
    const recorded = [...new Set(cv)]
    let walkComplete = recorded.length === planned.length && recorded.every((v, k) => v === planned[k])
    let fullWalks = 0
    for (const v of planned) {
      const rows = cv.flatMap((c, i) => (c === v ? [i] : []))
      const lv = rows.map((i) => at(level, i, `${s.label} inputDbv`))
      const ac = rows.map((i) => at(active, i, `${s.label} limiterActive`))
      if (!walkOk(lv, ac)) walkComplete = false
      if (ac.length > 0 && !at(ac, ac.length - 1, `${s.label} limiterActive at ${v} V`)) fullWalks++
    }
    const unsettledChanges = change.filter((_, i) => !at(settled, i, `${s.label} settled`))
    return {
      band, frequencyHz: coordinate(s, "frequencyHz"), plannedJobs: planned.length, recordedJobs: recorded.length,
      points: s.rows.length, walkComplete,
      unsettled: unsettledChanges.length,
      largestUnsettledChange: unsettledChanges.length === 0 ? null : Math.max(...unsettledChanges),
      limiterActive: active.filter((a) => a).length,
      limiterAbsoluteActive: absolute.filter((a) => a).length,
      absoluteOnly: absolute.filter((a, i) => a && !at(active, i, `${s.label} limiterActive`)).length,
      fullWalks,
    }
  })
}

export interface RangeRow {
  readonly band: number
  readonly points: number
  readonly firstVolts: number
  readonly lastVolts: number
  readonly stopReason: string
  readonly maxAttenuationDb: number
  readonly reachedTarget: boolean
}

export function rangeResults(range: Fixture): readonly RangeRow[] {
  return range.series.map((s) => {
    const cv = numbers(s, "controlVolts")
    const attenuation = numbers(s, "attenuationDb")
    const stop = column(s, "stopReason")[s.rows.length - 1]
    if (typeof stop !== "string") throw new Error(`${s.label}: the last row has no stop reason`)
    const maxAttenuationDb = Math.max(...attenuation)
    return {
      band: coordinate(s, "band"), points: s.rows.length, firstVolts: at(cv, 0, `${s.label} controlVolts`),
      lastVolts: at(cv, cv.length - 1, `${s.label} controlVolts`),
      stopReason: stop, maxAttenuationDb, reachedTarget: maxAttenuationDb >= TARGET_ATTENUATION_DB,
    }
  })
}

export interface MonotonicityRow {
  readonly label: string
  readonly band: number
  readonly frequencyHz: number | null // null for a range series
  readonly pairs: number // adjacent control-voltage pairs compared at the same level
  readonly decreases: number // pairs where attenuation falls as the control voltage rises
  readonly largestDecreaseDb: number | null
  // The largest attenuation (dB) at the lower control voltage of any decreasing pair: where the
  // decreases sit on the curve.
  readonly highestAttenuationAtDecreaseDb: number | null
  readonly levelsWithDecrease: readonly number[]
}

interface Decrease { readonly dropDb: number; readonly fromDb: number }

function decreasesOf(values: readonly number[]): readonly Decrease[] {
  return values.slice(1).flatMap((v, k) => {
    const prev = at(values, k, "attenuationDb")
    return v < prev ? [{ dropDb: prev - v, fromDb: prev }] : []
  })
}

function summary(d: readonly Decrease[]): Pick<MonotonicityRow, "decreases" | "largestDecreaseDb" | "highestAttenuationAtDecreaseDb"> {
  return {
    decreases: d.length,
    largestDecreaseDb: d.length === 0 ? null : Math.max(...d.map((x) => x.dropDb)),
    highestAttenuationAtDecreaseDb: d.length === 0 ? null : Math.max(...d.map((x) => x.fromDb)),
  }
}

export function monotonicity(sweep: Fixture, range: Fixture): readonly MonotonicityRow[] {
  const out: MonotonicityRow[] = range.series.map((s) => ({
    label: s.label, band: coordinate(s, "band"), frequencyHz: null, pairs: s.rows.length - 1,
    ...summary(decreasesOf(numbers(s, "attenuationDb"))), levelsWithDecrease: [],
  }))
  for (const s of sweep.series) {
    const cv = numbers(s, "controlVolts")
    const level = numbers(s, "inputDbv")
    const attenuation = numbers(s, "attenuationDb")
    let pairs = 0
    const all: Decrease[] = []
    const levels: number[] = []
    for (const l of GAIN_STAGE_LEVELS_DBV) {
      // At one level, attenuation in control-voltage order, compared only between adjacent
      // control voltages that both recorded the level.
      const order = [...new Set(cv)]
      // null marks a control voltage whose walk stopped below this level.
      const byVolts = order.map((v) => {
        const i = cv.findIndex((c, k) => c === v && at(level, k, `${s.label} inputDbv`) === l)
        return i < 0 ? null : at(attenuation, i, `${s.label} attenuationDb`)
      })
      for (let k = 1; k < byVolts.length; k++) {
        const a = at(byVolts, k - 1, `${s.label} attenuation at ${l} dBV`)
        const b = at(byVolts, k, `${s.label} attenuation at ${l} dBV`)
        if (a === null || b === null) continue
        pairs++
        if (b < a) {
          all.push({ dropDb: a - b, fromDb: a })
          if (!levels.includes(l)) levels.push(l)
        }
      }
    }
    out.push({
      label: s.label, band: coordinate(s, "band"), frequencyHz: coordinate(s, "frequencyHz"), pairs, ...summary(all),
      levelsWithDecrease: levels,
    })
  }
  return out
}
