import { afterAll, describe, expect, test } from "bun:test"
import { readFileSync, writeFileSync } from "node:fs"
import * as path from "node:path"
import { DIAGNOSTIC_CLASS, findSeries, validateFixture } from "../../circuits/cat22/reference/format.ts"
import type { Analysis, Cell, Fixture, FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { buildProvenance } from "../../circuits/cat22/reference/provenance.ts"
import { buildControlVoltageFixture } from "../../tools/cat22-reference/control-voltage-fixture.ts"
import { CONTROL_VOLTAGE_STOPS, controlVoltageLogPath, planControlVoltageRuns } from "../../tools/cat22-reference/control-voltage-jobs.ts"
import type { BandStopMeasure, ControlVoltageRun, StopRecord } from "../../tools/cat22-reference/control-voltage-measure.ts"
import { GAIN_STAGE_BANDS } from "../../tools/cat22-reference/gain-stage-deck.ts"
import { c3StopSettings } from "../../tools/cat22-reference/historical-deck.ts"
import { measurementManifest } from "../../tools/cat22-reference/job-log.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

// The launch commit of the real run: C3.json's blob there is the pinned artifact.
const LAUNCH = "d16cd3d2d64d2488fa3bcd2860ccd51ac9e3a014"
const MANIFEST = measurementManifest()
const C3: Fixture = validateFixture(JSON.parse(readFileSync(
  path.resolve(import.meta.dir, "../../circuits/cat22/reference/fixtures/C3.json"), "utf8")))

function provenance(analysis: Analysis, stimulus: string, settling: string | null, commit: string) {
  return buildProvenance({ analysis, stimulus, settling, measurementCommit: commit, writerCommit: "writer", runtime: MANIFEST.runtime })
}

// Control means per band: band b sits at `base + b / 10` V; `drift` is the change from the earlier window.
function bands(base: number, drift: number, driven: boolean): BandStopMeasure[] {
  return GAIN_STAGE_BANDS.map((band) => ({
    band, controlMean: base + band / 10, controlMeanEarlier: base + band / 10 - drift,
    controlMin: base + band / 10 - 0.01, controlMax: base + band / 10 + 0.01,
    compressorInputRms: driven ? 0.01 * band : null, compressorOutputRms: driven ? 0.005 * band : null,
  }))
}

interface StopSpec { readonly stop: number; readonly controlSettled: boolean; readonly c3Settled: boolean }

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

// Stops 0.5 s upward, every one but the last unsettled; the last as given.
function walk(count: number, last: Omit<StopSpec, "stop">): StopSpec[] {
  return CONTROL_VOLTAGE_STOPS.slice(0, count).map((stop, i) => i === count - 1
    ? { stop, ...last } : { stop, controlSettled: false, c3Settled: false })
}

const SETTLED = { controlSettled: true, c3Settled: true }

interface LogSpec {
  readonly header?: ControlVoltageRun
  readonly commit?: string
  readonly stops: readonly StopSpec[]
  readonly base: number
}

function defaults(run: ControlVoltageRun): LogSpec {
  return run.kind === "zero-signal" ? { stops: walk(1, SETTLED), base: 3 } : { stops: walk(1, SETTLED), base: 3.5 }
}

function writeRun(override: (run: ControlVoltageRun) => Partial<LogSpec> = () => ({})): string {
  const dir = freshTempScratch("cat22-control-voltage-fixture-")
  for (const run of planControlVoltageRuns()) {
    const spec = { ...defaults(run), ...override(run) }
    const file = path.join(dir, path.basename(controlVoltageLogPath(run)))
    const header = { launchCommit: spec.commit ?? LAUNCH, manifest: MANIFEST, job: spec.header ?? run }
    const lines = [header, ...spec.stops.map((s) => stopRecord(run, s, spec.base))].map((l) => JSON.stringify(l))
    writeFileSync(file, `${lines.join("\n")}\n`)
    writeFileSync(`${file}.done`, "done\n")
  }
  return dir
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

describe("buildControlVoltageFixture refuses a log that is not what its name says", () => {
  test("builder refuses logs from two launch commits", async () => {
    const dir = writeRun((run) => isLevel(run, -40) ? { commit: "0123456789abcdef0123456789abcdef01234567" } : {})
    await expect(buildControlVoltageFixture(dir, C3, provenance)).rejects.toThrow(/two launch commits/)
  })

  test("builder refuses a driven log copied under another run's name", async () => {
    const dir = writeRun((run) => isLevel(run, -30) ? { header: { kind: "driven", inputDbv: -40 } } : {})
    await expect(buildControlVoltageFixture(dir, C3, provenance)).rejects.toThrow(/minus30dbv\.jsonl: the log is for/)
  })

  test("builder refuses a completed log missing an earlier stop", async () => {
    const dir = writeRun((run) => isLevel(run, -45) ? { stops: [{ stop: 1, ...SETTLED }] } : {})
    await expect(buildControlVoltageFixture(dir, C3, provenance)).rejects.toThrow(/minus45dbv\.jsonl: stop 1 s recorded where the walk plans 0\.5 s/)
  })

  test("builder refuses a log that ends unsettled before the 4 s stop", async () => {
    const dir = writeRun((run) => isLevel(run, -45) ? { stops: walk(2, { controlSettled: false, c3Settled: true }) } : {})
    await expect(buildControlVoltageFixture(dir, C3, provenance)).rejects.toThrow(/minus45dbv\.jsonl: the walk ends unsettled at 1 s/)
  })

  test("builder refuses a C3 fixture other than the blob at the launch commit", async () => {
    const dir = writeRun()
    const altered: Fixture = { ...C3, notes: [...C3.notes, "altered"] }
    await expect(buildControlVoltageFixture(dir, altered, provenance)).rejects.toThrow(/C3 fixture differs from C3\.json at the launch commit/)
  })
})

describe("buildControlVoltageFixture content", () => {
  test("rise is the driven mean minus the zero-signal mean of the same band", async () => {
    const fixture = await buildControlVoltageFixture(writeRun(), C3, provenance)
    for (const band of GAIN_STAGE_BANDS) {
      const series = findSeries(fixture, "stock", { band, frequencyHz: 1000 })
      const means = column(series, "controlMeanVolts")
      for (const row of [1, 2, 3]) {
        expect(cell(series, row, "controlRiseVolts")).toBeCloseTo(0.5, 12)
        expect(cell(series, row, "controlRiseVolts")).toBe(Number(means[row]) - Number(means[0]))
        expect(cell(series, row, "riseValid")).toBe(true)
      }
      expect(means[0]).toBe(3 + band / 10)
    }
  })

  test("rise is recorded with riseValid false when the zero-signal run did not settle", async () => {
    const dir = writeRun((run) => run.kind === "zero-signal" ? { stops: walk(4, { controlSettled: false, c3Settled: false }) } : {})
    const fixture = await buildControlVoltageFixture(dir, C3, provenance)
    const series = findSeries(fixture, "stock", { band: 2, frequencyHz: 1000 })
    expect(cell(series, 0, "settled")).toBe(false)
    expect(cell(series, 0, "stopSeconds")).toBe(4)
    for (const row of [1, 2, 3]) {
      expect(cell(series, row, "controlRiseVolts")).toBeCloseTo(0.5, 12)
      expect(cell(series, row, "riseValid")).toBe(false)
    }
  })

  test("a driven run whose C3 rule never held keeps its data, with null C3 stop", async () => {
    const dir = writeRun((run) => isLevel(run, -40) ? { stops: walk(4, { controlSettled: true, c3Settled: false }) } : {})
    const fixture = await buildControlVoltageFixture(dir, C3, provenance)
    const series = findSeries(fixture, "stock", { band: 3, frequencyHz: 1000 })
    const row = 2
    expect(cell(series, row, "inputDbv")).toBe(-40)
    expect(cell(series, row, "settled")).toBe(false)
    expect(cell(series, row, "stopSeconds")).toBe(4)
    expect(cell(series, row, "c3StopSeconds")).toBeNull()
    expect(cell(series, row, "c3RuleGainDb")).toBeNull()
    expect(cell(series, row, "c3PublishedGainDb")).toBeCloseTo(11.213360, 6)
    expect(cell(series, row, "pin4GainDb")).toBeCloseTo(17.9, 12)
    expect(cell(series, row, "relativeChange")).toBe(0.1)
    expect(cell(series, row, "compressorGainDb")).toBeCloseTo(20 * Math.log10(0.5), 12)
    expect(cell(series, row, "controlRiseVolts")).toBeCloseTo(0.5, 12)
    expect(cell(series, row, "riseValid")).toBe(false)
  })

  test("C3's stop is recorded beside a later chosen stop", async () => {
    const stops: StopSpec[] = [{ stop: 0.5, controlSettled: false, c3Settled: true }, { stop: 1, ...SETTLED }]
    const fixture = await buildControlVoltageFixture(writeRun((run) => isLevel(run, -45) ? { stops } : {}), C3, provenance)
    const series = findSeries(fixture, "stock", { band: 1, frequencyHz: 1000 })
    expect(cell(series, 1, "stopSeconds")).toBe(1)
    expect(cell(series, 1, "c3StopSeconds")).toBe(0.5)
    expect(cell(series, 1, "c3RuleGainDb")).toBe(14.5)
    expect(cell(series, 1, "pin4GainDb")).toBeCloseTo(14.9, 12)
    expect(cell(series, 1, "c3PublishedGainDb")).toBeCloseTo(14.199193, 6)
  })

  test("every band has the four runs once", async () => {
    const fixture = await buildControlVoltageFixture(writeRun(), C3, provenance)
    expect(fixture.curve).toBe("control-voltage")
    expect(fixture.provenance.validationClass).toBe(DIAGNOSTIC_CLASS)
    expect(fixture.provenance.measurementCommit).toBe(LAUNCH)
    expect(fixture.tolerances).toEqual([])
    expect(fixture.series.map((s) => [s.variant, s.coordinates.band, s.coordinates.frequencyHz, s.label]))
      .toEqual(GAIN_STAGE_BANDS.map((b) => ["stock", b, 1000, `Band ${b}, 1000 Hz`]))
    for (const series of fixture.series) {
      expect(column(series, "run")).toEqual(["zero-signal", "driven", "driven", "driven"])
      expect(column(series, "inputDbv")).toEqual([null, -45, -40, -30])
    }
    expect(validateFixture(JSON.parse(JSON.stringify(fixture)))).toEqual(fixture)
  })

  test("zero-signal row carries nulls where not applicable", async () => {
    const fixture = await buildControlVoltageFixture(writeRun(), C3, provenance)
    const nulls = [
      "inputDbv", "controlRiseVolts", "riseValid", "compressorInputRms", "compressorOutputRms", "compressorGainDb",
      "pin4GainDb", "c3RuleGainDb", "c3PublishedGainDb", "relativeChange", "c3StopSeconds",
    ]
    for (const series of fixture.series) {
      for (const name of nulls) expect(cell(series, 0, name)).toBeNull()
      for (const name of ["controlMeanVolts", "controlMinVolts", "controlMaxVolts", "controlChangeVolts", "stopSeconds"]) {
        expect(typeof cell(series, 0, name)).toBe("number")
      }
      expect(cell(series, 0, "settled")).toBe(true)
    }
  })

  test("notes pin C3's blob at the launch commit and give each band's operating point", async () => {
    const fixture = await buildControlVoltageFixture(writeRun(), C3, provenance)
    const gitArgs = ["git", "rev-parse", `${LAUNCH}:circuits/cat22/reference/fixtures/C3.json`]
    const git = Bun.spawnSync(gitArgs, { cwd: path.resolve(import.meta.dir, "../.."), stdout: "pipe", stderr: "pipe" })
    if (git.exitCode !== 0) throw new Error(`${gitArgs.join(" ")} exited ${git.exitCode}: ${git.stderr.toString().trim()}`)
    const blob = git.stdout.toString().trim()
    expect(blob).toMatch(/^[0-9a-f]{40}$/)
    const notes = fixture.notes.join("\n")
    expect(notes).toContain(blob)
    expect(notes).toContain(C3.provenance.measurementCommit)
    expect(notes).toContain(C3.provenance.writerCommit)
    for (const band of GAIN_STAGE_BANDS) expect(notes).toContain(`band ${band} (the unforced card's .op): control line`)
    expect(notes).toContain("diagnostic")
  })
})

describe("historical deck settings", () => {
  test("C3's settings follow measureStop's formula", () => {
    const period = 1 / 1000
    const step = period / 64
    expect(c3StopSettings(0.5)).toEqual({ stepSeconds: step, stopSeconds: 500 * period, maxStepSeconds: step,
      saveFromSeconds: (500 - 40) * period - 2 * step })
    expect(c3StopSettings(1).saveFromSeconds).toBe((1000 - 40) * period - 2 * step)
  })
})
