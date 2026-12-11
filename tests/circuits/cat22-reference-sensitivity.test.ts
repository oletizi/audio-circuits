import { describe, expect, test } from "bun:test"
import type { FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { mergeCurves, overlap, refinedCurve } from "../../tools/cat22-reference/g4-refined.ts"
import type { JobRecord } from "../../tools/cat22-reference/job-log.ts"
import { phaseSensitivity, timingSensitivity, wrapDeg } from "../../tools/cat22-reference/sensitivity.ts"
import type { TimingJob } from "../../tools/cat22-reference/sensitivity.ts"
import { c6Steps } from "../../tools/cat22-reference/timing.ts"
import type { C6Record, Crossing, Measure } from "../../tools/cat22-reference/timing.ts"

const IDS = ["nominal", "leakage-x0.1", "leakage-x10", "vto-2", "vto-4", "idss-1", "idss-2"]

const resolved = (seconds: number): Crossing => ({ status: "resolved", seconds })
const instantaneous: Crossing = { status: "instantaneous", seconds: null }
const m = (t10: Crossing, t90: Crossing, resolutionLimited = false): Measure => ({ t10, t90, resolutionLimited })

// afterDrive t10 = 1 ms x scale, t90 = 20 ms x scale; raw always instantaneous.
function records(scale: number, over: Partial<C6Record> = {}): C6Record[] {
  return c6Steps().map((step) => ({
    ...step, raw: m(instantaneous, instantaneous), afterDrive: m(resolved(0.001 * scale), resolved(0.02 * scale)),
    peakProgress: 1.5, preSettled: true, preRelativeChange: 0, settled: true, relativeChange: 0, finalRms: 0.01,
    envelope: { firstSeconds: 0, periodSeconds: 0.001, rms: [] }, wallSeconds: 0, ...over,
  }))
}

const SCALES: Readonly<Record<string, number>> = {
  nominal: 1, "leakage-x0.1": 1.02, "leakage-x10": 0.95, "vto-2": 1.1, "vto-4": 0.99, "idss-1": 1, "idss-2": 1.03,
}

function jobs(over: (id: string) => Partial<C6Record> = () => ({})): TimingJob[] {
  return IDS.map((id) => ({ variant: "stock", frequencyHz: 1000, perturbation: id, records: records(SCALES[id] ?? 1, over(id)) }))
}

describe("timing sensitivity", () => {
  test("no raw time is valid: every raw spread is undefined and nothing is proposed from raw", () => {
    const t = timingSensitivity(jobs(), IDS)
    const raw = t.summary.find((s) => s.measure === "raw")
    expect(raw?.valid).toBe(0)
    expect(raw?.excluded).toBe(7 * 8 * 2)
    expect(raw?.spreadsComputed).toBe(0)
    expect(raw?.proposedPercent).toBeNull()
    expect(Object.keys(raw?.exclusionsByReason ?? {})).toEqual([expect.stringMatching(/^instantaneous/)])
    const spread = t.spreads.find((s) => s.measure === "raw")
    expect(spread?.spread).toBeNull()
    expect(spread?.reason).toMatch(/^nominal raw t10 is instantaneous/)
    expect(spread?.excluded).toHaveLength(7)
  })

  test("afterDrive spread is the largest |p - n| / n over valid times; range is (max - min) / n", () => {
    const t = timingSensitivity(jobs(), IDS)
    const s = t.spreads.find((x) => x.measure === "afterDrive" && x.threshold === "t90" && x.sequence === "up10" && x.step === "away")
    expect(s?.spread).toBeCloseTo(0.1, 12)
    expect(s?.range).toBeCloseTo(0.15, 12)
    expect(s?.perturbedValid).toBe(6)
    const ad = t.summary.find((x) => x.measure === "afterDrive")
    expect(ad?.largestSpread?.value).toBeCloseTo(0.1, 12)
    expect(ad?.proposedPercent).toBeNull()
    expect(ad?.validCyclesAfterStep?.min).toBeCloseTo(0.95, 9)
    expect(ad?.validCyclesAfterStep?.max).toBeCloseTo(22, 9)
    expect(t.summary.find((x) => x.measure === "raw")?.validCyclesAfterStep).toBeNull()
    expect(ad?.label).toMatch(/diagnostic/)
  })

  test("an invalid perturbed time is excluded with its reason, and the spread uses the rest", () => {
    const t = timingSensitivity(jobs((id) => (id === "vto-2" ? { settled: false } : {})), IDS)
    const s = t.spreads.find((x) => x.measure === "afterDrive" && x.threshold === "t10" && x.sequence === "down20" && x.step === "back")
    expect(s?.perturbedValid).toBe(5)
    expect(s?.excluded).toEqual([{ perturbation: "vto-2", reason: expect.stringMatching(/post-step level did not settle/) }])
    expect(s?.spread).toBeCloseTo(0.05, 12)
    const ad = t.summary.find((x) => x.measure === "afterDrive")
    expect(ad?.exclusionsByReason).toEqual({ "the post-step level did not settle": 16 })
    expect(ad?.largestSpread?.value).toBeCloseTo(0.05, 12)
  })

  test("a resolution-limited nominal leaves the spread undefined with the reason", () => {
    const t = timingSensitivity(jobs((id) => (id === "nominal" ? { afterDrive: m(resolved(0.0006), resolved(0.0014), true) } : {})), IDS)
    const s = t.spreads.find((x) => x.measure === "afterDrive")
    expect(s?.spread).toBeNull()
    expect(s?.reason).toMatch(/nominal afterDrive t10: resolution-limited/)
  })

  test("a missing perturbation throws, naming the group", () => {
    expect(() => timingSensitivity(jobs().filter((j) => j.perturbation !== "idss-1"), IDS)).toThrow(/stock 1000 Hz/)
  })

  test("a raw proposal is rounded up to a whole percent", () => {
    const scale = (id: string): number => (id === "vto-2" ? 1.0731 : 1)
    const t = timingSensitivity(jobs((id) => ({ raw: m(resolved(0.004 * scale(id)), resolved(0.04 * scale(id))) })), IDS)
    const raw = t.summary.find((x) => x.measure === "raw")
    expect(raw?.largestSpread?.value).toBeCloseTo(0.0731, 9)
    expect(raw?.proposedPercent).toBe(8)
  })

  test("afterDrive, a diagnostic, carries no proposal", () => {
    const t = timingSensitivity(jobs(), IDS)
    const ad = t.summary.find((x) => x.measure === "afterDrive")
    expect(ad?.largestSpread).not.toBeNull()
    expect(ad?.proposedPercent).toBeNull()
  })

  test("a raw t90 under 3 cycles with an instantaneous t10 is excluded by the partner rule", () => {
    const t = timingSensitivity(jobs(() => ({ raw: m(instantaneous, resolved(0.0012)) })), IDS)
    const raw = t.summary.find((x) => x.measure === "raw")
    expect(raw?.valid).toBe(0)
    expect(raw?.exclusionsByReason).toEqual({
      "instantaneous (crossed in the first cycle: the direct-path drive change, not detector motion)": 56,
      "resolution-limited: partner crossing not resolved and time under 3 cycles after the step": 56,
    })
    expect(raw?.proposedPercent).toBeNull()
    const late = timingSensitivity(jobs(() => ({ raw: m(instantaneous, resolved(0.004)) })), IDS)
    expect(late.summary.find((x) => x.measure === "raw")?.valid).toBe(56)
  })
})

function c2(rel: number[], arg: number[], delta: number[]): FixtureSeries {
  const hz = [20, 200, 2000]
  return {
    variant: "studio-trick", coordinates: {}, label: "x", internalCorrectnessOnly: false,
    columns: ["hz", "relDeg", "argNOverDDeg", "nOverTDb", "deltaDeg"],
    rows: hz.map((h, i) => [h, rel[i] ?? 0, arg[i] ?? 0, 0, delta[i] ?? 0]),
  }
}

describe("phase sensitivity", () => {
  test("wrapDeg maps into (-180, 180]", () => {
    expect(wrapDeg(359)).toBeCloseTo(-1, 12)
    expect(wrapDeg(-180)).toBe(180)
    expect(wrapDeg(540)).toBe(180)
  })

  test("largest change against nominal, wrapped, from the band's lowest frequency", () => {
    const nominal = c2([10, 170, 30], [0, 0, 0], [40, 20, 30])
    const perturbed = new Map([
      ["vto-2", c2([40, -175, 31], [5, 1, 0.5], [40, 18, 30])],
      ["vto-4", c2([10, 172.5, 29], [0, 0, -1.5], [40, 21, 31])],
    ])
    const all = phaseSensitivity(nominal, perturbed, 20, 2)
    expect(all.relDeg).toEqual({ value: 30, perturbation: "vto-2", hz: 20 })
    expect(all.argNOverDDeg.value).toBe(5)
    expect(all.perPerturbation.map((p) => [p.perturbation, p.relDeg.value])).toEqual([["vto-2", 30], ["vto-4", 2.5]])
    expect(all.exceedsTolerance).toBe(true)
    expect(all.deltaDegMinimum.nominal).toBe(20)
    expect(all.deltaDegMinimum.largestChange).toEqual({ value: -2, perturbation: "vto-2" })
    const band = phaseSensitivity(nominal, perturbed, 200, 3)
    expect(band.relDeg.value).toBeCloseTo(15, 9)
    expect(band.relDeg.hz).toBe(200)
    expect(band.argNOverDDeg.value).toBe(1.5)
    expect(band.exceedsTolerance).toBe(true)
  })
})

function point(level: number, outputRms: number, settled = true): JobRecord {
  return { level, point: { inputRms: 10 ** (level / 20), outputRms, outputMean: 0, settled, relativeChange: 1e-5, stopSeconds: 0.5, wallSeconds: 1 } }
}

describe("refined G4 sweep", () => {
  test("boost per level, and the merge replaces the coarse points in the refined span", () => {
    const stock = [-50, -49.5, -49].map((l) => point(l, 3 * 10 ** (l / 20)))
    const direct = [-50, -49.5, -49].map((l) => point(l, 1.5 * 10 ** (l / 20)))
    const r = refinedCurve(stock, direct)
    expect(r.points).toHaveLength(3)
    expect(r.points[0].inputDb).toBeCloseTo(-50, 12)
    expect(r.points[0].boostDb).toBeCloseTo(20 * Math.log10(2), 12)
    expect(r.records).toHaveLength(6)
    const coarse = [-52.5, -50, -47.5].map((inputDb) => ({ inputDb, boostDb: 5 }))
    const merged = mergeCurves(coarse, r.points)
    expect(merged.map((p) => p.inputDb)).toEqual([-52.5, expect.closeTo(-50, 9), expect.closeTo(-49.5, 9), expect.closeTo(-49, 9), -47.5])
    expect(overlap(coarse, r.points)).toHaveLength(1)
  })

  test("an unsettled point throws, naming the level", () => {
    expect(() => refinedCurve([point(-45, 1, false)], [point(-45, 1)])).toThrow(/stock point at -45 dBV did not settle/)
  })
})
