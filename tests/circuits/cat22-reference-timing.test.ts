import { describe, expect, test } from "bun:test"
import { NOMINAL } from "../../circuits/cat22/reference/network.ts"
import {
  C6_SEQUENCES, c6Steps, classifyCrossing, envelope, measureStep, relativeSpread, stepRecord, stepTimes, validTime,
  windowMean, withSavedNodes,
} from "../../tools/cat22-reference/timing.ts"
import type { C6Step, Crossing, Envelope } from "../../tools/cat22-reference/timing.ts"
import { crossing, fakeRecord, measureOf } from "./cat22-c6-records.ts"

const HZ = 1000
const T = 1 / HZ
const AT = 0.1
const STOP = 0.5
const PRE = 0.01
const FINAL = 0.03
const TAU = 0.01
const UP: C6Step = { sequence: "up10", step: "away", fromDbv: -50, toDbv: -40 }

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

// A synthetic pin 4 trace, 64 samples per cycle, from 41 cycles before the step to the stop:
// a sine of RMS rms(t) riding on dc(t).
function trace(rms: (t: number) => number, dc: (t: number) => number = () => 0) {
  const time: number[] = []
  const volts: number[] = []
  const first = Math.round((AT - 41 * T) * HZ * 64)
  const last = Math.round(STOP * HZ * 64)
  for (let i = first; i <= last; i++) {
    const t = i * (T / 64)
    time.push(t)
    volts.push(dc(t) + rms(t) * Math.SQRT2 * Math.sin(2 * Math.PI * HZ * t))
  }
  return { node: "pin_4", time, volts }
}

const exponential = (t: number) => (t < AT ? PRE : FINAL + (PRE - FINAL) * Math.exp(-(t - AT) / TAU))

function seconds(c: Crossing): number {
  if (c.seconds === null) throw new Error(`crossing ${c.status} has no seconds`)
  return c.seconds
}

describe("C6_SEQUENCES and the steps", () => {
  test("four sequences from -50 dBV, each with an away and a back step", () => {
    expect(C6_SEQUENCES.map((s) => s.awayDbv - s.fromDbv)).toEqual([10, 20, -10, -20])
    expect(C6_SEQUENCES.every((s) => s.fromDbv === -50)).toBe(true)
    const steps = c6Steps()
    expect(steps.length).toBe(8)
    expect(steps.filter((s) => s.sequence === "up20")).toEqual([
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
    const r = stepTimes(synthetic(exponential), AT, HZ)
    expect(r.raw.t10.status).toBe("resolved")
    expect(r.raw.t90.status).toBe("resolved")
    expect(Math.abs(seconds(r.raw.t10) - TAU * Math.log(1 / 0.9))).toBeLessThan(T)
    expect(Math.abs(seconds(r.raw.t90) - TAU * Math.log(10))).toBeLessThan(T)
    expect(r.raw.resolutionLimited).toBe(false)
    expect(r.peakProgress).toBeLessThanOrEqual(1 + 1e-9)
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
    const r = stepTimes(synthetic((t) => (t < AT ? PRE : FINAL - 0.2 * delta * Math.exp(-(t - t0) / TAU))), AT, HZ)
    expect(r.raw.t10).toEqual({ status: "instantaneous", seconds: null })
    expect(r.raw.t90.status).toBe("resolved")
    expect(Math.abs(seconds(r.raw.t90) - (0.5 * T + TAU * Math.log(2)))).toBeLessThan(0.1 * T)
    expect(r.afterDrive.t10.status).toBe("resolved")
    expect(r.afterDrive.t90.status).toBe("resolved")
    expect(Math.abs(seconds(r.afterDrive.t10) - (0.5 * T + TAU * Math.log(1 / 0.9)))).toBeLessThan(0.1 * T)
    expect(Math.abs(seconds(r.afterDrive.t90) - (0.5 * T + TAU * Math.log(10)))).toBeLessThan(0.1 * T)
    expect(r.raw.resolutionLimited).toBe(false)
    expect(r.afterDrive.resolutionLimited).toBe(false)
  })

  test("ringing: an envelope that passes the final value and comes back through 90% gives multiple, first crossing", () => {
    const tau = 0.02
    const w = (2 * Math.PI) / 0.04
    const p = (x: number) => 1 - Math.exp(-x / tau) * Math.cos(w * x)
    const r = stepTimes(synthetic((t) => (t < AT ? PRE : PRE + (FINAL - PRE) * p(t - AT))), AT, HZ)
    expect(r.raw.t90.status).toBe("multiple")
    let first = 0
    while (p(first) < 0.9) first += 1e-6
    expect(Math.abs(seconds(r.raw.t90) - first)).toBeLessThan(T)
    expect(r.raw.t10.status).toBe("resolved")
  })

  test("plain overshoot: past 100% and never back below 90% is resolved, with peakProgress over 1", () => {
    const p = (x: number) => 1 - Math.exp(-x / TAU) + 0.5 * (1 - Math.exp(-x / TAU)) * Math.exp(-x / (5 * TAU))
    const r = stepTimes(synthetic((t) => (t < AT ? PRE : PRE + (FINAL - PRE) * p(t - AT))), AT, HZ)
    expect(r.raw.t90.status).toBe("resolved")
    expect(r.peakProgress).toBeGreaterThan(1.1)
  })

  test("a threshold the envelope never reaches gives none", () => {
    // Progress (0 at the pre-step value, 1 at the final value) that stays below 0.9.
    expect(classifyCrossing([0.05, 0.2, 0.5, 0.7, 0.8], [0, 1, 2, 3, 4], 0.9)).toEqual({ status: "none", seconds: null })
    const resolved = classifyCrossing([0.05, 0.2, 0.5], [0, 1, 2], 0.1)
    expect(resolved.status).toBe("resolved")
    expect(seconds(resolved)).toBeCloseTo(1 / 3, 12)
    expect(classifyCrossing([0.2, 0.5], [0, 1], 0.1)).toEqual({ status: "instantaneous", seconds: null })
  })

  test("resolution: a t10-t90 span of 2 cycles is resolutionLimited in each measure, 3.3 cycles is not", () => {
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
    expect(short.raw.resolutionLimited).toBe(true)
    expect(short.afterDrive.resolutionLimited).toBe(true)
    const long = stepTimes(synthetic(ramp(0.25)), AT, HZ)
    expect(long.raw.resolutionLimited).toBe(false)
    expect(long.afterDrive.resolutionLimited).toBe(false)
  })

  test("a step with no change throws", () => {
    expect(() => stepTimes(synthetic(() => PRE), AT, HZ)).toThrow(/no change to time/)
  })
})

describe("stepRecord on a trace", () => {
  const timing = { atSeconds: AT, stopSeconds: STOP }

  test("a settled exponential: settled both sides, times resolved, the envelope stored", () => {
    const r = stepRecord(UP, trace(exponential), HZ, timing, 1)
    expect(r.preSettled).toBe(true)
    expect(r.settled).toBe(true)
    expect(r.raw.t10.status).toBe("resolved")
    expect(Math.abs(seconds(r.raw.t90) - TAU * Math.log(10))).toBeLessThan(T)
    expect(r.envelope.rms.length).toBe(40 + 400)
    expect(r.envelope.firstSeconds).toBeCloseTo(AT - 39.5 * T, 12)
    expect(r.envelope.periodSeconds).toBe(T)
    expect(r.envelope.rms[0]).toBeCloseTo(PRE, 4)
    expect(r.finalRms).toBeCloseTo(FINAL, 4)
    expect(r.wallSeconds).toBe(1)
  })

  test("an envelope still moving at the stop gives settled false", () => {
    const slow = (t: number) => (t < AT ? PRE : FINAL + (PRE - FINAL) * Math.exp(-(t - AT) / 1))
    const r = stepRecord(UP, trace(slow), HZ, timing, 0)
    expect(r.preSettled).toBe(true)
    expect(r.settled).toBe(false)
    expect(r.relativeChange).toBeGreaterThan(0.002)
  })

  test("DC drift after the step is not settled, though the per-cycle envelope means agree", () => {
    const drift = (t: number) => (t < AT ? 0 : 4 * (t - AT) ** 2)
    const r = stepRecord(UP, trace(exponential, drift), HZ, timing, 0)
    expect(r.settled).toBe(false)
    expect(r.relativeChange).toBeGreaterThan(0.002)
    // The statistic the rule does not use: the mean of per-cycle AC RMS, last two windows.
    const env: Envelope = { t: r.envelope.rms.map((_, k) => r.envelope.firstSeconds + k * T), rms: r.envelope.rms }
    const later = windowMean(env, STOP, HZ)
    const earlier = windowMean(env, STOP - 20 * T, HZ)
    expect(Math.abs(later - earlier) / later).toBeLessThan(0.002)
  })

  test("a pre-step level still moving at the step gives preSettled false, and the record is kept", () => {
    const rising = (t: number) => (t < AT ? PRE * (1 + 0.5 * t) : exponential(t))
    const r = stepRecord(UP, trace(rising), HZ, timing, 0)
    expect(r.preSettled).toBe(false)
    expect(r.preRelativeChange).toBeGreaterThan(0.002)
  })
})

describe("the deck and the run", () => {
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

describe("validity and relative spread", () => {
  const ok = crossing("resolved", 0.02)

  test("a valid time is resolved, pre-settled, settled and not resolution-limited, per measure", () => {
    expect(validTime(fakeRecord(ok), "raw", "t90")).toEqual({ valid: true, seconds: 0.02 })
    expect(validTime(fakeRecord(crossing("multiple", 0.02)), "raw", "t90").valid).toBe(false)
    expect(validTime(fakeRecord(ok, { preSettled: false }), "raw", "t90").valid).toBe(false)
    expect(validTime(fakeRecord(ok, { settled: false }), "raw", "t90").valid).toBe(false)
    expect(validTime(fakeRecord(ok, { raw: measureOf(ok, true) }), "raw", "t90").valid).toBe(false)
    const feedthrough = fakeRecord(ok, { raw: measureOf(crossing("instantaneous", null)), afterDrive: measureOf(ok) })
    expect(validTime(feedthrough, "raw", "t90").valid).toBe(false)
    expect(validTime(feedthrough, "afterDrive", "t90")).toEqual({ valid: true, seconds: 0.02 })
    expect(validTime(fakeRecord(ok, { afterDrive: measureOf(ok, true) }), "afterDrive", "t90").valid).toBe(false)
    expect(validTime(fakeRecord(ok, { afterDrive: measureOf(ok, true) }), "raw", "t90").valid).toBe(true)
  })

  test("relative spread is the largest deviation over the nominal time", () => {
    const s = relativeSpread(fakeRecord(ok), [fakeRecord(crossing("resolved", 0.022)), fakeRecord(crossing("resolved", 0.019))], "raw", "t90")
    expect(s.reason).toBeNull()
    expect(s.value).toBeCloseTo(0.1, 12)
  })

  test("relative spread is null with a reason when the nominal time is instantaneous, none or zero", () => {
    const others = [fakeRecord(ok)]
    const inst = relativeSpread(fakeRecord(crossing("instantaneous", null)), others, "raw", "t90")
    expect(inst.value).toBeNull()
    expect(inst.reason).toMatch(/nominal.*instantaneous/)
    const none = relativeSpread(fakeRecord(crossing("none", null)), others, "raw", "t90")
    expect(none.value).toBeNull()
    expect(none.reason).toMatch(/nominal.*none/)
    const zero = relativeSpread(fakeRecord(crossing("resolved", 0)), others, "afterDrive", "t90")
    expect(zero.value).toBeNull()
    expect(zero.reason).toMatch(/nominal afterDrive t90 is zero/)
  })

  test("relative spread is null with a reason when a perturbed time is invalid", () => {
    const s = relativeSpread(fakeRecord(ok), [fakeRecord(crossing("multiple", 0.03))], "raw", "t90")
    expect(s.value).toBeNull()
    expect(s.reason).toMatch(/multiple/)
  })
})
