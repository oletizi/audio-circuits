import { afterAll, describe, expect, test } from "bun:test"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import * as path from "node:path"
import { controlVoltageSchema, runControlVoltageJob } from "../../tools/cat22-reference/control-voltage-jobs.ts"
import type { ControlVoltageRunDeps } from "../../tools/cat22-reference/control-voltage-jobs.ts"
import type { BandStopMeasure, ControlVoltageRun, StopRecord } from "../../tools/cat22-reference/control-voltage-measure.ts"
import type { BandStageMeasure, DetectorStopRecord, StageTrace } from "../../tools/cat22-reference/detector-stages-measure.ts"
import {
  assertNoStaleDetectorStagesLogs, DETECTOR_STAGES_OUT_DIR, detectorStagesLogPath, detectorStagesSchema,
  planDetectorStagesRuns, runDetectorStagesJob,
} from "../../tools/cat22-reference/detector-stages-jobs.ts"
import type { DetectorStagesRunDeps } from "../../tools/cat22-reference/detector-stages-jobs.ts"
import type { GainStageBand } from "../../tools/cat22-reference/gain-stage-deck.ts"
import { MEASUREMENT_FILES, measurementManifest, readLog } from "../../tools/cat22-reference/job-log.ts"
import type { JobManifest } from "../../tools/cat22-reference/job-log.ts"
import { stageTraceTimebase } from "../../tools/cat22-reference/stage-trace.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const ZERO: ControlVoltageRun = { kind: "zero-signal" }
const BANDS: readonly GainStageBand[] = [1, 2, 3, 4]

function band(b: GainStageBand, drift: number): BandStopMeasure {
  return {
    band: b, controlMean: 3 + drift, controlMeanEarlier: 3, controlMin: 2.9, controlMax: 3.1,
    compressorInputRms: null, compressorOutputRms: null,
  }
}

// Zero-signal: settled when the control mean moved less than CONTROL_AGREEMENT_VOLTS.
function stopRecord(stopSeconds: number, settled: boolean): StopRecord {
  return {
    stopSeconds, bands: BANDS.map((b) => band(b, settled ? 0 : 0.1)),
    pin10Rms: null, pin4Rms: null, pin4GainDb: null, c3RelativeChange: null, c3RuleGainDb: null,
  }
}

function stage(b: GainStageBand): BandStageMeasure {
  return {
    band: b, mixRms: null, ampCollectorMean: 5, ampLoadCurrentAmps: 1e-4, ampCollectorCurrentAmps: 1e-4,
    collectorBalanceResidualAmps: 1e-9, splitterCollectorRms: null, splitterEmitterRms: null,
    splitterCollectorMean: 6, splitterEmitterMean: 4, ampGainCollectorDb: null, ampGainEmitterDb: null,
    rectifierMean: 0.5, rectifierMin: 0.4, rectifierMax: 0.6, preIntegratorMean: 0.3, preIntegratorMin: 0.2,
    preIntegratorMax: 0.4, followerMean: 3, followerMin: 2.9, followerMax: 3.1,
    stageChange: { ampCollector: 0, splitterCollector: 0, splitterEmitter: 0, rectifier: 0, preIntegrator: 0, follower: 0 },
  }
}

function trace(b: GainStageBand, stopSeconds: number): StageTrace {
  const timebaseSeconds = stageTraceTimebase(stopSeconds)
  const nodeMap = { mix: `mix_${b}`, follower: `follower_${b}` }
  return { band: b, timebaseSeconds, nodeMap, volts: { mix: timebaseSeconds.map(() => 0.1), follower: timebaseSeconds.map(() => 3) } }
}

function record(stopSeconds: number, settled: boolean): DetectorStopRecord {
  return { ...stopRecord(stopSeconds, settled), stages: BANDS.map(stage), traces: BANDS.map((b) => trace(b, stopSeconds)) }
}

function tempDir(): string {
  return freshTempScratch("cat22-detector-stages-jobs-")
}

function tempLog(): string {
  return path.join(tempDir(), "run.jsonl")
}

function headerLine(launchCommit: string, manifest: JobManifest, job: ControlVoltageRun): string {
  return `${JSON.stringify({ launchCommit, manifest, job })}\n`
}

function line(r: StopRecord): string {
  return `${JSON.stringify(r)}\n`
}

function fakeMeasure(calls: number[], settledFrom: number): DetectorStagesRunDeps["measure"] {
  return async (_run, stopSeconds) => {
    calls.push(stopSeconds)
    return record(stopSeconds, stopSeconds >= settledFrom)
  }
}

function deps(log: string, measure: DetectorStagesRunDeps["measure"]): DetectorStagesRunDeps {
  return { schema: detectorStagesSchema(), measure, path: log, manifest: measurementManifest, assertSource: () => {} }
}

function loggedStops(log: string): number[] {
  return readLog(log, detectorStagesSchema()).records.map((r) => r.stopSeconds)
}

describe("planDetectorStagesRuns", () => {
  test("the four control-voltage runs, logged under the control-voltage file names", () => {
    expect(planDetectorStagesRuns()).toEqual([
      { kind: "zero-signal" }, { kind: "driven", inputDbv: -45 }, { kind: "driven", inputDbv: -40 }, { kind: "driven", inputDbv: -30 },
    ])
    expect(planDetectorStagesRuns().map((r) => path.basename(detectorStagesLogPath(r))))
      .toEqual(["zero-signal.jsonl", "minus45dbv.jsonl", "minus40dbv.jsonl", "minus30dbv.jsonl"])
    expect(DETECTOR_STAGES_OUT_DIR).toMatch(/build\/cat22-reference\/detector-stages$/)
    expect(path.dirname(detectorStagesLogPath(ZERO))).toBe(DETECTOR_STAGES_OUT_DIR)
  })
})

describe("runDetectorStagesJob", () => {
  test("run stops after the first settled stop", async () => {
    const log = tempLog()
    const calls: number[] = []
    await runDetectorStagesJob(ZERO, "def", deps(log, fakeMeasure(calls, 1)))
    expect(calls).toEqual([0.5, 1])
    expect(loggedStops(log)).toEqual([0.5, 1])
    const read = readLog(log, detectorStagesSchema())
    expect(read.launchCommit).toBe("def")
    expect(read.job).toEqual({ kind: "zero-signal" })
    expect(read.records[0]).toEqual(record(0.5, false))
    // One JSON record per stop, traces included.
    expect(readFileSync(log, "utf8").split("\n").filter((l) => l !== "").length).toBe(3)
    expect(existsSync(`${log}.done`)).toBe(true)
  })

  test("resume skips recorded stops and does not run past a settled stop", async () => {
    const partial = tempLog()
    writeFileSync(partial, headerLine("abc", measurementManifest(), ZERO) + line(record(0.5, false)))
    const calls: number[] = []
    await runDetectorStagesJob(ZERO, "def", deps(partial, fakeMeasure(calls, 2)))
    expect(calls).toEqual([1, 2])
    expect(loggedStops(partial)).toEqual([0.5, 1, 2])
    expect(readLog(partial, detectorStagesSchema()).launchCommit).toBe("abc")
    expect(existsSync(`${partial}.done`)).toBe(true)

    const settled = tempLog()
    const text = headerLine("abc", measurementManifest(), ZERO) + line(record(0.5, false)) + line(record(1, true))
    writeFileSync(settled, text)
    const none: number[] = []
    await runDetectorStagesJob(ZERO, "def", deps(settled, fakeMeasure(none, 0)))
    expect(none).toEqual([])
    expect(readFileSync(settled, "utf8")).toBe(text)
    expect(existsSync(`${settled}.done`)).toBe(true)
  })

  test("a control-voltage log is refused as a detector-stages log, and the file gains no record and no .done", async () => {
    const log = tempLog()
    const text = headerLine("abc", measurementManifest(), ZERO) + line(stopRecord(0.5, false))
    writeFileSync(log, text)
    const calls: number[] = []
    await expect(runDetectorStagesJob(ZERO, "def", deps(log, fakeMeasure(calls, 0)))).rejects.toThrow(/line 2: not a stop record/)
    expect(calls).toEqual([])
    expect(readFileSync(log, "utf8")).toBe(text)
    expect(existsSync(`${log}.done`)).toBe(false)
  })

  test("a detector-stages log is refused as a control-voltage log, and the file gains no record and no .done", async () => {
    const log = tempLog()
    const text = headerLine("abc", measurementManifest(), ZERO) + line(record(0.5, false))
    writeFileSync(log, text)
    const calls: number[] = []
    const cvDeps: ControlVoltageRunDeps = {
      measure: async (_r, s) => { calls.push(s); return stopRecord(s, true) },
      path: log, manifest: measurementManifest, assertSource: () => {},
    }
    await expect(runControlVoltageJob(ZERO, "def", cvDeps)).rejects.toThrow(/line 2: not a stop record/)
    expect(calls).toEqual([])
    expect(readFileSync(log, "utf8")).toBe(text)
    expect(existsSync(`${log}.done`)).toBe(false)
  })

  test("a measured record missing its traces is not appended", async () => {
    const log = tempLog()
    const { traces: _traces, ...bare } = record(0.5, true)
    const measure: DetectorStagesRunDeps["measure"] = async () => ({ ...bare, traces: [] })
    await expect(runDetectorStagesJob(ZERO, "def", deps(log, measure))).rejects.toThrow(/would refuse/)
    expect(readFileSync(log, "utf8").split("\n").filter((l) => l !== "").length).toBe(1)
    expect(existsSync(`${log}.done`)).toBe(false)
  })
})

describe("detectorStagesSchema", () => {
  const is = detectorStagesSchema().is
  const r = record(0.5, false)

  test("accepts a record with exactly the record, stage and trace keys", () => {
    expect(is(JSON.parse(JSON.stringify(r)))).toBe(true)
  })

  test("refuses a missing or extra key at every level", () => {
    const [s0, ...sRest] = r.stages
    const [t0, ...tRest] = r.traces
    if (s0 === undefined || t0 === undefined) throw new Error("no stage or trace")
    const { rectifierMin: _m, ...stageMissing } = s0
    const { volts: _v, ...traceMissing } = t0
    const bad: readonly unknown[] = [
      { ...r, extra: 1 },
      { ...r, stages: [{ ...s0, extra: 1 }, ...sRest] },
      { ...r, stages: [stageMissing, ...sRest] },
      { ...r, stages: [{ ...s0, stageChange: { ...s0.stageChange, extra: 0 } }, ...sRest] },
      { ...r, traces: [{ ...t0, extra: 1 }, ...tRest] },
      { ...r, traces: [traceMissing, ...tRest] },
      { ...r, traces: [{ ...t0, volts: { ...t0.volts, other: t0.timebaseSeconds } }, ...tRest] },
      { ...r, traces: [{ ...t0, volts: { ...t0.volts, mix: [0] } }, ...tRest] },
      { ...r, traces: tRest },
      { ...r, stages: [{ ...s0, band: 2 }, ...sRest] },
      { ...r, bands: [{ ...r.bands[0], extra: 1 }, ...r.bands.slice(1)] },
      { ...r, stages: [{ ...s0, rectifierMean: null }, ...sRest] },
    ]
    for (const value of bad) expect(is(value)).toBe(false)
    expect(controlVoltageSchema().is(stopRecord(0.5, false))).toBe(true)
    expect(controlVoltageSchema().is({ ...stopRecord(0.5, false), stages: r.stages })).toBe(false)
    expect(controlVoltageSchema().is({ ...stopRecord(0.5, false), traces: r.traces })).toBe(false)
  })
})

describe("the launch check", () => {
  test("plan refuses to start while a log of another launch commit exists", () => {
    const dir = tempDir()
    const manifest = measurementManifest()
    writeFileSync(path.join(dir, "zero-signal.jsonl"), headerLine("def", manifest, ZERO))
    writeFileSync(path.join(dir, "minus40dbv.jsonl"), headerLine("abc", manifest, { kind: "driven", inputDbv: -40 }) + line(record(0.5, false)))
    writeFileSync(path.join(dir, "jobs.txt"), "not a log\n")
    expect(() => assertNoStaleDetectorStagesLogs(dir, "abc"))
      .toThrow(/detector-stages log\(s\) carry a launch commit other than abc; move them.*aside.*zero-signal\.jsonl/s)
    expect(() => assertNoStaleDetectorStagesLogs(dir, "def")).toThrow(/minus40dbv\.jsonl/)
    const clean = tempDir()
    writeFileSync(path.join(clean, "zero-signal.jsonl"), headerLine("def", manifest, ZERO))
    expect(() => assertNoStaleDetectorStagesLogs(clean, "def")).not.toThrow()
  })
})

describe("MEASUREMENT_FILES", () => {
  test("TOOL_FILES includes the detector-stages measurement and job files", () => {
    for (const name of [
      "detector-stages-measure", "stage-trace", "detector-stages-jobs", "run-detector-stages-job", "plan-detector-stages-jobs",
    ]) {
      expect(MEASUREMENT_FILES).toContain(`tools/cat22-reference/${name}.ts`)
    }
  })
})
