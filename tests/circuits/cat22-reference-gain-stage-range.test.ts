import { describe, expect, test } from "bun:test"
import { COMPRESSOR_BAND1 } from "../../circuits/cat22/sheet/compressors.ts"
import { parseValue } from "../../lib/model/units.ts"
import { deviceModel } from "../../lib/sim/models/index.ts"
import { gainStageBaseline } from "../../tools/cat22-reference/gain-stage-deck.ts"
import type { Baseline, GainStageBand } from "../../tools/cat22-reference/gain-stage-deck.ts"
import {
  CONTROL_STEP_VOLTS, findRange, limiterKneeVolts, RAIL_LIMIT_VOLTS, smallSignalMeasure, TARGET_ATTENUATION_DB,
} from "../../tools/cat22-reference/gain-stage-range.ts"

// The range finder and the limiter knee of the gain-stage sweep (plan Task 4; operator
// decisions 2 and 3; Review Focus 3 as amended by controller ruling P5).

const TIMEOUT_MS = 300_000
const BAND: GainStageBand = 1

let cached: Promise<Baseline> | undefined
function baseline(): Promise<Baseline> {
  if (cached === undefined) cached = gainStageBaseline(BAND)
  return cached
}

type Measure = (controlVolts: number) => Promise<{ gainDb: number; vgs: readonly [number, number] }>

// An injected measure in terms of the step index k from the baseline control voltage.
async function stepped(f: (k: number) => { gainDb: number; vgs: readonly [number, number] }): Promise<Measure> {
  const c0 = (await baseline()).controlVolts
  return async (controlVolts) => f(Math.round((controlVolts - c0) / CONTROL_STEP_VOLTS))
}

describe("findRange stop rules (decision 2)", () => {
  test("stops at target attenuation and keeps that point", async () => {
    // 0.5 dB more attenuation per step, Vgs rising 0.01 V per step from -3.4 V.
    const range = await findRange(BAND, await stepped((k) => ({ gainDb: 10 - 0.5 * k, vgs: [-3.4 + 0.01 * k, -3.4 + 0.01 * k] })))
    expect(range.stop).toBe("target-attenuation")
    const last = range.points[range.points.length - 1]
    expect(last?.attenuationDb).toBeCloseTo(TARGET_ATTENUATION_DB, 9)
    expect(range.points.length).toBe(61) // baseline plus 60 steps
    expect(range.maxAttenuationDb).toBeCloseTo(TARGET_ATTENUATION_DB, 9)
    expect(range.points[0]?.attenuationDb).toBe(0)
  }, TIMEOUT_MS)

  test("stops before a point whose Vgs reaches 0 V and does not keep it", async () => {
    // Qn02's Vgs reaches 0 V at step 10; attenuation 2 dB per step.
    const range = await findRange(BAND, await stepped((k) => ({ gainDb: -2 * k, vgs: [-3 + 0.2 * k, -1 + 0.1 * k] })))
    expect(range.stop).toBe("gate-forward-bias")
    expect(range.points.length).toBe(10) // steps 0..9
    for (const p of range.points) expect(Math.max(...p.vgs)).toBeLessThan(0)
    expect(range.maxAttenuationDb).toBeCloseTo(18, 9)
  }, TIMEOUT_MS)

  test("stops past 18 V", async () => {
    const c0 = (await baseline()).controlVolts
    const range = await findRange(BAND, await stepped((k) => ({ gainDb: -0.01 * k, vgs: [-100 + 0.01 * k, -100 + 0.01 * k] })))
    expect(range.stop).toBe("rail")
    const last = range.points[range.points.length - 1]
    if (last === undefined) throw new Error("no points")
    expect(last.controlVolts).toBeLessThanOrEqual(RAIL_LIMIT_VOLTS)
    expect(last.controlVolts + CONTROL_STEP_VOLTS).toBeGreaterThan(RAIL_LIMIT_VOLTS)
    expect(range.points.length).toBe(Math.floor((RAIL_LIMIT_VOLTS - c0) / CONTROL_STEP_VOLTS + 1e-9) + 1)
  }, TIMEOUT_MS)
})

describe("findRange direction (Review Focus 3, ruling P5)", () => {
  test("throws when the first step does not raise both FETs' Vgs", async () => {
    // Attenuation rises, Qn01's Vgs rises, Qn02's Vgs falls: the wrong direction for one FET.
    const measure = await stepped((k) => ({ gainDb: -k, vgs: [-3.4 + 0.05 * k, -3.4 - 0.05 * k] }))
    await expect(findRange(BAND, measure)).rejects.toThrow(/first step/)
  }, TIMEOUT_MS)

  test("throws when the finished range has no point with at least 1 dB attenuation", async () => {
    // Vgs rises toward 0 V and stops the range, but attenuation never reaches 1 dB.
    const measure = await stepped((k) => ({ gainDb: -0.01 * k, vgs: [-3.4 + 0.1 * k, -3.4 + 0.1 * k] }))
    await expect(findRange(BAND, measure)).rejects.toThrow(/1 dB/)
  }, TIMEOUT_MS)
})

describe("limiter knee (decision 3)", () => {
  test("knee is where diode conductance equals 1/R19", () => {
    const line = deviceModel("1N914").spice.split("\n").find((l) => l.trim().toLowerCase().startsWith(".model 1n914 "))
    if (line === undefined) throw new Error("no .model 1N914 line")
    const param = (k: string): number => {
      const m = new RegExp(`\\b${k}=([^\\s)]+)`, "i").exec(line)
      if (m?.[1] === undefined) throw new Error(`no ${k}`)
      return Number(m[1])
    }
    expect(/\bTNOM=/i.test(line)).toBe(false) // so the model's temperature is ngspice's default, 27 degC
    const is = param("IS")
    const n = param("N")
    const vt = (1.380649e-23 * 300.15) / 1.602176634e-19
    const r19Part = COMPRESSOR_BAND1.parts.find((p) => p.designator === "R119")
    if (r19Part === undefined || !("printed" in r19Part.value)) throw new Error("no printed R119")
    const r19 = parseValue(r19Part.value.printed)
    const knee = limiterKneeVolts()
    // g_d = Is/(N Vt) e^(V/(N Vt)) = 1/R19 has the closed form V = N Vt ln(N Vt / (Is R19)).
    expect(knee).toBeCloseTo(n * vt * Math.log((n * vt) / (is * r19)), 9)
    expect((is / (n * vt)) * Math.exp(knee / (n * vt)) * r19).toBeCloseTo(1, 9)
  })
})

describe("small-signal measure (real AC deck)", () => {
  test("band 1 small-signal gain at baseline is finite", async () => {
    const b = await baseline()
    const m = await smallSignalMeasure(BAND, b)(b.controlVolts)
    expect(Number.isFinite(m.gainDb)).toBe(true)
    for (const v of m.vgs) expect(Number.isFinite(v)).toBe(true)
  }, TIMEOUT_MS)
})
