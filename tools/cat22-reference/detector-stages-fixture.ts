// The detector-stages diagnostic fixture and its replay traces, built from the finished
// detector-stages run (plan docs/superpowers/plans/2026-12-13-cat22-detector-stages.md, Task 4).
//
// One series per band ({ band, frequencyHz: 1000 }, variant stock), one row per run: the
// zero-signal run first, then -45, -40 and -30 dBV. Every control-voltage column is computed by
// the control-voltage builder's own row code from the same records, with c3PublishedGainDb read
// from the control-voltage fixture passed in, which must equal control-voltage.json's blob at the
// run's launch commit (decision 5: pinned). The stage columns follow; a stage rise is the driven
// mean minus the zero-signal mean of the same band.
//
// The logs get the control-voltage builder's checks (loadStopRuns), read with
// detectorStagesSchema; each trace's node names are checked against TRACE_NAMES.
import { DIAGNOSTIC_CLASS, findSeries } from "../../circuits/cat22/reference/format.ts"
import type { Cell, Fixture, FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { controlVoltageRow, CV_COLUMNS, numberOf, pinFixture } from "./control-voltage-fixture.ts"
import { CV_FREQUENCY_HZ } from "./control-voltage-measure.ts"
import { describeRun, loadStopRuns } from "./control-voltage-run.ts"
import type { LoadedControlVoltageRun } from "./control-voltage-run.ts"
import { detectorStagesSchema } from "./detector-stages-jobs.ts"
import type { BandStageMeasure, DetectorStopRecord, StageName } from "./detector-stages-measure.ts"
import {
  DS_COLUMN_NOTES, DS_DIAGNOSTIC_NOTE, DS_QUANTITY, DS_SETTLING, dsStimulus, netsNotes, pinnedControlVoltageNote,
} from "./detector-stages-notes.ts"
import { traceEntry, TRACE_NAMES, TRACES_FORMAT } from "./detector-stages-traces.ts"
import type { DetectorStagesTraces, TraceEntry } from "./detector-stages-traces.ts"
import { GAIN_STAGE_BANDS } from "./gain-stage-deck.ts"
import type { GainStageBand } from "./gain-stage-deck.ts"
import type { ProvenanceFactory } from "./transient-curves.ts"

type Loaded = LoadedControlVoltageRun<DetectorStopRecord>

export const CONTROL_VOLTAGE_FIXTURE_PATH = "circuits/cat22/reference/fixtures/control-voltage.json"

const STAGE_NAMES: readonly StageName[] = [
  "ampCollector", "splitterCollector", "splitterEmitter", "rectifier", "preIntegrator", "follower",
]

export const DS_COLUMNS: readonly string[] = [
  ...CV_COLUMNS,
  "mixRms", "ampCollectorMeanVolts", "ampCollectorRiseVolts", "ampLoadCurrentAmps", "ampCollectorCurrentAmps",
  "collectorBalanceResidualAmps",
  "splitterCollectorRms", "splitterCollectorMeanVolts", "splitterEmitterRms", "splitterEmitterMeanVolts",
  "ampGainCollectorDb", "ampGainEmitterDb",
  "rectifierMeanVolts", "rectifierMinVolts", "rectifierMaxVolts", "rectifierRiseVolts",
  "preIntegratorMeanVolts", "preIntegratorMinVolts", "preIntegratorMaxVolts", "preIntegratorRiseVolts",
  "followerMeanVolts", "followerMinVolts", "followerMaxVolts", "followerRiseVolts",
  ...STAGE_NAMES.flatMap((s) => [`${s}ChangeVolts`, `${s}ZeroSignalChangeVolts`]),
]

// The control-voltage fixture's c3PublishedGainDb for `band` at `level` dBV.
function publishedFrom(cv: Fixture, band: GainStageBand): (level: number) => number {
  const series = findSeries(cv, "stock", { band, frequencyHz: CV_FREQUENCY_HZ })
  const levelAt = series.columns.indexOf("inputDbv")
  const gainAt = series.columns.indexOf("c3PublishedGainDb")
  if (levelAt < 0 || gainAt < 0) throw new Error(`control-voltage ${series.label}: no inputDbv or c3PublishedGainDb column`)
  return (level) => {
    const rows = series.rows.filter((r) => r[levelAt] === level)
    const gain = rows[0]?.[gainAt]
    if (rows.length !== 1 || typeof gain !== "number") {
      throw new Error(`control-voltage ${series.label}: expected one numeric c3PublishedGainDb at ${level} dBV, found ${rows.length} row(s)`)
    }
    return gain
  }
}

function stageOf(loaded: Loaded, band: GainStageBand): BandStageMeasure {
  const { chosen, file } = loaded
  const s = chosen.stages.find((m) => m.band === band)
  if (s === undefined) throw new Error(`${file}: stop ${chosen.stopSeconds} s has no stage record for band ${band}`)
  return s
}

const DRIVEN_ONLY = ["mixRms", "splitterCollectorRms", "splitterEmitterRms", "ampGainCollectorDb", "ampGainEmitterDb"] as const

// The driven-only fields, as numbers for a driven run and refused unless null for the zero-signal run.
// Keyed by field name, so every field is present by type: no positional read can come up short.
function drivenFields(loaded: Loaded, s: BandStageMeasure): Readonly<Record<(typeof DRIVEN_ONLY)[number], number | null>> {
  const where = `${loaded.file}: ${describeRun(loaded.run)}, stop ${loaded.chosen.stopSeconds} s, band ${s.band}`
  if (loaded.run.kind === "driven") {
    const n = (k: (typeof DRIVEN_ONLY)[number]): number => numberOf(s[k], `${where} ${k}`)
    return {
      mixRms: n("mixRms"), splitterCollectorRms: n("splitterCollectorRms"), splitterEmitterRms: n("splitterEmitterRms"),
      ampGainCollectorDb: n("ampGainCollectorDb"), ampGainEmitterDb: n("ampGainEmitterDb"),
    }
  }
  const carried = DRIVEN_ONLY.filter((k) => s[k] !== null)
  if (carried.length > 0) throw new Error(`${where} carries ${carried.join(", ")}`)
  return { mixRms: null, splitterCollectorRms: null, splitterEmitterRms: null, ampGainCollectorDb: null, ampGainEmitterDb: null }
}

function stageRow(loaded: Loaded, zero: Loaded, band: GainStageBand): readonly Cell[] {
  const s = stageOf(loaded, band)
  const z = stageOf(zero, band)
  const driven = loaded.run.kind === "driven"
  const rise = (mean: number, zeroMean: number): Cell => (driven ? mean - zeroMean : null)
  const d = drivenFields(loaded, s)
  return [
    d.mixRms, s.ampCollectorMean, rise(s.ampCollectorMean, z.ampCollectorMean), s.ampLoadCurrentAmps,
    s.ampCollectorCurrentAmps, s.collectorBalanceResidualAmps,
    d.splitterCollectorRms, s.splitterCollectorMean, d.splitterEmitterRms, s.splitterEmitterMean,
    d.ampGainCollectorDb, d.ampGainEmitterDb,
    s.rectifierMean, s.rectifierMin, s.rectifierMax, rise(s.rectifierMean, z.rectifierMean),
    s.preIntegratorMean, s.preIntegratorMin, s.preIntegratorMax, rise(s.preIntegratorMean, z.preIntegratorMean),
    s.followerMean, s.followerMin, s.followerMax, rise(s.followerMean, z.followerMean),
    ...STAGE_NAMES.flatMap((n) => [s.stageChange[n], z.stageChange[n]]),
  ]
}

function series(runs: readonly Loaded[], band: GainStageBand, cv: Fixture): FixtureSeries {
  const [zero] = runs
  if (zero === undefined || zero.run.kind !== "zero-signal") throw new Error("detector-stages fixture: the first run is not the zero-signal run")
  const published = publishedFrom(cv, band)
  const rows = runs.map((r) => {
    const cells = [...controlVoltageRow(r, zero, band, published), ...stageRow(r, zero, band)]
    if (cells.length !== DS_COLUMNS.length) throw new Error(`detector-stages row has ${cells.length} cells, not ${DS_COLUMNS.length}`)
    return cells
  })
  return {
    variant: "stock", coordinates: { band, frequencyHz: CV_FREQUENCY_HZ }, label: `Band ${band}, ${CV_FREQUENCY_HZ} Hz`,
    internalCorrectnessOnly: false, columns: DS_COLUMNS, rows,
  }
}

function traceEntries(runs: readonly Loaded[], launchCommit: string): readonly TraceEntry[] {
  return GAIN_STAGE_BANDS.flatMap((band) => runs.map((r) => {
    const t = r.chosen.traces.find((x) => x.band === band)
    if (t === undefined) throw new Error(`${r.file}: stop ${r.chosen.stopSeconds} s has no trace for band ${band}`)
    const inputDbv = r.run.kind === "driven" ? r.run.inputDbv : null
    return traceEntry(t, { inputDbv, stopSeconds: r.chosen.stopSeconds, settled: r.settled, launchCommit }, r.file)
  }))
}

const TRACES_NOTES: readonly string[] = [
  "Replay traces of the detector-stages fixture (detector-stages.json), which carries the same provenance. Not a curve "
  + "fixture. One entry per band and run, from the run's chosen stop (the fixture's stopSeconds): run, inputDbv (null "
  + "at zero signal), stopSeconds, settled, launchCommit, timebaseSeconds, nodeMap (trace name to net, read from the "
  + "sheet) and volts (one array per trace name, on timebaseSeconds).",
  `Trace names: ${TRACE_NAMES.join(", ")}; the same in every band.`,
]

// The fixture and its traces file from the run in `dir`, with the published gains from `controlVoltage`.
export async function buildDetectorStages(dir: string, controlVoltage: Fixture, makeProvenance: ProvenanceFactory):
  Promise<{ readonly fixture: Fixture; readonly traces: DetectorStagesTraces }> {
  const set = loadStopRuns(dir, detectorStagesSchema(), "detector-stages")
  const pinned = pinFixture(controlVoltage, CONTROL_VOLTAGE_FIXTURE_PATH, "control-voltage", set.launchCommit)
  const traces = traceEntries(set.runs, set.launchCommit)
  const base = makeProvenance("transient, settled", dsStimulus(), DS_SETTLING, set.launchCommit)
  const provenance = { ...base, validationClass: DIAGNOSTIC_CLASS }
  const fixture: Fixture = {
    format: "cat22-reference-curve", curve: "detector-stages", quantity: DS_QUANTITY, provenance, tolerances: [],
    series: GAIN_STAGE_BANDS.map((band) => series(set.runs, band, controlVoltage)),
    notes: [DS_DIAGNOSTIC_NOTE, ...DS_COLUMN_NOTES, ...netsNotes(), pinnedControlVoltageNote(pinned)],
  }
  return { fixture, traces: { format: TRACES_FORMAT, curve: "detector-stages", provenance, notes: TRACES_NOTES, traces } }
}

export async function buildDetectorStagesFixture(dir: string, controlVoltage: Fixture, makeProvenance: ProvenanceFactory): Promise<Fixture> {
  return (await buildDetectorStages(dir, controlVoltage, makeProvenance)).fixture
}
