// The gain-stage fitting-data fixtures, built from the finished gain-stage run (plan
// docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md, Task 7; the departures from the
// approved decisions are listed in docs/cat22/gain-stage-sweep.md).
//
// - gain-stage.json (buildGainStageFixture): one sweep series per band and frequency, one row per
//   (control voltage, level) the run recorded.
// - gain-stage-range.json (buildGainStageRangeFixture): one range series per band, one row per
//   range point. It is a separate file because a range series and the band's 1 kHz sweep series
//   would carry the same variant and coordinates ({ band, frequencyHz: 1000 }), which
//   validateFixture refuses as a duplicate; format.ts is a measurement file, so it cannot change
//   without breaking the run's manifest.
//
// attenuationDb in a sweep row is the baseline's small-signal AC gain at that band and frequency
// minus the row's gainDb. The writer computes that AC gain (the logs carry none) only after
// loadGainStageRun has refused any log or range file at another manifest, and records it in the
// column baselineSmallSignalGainDb.
import { abs, div, sampleAt, sweepDeck } from "../../circuits/cat22/reference/ac.ts"
import { FITTING_DATA_CLASS } from "../../circuits/cat22/reference/format.ts"
import type { Cell, Fixture, FixtureSeries, Provenance } from "../../circuits/cat22/reference/format.ts"
import { bandNodes, forcedAcDeck } from "./gain-stage-deck.ts"
import { GAIN_STAGE_FREQUENCIES_HZ } from "./gain-stage-jobs.ts"
import { RANGE_FREQUENCY_HZ } from "./gain-stage-range.ts"
import type { BandRange } from "./gain-stage-range.ts"
import { loadGainStageRun } from "./gain-stage-run.ts"
import type { GainStageRun } from "./gain-stage-run.ts"
import {
  baselineNotes, compressionNote, kneeNote, levelReference, RANGE_NOTES, RANGE_QUANTITY, rangeStimulus, SETTLING,
  SWEEP_NOTES, SWEEP_QUANTITY, sweepStimulus,
} from "./gain-stage-notes.ts"
import type { BaselineCompression } from "./gain-stage-notes.ts"
import type { ProvenanceFactory } from "./transient-curves.ts"

export const SWEEP_COLUMNS: readonly string[] = [
  "controlVolts", "inputDbv", "inputRms", "outputRms", "gainDb", "attenuationDb", "settled", "relativeChange",
  "limiterPeakVolts", "limiterActive", "limiterSwingVolts", "limiterAbsoluteActive", "achievedControlVolts",
  "baselineSmallSignalGainDb",
]

export const RANGE_COLUMNS: readonly string[] = [
  "controlVolts", "smallSignalGainDb", "attenuationDb", "vgsQn01", "vgsQn02", "stopReason",
]

// The baseline's 1 kHz AC gain must reproduce the range finder's own baseline point; the same deck
// and solver at the same manifest give the same number, so a larger gap means the AC path differs.
const RANGE_REPRODUCTION_DB = 1e-6

// The small-signal AC gain |V(output) / V(stimulus)| in dB of the forced deck at the band's
// baseline control voltage, at `frequencyHz`.
export async function baselineSmallSignalGainDb(range: BandRange, frequencyHz: number): Promise<number> {
  const nodes = bandNodes(range.band)
  const deck = await forcedAcDeck(range.band, range.baseline, range.baseline.controlVolts, frequencyHz)
  const s = sampleAt(await sweepDeck(deck, [nodes.output, nodes.stimulus]), frequencyHz)
  const gainDb = 20 * Math.log10(abs(div(s.at(nodes.output), s.at(nodes.stimulus))))
  if (!Number.isFinite(gainDb)) throw new Error(`band ${range.band}, ${frequencyHz} Hz: non-finite baseline AC gain`)
  return gainDb
}

function fittingProvenance(base: Provenance): Provenance {
  return { ...base, validationClass: FITTING_DATA_CLASS, levelReference: levelReference() }
}

function sweepSeries(run: GainStageRun, range: BandRange, frequencyHz: number, acGainDb: number): FixtureSeries {
  const rows: (readonly Cell[])[] = []
  for (const point of range.points) {
    const loaded = run.jobs.filter((j) => j.job.band === range.band && j.job.frequencyHz === frequencyHz
      && j.job.controlVolts === point.controlVolts)
    const [job] = loaded
    if (loaded.length !== 1 || job === undefined) {
      throw new Error(`band ${range.band}, ${frequencyHz} Hz, ${point.controlVolts} V: expected one job, found ${loaded.length}`)
    }
    for (const r of job.records) {
      const p = r.point
      rows.push([
        job.job.controlVolts, r.level, p.inputRms, p.outputRms, p.gainDb, acGainDb - p.gainDb, p.settled, p.relativeChange,
        p.limiterPeakVolts, p.limiterActive, p.limiterSwingVolts, p.limiterAbsoluteActive, p.achievedControlVolts, acGainDb,
      ])
    }
  }
  return {
    variant: "stock", coordinates: { band: range.band, frequencyHz },
    label: `Band ${range.band}, ${frequencyHz} Hz: sweep (gain against control voltage and level)`,
    internalCorrectnessOnly: false, columns: SWEEP_COLUMNS, rows,
  }
}

function rangeSeries(range: BandRange): FixtureSeries {
  const last = range.points.length - 1
  return {
    variant: "stock", coordinates: { band: range.band, frequencyHz: RANGE_FREQUENCY_HZ },
    label: `Band ${range.band}, ${RANGE_FREQUENCY_HZ} Hz: control-voltage range (small-signal AC)`,
    internalCorrectnessOnly: false, columns: RANGE_COLUMNS,
    rows: range.points.map((p, i) => [
      p.controlVolts, p.smallSignalGainDb, p.attenuationDb, p.vgs[0], p.vgs[1], i === last ? range.stop : null,
    ]),
  }
}

function rangeOf(run: GainStageRun, band: number): BandRange {
  const range = run.ranges.find((r) => r.band === band)
  if (range === undefined) throw new Error(`no range for band ${band}`)
  return range
}

// The levels at which the compression note reads the baseline job of every sweep series.
const COMPRESSION_LEVELS_DBV: readonly number[] = [-40, -35, -30]

interface SeriesGain { readonly range: BandRange; readonly frequencyHz: number; readonly acGainDb: number }

// attenuationDb and limiterActive at the baseline control voltage, per COMPRESSION_LEVELS_DBV,
// across the sweep series. Throws if a baseline job did not record one of those levels.
function baselineCompression(run: GainStageRun, gains: readonly SeriesGain[]): readonly BaselineCompression[] {
  return COMPRESSION_LEVELS_DBV.map((level) => {
    const points = gains.map(({ range, frequencyHz, acGainDb }) => {
      const job = run.jobs.find((j) => j.job.band === range.band && j.job.frequencyHz === frequencyHz
        && j.job.controlVolts === range.baseline.controlVolts)
      const record = job?.records.find((r) => r.level === level)
      if (record === undefined) {
        throw new Error(`band ${range.band}, ${frequencyHz} Hz: the baseline job recorded no ${level} dBV level`)
      }
      return { attenuationDb: acGainDb - record.point.gainDb, flagged: record.point.limiterActive }
    })
    return { level, attenuationDb: points.map((p) => p.attenuationDb), flagged: points.map((p) => p.flagged) }
  })
}

// The sweep fixture (gain-stage.json) from the run in `dir`.
export async function buildGainStageFixture(dir: string, makeProvenance: ProvenanceFactory): Promise<Fixture> {
  const run = loadGainStageRun(dir)
  const series: FixtureSeries[] = []
  const gains: SeriesGain[] = []
  for (const range of run.ranges) {
    const reproduced = await baselineSmallSignalGainDb(range, RANGE_FREQUENCY_HZ)
    const first = range.points[0]
    if (first === undefined) throw new Error(`band ${range.band}: the range has no points`)
    if (Math.abs(reproduced - first.smallSignalGainDb) > RANGE_REPRODUCTION_DB) {
      throw new Error(`band ${range.band}: the baseline AC gain at ${RANGE_FREQUENCY_HZ} Hz is ${reproduced} dB now, `
        + `${first.smallSignalGainDb} dB in the range file`)
    }
    for (const frequencyHz of [...GAIN_STAGE_FREQUENCIES_HZ[range.band]].sort((a, b) => a - b)) {
      const acGainDb = frequencyHz === RANGE_FREQUENCY_HZ ? reproduced : await baselineSmallSignalGainDb(range, frequencyHz)
      series.push(sweepSeries(run, rangeOf(run, range.band), frequencyHz, acGainDb))
      gains.push({ range, frequencyHz, acGainDb })
    }
  }
  return {
    format: "cat22-reference-curve", curve: "gain-stage", quantity: SWEEP_QUANTITY,
    provenance: fittingProvenance(makeProvenance("transient, settled", sweepStimulus(), SETTLING, run.launchCommit)),
    tolerances: [],
    series,
    notes: [
      ...SWEEP_NOTES, compressionNote(baselineCompression(run, gains)), ...baselineNotes(run.ranges), kneeNote(run.kneeVolts),
    ],
  }
}

// The range fixture (gain-stage-range.json) from the run in `dir`.
export function buildGainStageRangeFixture(dir: string, makeProvenance: ProvenanceFactory): Fixture {
  const run = loadGainStageRun(dir)
  return {
    format: "cat22-reference-curve", curve: "gain-stage", quantity: RANGE_QUANTITY,
    provenance: fittingProvenance(makeProvenance("small-signal AC", rangeStimulus(), null, run.launchCommit)),
    tolerances: [],
    series: run.ranges.map(rangeSeries),
    notes: [...RANGE_NOTES, ...baselineNotes(run.ranges)],
  }
}
