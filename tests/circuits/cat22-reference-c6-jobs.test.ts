// The C6 routing through the resumable job runner, and the strict C6 record schema.
import { describe, expect, test } from "bun:test"
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import * as path from "node:path"
import { measurementManifest, readLog } from "../../tools/cat22-reference/job-log.ts"
import { jobRecordKeys, planJobs, runJob } from "../../tools/cat22-reference/jobs.ts"
import type { Job, RunDeps } from "../../tools/cat22-reference/jobs.ts"
import type { SettledPoint } from "../../tools/cat22-reference/settled.ts"
import { c6RecordKey, c6RecordSchema, c6Steps } from "../../tools/cat22-reference/timing.ts"
import type { C6Step } from "../../tools/cat22-reference/timing.ts"
import { recordFor, storedEnvelope } from "./cat22-c6-records.ts"

const C6_JOB: Job = { kind: "c6", variant: "stock", perturbation: "nominal", frequencyHz: 1000 }
const SCHEMA = c6RecordSchema(1000)

const POINT: SettledPoint = {
  inputRms: 1, outputRms: 2, outputMean: 0, settled: true, relativeChange: 0, stopSeconds: 0.5, wallSeconds: 0,
}

function tempLog(): string {
  return path.join(mkdtempSync(path.join(tmpdir(), "cat22-c6-")), "job.jsonl")
}

function header(job: Job): string {
  return `${JSON.stringify({ launchCommit: "abc", manifest: measurementManifest(), job })}\n`
}

function line(step: C6Step): string {
  return `${JSON.stringify(recordFor(step))}\n`
}

interface Calls { readonly steps: string[]; readonly events: string[] }

function deps(log: string, calls: Calls): RunDeps {
  return {
    measure: async () => { throw new Error("a C6 job must not take a level measurement") },
    measureStep: async (_v, _p, _hz, step) => {
      calls.steps.push(c6RecordKey(step))
      calls.events.push("measure")
      return recordFor(step)
    },
    path: log,
    manifest: measurementManifest,
    assertSource: () => { calls.events.push("assert") },
  }
}

describe("C6 jobs in the runner", () => {
  test("planJobs holds 28 C6 jobs, and each C6 log plans 8 records", () => {
    const c6 = planJobs().filter((j) => j.kind === "c6")
    expect(c6.length).toBe(28)
    for (const job of c6) {
      const keys = jobRecordKeys(job)
      expect(keys.length).toBe(8)
      expect(new Set(keys).size).toBe(8)
    }
  })

  test("a fresh C6 job writes the header, 8 step records and .done, asserting the source before each write", async () => {
    const log = tempLog()
    const calls: Calls = { steps: [], events: [] }
    await runJob(C6_JOB, "def", deps(log, calls))
    expect(calls.steps).toEqual(c6Steps().map(c6RecordKey))
    expect(calls.events).toEqual(["assert", ...Array.from({ length: 8 }, () => ["assert", "measure"]).flat()])
    const read = readLog(log, SCHEMA)
    expect(read.launchCommit).toBe("def")
    expect(read.records.length).toBe(8)
    expect(read.records[0]?.envelope.rms.length).toBe(4040)
    expect(read.job).toEqual({ ...C6_JOB })
    expect(existsSync(`${log}.done`)).toBe(true)
  })

  test("a resumed C6 log runs only the missing step and keeps the header's commit", async () => {
    const log = tempLog()
    const steps = c6Steps()
    writeFileSync(log, header(C6_JOB) + steps.slice(0, 7).map(line).join(""))
    const calls: Calls = { steps: [], events: [] }
    await runJob(C6_JOB, "def", deps(log, calls))
    expect(calls.steps).toEqual([c6RecordKey(steps[7])])
    expect(readLog(log, SCHEMA).launchCommit).toBe("abc")
    expect(readFileSync(log, "utf8").split("\n").filter((l) => l !== "").length).toBe(9)
  })

  test("a C6 log with a duplicate or a foreign step, or an unterminated line, is refused", async () => {
    const steps = c6Steps()
    const dup = tempLog()
    writeFileSync(dup, header(C6_JOB) + line(steps[0]) + line(steps[0]))
    await expect(runJob(C6_JOB, "def", deps(dup, { steps: [], events: [] }))).rejects.toThrow(/duplicate step up10\/away/)
    const foreign = tempLog()
    writeFileSync(foreign, header(C6_JOB) + line({ ...steps[0], sequence: "up30" }))
    await expect(runJob(C6_JOB, "def", deps(foreign, { steps: [], events: [] }))).rejects.toThrow(/step up30\/away is not a step of this job/)
    const level = tempLog()
    writeFileSync(level, header(C6_JOB) + `${JSON.stringify({ level: -50, point: POINT })}\n`)
    await expect(runJob(C6_JOB, "def", deps(level, { steps: [], events: [] }))).rejects.toThrow(/line 2: not a step record/)
    const cut = tempLog()
    writeFileSync(cut, header(C6_JOB) + line(steps[0]) + '{"sequence":"up10"')
    await expect(runJob(C6_JOB, "def", deps(cut, { steps: [], events: [] }))).rejects.toThrow(/unterminated.*truncate/s)
  })

  test("a C6 job refuses, before writing a header, when the source differs from the launch commit", async () => {
    const log = tempLog()
    const refusing: RunDeps = {
      ...deps(log, { steps: [], events: [] }),
      assertSource: (commit) => { throw new Error(`measurement files differ from launch commit ${commit}: bun.lock`) },
    }
    await expect(runJob(C6_JOB, "def", refusing)).rejects.toThrow(/differ from launch commit def/)
    expect(existsSync(log)).toBe(false)
  })

  test("a C6 record the reader would refuse (a non-finite value) throws, naming the log and step, and is not appended", async () => {
    const log = tempLog()
    const broken: RunDeps = {
      ...deps(log, { steps: [], events: [] }),
      measureStep: async (_v, _p, _hz, step) => ({ ...recordFor(step), relativeChange: Number.NaN }),
    }
    await expect(runJob(C6_JOB, "def", broken)).rejects.toThrow(/job\.jsonl.*step up10\/away.*refuse/)
    expect(readFileSync(log, "utf8").split("\n").filter((l) => l !== "").length).toBe(1)
    expect(existsSync(`${log}.done`)).toBe(false)
  })
})

describe("the C6 record schema", () => {
  const step = c6Steps()[0]

  test("accepts a whole record, and refuses a short, shifted or wrong-frequency envelope", () => {
    const good = recordFor(step)
    expect(SCHEMA.is(JSON.parse(JSON.stringify(good)))).toBe(true)
    expect(SCHEMA.is({ ...good, envelope: storedEnvelope(1000, 4039) })).toBe(false)
    expect(SCHEMA.is({ ...good, envelope: { ...good.envelope, firstSeconds: good.envelope.firstSeconds + 0.001 } })).toBe(false)
    expect(SCHEMA.is({ ...good, envelope: storedEnvelope(5000) })).toBe(false)
    expect(c6RecordSchema(5000).is({ ...good, envelope: storedEnvelope(5000) })).toBe(true)
  })

  test("refuses a missing peakProgress, a measure without resolutionLimited, and a resolved crossing without seconds", () => {
    const good = recordFor(step)
    const { peakProgress: _dropped, ...noPeak } = good
    expect(SCHEMA.is(noPeak)).toBe(false)
    const { resolutionLimited: _r, ...rawNoFlag } = good.raw
    expect(SCHEMA.is({ ...good, raw: rawNoFlag })).toBe(false)
    expect(SCHEMA.is({ ...good, raw: { ...good.raw, t90: { status: "resolved", seconds: null } } })).toBe(false)
    expect(SCHEMA.is({ ...good, raw: { ...good.raw, t90: { status: "instantaneous", seconds: 0.01 } } })).toBe(false)
  })
})
