import { describe, expect, test } from "bun:test"
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import * as path from "node:path"
import { NOMINAL } from "../../circuits/cat22/reference/network.ts"
import { MEASUREMENT_FILES, measurementManifest, readJobLog } from "../../tools/cat22-reference/job-log.ts"
import type { JobManifest } from "../../tools/cat22-reference/job-log.ts"
import { jobLevels, planJobs, runJob } from "../../tools/cat22-reference/jobs.ts"
import type { Job } from "../../tools/cat22-reference/jobs.ts"
import { settledLevel, stopSequence } from "../../tools/cat22-reference/settled.ts"
import type { SettledPoint } from "../../tools/cat22-reference/settled.ts"

const POINT: SettledPoint = {
  inputRms: 1, outputRms: 2, outputMean: 0, settled: true, relativeChange: 0, stopSeconds: 0.5, wallSeconds: 0,
}

// A level job must never take a C6 step measurement.
async function noStep(): Promise<never> {
  throw new Error("a level job must not take a step measurement")
}

function tempLog(): string {
  return path.join(mkdtempSync(path.join(tmpdir(), "cat22-jobs-")), "job.jsonl")
}

const C3_JOB: Job = { kind: "c3", variant: "stock", perturbation: "nominal", frequencyHz: 1000 }

function headerLine(launchCommit: string, manifest: JobManifest, job: Job): string {
  return `${JSON.stringify({ launchCommit, manifest, job })}\n`
}

function recordLine(level: number): string {
  return `${JSON.stringify({ level, point: POINT })}\n`
}

describe("stopSequence", () => {
  test("keeps the stops that hold at least 40 cycles", () => {
    expect(stopSequence(1000)).toEqual([0.5, 1, 2, 4])
    expect(stopSequence(40)).toEqual([1, 2, 4])
    expect(stopSequence(20)).toEqual([2, 4])
    expect(() => stopSequence(5)).toThrow()
  })
})

describe("planJobs", () => {
  test("holds the planned counts, without duplicates", () => {
    const jobs = planJobs()
    const count = (kind: string) => jobs.filter((j) => j.kind === kind).length
    expect(count("c3")).toBe(24)
    expect(count("c4")).toBe(93)
    expect(count("c6")).toBe(28)
    expect(count("g4-refined")).toBe(2)
    expect(new Set(jobs.map((j) => JSON.stringify(j))).size).toBe(jobs.length)
  })
})

describe("jobLevels", () => {
  test("C3 runs -60 to +9.5 dBV, g4-refined 21 levels, C4 five, C6 throws", () => {
    const c3 = jobLevels(C3_JOB)
    expect(c3.length).toBe(71)
    expect(c3[0]).toBe(-60)
    expect(c3[c3.length - 1]).toBe(9.5)
    expect(c3[70] - c3[69]).toBe(0.5)
    expect(c3[69]).toBe(9)
    const g4 = jobLevels({ kind: "g4-refined", variant: "stock", perturbation: "nominal", frequencyHz: 1000 })
    expect(g4.length).toBe(21)
    expect(g4[0]).toBe(-50)
    expect(g4[20]).toBe(-40)
    expect(jobLevels({ kind: "c4", variant: "stock", perturbation: "nominal", frequencyHz: 20 })).toEqual([-50, -40, -30, -20, -10])
    expect(() => jobLevels({ kind: "c6", variant: "stock", perturbation: "nominal", frequencyHz: 1000 })).toThrow()
  })
})

describe("measurement manifest and the log", () => {
  test("the manifest covers bun.lock and the runtime, and excludes fixtures and writers", () => {
    const m = measurementManifest()
    expect(Object.keys(m.files)).toContain("bun.lock")
    expect(Object.keys(m.files)).toContain("tools/cat22-reference/settled.ts")
    expect(MEASUREMENT_FILES.some((f) => f.startsWith("circuits/cat22/reference/fixtures/"))).toBe(false)
    expect(MEASUREMENT_FILES.some((f) => f.includes("ac-curves") || f.includes("write-"))).toBe(false)
    expect(m.runtime.engine.length).toBeGreaterThan(0)
  })

  test("a different file hash throws manifest mismatch naming the file", async () => {
    const m = measurementManifest()
    const changed = { ...m, files: { ...m.files, "bun.lock": "0".repeat(64) } }
    const log = tempLog()
    writeFileSync(log, headerLine("abc", changed, C3_JOB))
    const deps = { measure: async () => POINT, measureStep: noStep, path: log, manifest: measurementManifest, assertSource: () => {} }
    await expect(runJob(C3_JOB, "def", deps)).rejects.toThrow(/manifest mismatch.*bun\.lock/)
  })

  test("a different engine version throws manifest mismatch naming engine", async () => {
    const m = measurementManifest()
    const changed = { ...m, runtime: { ...m.runtime, engine: "0.0.0-other" } }
    const log = tempLog()
    writeFileSync(log, headerLine("abc", changed, C3_JOB))
    const deps = { measure: async () => POINT, measureStep: noStep, path: log, manifest: measurementManifest, assertSource: () => {} }
    await expect(runJob(C3_JOB, "def", deps)).rejects.toThrow(/manifest mismatch.*engine/)
  })

  test("an unterminated final line throws, naming the log and the recovery", () => {
    const log = tempLog()
    writeFileSync(log, headerLine("abc", measurementManifest(), C3_JOB) + recordLine(-60) + '{"level":-59')
    expect(() => readJobLog(log, jobLevels(C3_JOB))).toThrow(/unterminated.*truncate/s)
  })

  test("readJobLog rejects a duplicate level and a level outside the job", () => {
    const dup = tempLog()
    writeFileSync(dup, headerLine("abc", measurementManifest(), C3_JOB) + recordLine(-60) + recordLine(-60))
    expect(() => readJobLog(dup, jobLevels(C3_JOB))).toThrow(/duplicate level -60/)
    const foreign = tempLog()
    writeFileSync(foreign, headerLine("abc", measurementManifest(), C3_JOB) + recordLine(-59.5))
    expect(() => readJobLog(foreign, jobLevels(C3_JOB))).toThrow(/level -59\.5 is not a level/)
  })

  test("runJob refuses, before writing a header, when the source differs from the launch commit", async () => {
    const log = tempLog()
    const deps = {
      measure: async () => POINT, measureStep: noStep, path: log, manifest: measurementManifest,
      assertSource: (commit: string) => { throw new Error(`measurement files differ from launch commit ${commit}: bun.lock`) },
    }
    await expect(runJob(C3_JOB, "def", deps)).rejects.toThrow(/measurement files differ from launch commit def: bun\.lock/)
    expect(existsSync(log)).toBe(false)
  })

  test("readJobLog throws naming a malformed line", () => {
    const log = tempLog()
    writeFileSync(log, headerLine("abc", measurementManifest(), C3_JOB) + recordLine(-60) + "{not json\n")
    expect(() => readJobLog(log, jobLevels(C3_JOB))).toThrow(/line 3/)
  })
})

describe("runJob", () => {
  test("a log with every level but one logged runs exactly one measurement, keeps the header's commit, writes .done", async () => {
    const log = tempLog()
    const levels = jobLevels(C3_JOB)
    let text = headerLine("abc", measurementManifest(), C3_JOB)
    for (const level of levels.slice(0, -1)) text += recordLine(level)
    writeFileSync(log, text)
    const calls: number[] = []
    const deps = {
      measure: async (_v: string, _p: unknown, _hz: number, rms: number) => { calls.push(rms); return POINT },
      measureStep: noStep,
      path: log,
      manifest: measurementManifest,
      assertSource: () => {},
    }
    await runJob(C3_JOB, "def", deps)
    expect(calls.length).toBe(1)
    expect(calls[0]).toBeCloseTo(10 ** (9.5 / 20), 12)
    const read = readJobLog(log, jobLevels(C3_JOB))
    expect(read.launchCommit).toBe("abc")
    expect(read.records.length).toBe(71)
    expect(existsSync(`${log}.done`)).toBe(true)
    expect(readFileSync(log, "utf8").split("\n").filter((l) => l !== "").length).toBe(72)
  })

  test("a fresh job writes the header with the launch commit", async () => {
    const log = tempLog()
    const job: Job = { kind: "c4", variant: "stock", perturbation: "nominal", frequencyHz: 20 }
    const deps = { measure: async () => POINT, measureStep: noStep, path: log, manifest: measurementManifest, assertSource: () => {} }
    await runJob(job, "def", deps)
    const read = readJobLog(log, jobLevels(C3_JOB))
    expect(read.launchCommit).toBe("def")
    expect(read.records.length).toBe(5)
  })

  test("a level record the reader would refuse (a non-finite value) throws, naming the log and level, and is not appended", async () => {
    const log = tempLog()
    const job: Job = { kind: "c4", variant: "stock", perturbation: "nominal", frequencyHz: 20 }
    const deps = {
      measure: async () => ({ ...POINT, outputRms: Number.POSITIVE_INFINITY }), measureStep: noStep,
      path: log, manifest: measurementManifest, assertSource: () => {},
    }
    await expect(runJob(job, "def", deps)).rejects.toThrow(/job\.jsonl.*level -50.*refuse/)
    expect(readFileSync(log, "utf8").split("\n").filter((l) => l !== "").length).toBe(1)
    expect(existsSync(`${log}.done`)).toBe(false)
  })
})

describe("settledLevel against the refit G4 record", () => {
  test("stock at -45 dBV, 1 kHz, agrees within 0.05 dB", async () => {
    const point = await settledLevel("stock", NOMINAL, 1000, 10 ** (-45 / 20))
    const g4: unknown = JSON.parse(readFileSync("circuits/cat22/fit/g4-sim-boost-refit.json", "utf8"))
    if (typeof g4 !== "object" || g4 === null || !("records" in g4) || !Array.isArray(g4.records)) throw new Error("bad g4 file")
    const rec: unknown = g4.records.find((r: unknown) =>
      typeof r === "object" && r !== null && "config" in r && r.config === "on" && "level" in r && r.level === 6)
    if (typeof rec !== "object" || rec === null || !("point" in rec) || typeof rec.point !== "object" || rec.point === null
      || !("outputRms" in rec.point) || typeof rec.point.outputRms !== "number") throw new Error("no g4 record")
    expect(point.settled).toBe(true)
    expect(Math.abs(20 * Math.log10(point.outputRms / rec.point.outputRms))).toBeLessThan(0.05)
  }, 120_000)
})
