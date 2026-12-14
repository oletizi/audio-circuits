import { describe, expect, test } from "bun:test"
import { AOT_DESIGNATORS } from "../../circuits/cat22/sheet/compressors.ts"
import { cat22Card } from "../../circuits/cat22/index.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import {
  BAND_AOT, CAT35_FREQUENCY_HZ, CAT35_MEASUREMENT_ASSUMPTION, CAT35_P57, CAT35_P68_CHECK, CAT35_PINS,
} from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Condition, Cat35Range } from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"
import {
  acResidual, assertInterior, bandCost, bandFeasible, bandViolation, compareCandidates,
  CONTROL_DC_SCALE_V, dcResidual, FEASIBILITY_WEIGHT, withinPrintedRanges,
} from "../../circuits/cat22/fit/objective.ts"
import { PLACEHOLDER } from "./cat22-placeholder.ts"

const BANDS: readonly BandNumber[] = [1, 2, 3, 4]
const CONDITIONS: readonly Cat35Condition[] = ["gain", "law1", "law2"]

describe("Cat. 35 data", () => {
  test("the p. 57 figures", () => {
    expect(CAT35_FREQUENCY_HZ).toBe(850)
    expect(CAT35_P57.gain.inputRms).toBe(0.002)
    expect(CAT35_P57.law1.inputRms).toBe(0.010)
    expect(CAT35_P57.law2.inputRms).toBe(0.050)
    expect(CAT35_P57.gain.outputAcRms).toEqual({ low: 0.016, high: 0.018 })
    expect(CAT35_P57.law1.outputAcRms).toEqual({ low: 0.055, high: 0.065 })
    expect(CAT35_P57.law2.outputAcRms).toEqual({ low: 0.067, high: 0.077 })
    for (const c of CONDITIONS) expect(CAT35_P57[c].outputDc).toEqual({ low: 6, high: 8 })
    expect(CAT35_P57.gain.controlDc).toBe(3.1)
    expect(CAT35_P57.law1.controlDc).toBe(3.5)
    expect(CAT35_P57.law2.controlDc).toBe(3.7)
    expect(CAT35_P68_CHECK).toEqual({ law2InputRms: 0.040, law1OutputAcRms: { low: 0.055, high: 0.063 } })
  })

  test("every source names a page", () => {
    for (const c of CONDITIONS) expect(CAT35_P57[c].source).toMatch(/pp?\. \d+/)
    expect(CAT35_P57.gain.condition).toBe("gain")
  })

  test("the measurement assumption is recorded as Estimated", () => {
    expect(CAT35_MEASUREMENT_ASSUMPTION).toContain("Estimated")
    expect(CAT35_MEASUREMENT_ASSUMPTION).toContain("RMS")
  })

  test("the pins", () => {
    expect(CAT35_PINS[1]).toEqual({ drive: "pin_f", follower: "tp78", output: "pin_b", control: "tp75" })
    expect(CAT35_PINS[2]).toEqual({ drive: "pin_j", follower: "tp51", output: "pin_h", control: "tp48" })
    expect(CAT35_PINS[3]).toEqual({ drive: "pin_m", follower: "tp32", output: "pin_l", control: "tp29" })
    expect(CAT35_PINS[4]).toEqual({ drive: "pin_s", follower: "tp14", output: "pin_r", control: "tp11" })
  })

  test("the pin nets exist in the encoder card", () => {
    const card = cat22Card({ supplied: PLACEHOLDER, bandsOff: [], composition: "encoder", mode: "none" })
    const nets = new Set<string>(Object.values(card.ports))
    for (const comp of card.components) {
      for (const conn of Object.values(comp.pins)) if (conn.kind === "net") nets.add(conn.net)
      for (const u of comp.units) for (const conn of Object.values(u.pins)) if (conn.kind === "net") nets.add(conn.net)
    }
    for (const b of BANDS) {
      for (const [role, n] of Object.entries(CAT35_PINS[b])) {
        expect(nets.has(n), `band ${b} ${role} ${n}`).toBe(true)
      }
    }
  })

  test("BAND_AOT covers exactly the 20 compressor AOT designators", () => {
    expect(BAND_AOT[3]).toEqual(["R301", "R302", "R311", "R312", "R317"])
    const all = BANDS.flatMap((b) => [...BAND_AOT[b]]).sort()
    const compressor = AOT_DESIGNATORS.filter((d) => d !== "R583").sort()
    expect(all).toHaveLength(20)
    expect(all).toEqual(compressor)
  })
})

const AC: Cat35Range = { low: 0.016, high: 0.018 }
const DC: Cat35Range = { low: 6, high: 8 }

function measureAt(condition: Cat35Condition, ac: number, dc: number, control = CAT35_P57[condition].controlDc): Cat35Measure {
  return { band: 1, condition, inputRms: CAT35_P57[condition].inputRms, outputAcRms: ac, outputDc: dc, controlDc: control }
}
function atEnds(): Cat35Measure[] {
  return CONDITIONS.map((c) => measureAt(c, CAT35_P57[c].outputAcRms.low, CAT35_P57[c].outputDc.high))
}

describe("residuals", () => {
  test("acResidual is log-symmetric", () => {
    expect(acResidual(Math.sqrt(AC.low * AC.high), AC)).toBeCloseTo(0, 12)
    expect(acResidual(AC.low, AC)).toBeCloseTo(-1, 12)
    expect(acResidual(AC.high, AC)).toBeCloseTo(1, 12)
  })
  test("dcResidual is linear about the midpoint", () => {
    expect(dcResidual(7, DC)).toBe(0)
    expect(dcResidual(6, DC)).toBeCloseTo(-1, 12)
    expect(dcResidual(8, DC)).toBeCloseTo(1, 12)
  })
  test("withinPrintedRanges is true at both ends and false 1e-6 V outside", () => {
    const t = CAT35_P57.gain
    expect(withinPrintedRanges(measureAt("gain", t.outputAcRms.low, 6), t)).toBe(true)
    expect(withinPrintedRanges(measureAt("gain", t.outputAcRms.high, 8), t)).toBe(true)
    expect(withinPrintedRanges(measureAt("gain", t.outputAcRms.low - 1e-6, 7), t)).toBe(false)
    expect(withinPrintedRanges(measureAt("gain", t.outputAcRms.high + 1e-6, 7), t)).toBe(false)
    expect(withinPrintedRanges(measureAt("gain", 0.017, 6 - 1e-6), t)).toBe(false)
    expect(withinPrintedRanges(measureAt("gain", 0.017, 8 + 1e-6), t)).toBe(false)
  })
  test("control DC does not enter withinPrintedRanges", () => {
    expect(withinPrintedRanges(measureAt("gain", 0.017, 7, 0), CAT35_P57.gain)).toBe(true)
  })
})

describe("feasibility and cost", () => {
  test("bandViolation is 0 at the range ends and positive 1e-6 V outside any one", () => {
    expect(bandViolation(atEnds(), CAT35_P57)).toBeCloseTo(0, 20)
    expect(bandFeasible(atEnds(), CAT35_P57)).toBe(true)
    for (let i = 0; i < 3; i++) {
      const deltas: readonly (readonly [number, number])[] = [[-1e-6, 0], [1e-6, 0], [0, -1e-6], [0, 1e-6]]
      for (const [dAc, dDc] of deltas) {
        const ms = atEnds()
        const m = ms[i]
        const t = CAT35_P57[m.condition]
        const ac = dAc === 0 ? m.outputAcRms : (dAc < 0 ? t.outputAcRms.low : t.outputAcRms.high) + dAc
        const dc = dDc === 0 ? m.outputDc : (dDc < 0 ? t.outputDc.low : t.outputDc.high) + dDc
        ms[i] = { ...m, outputAcRms: ac, outputDc: dc }
        expect(bandViolation(ms, CAT35_P57)).toBeGreaterThan(0)
        expect(bandFeasible(ms, CAT35_P57)).toBe(false)
      }
    }
  })
  test("compareCandidates: feasible first, then lower violation, then lower cost", () => {
    const f = { feasible: true, violation: 0, cost: 5 }
    const i1 = { feasible: false, violation: 0.01, cost: 0.1 }
    const i2 = { feasible: false, violation: 0.02, cost: 0.001 }
    expect(compareCandidates(f, i1)).toBeLessThan(0)
    expect(compareCandidates(i1, f)).toBeGreaterThan(0)
    expect(compareCandidates(i1, i2)).toBeLessThan(0)
    expect(compareCandidates(i2, i1)).toBeGreaterThan(0)
    expect(compareCandidates(f, { ...f, cost: 6 })).toBeLessThan(0)
    expect(compareCandidates(f, f)).toBe(0)
  })
  test("bandCost: finite, includes the feasibility weight, +Infinity on a non-finite measure", () => {
    expect(CONTROL_DC_SCALE_V).toBe(0.2)
    expect(FEASIBILITY_WEIGHT).toBe(100)
    const ms = atEnds()
    expect(Number.isFinite(bandCost(ms, CAT35_P57))).toBe(true)
    const outside = ms.map((m, i) => (i === 0 ? { ...m, outputAcRms: 0.5 } : m))
    const expectedViolation = bandViolation(outside, CAT35_P57)
    expect(expectedViolation).toBeGreaterThan(0)
    const noWeight = bandCost(outside, CAT35_P57) - FEASIBILITY_WEIGHT * expectedViolation
    expect(noWeight).toBeGreaterThan(0)
    expect(bandCost(ms.map((m) => ({ ...m, outputDc: NaN })), CAT35_P57)).toBe(Infinity)
    expect(bandCost(ms.map((m) => ({ ...m, controlDc: Infinity })), CAT35_P57)).toBe(Infinity)
  })
  test("bandCost counts control DC at CONTROL_DC_SCALE_V", () => {
    const base = CONDITIONS.map((c) => measureAt(c, Math.sqrt(CAT35_P57[c].outputAcRms.low * CAT35_P57[c].outputAcRms.high), 7))
    expect(bandCost(base, CAT35_P57)).toBeCloseTo(0, 12)
    const off = base.map((m, i) => (i === 0 ? { ...m, controlDc: m.controlDc + 0.1 } : m))
    expect(bandCost(off, CAT35_P57)).toBeCloseTo((0.1 / CONTROL_DC_SCALE_V) ** 2, 9)
  })
})

describe("assertInterior", () => {
  test("throws naming a value within 1% (log) of a bound", () => {
    expect(() => assertInterior({ R301: 100.5 }, 100, 1e7)).toThrow(/R301/)
    expect(() => assertInterior({ R301: 0.995e7 }, 100, 1e7)).toThrow(/R301/)
    expect(() => assertInterior({ R301: 50 }, 100, 1e7)).toThrow(/R301=50/)
    expect(() => assertInterior({ R302: 2e7 }, 100, 1e7)).toThrow(/R302=20000000/)
    expect(() => assertInterior({ R303: NaN }, 100, 1e7)).toThrow(/R303=NaN/)
    expect(() => assertInterior({ R304: 0 }, 100, 1e7)).toThrow(/R304/)
    expect(() => assertInterior({ R305: -5 }, 100, 1e7)).toThrow(/R305/)
    expect(() => assertInterior({ R301: 1e4, R302: 2e4 }, 100, 1e7)).not.toThrow()
  })
})
