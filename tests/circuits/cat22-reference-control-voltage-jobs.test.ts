import { afterAll, describe, expect, test } from "bun:test"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import * as path from "node:path"
import {
  assertNoStaleLogs, CONTROL_VOLTAGE_STOPS, controlVoltageLogPath, controlVoltageSchema, planControlVoltageRuns,
  runControlVoltageJob,
} from "../../tools/cat22-reference/control-voltage-jobs.ts"
import type { ControlVoltageRunDeps } from "../../tools/cat22-reference/control-voltage-jobs.ts"
import type { BandStopMeasure, ControlVoltageRun, StopRecord } from "../../tools/cat22-reference/control-voltage-measure.ts"
import { MEASUREMENT_FILES, measurementManifest, readLog } from "../../tools/cat22-reference/job-log.ts"
import type { JobManifest } from "../../tools/cat22-reference/job-log.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const ZERO: ControlVoltageRun = { kind: "zero-signal" }

function band(b: number, drift: number): BandStopMeasure {
  return {
    band: b === 1 || b === 2 || b === 3 || b === 4 ? b : 1, controlMean: 3 + drift, controlMeanEarlier: 3,
    controlMin: 2.9, controlMax: 3.1, compressorInputRms: null, compressorOutputRms: null,
  }
}

// Zero-signal records: settled when the control mean moved less than CONTROL_AGREEMENT_VOLTS.
function record(stopSeconds: number, settled: boolean): StopRecord {
  return {
    stopSeconds, bands: [1, 2, 3, 4].map((b) => band(b, settled ? 0 : 0.1)),
    pin10Rms: null, pin4Rms: null, pin4GainDb: null, c3RelativeChange: null, c3RuleGainDb: null,
  }
}

// A driven record: C3's rule settled (relative change 0) and the control means as in record().
function drivenRecord(stopSeconds: number, settled: boolean): StopRecord {
  return {
    ...record(stopSeconds, settled), pin10Rms: 0.01, pin4Rms: 0.02, pin4GainDb: 6, c3RelativeChange: 0, c3RuleGainDb: 6,
    bands: record(stopSeconds, settled).bands.map((b) => ({ ...b, compressorInputRms: 0.01, compressorOutputRms: 0.02 })),
  }
}

function tempDir(): string {
  return freshTempScratch("cat22-control-voltage-jobs-")
}

function tempLog(): string {
  return path.join(tempDir(), "run.jsonl")
}

function headerLine(launchCommit: string, manifest: JobManifest, job: ControlVoltageRun): string {
  return `${JSON.stringify({ launchCommit, manifest, job })}\n`
}

function recordLine(r: StopRecord): string {
  return `${JSON.stringify(r)}\n`
}

// A measure that records the stops it was asked for, and is settled from `settledFrom` seconds up.
function fakeMeasure(calls: number[], settledFrom: number): ControlVoltageRunDeps["measure"] {
  return async (_run, stopSeconds) => {
    calls.push(stopSeconds)
    return record(stopSeconds, stopSeconds >= settledFrom)
  }
}

function deps(log: string, measure: ControlVoltageRunDeps["measure"]): ControlVoltageRunDeps {
  return { measure, path: log, manifest: measurementManifest, assertSource: () => {} }
}

function loggedStops(log: string): number[] {
  return readLog(log, controlVoltageSchema()).records.map((r) => r.stopSeconds)
}

describe("planControlVoltageRuns", () => {
  test("plan lists the zero-signal run and the three driven levels", () => {
    expect(planControlVoltageRuns()).toEqual([
      { kind: "zero-signal" }, { kind: "driven", inputDbv: -45 }, { kind: "driven", inputDbv: -40 }, { kind: "driven", inputDbv: -30 },
    ])
    expect(planControlVoltageRuns().map((r) => path.basename(controlVoltageLogPath(r))))
      .toEqual(["zero-signal.jsonl", "minus45dbv.jsonl", "minus40dbv.jsonl", "minus30dbv.jsonl"])
    expect(controlVoltageLogPath(ZERO)).toMatch(/build\/cat22-reference\/control-voltage\/zero-signal\.jsonl$/)
    expect(CONTROL_VOLTAGE_STOPS).toEqual([0.5, 1, 2, 4])
  })
})

describe("runControlVoltageJob", () => {
  test("run stops after the first settled stop", async () => {
    const log = tempLog()
    const calls: number[] = []
    await runControlVoltageJob(ZERO, "def", deps(log, fakeMeasure(calls, 1)))
    expect(calls).toEqual([0.5, 1])
    expect(loggedStops(log)).toEqual([0.5, 1])
    const read = readLog(log, controlVoltageSchema())
    expect(read.launchCommit).toBe("def")
    expect(read.job).toEqual({ kind: "zero-signal" })
    expect(existsSync(`${log}.done`)).toBe(true)
  })

  test("with no settled stop, every stop is run and .done is written", async () => {
    const log = tempLog()
    await runControlVoltageJob({ kind: "driven", inputDbv: -40 }, "def", deps(log, async (_r, s) => drivenRecord(s, false)))
    expect(loggedStops(log)).toEqual([0.5, 1, 2, 4])
    expect(readLog(log, controlVoltageSchema()).job).toEqual({ kind: "driven", inputDbv: -40 })
    expect(existsSync(`${log}.done`)).toBe(true)
  })

  test("resume skips recorded stops and does not run past a settled stop", async () => {
    const partial = tempLog()
    writeFileSync(partial, headerLine("abc", measurementManifest(), ZERO) + recordLine(record(0.5, false)))
    const calls: number[] = []
    await runControlVoltageJob(ZERO, "def", deps(partial, fakeMeasure(calls, 2)))
    expect(calls).toEqual([1, 2])
    expect(loggedStops(partial)).toEqual([0.5, 1, 2])
    expect(readLog(partial, controlVoltageSchema()).launchCommit).toBe("abc")
    expect(existsSync(`${partial}.done`)).toBe(true)

    // Killed after recording a settled stop, before .done: nothing is measured.
    const settled = tempLog()
    const text = headerLine("abc", measurementManifest(), ZERO) + recordLine(record(0.5, false)) + recordLine(record(1, true))
    writeFileSync(settled, text)
    const none: number[] = []
    await runControlVoltageJob(ZERO, "def", deps(settled, fakeMeasure(none, 0)))
    expect(none).toEqual([])
    expect(readFileSync(settled, "utf8")).toBe(text)
    expect(existsSync(`${settled}.done`)).toBe(true)
  })

  test("a record after a settled stop is refused", async () => {
    const log = tempLog()
    writeFileSync(log, headerLine("abc", measurementManifest(), ZERO) + recordLine(record(0.5, true)) + recordLine(record(1, false)))
    await expect(runControlVoltageJob(ZERO, "def", deps(log, fakeMeasure([], 0)))).rejects.toThrow(/stop 1 s.*after the settled stop/)
  })

  test("a log with an unterminated last line refuses to resume, naming the recovery", async () => {
    const log = tempLog()
    writeFileSync(log, headerLine("abc", measurementManifest(), ZERO) + recordLine(record(0.5, false)) + '{"stopSeconds":1,')
    const calls: number[] = []
    await expect(runControlVoltageJob(ZERO, "def", deps(log, fakeMeasure(calls, 0)))).rejects.toThrow(/unterminated.*truncate/s)
    expect(calls.length).toBe(0)
    expect(existsSync(`${log}.done`)).toBe(false)
  })

  test("a log with a different manifest refuses to resume", async () => {
    const m = measurementManifest()
    const changed = { ...m, files: { ...m.files, "tools/cat22-reference/control-voltage-measure.ts": "0".repeat(64) } }
    const log = tempLog()
    writeFileSync(log, headerLine("abc", changed, ZERO))
    const calls: number[] = []
    await expect(runControlVoltageJob(ZERO, "def", deps(log, fakeMeasure(calls, 0))))
      .rejects.toThrow(/manifest mismatch.*control-voltage-measure\.ts/)
    expect(calls.length).toBe(0)
    expect(existsSync(`${log}.done`)).toBe(false)
  })

  test("a log of another run refuses to resume", async () => {
    const log = tempLog()
    writeFileSync(log, headerLine("abc", measurementManifest(), { kind: "driven", inputDbv: -45 }))
    await expect(runControlVoltageJob({ kind: "driven", inputDbv: -40 }, "def", deps(log, fakeMeasure([], 0)))).rejects.toThrow(/job mismatch/)
    await expect(runControlVoltageJob(ZERO, "def", deps(log, fakeMeasure([], 0)))).rejects.toThrow(/job mismatch/)
  })

  test("a stop other than the plan's, or a non-finite value, is refused", async () => {
    const log = tempLog()
    await expect(runControlVoltageJob(ZERO, "def", deps(log, async () => record(3, true)))).rejects.toThrow(/would refuse/)
    const nan = tempLog()
    await expect(runControlVoltageJob(ZERO, "def", deps(nan, async (_r, s) => ({ ...record(s, true), bands: [{ ...band(1, 0), controlMean: NaN }] }))))
      .rejects.toThrow(/would refuse/)
  })

  test("a fresh run refuses, before writing a header, when the source differs from the launch commit", async () => {
    const log = tempLog()
    const refusing: ControlVoltageRunDeps = {
      ...deps(log, fakeMeasure([], 0)),
      assertSource: (commit) => { throw new Error(`measurement files differ from launch commit ${commit}: x`) },
    }
    await expect(runControlVoltageJob(ZERO, "def", refusing)).rejects.toThrow(/differ from launch commit def/)
    expect(existsSync(log)).toBe(false)
  })
})

describe("the launch check", () => {
  test("plan refuses to start while a log of another launch commit exists", () => {
    const dir = tempDir()
    const manifest = measurementManifest()
    writeFileSync(path.join(dir, "zero-signal.jsonl"), headerLine("def", manifest, ZERO))
    writeFileSync(path.join(dir, "minus40dbv.jsonl"), headerLine("abc", manifest, { kind: "driven", inputDbv: -40 }) + recordLine(record(0.5, false)))
    writeFileSync(path.join(dir, "jobs.txt"), "not a log\n")
    expect(() => assertNoStaleLogs(dir, "abc")).toThrow(/launch commit other than abc; move them.*aside.*zero-signal\.jsonl/s)
    expect(() => assertNoStaleLogs(dir, "def")).toThrow(/minus40dbv\.jsonl/)
    const clean = tempDir()
    writeFileSync(path.join(clean, "zero-signal.jsonl"), headerLine("def", manifest, ZERO))
    expect(() => assertNoStaleLogs(clean, "def")).not.toThrow()
  })
})

describe("MEASUREMENT_FILES", () => {
  test("TOOL_FILES includes control-voltage-measure, control-voltage-jobs, run-control-voltage-job and plan-control-voltage-jobs", () => {
    for (const name of ["control-voltage-measure", "control-voltage-jobs", "run-control-voltage-job", "plan-control-voltage-jobs"]) {
      expect(MEASUREMENT_FILES).toContain(`tools/cat22-reference/${name}.ts`)
    }
    expect(MEASUREMENT_FILES.some((f) => f.includes("write-"))).toBe(false)
  })
})
