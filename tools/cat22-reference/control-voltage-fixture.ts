// The control-voltage diagnostic fixture, built from the finished control-voltage run (plan
// docs/superpowers/plans/2026-12-12-cat22-control-voltage.md, Task 5).
//
// One series per band ({ band, frequencyHz: 1000 }, variant stock), one row per run: the
// zero-signal run first, then -45, -40 and -30 dBV. The rise is the driven run's control mean
// minus the zero-signal run's for the same band. C3's published gains come from the C3 fixture
// passed in, which must equal C3.json's blob at the run's launch commit (decision 5: pinned).
import * as path from "node:path"
import { DIAGNOSTIC_CLASS, findSeries, validateFixture } from "../../circuits/cat22/reference/format.ts"
import type { Cell, Fixture, FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { CV_FREQUENCY_HZ } from "./control-voltage-measure.ts"
import type { BandStopMeasure, StopRecord } from "./control-voltage-measure.ts"
import {
  baselineNotes, c3Note, COLUMN_NOTES, CV_QUANTITY, CV_SETTLING, cvStimulus, DIAGNOSTIC_NOTE,
} from "./control-voltage-notes.ts"
import type { PinnedFixture } from "./control-voltage-notes.ts"
import { describeRun, loadControlVoltageRun } from "./control-voltage-run.ts"
import type { LoadedControlVoltageRun } from "./control-voltage-run.ts"
import { GAIN_STAGE_BANDS, gainStageBaseline } from "./gain-stage-deck.ts"
import type { GainStageBand } from "./gain-stage-deck.ts"
import type { ProvenanceFactory } from "./transient-curves.ts"

export const CV_COLUMNS: readonly string[] = [
  "run", "inputDbv",
  "controlMeanVolts", "controlMinVolts", "controlMaxVolts", "controlRiseVolts", "riseValid", "controlChangeVolts",
  "compressorInputRms", "compressorOutputRms", "compressorGainDb",
  "pin4GainDb", "c3RuleGainDb", "c3PublishedGainDb",
  "settled", "relativeChange", "stopSeconds", "c3StopSeconds",
]

const ROOT = path.resolve(import.meta.dir, "../..")
const C3_PATH = "circuits/cat22/reference/fixtures/C3.json"

function git(args: readonly string[]): string {
  const run = Bun.spawnSync(["git", ...args], { cwd: ROOT })
  if (run.exitCode !== 0) throw new Error(`git ${args.join(" ")} failed: ${run.stderr.toString().trim()}`)
  return run.stdout.toString()
}

// The blob of the fixture at `repoPath` (from the repository root) at the launch commit; throws,
// naming `name`, unless `fixture` is that blob's fixture.
export function pinFixture(fixture: Fixture, repoPath: string, name: string, launchCommit: string): PinnedFixture {
  const blob = git(["rev-parse", `${launchCommit}:${repoPath}`]).trim()
  const pinned = validateFixture(JSON.parse(git(["cat-file", "blob", blob])))
  if (!Bun.deepEquals(pinned, fixture, true)) {
    throw new Error(`the ${name} fixture differs from ${path.basename(repoPath)} at the launch commit ${launchCommit} (blob ${blob})`)
  }
  return { blob, launchCommit, measurementCommit: fixture.provenance.measurementCommit, writerCommit: fixture.provenance.writerCommit }
}

// C3.json's blob at the launch commit; throws unless `c3` is that fixture.
export function pinC3(c3: Fixture, launchCommit: string): PinnedFixture {
  return pinFixture(c3, C3_PATH, "C3", launchCommit)
}

// C3.json's stock 1000 Hz gainDb at `level` dBV.
export function publishedGainDb(c3: Fixture, level: number): number {
  const series = findSeries(c3, "stock", { frequencyHz: CV_FREQUENCY_HZ })
  const levelAt = series.columns.indexOf("inputDbv")
  const gainAt = series.columns.indexOf("gainDb")
  if (levelAt < 0 || gainAt < 0) throw new Error(`C3 ${series.label}: no inputDbv or gainDb column`)
  const rows = series.rows.filter((r) => r[levelAt] === level)
  const gain = rows[0]?.[gainAt]
  if (rows.length !== 1 || typeof gain !== "number") {
    throw new Error(`C3 ${series.label}: expected one numeric gainDb at ${level} dBV, found ${rows.length} row(s)`)
  }
  return gain
}

export function bandOf(record: StopRecord, band: GainStageBand, file: string): BandStopMeasure {
  const b = record.bands.find((m) => m.band === band)
  if (b === undefined) throw new Error(`${file}: stop ${record.stopSeconds} s has no band ${band}`)
  return b
}

export function numberOf(value: number | null, what: string): number {
  if (value === null) throw new Error(`${what} is null in a driven record`)
  return value
}

// One band's CV_COLUMNS row for a run; `published` gives c3PublishedGainDb at a driven level.
export function controlVoltageRow(loaded: LoadedControlVoltageRun, zero: LoadedControlVoltageRun, band: GainStageBand,
  published: (level: number) => number): readonly Cell[] {
  const { run, chosen, c3Stop, settled, file } = loaded
  const b = bandOf(chosen, band, file)
  const common: readonly Cell[] = [b.controlMean, b.controlMin, b.controlMax]
  const change = Math.abs(b.controlMean - b.controlMeanEarlier)
  if (run.kind === "zero-signal") {
    return ["zero-signal", null, ...common, null, null, change, null, null, null, null, null, null,
      settled, null, chosen.stopSeconds, null]
  }
  const what = `${describeRun(run)}, band ${band}`
  const input = numberOf(b.compressorInputRms, `${what} compressorInputRms`)
  const output = numberOf(b.compressorOutputRms, `${what} compressorOutputRms`)
  const rise = b.controlMean - bandOf(zero.chosen, band, zero.file).controlMean
  return [
    "driven", run.inputDbv, ...common, rise, settled && zero.settled, change,
    input, output, 20 * Math.log10(output / input),
    numberOf(chosen.pin4GainDb, `${what} pin4GainDb`),
    c3Stop === null ? null : numberOf(c3Stop.c3RuleGainDb, `${what} c3RuleGainDb`),
    published(run.inputDbv),
    settled, numberOf(chosen.c3RelativeChange, `${what} c3RelativeChange`), chosen.stopSeconds,
    c3Stop === null ? null : c3Stop.stopSeconds,
  ]
}

function series(runs: readonly LoadedControlVoltageRun[], band: GainStageBand, c3: Fixture): FixtureSeries {
  const [zero] = runs
  if (zero === undefined || zero.run.kind !== "zero-signal") throw new Error("control-voltage fixture: the first run is not the zero-signal run")
  return {
    variant: "stock", coordinates: { band, frequencyHz: CV_FREQUENCY_HZ }, label: `Band ${band}, ${CV_FREQUENCY_HZ} Hz`,
    internalCorrectnessOnly: false, columns: CV_COLUMNS,
    rows: runs.map((r) => controlVoltageRow(r, zero, band, (level) => publishedGainDb(c3, level))),
  }
}

// The control-voltage fixture from the run in `dir`, with C3's published gains from `c3`.
export async function buildControlVoltageFixture(dir: string, c3: Fixture, makeProvenance: ProvenanceFactory): Promise<Fixture> {
  const set = loadControlVoltageRun(dir)
  const pinned = pinC3(c3, set.launchCommit)
  const baselines = []
  for (const band of GAIN_STAGE_BANDS) baselines.push(await gainStageBaseline(band))
  const base = makeProvenance("transient, settled", cvStimulus(), CV_SETTLING, set.launchCommit)
  return {
    format: "cat22-reference-curve", curve: "control-voltage", quantity: CV_QUANTITY,
    provenance: { ...base, validationClass: DIAGNOSTIC_CLASS },
    tolerances: [],
    series: GAIN_STAGE_BANDS.map((band) => series(set.runs, band, c3)),
    notes: [DIAGNOSTIC_NOTE, ...COLUMN_NOTES, ...baselineNotes(baselines), c3Note(pinned)],
  }
}
