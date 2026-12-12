import { describe, expect, test } from "bun:test"
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import * as path from "node:path"
import { GAIN_STAGE_BANDS, gainStageBaseline } from "../../tools/cat22-reference/gain-stage-deck.ts"
import type { Baseline, GainStageBand } from "../../tools/cat22-reference/gain-stage-deck.ts"
import {
  assertNoStaleLogs, GAIN_STAGE_LEVELS_DBV, gainStageLogPath, gainStageSchema, launchRanges, planGainStageJobs,
  runGainStageJob,
} from "../../tools/cat22-reference/gain-stage-jobs.ts"
import type { GainStageJob, GainStageRunDeps } from "../../tools/cat22-reference/gain-stage-jobs.ts"
import { settledForcedPoint } from "../../tools/cat22-reference/gain-stage-measure.ts"
import type { GainStagePoint } from "../../tools/cat22-reference/gain-stage-measure.ts"
import { limiterKneeVolts, rangeFilePath, readBandRange, smallSignalMeasure } from "../../tools/cat22-reference/gain-stage-range.ts"
import type { BandRange, RangePoint } from "../../tools/cat22-reference/gain-stage-range.ts"
import { MEASUREMENT_FILES, measurementManifest, readLog } from "../../tools/cat22-reference/job-log.ts"
import type { JobManifest } from "../../tools/cat22-reference/job-log.ts"

const POINT: GainStagePoint = {
  inputRms: 1, outputRms: 2, gainDb: 6.02, settled: true, relativeChange: 0, stopSeconds: 0.5,
  limiterPeakVolts: 0.1, limiterSwingVolts: 0.06, limiterActive: false, limiterAbsoluteActive: false,
  achievedControlVolts: 3,
}

const LIMITED: GainStagePoint = {
  ...POINT, limiterPeakVolts: 0.33, limiterSwingVolts: 0.29, limiterActive: true, limiterAbsoluteActive: true,
}

const JOB: GainStageJob = { band: 1, frequencyHz: 1000, controlVolts: 3.0309828 }

function tempLog(): string {
  return path.join(mkdtempSync(path.join(tmpdir(), "cat22-gain-stage-jobs-")), "job.jsonl")
}

function headerLine(launchCommit: string, manifest: JobManifest, job: GainStageJob): string {
  return `${JSON.stringify({ launchCommit, manifest, job })}\n`
}

function recordLine(level: number, point: GainStagePoint): string {
  return `${JSON.stringify({ level, point })}\n`
}

function rmsOf(level: number): number {
  return 10 ** (level / 20)
}

// A measure that records the RMS it was asked for, and is limiter-active from `activeFromDbv` up.
function fakeMeasure(calls: number[], activeFromDbv: number): GainStageRunDeps["measure"] {
  return async (_job, rmsVolts) => {
    calls.push(rmsVolts)
    return rmsVolts >= rmsOf(activeFromDbv) * (1 - 1e-12) ? LIMITED : POINT
  }
}

function writeRangeFile(dir: string, range: BandRange): void {
  writeFileSync(rangeFilePath(dir, range.band), `${JSON.stringify({ what: "test", ...range }, null, 1)}\n`)
}

function tempDir(): string {
  return mkdtempSync(path.join(tmpdir(), "cat22-gain-stage-launch-"))
}

function deps(log: string, measure: GainStageRunDeps["measure"]): GainStageRunDeps {
  return { measure, path: log, manifest: measurementManifest, assertSource: () => {} }
}

function loggedLevels(log: string): number[] {
  return readLog(log, gainStageSchema()).records.map((r) => r.level)
}

function fakeRange(band: GainStageBand, controls: readonly number[]): BandRange {
  const [first] = controls
  if (first === undefined) throw new Error("fakeRange: no control voltages")
  const baseline: Baseline = { band, controlVolts: first, stimulusDcVolts: 9, vgs: [-3, -3] }
  const points: RangePoint[] = controls.map((controlVolts, k) => ({
    controlVolts, smallSignalGainDb: 18 - k, attenuationDb: k, vgs: [-3, -3],
  }))
  return { band, baseline, points, stop: "target-attenuation", maxAttenuationDb: controls.length - 1, launchCommit: "abc" }
}

describe("planGainStageJobs", () => {
  test("planGainStageJobs covers the seven band-frequency pairs and every range point", () => {
    const counts: Readonly<Record<GainStageBand, number>> = { 1: 3, 2: 5, 3: 2, 4: 4 }
    const ranges = GAIN_STAGE_BANDS.map((band) =>
      fakeRange(band, Array.from({ length: counts[band] }, (_, k) => band + 0.05 * k)))
    const jobs = planGainStageJobs(ranges)
    const pairs = [...new Set(jobs.map((j) => `${j.band}@${j.frequencyHz}`))].sort()
    expect(pairs).toEqual(["1@100", "1@1000", "2@1000", "3@1000", "3@5000", "4@1000", "4@15000"])
    expect(jobs.length).toBe(2 * 3 + 5 + 2 * 2 + 2 * 4)
    for (const range of ranges) {
      const hzs = [...new Set(jobs.filter((j) => j.band === range.band).map((j) => j.frequencyHz))]
      for (const hz of hzs) {
        expect(jobs.filter((j) => j.band === range.band && j.frequencyHz === hz).map((j) => j.controlVolts))
          .toEqual(range.points.map((p) => p.controlVolts))
      }
    }
    expect(new Set(jobs.map(gainStageLogPath)).size).toBe(jobs.length)
    expect(gainStageLogPath({ band: 3, frequencyHz: 5000, controlVolts: 3.0309828 }))
      .toMatch(/build\/cat22-reference\/gain-stage\/b3-5000-3\.031\.jsonl$/)
  })

  test("a missing or duplicated band range throws, naming the band", () => {
    const one = fakeRange(1, [3])
    expect(() => planGainStageJobs([one, fakeRange(2, [3]), fakeRange(3, [3])])).toThrow(/band 4/)
    expect(() => planGainStageJobs([one, one, fakeRange(2, [3]), fakeRange(3, [3]), fakeRange(4, [3])])).toThrow(/band 1/)
  })
})

describe("runGainStageJob", () => {
  test("the levels run -60 to -10 dBV in 5 dB steps", () => {
    expect(GAIN_STAGE_LEVELS_DBV).toEqual([-60, -55, -50, -45, -40, -35, -30, -25, -20, -15, -10])
  })

  test("run stops after the first limiter-active level and keeps it", async () => {
    const log = tempLog()
    const calls: number[] = []
    await runGainStageJob(JOB, "def", deps(log, fakeMeasure(calls, -35)))
    expect(calls.length).toBe(6)
    expect(loggedLevels(log)).toEqual([-60, -55, -50, -45, -40, -35])
    const last = readLog(log, gainStageSchema()).records[5]
    expect(last?.point.limiterActive).toBe(true)
    expect(readLog(log, gainStageSchema()).launchCommit).toBe("def")
    expect(existsSync(`${log}.done`)).toBe(true)
  })

  test("with no limiter-active level, every level is run and .done is written", async () => {
    const log = tempLog()
    const calls: number[] = []
    await runGainStageJob(JOB, "def", deps(log, fakeMeasure(calls, 100)))
    expect(loggedLevels(log)).toEqual([...GAIN_STAGE_LEVELS_DBV])
    expect(existsSync(`${log}.done`)).toBe(true)
  })

  test("resume skips recorded levels and does not run past a recorded limiter level", async () => {
    // A partial log (killed after -50): the run resumes at -45, keeps the header's commit.
    const partial = tempLog()
    writeFileSync(partial, headerLine("abc", measurementManifest(), JOB)
      + [-60, -55, -50].map((l) => recordLine(l, POINT)).join(""))
    const calls: number[] = []
    await runGainStageJob(JOB, "def", deps(partial, fakeMeasure(calls, -40)))
    expect(calls.length).toBe(2)
    expect(calls[0]).toBeCloseTo(rmsOf(-45), 12)
    expect(calls[1]).toBeCloseTo(rmsOf(-40), 12)
    expect(loggedLevels(partial)).toEqual([-60, -55, -50, -45, -40])
    expect(readLog(partial, gainStageSchema()).launchCommit).toBe("abc")
    expect(existsSync(`${partial}.done`)).toBe(true)

    // A log killed after recording a limiter-active level, before .done: nothing is measured.
    const limited = tempLog()
    const text = headerLine("abc", measurementManifest(), JOB) + recordLine(-60, POINT)
      + recordLine(-55, LIMITED)
    writeFileSync(limited, text)
    const none: number[] = []
    await runGainStageJob(JOB, "def", deps(limited, fakeMeasure(none, 100)))
    expect(none.length).toBe(0)
    expect(readFileSync(limited, "utf8")).toBe(text)
    expect(existsSync(`${limited}.done`)).toBe(true)
  })

  test("a record above a recorded limiter level is refused", async () => {
    const log = tempLog()
    writeFileSync(log, headerLine("abc", measurementManifest(), JOB)
      + recordLine(-60, LIMITED) + recordLine(-55, POINT))
    await expect(runGainStageJob(JOB, "def", deps(log, fakeMeasure([], 100)))).rejects.toThrow(/-55.*above.*limiter/)
  })

  test("the walk stops on the limiter swing, not the absolute peak", async () => {
    // Ruling P7: the absolute peak reaches the knee (a DC offset on the limiter node) while the
    // swing about the window mean does not, so the walk continues; the absolute flag is recorded.
    const offset: GainStagePoint = {
      ...POINT, limiterPeakVolts: 0.29, limiterSwingVolts: 0.25, limiterActive: false, limiterAbsoluteActive: true,
    }
    const log = tempLog()
    const calls: number[] = []
    const measure: GainStageRunDeps["measure"] = async (_job, rmsVolts) => {
      calls.push(rmsVolts)
      if (rmsVolts >= rmsOf(-30) * (1 - 1e-12)) return LIMITED
      return rmsVolts >= rmsOf(-40) * (1 - 1e-12) ? offset : POINT
    }
    await runGainStageJob(JOB, "def", deps(log, measure))
    const records = readLog(log, gainStageSchema()).records
    expect(records.map((r) => r.level)).toEqual([-60, -55, -50, -45, -40, -35, -30])
    expect(records.filter((r) => r.point.limiterAbsoluteActive && !r.point.limiterActive).map((r) => r.level)).toEqual([-40, -35])
    expect(records[6]?.point.limiterActive).toBe(true)
    expect(existsSync(`${log}.done`)).toBe(true)
  })

  test("a log holding every level but no .done measures nothing and writes .done", async () => {
    const log = tempLog()
    const text = headerLine("abc", measurementManifest(), JOB) + GAIN_STAGE_LEVELS_DBV.map((l) => recordLine(l, POINT)).join("")
    writeFileSync(log, text)
    const calls: number[] = []
    await runGainStageJob(JOB, "def", deps(log, fakeMeasure(calls, 100)))
    expect(calls.length).toBe(0)
    expect(readFileSync(log, "utf8")).toBe(text)
    expect(existsSync(`${log}.done`)).toBe(true)
  })

  test("a gain-stage log with an unterminated last line refuses to resume, naming the recovery", async () => {
    const log = tempLog()
    writeFileSync(log, headerLine("abc", measurementManifest(), JOB) + recordLine(-60, POINT) + '{"level":-55,"point":{')
    const calls: number[] = []
    await expect(runGainStageJob(JOB, "def", deps(log, fakeMeasure(calls, 100)))).rejects.toThrow(/unterminated.*truncate/s)
    expect(calls.length).toBe(0)
    expect(existsSync(`${log}.done`)).toBe(false)
  })

  test("a log with a different manifest refuses to resume", async () => {
    const m = measurementManifest()
    const changed = { ...m, files: { ...m.files, "tools/cat22-reference/gain-stage-measure.ts": "0".repeat(64) } }
    const log = tempLog()
    writeFileSync(log, headerLine("abc", changed, JOB))
    const calls: number[] = []
    await expect(runGainStageJob(JOB, "def", deps(log, fakeMeasure(calls, 100))))
      .rejects.toThrow(/manifest mismatch.*gain-stage-measure\.ts/)
    expect(calls.length).toBe(0)
    expect(existsSync(`${log}.done`)).toBe(false)
  })

  test("a log of another job refuses to resume", async () => {
    const log = tempLog()
    writeFileSync(log, headerLine("abc", measurementManifest(), { ...JOB, frequencyHz: 100 }))
    await expect(runGainStageJob(JOB, "def", deps(log, fakeMeasure([], 100)))).rejects.toThrow(/job mismatch/)
  })

  test("a fresh job refuses, before writing a header, when the source differs from the launch commit", async () => {
    const log = tempLog()
    const refusing: GainStageRunDeps = {
      ...deps(log, fakeMeasure([], 100)),
      assertSource: (commit) => { throw new Error(`measurement files differ from launch commit ${commit}: x`) },
    }
    await expect(runGainStageJob(JOB, "def", refusing)).rejects.toThrow(/differ from launch commit def/)
    expect(existsSync(log)).toBe(false)
  })
})

describe("the launch checks", () => {
  test("the plan refuses a range file whose launchCommit differs from the launch commit", () => {
    const dir = tempDir()
    for (const band of GAIN_STAGE_BANDS) writeRangeFile(dir, { ...fakeRange(band, [3, 3.05]), launchCommit: "def" })
    expect(launchRanges(dir, "def").map((r) => r.points.length)).toEqual([2, 2, 2, 2])
    expect(readBandRange(dir, 2)).toEqual({ ...fakeRange(2, [3, 3.05]), launchCommit: "def" })
    writeRangeFile(dir, { ...fakeRange(3, [3, 3.05]), launchCommit: "abc" })
    expect(() => launchRanges(dir, "def")).toThrow(/range-band3\.json was written at abc, not the launch commit def.*--band 3/)
  })

  test("a launch is refused while an existing gain-stage log carries another launch commit", () => {
    const dir = tempDir()
    const manifest = measurementManifest()
    writeFileSync(path.join(dir, "b1-1000-2.981.jsonl"), headerLine("def", manifest, JOB))
    writeFileSync(path.join(dir, "b1-100-2.981.jsonl"), headerLine("abc", manifest, JOB) + recordLine(-60, POINT))
    writeFileSync(path.join(dir, "range-band1.json"), "{}\n") // not a log; ignored
    expect(() => assertNoStaleLogs(dir, "abc")).toThrow(/launch commit other than abc; move them.*aside.*b1-1000-2\.981\.jsonl/s)
    expect(() => assertNoStaleLogs(dir, "def")).toThrow(/b1-100-2\.981\.jsonl/)
    const clean = tempDir()
    writeFileSync(path.join(clean, "b1-1000-2.981.jsonl"), headerLine("def", manifest, JOB))
    expect(() => assertNoStaleLogs(clean, "def")).not.toThrow()
  })
})

describe("MEASUREMENT_FILES", () => {
  test("MEASUREMENT_FILES includes every gain-stage measurement file", () => {
    for (const name of [
      "gain-stage-deck", "gain-stage-range", "gain-stage-measure", "gain-stage-jobs", "run-gain-stage-job", "plan-gain-stage-jobs",
    ]) {
      expect(MEASUREMENT_FILES).toContain(`tools/cat22-reference/${name}.ts`)
    }
    expect(MEASUREMENT_FILES.some((f) => f.includes("write-"))).toBe(false)
  })
})

describe("settledForcedPoint", () => {
  test("one real settled point", async () => {
    const started = Date.now()
    const baseline = await gainStageBaseline(1)
    const point = await settledForcedPoint(1, baseline, baseline.controlVolts, 1000, rmsOf(-60), limiterKneeVolts())
    const small = await smallSignalMeasure(1, baseline)(baseline.controlVolts)
    console.log(`one real settled point: transient gain ${point.gainDb} dB, small-signal ${small.gainDb} dB, `
      + `stop ${point.stopSeconds} s, limiter peak ${point.limiterPeakVolts} V, swing ${point.limiterSwingVolts} V, `
      + `${(Date.now() - started) / 1000} s`)
    expect(point.settled).toBe(true)
    expect(point.limiterActive).toBe(false)
    expect(point.limiterAbsoluteActive).toBe(false)
    expect(point.limiterSwingVolts).toBeLessThan(point.limiterPeakVolts)
    expect(Math.abs(point.achievedControlVolts - baseline.controlVolts)).toBeLessThanOrEqual(1e-3)
    expect(Math.abs(point.gainDb - small.gainDb)).toBeLessThan(0.05)
  }, 600_000)
})
