import { afterAll, describe, expect, test } from "bun:test"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import * as path from "node:path"
import { DIAGNOSTIC_CLASS, findSeries, validateFixture } from "../../circuits/cat22/reference/format.ts"
import type { Analysis, Cell, Fixture, FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { buildProvenance } from "../../circuits/cat22/reference/provenance.ts"
import { buildControlVoltageFixture, CV_COLUMNS } from "../../tools/cat22-reference/control-voltage-fixture.ts"
import { CONTROL_VOLTAGE_STOPS, controlVoltageLogPath, planControlVoltageRuns } from "../../tools/cat22-reference/control-voltage-jobs.ts"
import type { BandStopMeasure, ControlVoltageRun, StopRecord } from "../../tools/cat22-reference/control-voltage-measure.ts"
import { buildDetectorStages, buildDetectorStagesFixture } from "../../tools/cat22-reference/detector-stages-fixture.ts"
import type { BandStageMeasure, DetectorStopRecord, StageTrace } from "../../tools/cat22-reference/detector-stages-measure.ts"
import { TRACE_NAMES, validateDetectorStagesTraces, writeDetectorStagesFiles } from "../../tools/cat22-reference/detector-stages-traces.ts"
import { GAIN_STAGE_BANDS } from "../../tools/cat22-reference/gain-stage-deck.ts"
import type { GainStageBand } from "../../tools/cat22-reference/gain-stage-deck.ts"
import { measurementManifest } from "../../tools/cat22-reference/job-log.ts"
import { stageTraceTimebase } from "../../tools/cat22-reference/stage-trace.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

// The detector-stages run's launch commit: control-voltage.json's blob there is the pinned artifact.
const LAUNCH = "00ac417dd82513263828cc92c5b0cfe1d54ef9ea"
const MANIFEST = measurementManifest()
const FIXTURES = path.resolve(import.meta.dir, "../../circuits/cat22/reference/fixtures")
const CV: Fixture = validateFixture(JSON.parse(readFileSync(path.join(FIXTURES, "control-voltage.json"), "utf8")))
const C3: Fixture = validateFixture(JSON.parse(readFileSync(path.join(FIXTURES, "C3.json"), "utf8")))

function provenance(analysis: Analysis, stimulus: string, settling: string | null, commit: string) {
  return buildProvenance({ analysis, stimulus, settling, measurementCommit: commit, writerCommit: "writer", runtime: MANIFEST.runtime })
}

// --- Synthetic logs ---

function bands(base: number, drift: number, driven: boolean): BandStopMeasure[] {
  return GAIN_STAGE_BANDS.map((band) => ({
    band, controlMean: base + band / 10, controlMeanEarlier: base + band / 10 - drift,
    controlMin: base + band / 10 - 0.01, controlMax: base + band / 10 + 0.01,
    compressorInputRms: driven ? 0.01 * band : null, compressorOutputRms: driven ? 0.005 * band : null,
  }))
}

interface StopSpec { readonly stop: number; readonly controlSettled: boolean; readonly c3Settled: boolean }

// Stage means per band: `base + band` plus a per-stage offset; a driven run sits `lift` above.
function stage(band: GainStageBand, base: number, driven: boolean, stop: number): BandStageMeasure {
  const at = base + band
  return {
    band, mixRms: driven ? 0.02 * band : null, ampCollectorMean: at + 0.1, ampLoadCurrentAmps: 1e-4 * band,
    ampCollectorCurrentAmps: 2e-4 * band, collectorBalanceResidualAmps: 1e-9 * band,
    splitterCollectorRms: driven ? 0.2 * band : null, splitterEmitterRms: driven ? 0.18 * band : null,
    splitterCollectorMean: at + 0.2, splitterEmitterMean: at + 0.3,
    ampGainCollectorDb: driven ? 20 : null, ampGainEmitterDb: driven ? 19.1 : null,
    rectifierMean: at + 0.4, rectifierMin: at + 0.35, rectifierMax: at + 0.45,
    preIntegratorMean: at + 0.5, preIntegratorMin: at + 0.45, preIntegratorMax: at + 0.55,
    followerMean: at + 0.6, followerMin: at + 0.55, followerMax: at + 0.65,
    stageChange: {
      ampCollector: 1e-4 * band + stop, splitterCollector: 2e-4 * band, splitterEmitter: 3e-4 * band,
      rectifier: 4e-4 * band, preIntegrator: (driven ? 5e-4 : -5e-4) * band, follower: 6e-4 * band,
    },
  }
}

// Each trace's volts carry the stop, so a test can tell which stop's trace was kept.
function trace(band: GainStageBand, stop: number, names: readonly string[]): StageTrace {
  const timebaseSeconds = stageTraceTimebase(stop)
  const nodeMap: Record<string, string> = {}
  const volts: Record<string, readonly number[]> = {}
  for (const name of names) {
    nodeMap[name] = `${name}_net_${band}`
    volts[name] = timebaseSeconds.map(() => stop + band)
  }
  return { band, timebaseSeconds, nodeMap, volts }
}

function stopRecord(run: ControlVoltageRun, s: StopSpec, base: number): StopRecord {
  const drift = s.controlSettled ? 0 : 0.01
  if (run.kind === "zero-signal") {
    return { stopSeconds: s.stop, bands: bands(base, drift, false), pin10Rms: null, pin4Rms: null, pin4GainDb: null, c3RelativeChange: null, c3RuleGainDb: null }
  }
  return {
    stopSeconds: s.stop, bands: bands(base, drift, true), pin10Rms: 0.01, pin4Rms: 0.05, pin4GainDb: 13.9 + s.stop,
    c3RelativeChange: s.c3Settled ? 1e-6 : 0.1, c3RuleGainDb: 14 + s.stop,
  }
}

function detectorRecord(run: ControlVoltageRun, s: StopSpec, spec: LogSpec): DetectorStopRecord {
  const driven = run.kind === "driven"
  return {
    ...stopRecord(run, s, spec.base),
    stages: GAIN_STAGE_BANDS.map((b) => stage(b, spec.stageBase, driven, s.stop)),
    traces: GAIN_STAGE_BANDS.map((b) => trace(b, s.stop, spec.traceNames(b))),
  }
}

function walk(count: number, last: Omit<StopSpec, "stop">): StopSpec[] {
  return CONTROL_VOLTAGE_STOPS.slice(0, count).map((stop, i) => i === count - 1
    ? { stop, ...last } : { stop, controlSettled: false, c3Settled: false })
}

const SETTLED = { controlSettled: true, c3Settled: true }

interface LogSpec {
  readonly header: ControlVoltageRun | null
  readonly commit: string
  readonly stops: readonly StopSpec[]
  readonly base: number
  readonly stageBase: number
  readonly traceNames: (band: GainStageBand) => readonly string[]
}

function defaults(run: ControlVoltageRun): LogSpec {
  const zero = run.kind === "zero-signal"
  return {
    header: null, commit: LAUNCH, stops: walk(1, SETTLED), base: zero ? 3 : 3.5, stageBase: zero ? 1 : 1.25,
    traceNames: () => TRACE_NAMES,
  }
}

type Override = (run: ControlVoltageRun) => Partial<LogSpec>

function writeLogs(dir: string, override: Override, records: (run: ControlVoltageRun, spec: LogSpec) => readonly object[]): string {
  mkdirSync(dir, { recursive: true })
  for (const run of planControlVoltageRuns()) {
    const spec = { ...defaults(run), ...override(run) }
    const file = path.join(dir, path.basename(controlVoltageLogPath(run)))
    const header = { launchCommit: spec.commit, manifest: MANIFEST, job: spec.header ?? run }
    const lines = [header, ...records(run, spec)].map((l) => JSON.stringify(l))
    writeFileSync(file, `${lines.join("\n")}\n`)
    writeFileSync(`${file}.done`, "done\n")
  }
  return dir
}

function writeRun(override: Override = () => ({})): string {
  return writeLogs(freshTempScratch("cat22-detector-stages-fixture-"), override,
    (run, spec) => spec.stops.map((s) => detectorRecord(run, s, spec)))
}

// The same runs as control-voltage logs: the control-voltage records alone.
function writeControlVoltageRun(override: Override = () => ({})): string {
  return writeLogs(freshTempScratch("cat22-detector-stages-cv-"), override,
    (run, spec) => spec.stops.map((s) => stopRecord(run, s, spec.base)))
}

const isLevel = (run: ControlVoltageRun, level: number): boolean => run.kind === "driven" && run.inputDbv === level

function column(series: FixtureSeries, name: string): readonly Cell[] {
  const i = series.columns.indexOf(name)
  if (i < 0) throw new Error(`${series.label}: no column ${name}`)
  return series.rows.map((r) => r[i] ?? null)
}

function cell(series: FixtureSeries, row: number, name: string): Cell {
  const value = column(series, name)[row]
  if (value === undefined) throw new Error(`${series.label}: no row ${row}`)
  return value
}

function num(value: Cell): number {
  if (typeof value !== "number") throw new Error(`expected a number, got ${JSON.stringify(value)}`)
  return value
}

describe("buildDetectorStagesFixture refuses a log that is not what its name says", () => {
  test("builder refuses logs from two launch commits", async () => {
    const dir = writeRun((run) => isLevel(run, -40) ? { commit: "0123456789abcdef0123456789abcdef01234567" } : {})
    await expect(buildDetectorStagesFixture(dir, CV, provenance)).rejects.toThrow(/detector-stages run .* has two launch commits/)
  })

  test("builder refuses a log copied under another run's name", async () => {
    const dir = writeRun((run) => isLevel(run, -30) ? { header: { kind: "driven", inputDbv: -40 } } : {})
    await expect(buildDetectorStagesFixture(dir, CV, provenance)).rejects.toThrow(/minus30dbv\.jsonl: the log is for/)
  })

  test("builder refuses a completed log missing an earlier stop", async () => {
    const dir = writeRun((run) => isLevel(run, -45) ? { stops: [{ stop: 1, ...SETTLED }] } : {})
    await expect(buildDetectorStagesFixture(dir, CV, provenance)).rejects.toThrow(/minus45dbv\.jsonl: stop 1 s recorded where the walk plans 0\.5 s/)
  })

  test("builder refuses a control-voltage log", async () => {
    await expect(buildDetectorStagesFixture(writeControlVoltageRun(), CV, provenance)).rejects.toThrow(/zero-signal\.jsonl line 2: not a stop record/)
  })

  test("builder refuses a control-voltage fixture other than the blob at the launch commit", async () => {
    const altered: Fixture = { ...CV, notes: [...CV.notes, "altered"] }
    await expect(buildDetectorStagesFixture(writeRun(), altered, provenance))
      .rejects.toThrow(/control-voltage fixture differs from control-voltage\.json at the launch commit/)
  })

  test("builder refuses a band whose trace lacks a node name, naming the band and the name", async () => {
    const names = (band: GainStageBand) => band === 3 ? TRACE_NAMES.filter((n) => n !== "rectifier") : TRACE_NAMES
    const dir = writeRun((run) => isLevel(run, -40) ? { traceNames: names } : {})
    await expect(buildDetectorStages(dir, CV, provenance)).rejects.toThrow(/band 3.*missing rectifier/)
  })

  test("builder refuses a band whose trace carries an extra node name, naming the band and the name", async () => {
    const names = (band: GainStageBand) => band === 2 ? [...TRACE_NAMES, "pin4"] : TRACE_NAMES
    const dir = writeRun((run) => run.kind === "zero-signal" ? { traceNames: names } : {})
    await expect(buildDetectorStages(dir, CV, provenance)).rejects.toThrow(/band 2.*extra pin4/)
  })
})

describe("the traces file", () => {
  test("traces file carries each band and run once, with its stop and launch commit", async () => {
    const stops = [{ stop: 0.5, controlSettled: false, c3Settled: false }, { stop: 1, ...SETTLED }]
    const { fixture, traces } = await buildDetectorStages(writeRun((run) => isLevel(run, -45) ? { stops } : {}), CV, provenance)
    const round = validateDetectorStagesTraces(JSON.parse(JSON.stringify(traces)))
    expect(round).toEqual(traces)
    expect(traces.provenance).toEqual(fixture.provenance)
    expect(traces.traces.map((t) => [t.band, t.run, t.inputDbv])).toEqual(GAIN_STAGE_BANDS.flatMap((b) =>
      [[b, "zero-signal", null], [b, "driven", -45], [b, "driven", -40], [b, "driven", -30]]))
    for (const t of traces.traces) {
      expect(t.launchCommit).toBe(LAUNCH)
      const stop = t.inputDbv === -45 ? 1 : 0.5
      expect(t.stopSeconds).toBe(stop)
      expect(t.timebaseSeconds).toEqual(stageTraceTimebase(stop))
      expect(Object.keys(t.nodeMap).sort()).toEqual([...TRACE_NAMES].sort())
      expect(t.volts.rectifier?.[0]).toBe(stop + t.band)
    }
  })

  test("the traces validator refuses a missing node name, naming the band", async () => {
    const { traces } = await buildDetectorStages(writeRun(), CV, provenance)
    const raw = JSON.parse(JSON.stringify(traces))
    delete raw.traces[5].nodeMap.follower
    delete raw.traces[5].volts.follower
    expect(() => validateDetectorStagesTraces(raw)).toThrow(/band 2.*missing follower/)
  })

  test("the traces validator refuses a band and run given twice", async () => {
    const { traces } = await buildDetectorStages(writeRun(), CV, provenance)
    const raw = JSON.parse(JSON.stringify(traces))
    raw.traces[1] = raw.traces[0]
    expect(() => validateDetectorStagesTraces(raw)).toThrow(/band 1, the zero-signal run, appears twice/)
  })

  test("the traces validator refuses a timebase not uniformly spaced at one period / 64", async () => {
    const { traces } = await buildDetectorStages(writeRun(), CV, provenance)
    const raw = JSON.parse(JSON.stringify(traces))
    raw.traces[2].timebaseSeconds[100] += 1e-9
    expect(() => validateDetectorStagesTraces(raw)).toThrow(/traces\[2\]\.timebaseSeconds: spacing .* at sample 100 is not one period \/ 64/)
  })

  test("the traces validator refuses a timebase whose last sample is not the stop", async () => {
    const { traces } = await buildDetectorStages(writeRun(), CV, provenance)
    const raw = JSON.parse(JSON.stringify(traces))
    raw.traces[3].timebaseSeconds = stageTraceTimebase(1)
    expect(() => validateDetectorStagesTraces(raw)).toThrow(/traces\[3\]\.timebaseSeconds: last sample 1 s is not the stop 0\.5 s/)
  })

  test("the writer validates the traces before writing the fixture: a refusal writes neither file", async () => {
    const { fixture, traces } = await buildDetectorStages(writeRun(), CV, provenance)
    const out = freshTempScratch("cat22-detector-stages-write-")
    const fixtureFile = path.join(out, "detector-stages.json")
    const tracesFile = path.join(out, "detector-stages-traces.json")
    const broken = { ...traces, traces: traces.traces.slice(1) }
    expect(() => writeDetectorStagesFiles(fixtureFile, tracesFile, fixture, broken)).toThrow(/missing band 1, the zero-signal run/)
    expect(existsSync(fixtureFile)).toBe(false)
    expect(existsSync(tracesFile)).toBe(false)
    writeDetectorStagesFiles(fixtureFile, tracesFile, fixture, traces)
    expect(validateFixture(JSON.parse(readFileSync(fixtureFile, "utf8")))).toEqual(fixture)
    expect(validateDetectorStagesTraces(JSON.parse(readFileSync(tracesFile, "utf8")))).toEqual(traces)
  })
})

describe("buildDetectorStagesFixture content", () => {
  test("stage rises are the driven mean minus the zero-signal mean of the same band", async () => {
    const fixture = await buildDetectorStagesFixture(writeRun(), CV, provenance)
    for (const band of GAIN_STAGE_BANDS) {
      const series = findSeries(fixture, "stock", { band, frequencyHz: 1000 })
      for (const s of ["ampCollector", "rectifier", "preIntegrator", "follower"]) {
        const means = column(series, `${s}MeanVolts`)
        for (const row of [1, 2, 3]) {
          expect(cell(series, row, `${s}RiseVolts`)).toBe(num(means[row] ?? null) - num(means[0] ?? null))
          expect(cell(series, row, `${s}RiseVolts`)).toBeCloseTo(0.25, 12)
        }
      }
      expect(cell(series, 2, "followerZeroSignalChangeVolts")).toBe(6e-4 * band)
      expect(cell(series, 2, "preIntegratorChangeVolts")).toBe(5e-4 * band)
      expect(cell(series, 2, "preIntegratorZeroSignalChangeVolts")).toBe(-5e-4 * band)
      expect(cell(series, 1, "ampGainEmitterDb")).toBe(19.1)
      expect(cell(series, 1, "collectorBalanceResidualAmps")).toBe(1e-9 * band)
    }
  })

  test("every band has the four runs once", async () => {
    const fixture = await buildDetectorStagesFixture(writeRun(), CV, provenance)
    expect(fixture.curve).toBe("detector-stages")
    expect(fixture.provenance.validationClass).toBe(DIAGNOSTIC_CLASS)
    expect(fixture.provenance.measurementCommit).toBe(LAUNCH)
    expect(fixture.tolerances).toEqual([])
    expect(fixture.series.map((s) => [s.variant, s.coordinates.band, s.coordinates.frequencyHz, s.label]))
      .toEqual(GAIN_STAGE_BANDS.map((b) => ["stock", b, 1000, `Band ${b}, 1000 Hz`]))
    for (const series of fixture.series) {
      expect(series.columns.slice(0, CV_COLUMNS.length)).toEqual([...CV_COLUMNS])
      expect(column(series, "run")).toEqual(["zero-signal", "driven", "driven", "driven"])
      expect(column(series, "inputDbv")).toEqual([null, -45, -40, -30])
    }
    expect(validateFixture(JSON.parse(JSON.stringify(fixture)))).toEqual(fixture)
  })

  test("control-voltage columns are the control-voltage builder's, cell for cell", async () => {
    const stops = walk(3, SETTLED)
    const override: Override = (run) => isLevel(run, -40) ? { stops } : {}
    const detector = await buildDetectorStagesFixture(writeRun(override), CV, provenance)
    const control = await buildControlVoltageFixture(writeControlVoltageRun(override), C3, provenance)
    for (const band of GAIN_STAGE_BANDS) {
      const d = findSeries(detector, "stock", { band, frequencyHz: 1000 })
      const c = findSeries(control, "stock", { band, frequencyHz: 1000 })
      for (const name of CV_COLUMNS) expect(column(d, name)).toEqual(column(c, name))
    }
  })

  test("zero-signal row carries nulls where not applicable", async () => {
    const fixture = await buildDetectorStagesFixture(writeRun(), CV, provenance)
    const nulls = [
      "inputDbv", "controlRiseVolts", "riseValid", "compressorInputRms", "compressorOutputRms", "compressorGainDb",
      "pin4GainDb", "c3RuleGainDb", "c3PublishedGainDb", "relativeChange", "c3StopSeconds",
      "mixRms", "splitterCollectorRms", "splitterEmitterRms", "ampGainCollectorDb", "ampGainEmitterDb",
      "ampCollectorRiseVolts", "rectifierRiseVolts", "preIntegratorRiseVolts", "followerRiseVolts",
    ]
    for (const series of fixture.series) {
      const numbers = series.columns.filter((c) => !nulls.includes(c) && !["run", "settled"].includes(c))
      for (const name of nulls) expect(cell(series, 0, name)).toBeNull()
      for (const name of numbers) expect(typeof cell(series, 0, name)).toBe("number")
      for (const row of [1, 2, 3]) {
        for (const name of series.columns) expect(cell(series, row, name)).not.toBeNull()
      }
    }
  })

  test("a zero-signal stage carrying an AC RMS is refused", async () => {
    const dir = writeRun()
    const file = path.join(dir, path.basename(controlVoltageLogPath({ kind: "zero-signal" })))
    const [header, first] = readFileSync(file, "utf8").trim().split("\n")
    const record = JSON.parse(first ?? "")
    record.stages[1].mixRms = 0.1
    writeFileSync(file, `${header}\n${JSON.stringify(record)}\n`)
    await expect(buildDetectorStagesFixture(dir, CV, provenance)).rejects.toThrow(/zero-signal.*band 2.*mixRms/)
  })

  test("notes pin the control-voltage fixture and give each band's nets", async () => {
    const fixture = await buildDetectorStagesFixture(writeRun(), CV, provenance)
    const gitArgs = ["git", "rev-parse", `${LAUNCH}:circuits/cat22/reference/fixtures/control-voltage.json`]
    const git = Bun.spawnSync(gitArgs, { cwd: path.resolve(import.meta.dir, "../.."), stdout: "pipe", stderr: "pipe" })
    if (git.exitCode !== 0) throw new Error(`${gitArgs.join(" ")} exited ${git.exitCode}: ${git.stderr.toString().trim()}`)
    const blob = git.stdout.toString().trim()
    const notes = fixture.notes.join("\n")
    expect(notes).toContain(blob)
    expect(notes).toContain(CV.provenance.measurementCommit)
    expect(notes).toContain(CV.provenance.writerCommit)
    for (const band of GAIN_STAGE_BANDS) {
      expect(notes).toContain(`Nets, band ${band}`)
      expect(notes).toContain(`R${band}30`)
    }
    expect(notes).toContain("riseValid screens the control line only")
    expect(notes).toContain("unscreened")
    expect(notes).toContain("No node is forced")
    expect(notes).toContain("Diagnostic data")
  })
})
