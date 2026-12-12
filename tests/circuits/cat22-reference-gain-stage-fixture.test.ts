import { describe, expect, test } from "bun:test"
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import * as path from "node:path"
import { validateFixture } from "../../circuits/cat22/reference/format.ts"
import type { Analysis, Cell, Fixture, FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { buildProvenance } from "../../circuits/cat22/reference/provenance.ts"
import { GAIN_STAGE_BANDS } from "../../tools/cat22-reference/gain-stage-deck.ts"
import { buildGainStageFixture, buildGainStageRangeFixture } from "../../tools/cat22-reference/gain-stage-fixture.ts"
import {
  GAIN_STAGE_FREQUENCIES_HZ, GAIN_STAGE_LEVELS_DBV, gainStageLogPath, planGainStageJobs,
} from "../../tools/cat22-reference/gain-stage-jobs.ts"
import type { GainStageJob } from "../../tools/cat22-reference/gain-stage-jobs.ts"
import { limiterKneeVolts, parseBandRange, rangeFilePath } from "../../tools/cat22-reference/gain-stage-range.ts"
import { measurementManifest } from "../../tools/cat22-reference/job-log.ts"

const MANIFEST = measurementManifest()
const FIXTURES = path.resolve(import.meta.dir, "../../circuits/cat22/reference/fixtures")

function provenance(analysis: Analysis, stimulus: string, settling: string | null, commit: string) {
  return buildProvenance({ analysis, stimulus, settling, measurementCommit: commit, writerCommit: "writer", runtime: MANIFEST.runtime })
}

function rangeText(band: number, commit: string): string {
  return JSON.stringify({
    band, launchCommit: commit, manifest: MANIFEST, limiterKneeVolts: limiterKneeVolts(), stop: "target-attenuation",
    baseline: { band, controlVolts: 3, stimulusDcVolts: 9, vgs: [-3.4, -3.4] },
    points: [{ controlVolts: 3, smallSignalGainDb: 18, attenuationDb: 0, vgs: [-3.4, -3.4] }],
    maxAttenuationDb: 30,
  })
}

// A synthetic finished run: one range point per band, one limiter-active level per job.
function writeRun(commitOf: (job: GainStageJob) => string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "cat22-gain-stage-"))
  const ranges = GAIN_STAGE_BANDS.map((band) => {
    const file = rangeFilePath(dir, band)
    writeFileSync(file, rangeText(band, "launch"))
    return parseBandRange(file, rangeText(band, "launch"), band)
  })
  for (const job of planGainStageJobs(ranges)) {
    const file = path.join(dir, path.basename(gainStageLogPath(job)))
    const point = {
      inputRms: 0.001, outputRms: 0.008, gainDb: 18, settled: true, relativeChange: 1e-5, stopSeconds: 0.5,
      limiterPeakVolts: 0.3, limiterSwingVolts: 0.3, limiterActive: true, limiterAbsoluteActive: true, achievedControlVolts: 3,
    }
    const header = { launchCommit: commitOf(job), manifest: MANIFEST, job }
    writeFileSync(file, `${JSON.stringify(header)}\n${JSON.stringify({ level: -60, point })}\n`)
    writeFileSync(`${file}.done`, "done\n")
  }
  return dir
}

function readFixture(name: string): Fixture {
  return validateFixture(JSON.parse(readFileSync(path.join(FIXTURES, name), "utf8")))
}

function column(series: FixtureSeries, name: string): readonly Cell[] {
  const i = series.columns.indexOf(name)
  if (i < 0) throw new Error(`${series.label}: no column ${name}`)
  return series.rows.map((r) => r[i] ?? null)
}

function numbers(series: FixtureSeries, name: string): readonly number[] {
  return column(series, name).map((c) => {
    if (typeof c !== "number") throw new Error(`${series.label}: ${name} holds ${String(c)}`)
    return c
  })
}

function rangeOf(band: number): FixtureSeries {
  const found = readFixture("gain-stage-range.json").series.filter((s) => s.coordinates.band === band)
  const [only] = found
  if (found.length !== 1 || only === undefined) throw new Error(`expected one range series for band ${band}, found ${found.length}`)
  return only
}

describe("gain-stage fixture builder", () => {
  test("builder refuses logs from two launch commits", async () => {
    const odd = (job: GainStageJob) => (job.band === 3 && job.frequencyHz === 5000 ? "other" : "launch")
    const dir = writeRun(odd)
    await expect(buildGainStageFixture(dir, provenance)).rejects.toThrow(/two launch commits: launch .* and other/)
    expect(() => buildGainStageRangeFixture(dir, provenance)).toThrow(/two launch commits/)
  })

  test("builder refuses a log whose manifest differs from the current files", async () => {
    const dir = writeRun(() => "launch")
    const file = path.join(dir, path.basename(gainStageLogPath({ band: 2, frequencyHz: 1000, controlVolts: 3 })))
    const [, record] = readFileSync(file, "utf8").split("\n")
    const changed = { ...MANIFEST, runtime: { ...MANIFEST.runtime, bun: "0.0.0" } }
    writeFileSync(file, `${JSON.stringify({ launchCommit: "launch", manifest: changed, job: { band: 2, frequencyHz: 1000, controlVolts: 3 } })}\n${record}\n`)
    await expect(buildGainStageFixture(dir, provenance)).rejects.toThrow(/manifest differs .* runtime bun 0\.0\.0/)
  })
})

describe("written gain-stage fixtures", () => {
  test("attenuation is zero at the baseline control voltage in every sweep series", () => {
    const sweep = readFixture("gain-stage.json")
    expect(sweep.series).toHaveLength(7)
    for (const s of sweep.series) {
      const baselineVolts = numbers(rangeOf(s.coordinates.band ?? -1), "controlVolts")[0]
      const cv = numbers(s, "controlVolts")
      const level = numbers(s, "inputDbv")
      const attenuation = numbers(s, "attenuationDb")
      const at = cv.flatMap((v, i) => (v === baselineVolts && level[i] === -60 ? [i] : []))
      expect(at).toHaveLength(1)
      expect(Math.abs(attenuation[at[0] ?? -1] ?? Number.NaN)).toBeLessThanOrEqual(0.01)
    }
  })

  test("every planned point appears once", () => {
    const sweep = readFixture("gain-stage.json")
    const planned = GAIN_STAGE_BANDS.flatMap((band) => GAIN_STAGE_FREQUENCIES_HZ[band].map((f) => `${band}/${f}`)).sort()
    expect(sweep.series.map((s) => `${s.coordinates.band}/${s.coordinates.frequencyHz}`).sort()).toEqual(planned)
    for (const s of sweep.series) {
      const rangeVolts = numbers(rangeOf(s.coordinates.band ?? -1), "controlVolts")
      const cv = numbers(s, "controlVolts")
      const level = numbers(s, "inputDbv")
      const active = column(s, "limiterActive")
      const keys = cv.map((v, i) => `${v}/${level[i]}`)
      expect(new Set(keys).size).toBe(keys.length)
      expect([...new Set(cv)]).toEqual([...rangeVolts])
      for (const v of rangeVolts) {
        const rows = cv.flatMap((c, i) => (c === v ? [i] : []))
        expect(rows.map((i) => level[i])).toEqual(GAIN_STAGE_LEVELS_DBV.slice(0, rows.length))
        const flags = rows.map((i) => active[i])
        expect(flags.slice(0, -1).every((f) => f === false)).toBe(true)
        const last = flags[flags.length - 1]
        expect(last === true || rows.length === GAIN_STAGE_LEVELS_DBV.length).toBe(true)
      }
    }
  })

  test("range series end with a stop reason", () => {
    const range = readFixture("gain-stage-range.json")
    expect(range.series.map((s) => s.coordinates.band)).toEqual([...GAIN_STAGE_BANDS])
    for (const s of range.series) {
      expect(s.coordinates.frequencyHz).toBe(1000)
      const stops = column(s, "stopReason")
      expect(stops.slice(0, -1).every((c) => c === null)).toBe(true)
      const last = stops[stops.length - 1]
      expect(typeof last === "string" && ["target-attenuation", "gate-forward-bias", "rail"].includes(last)).toBe(true)
    }
  })

  test("the level reference places levels at the stimulus node and claims no pin-10 conversion", () => {
    for (const name of ["gain-stage.json", "gain-stage-range.json"]) {
      const { levelReference } = readFixture(name).provenance
      expect(levelReference).toContain("stimulus node")
      expect(levelReference).toContain("do not record the transfer from pin 10")
      expect(levelReference).not.toContain("Dolby Level is")
      expect(levelReference).not.toContain("for converting")
    }
  })

  test("the notes are self-contained: no ruling labels, the leakage DC in every band, compression below the flag", () => {
    for (const name of ["gain-stage.json", "gain-stage-range.json"]) {
      const f = readFixture(name)
      const text = [...f.notes, f.provenance.method.stimulus, f.provenance.levelReference].join("\n")
      expect(text).not.toMatch(/ruling P\d/)
    }
    const notes = readFixture("gain-stage.json").notes.join("\n")
    expect(notes).toContain("about 36 mV in every band")
    expect(notes).toContain("Compression starts below the limiter flag")
  })

  test("both fixtures are fitting data with variant stock and the launch commit", () => {
    for (const name of ["gain-stage.json", "gain-stage-range.json"]) {
      const f = readFixture(name)
      expect(f.curve).toBe("gain-stage")
      expect(f.provenance.validationClass).toBe("fitting data (not an acceptance curve)")
      expect(f.tolerances).toEqual([])
      expect(f.provenance.measurementCommit).toBe("61ef8ee1819a8a384836a1e56e82a6062b0f84d9")
      expect(f.series.every((s) => s.variant === "stock")).toBe(true)
    }
  })
})
