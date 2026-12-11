import { describe, expect, test } from "bun:test"
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import * as path from "node:path"
import { NOMINAL } from "../../circuits/cat22/reference/network.ts"
import { measurementManifest, readLog } from "../../tools/cat22-reference/job-log.ts"
import { jobRecordKeys, planJobs, runJob } from "../../tools/cat22-reference/jobs.ts"
import type { Job, RunDeps } from "../../tools/cat22-reference/jobs.ts"
import type { SettledPoint } from "../../tools/cat22-reference/settled.ts"
import {
  C6_RECORD_SCHEMA, C6_SEQUENCES, c6RecordKey, c6Steps, classifyCrossing, envelope, measureStep, relativeSpread, stepTimes, validTime, withSavedNodes,
} from "../../tools/cat22-reference/timing.ts"
import type { C6Record, C6Step, Crossing, Envelope } from "../../tools/cat22-reference/timing.ts"

const HZ = 1000
const T = 1 / HZ
const AT = 0.1
const STOP = 0.5
const PRE = 0.01
const FINAL = 0.03

// A synthetic envelope: one value per whole cycle, at the cycle midpoint, from 40 cycles
// before the step to the stop.
function synthetic(rms: (t: number) => number, stop = STOP): Envelope {
  const first = Math.round((AT - 40 * T) * HZ)
  const last = Math.round(stop * HZ)
  const t: number[] = []
  const values: number[] = []
  for (let k = first; k < last; k++) {
    const mid = (k + 0.5) * T
    t.push(mid)
    values.push(rms(mid))
  }
  return { t, rms: values }
}

function seconds(c: Crossing): number {
  if (c.seconds === null) throw new Error(`crossing ${c.status} has no seconds`)
  return c.seconds
}

const TAU = 0.01

describe("C6_SEQUENCES and the steps", () => {
  test("four sequences from -50 dBV, each with an away and a back step", () => {
    expect(C6_SEQUENCES.map((s) => s.awayDbv - s.fromDbv)).toEqual([10, 20, -10, -20])
    expect(C6_SEQUENCES.every((s) => s.fromDbv === -50)).toBe(true)
    const steps = c6Steps()
    expect(steps.length).toBe(8)
    const up20 = steps.filter((s) => s.sequence === "up20")
    expect(up20).toEqual([
      { sequence: "up20", step: "away", fromDbv: -50, toDbv: -30 },
      { sequence: "up20", step: "back", fromDbv: -30, toDbv: -50 },
    ])
  })
})

describe("envelope", () => {
  test("one per-cycle AC RMS per whole cycle, at the cycle midpoint", () => {
    const time: number[] = []
    const volts: number[] = []
    const n = 640 * 10
    for (let i = 0; i <= n; i++) {
      const t = 0.0003 + (i * 10 * T) / n
      time.push(t)
      volts.push(0.5 + (t < 0.005 ? 1 : 2) * Math.SQRT2 * Math.sin(2 * Math.PI * HZ * t))
    }
    const env = envelope({ node: "out", time, volts }, HZ)
    // The trace starts 0.3 cycles in, so its whole cycles are 1..9.
    expect(env.t.length).toBe(9)
    expect(env.t[0]).toBeCloseTo(1.5 * T, 12)
    expect(env.rms[0]).toBeCloseTo(1, 3)
    expect(env.rms[8]).toBeCloseTo(2, 3)
  })
})

describe("stepTimes", () => {
  test("an exponential with tau 10 ms gives tau ln(1/0.9) and tau ln 10, resolved, within one cycle", () => {
    const env = synthetic((t) => (t < AT ? PRE : FINAL + (PRE - FINAL) * Math.exp(-(t - AT) / TAU)))
    const r = stepTimes(env, AT, HZ)
    expect(r.raw.t10.status).toBe("resolved")
    expect(r.raw.t90.status).toBe("resolved")
    expect(Math.abs(seconds(r.raw.t10) - TAU * Math.log(1 / 0.9))).toBeLessThan(T)
    expect(Math.abs(seconds(r.raw.t90) - TAU * Math.log(10))).toBeLessThan(T)
    expect(r.settled).toBe(true)
    expect(r.resolutionLimited).toBe(false)
  })

  test("a downward exponential is timed the same way", () => {
    const env = synthetic((t) => (t < AT ? FINAL : PRE + (FINAL - PRE) * Math.exp(-(t - AT) / TAU)))
    const r = stepTimes(env, AT, HZ)
    expect(r.raw.t10.status).toBe("resolved")
    expect(Math.abs(seconds(r.raw.t90) - TAU * Math.log(10))).toBeLessThan(T)
  })

  test("direct feedthrough: raw t10 is instantaneous, afterDrive resolves the exponential", () => {
    const t0 = AT + 0.5 * T // the first whole cycle after the step
    const delta = FINAL - PRE
    const env = synthetic((t) => (t < AT ? PRE : FINAL - 0.2 * delta * Math.exp(-(t - t0) / TAU)))
    const r = stepTimes(env, AT, HZ)
    expect(r.raw.t10).toEqual({ status: "instantaneous", seconds: null })
    expect(r.raw.t90.status).toBe("resolved")
    expect(Math.abs(seconds(r.raw.t90) - (0.5 * T + TAU * Math.log(2)))).toBeLessThan(0.1 * T)
    expect(r.afterDrive.t10.status).toBe("resolved")
    expect(r.afterDrive.t90.status).toBe("resolved")
    expect(Math.abs(seconds(r.afterDrive.t10) - (0.5 * T + TAU * Math.log(1 / 0.9)))).toBeLessThan(0.1 * T)
    expect(Math.abs(seconds(r.afterDrive.t90) - (0.5 * T + TAU * Math.log(10)))).toBeLessThan(0.1 * T)
  })

  test("overshoot: an envelope that passes the final value and comes back through 90% gives multiple, first crossing", () => {
    const tau = 0.02
    const w = (2 * Math.PI) / 0.04
    const p = (x: number) => 1 - Math.exp(-x / tau) * Math.cos(w * x)
    const env = synthetic((t) => (t < AT ? PRE : PRE + (FINAL - PRE) * p(t - AT)))
    const r = stepTimes(env, AT, HZ)
    expect(r.raw.t90.status).toBe("multiple")
    let first = 0
    while (p(first) < 0.9) first += 1e-6
    expect(Math.abs(seconds(r.raw.t90) - first)).toBeLessThan(T)
    expect(r.raw.t10.status).toBe("resolved")
  })

  test("unsettled: an envelope still moving at the stop gives settled false", () => {
    const env = synthetic((t) => (t < AT ? PRE : FINAL + (PRE - FINAL) * Math.exp(-(t - AT) / 1)))
    const r = stepTimes(env, AT, HZ)
    expect(r.settled).toBe(false)
  })

  test("a threshold the envelope never reaches gives none", () => {
    // Progress (0 at the pre-step value, 1 at the final value) that stays below 0.9.
    expect(classifyCrossing([0.05, 0.2, 0.5, 0.7, 0.8], [0, 1, 2, 3, 4], 0.9)).toEqual({ status: "none", seconds: null })
    const resolved = classifyCrossing([0.05, 0.2, 0.5], [0, 1, 2], 0.1)
    expect(resolved.status).toBe("resolved")
    expect(seconds(resolved)).toBeCloseTo(1 / 3, 12)
    expect(classifyCrossing([0.2, 0.5], [0, 1], 0.1)).toEqual({ status: "instantaneous", seconds: null })
  })

  test("resolution: a t10-t90 span of 2 cycles is resolutionLimited, 3.3 cycles is not", () => {
    // A linear ramp whose 10% point falls on a cycle value (x = 0, the fourth cycle after the
    // step), so the clamped ends do not bend the interpolated crossings.
    const ramp = (perCycle: number) => (t: number) => {
      const x = (t - (AT + 3.5 * T)) / T
      return t < AT ? PRE : PRE + (FINAL - PRE) * Math.min(1, Math.max(0, 0.1 + x * perCycle))
    }
    const short = stepTimes(synthetic(ramp(0.4)), AT, HZ)
    expect(short.raw.t10.status).toBe("resolved")
    expect(short.raw.t90.status).toBe("resolved")
    expect(seconds(short.raw.t90) - seconds(short.raw.t10)).toBeCloseTo(2 * T, 9)
    expect(short.resolutionLimited).toBe(true)
    expect(stepTimes(synthetic(ramp(0.25)), AT, HZ).resolutionLimited).toBe(false)
  })

  test("a step with no change throws", () => {
    expect(() => stepTimes(synthetic(() => PRE), AT, HZ)).toThrow(/no change to time/)
  })

  test("the deck saves only the read node, before its .tran line", () => {
    const deck = "* title\nR1 a b 1k\n.tran 1e-6 1 0 1e-6\n.end"
    expect(withSavedNodes(deck, ["pin_4"])).toBe("* title\nR1 a b 1k\n.save v(pin_4)\n.tran 1e-6 1 0 1e-6\n.end")
    expect(() => withSavedNodes("* title\n.end", ["pin_4"])).toThrow(/one \.tran line/)
    expect(() => withSavedNodes(".tran 1 2\n.tran 1 2\n.end", ["pin_4"])).toThrow(/one \.tran line/)
    expect(() => withSavedNodes(".save v(x)\n.tran 1 2\n.end", ["pin_4"])).toThrow(/already/)
  })

  test("a step between equal levels throws before simulating", async () => {
    const flat: C6Step = { sequence: "flat", step: "away", fromDbv: -50, toDbv: -50 }
    await expect(measureStep("stock", NOMINAL, HZ, flat)).rejects.toThrow(/no change to time/)
  })
})

function crossing(status: Crossing["status"], s: number | null): Crossing {
  return { status, seconds: s }
}

function rec(t90: Crossing, over: Partial<C6Record> = {}): C6Record {
  return {
    sequence: "up10", step: "away", fromDbv: -50, toDbv: -40,
    raw: { t10: crossing("resolved", 0.001), t90 },
    afterDrive: { t10: crossing("resolved", 0.001), t90 },
    preSettled: true, preRelativeChange: 0, settled: true, relativeChange: 0, resolutionLimited: false,
    finalRms: 0.03, wallSeconds: 0, ...over,
  }
}

describe("validity and relative spread", () => {
  test("a valid time is resolved, pre-settled, settled and not resolution-limited", () => {
    expect(validTime(rec(crossing("resolved", 0.02)), "t90")).toEqual({ valid: true, seconds: 0.02 })
    expect(validTime(rec(crossing("multiple", 0.02)), "t90").valid).toBe(false)
    expect(validTime(rec(crossing("resolved", 0.02), { preSettled: false }), "t90").valid).toBe(false)
    expect(validTime(rec(crossing("resolved", 0.02), { settled: false }), "t90").valid).toBe(false)
    expect(validTime(rec(crossing("resolved", 0.02), { resolutionLimited: true }), "t90").valid).toBe(false)
  })

  test("relative spread is the largest deviation over the nominal time", () => {
    const s = relativeSpread(rec(crossing("resolved", 0.02)), [rec(crossing("resolved", 0.022)), rec(crossing("resolved", 0.019))], "t90")
    expect(s.reason).toBeNull()
    expect(s.value).toBeCloseTo(0.1, 12)
  })

  test("relative spread is null with a reason when the nominal time is instantaneous, none or zero", () => {
    const others = [rec(crossing("resolved", 0.02))]
    const inst = relativeSpread(rec(crossing("instantaneous", null)), others, "t90")
    expect(inst.value).toBeNull()
    expect(inst.reason).toMatch(/nominal.*instantaneous/)
    const none = relativeSpread(rec(crossing("none", null)), others, "t90")
    expect(none.value).toBeNull()
    expect(none.reason).toMatch(/nominal.*none/)
    const zero = relativeSpread(rec(crossing("resolved", 0)), others, "t90")
    expect(zero.value).toBeNull()
    expect(zero.reason).toMatch(/nominal.*zero/)
  })

  test("relative spread is null with a reason when a perturbed time is invalid", () => {
    const s = relativeSpread(rec(crossing("resolved", 0.02)), [rec(crossing("multiple", 0.03))], "t90")
    expect(s.value).toBeNull()
    expect(s.reason).toMatch(/multiple/)
  })
})

// The C6 routing through the resumable job runner.

const C6_JOB: Job = { kind: "c6", variant: "stock", perturbation: "nominal", frequencyHz: 1000 }

const POINT: SettledPoint = {
  inputRms: 1, outputRms: 2, outputMean: 0, settled: true, relativeChange: 0, stopSeconds: 0.5, wallSeconds: 0,
}

function recordFor(step: C6Step): C6Record {
  return rec(crossing("resolved", 0.02), { sequence: step.sequence, step: step.step, fromDbv: step.fromDbv, toDbv: step.toDbv })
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
    const read = readLog(log, C6_RECORD_SCHEMA)
    expect(read.launchCommit).toBe("def")
    expect(read.records.length).toBe(8)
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
    expect(readLog(log, C6_RECORD_SCHEMA).launchCommit).toBe("abc")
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
})
