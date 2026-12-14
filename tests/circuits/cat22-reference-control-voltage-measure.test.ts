import { describe, expect, test } from "bun:test"
import {
  CONTROL_AGREEMENT_VOLTS, CV_FREQUENCY_HZ, CV_WINDOW_CYCLES, controlVoltageSettings,
  assertDrivenRecordFinite, measureControlVoltageStop, selectStops, stopVerdict,
} from "../../tools/cat22-reference/control-voltage-measure.ts"
import type { BandStopMeasure, ControlVoltageRun, StopRecord } from "../../tools/cat22-reference/control-voltage-measure.ts"
import { SAVE_MARGIN_STEPS, stopSequence } from "../../tools/cat22-reference/settled.ts"

const DRIVEN: ControlVoltageRun = { kind: "driven", inputDbv: -40 }
const ZERO: ControlVoltageRun = { kind: "zero-signal" }

function band(n: 1 | 2 | 3 | 4, change: number, driven: boolean): BandStopMeasure {
  return {
    band: n, controlMean: change, controlMeanEarlier: 0, controlMin: 0.9, controlMax: 1.1,
    compressorInputRms: driven ? 0.01 : null, compressorOutputRms: driven ? 0.01 : null,
  }
}

function record(stopSeconds: number, driven: boolean, c3Change: number, controlChange: number): StopRecord {
  return {
    stopSeconds,
    bands: [band(1, controlChange, driven), band(2, 0, driven), band(3, 0, driven), band(4, 0, driven)],
    pin10Rms: driven ? 0.01 : null, pin4Rms: driven ? 0.01 : null, pin4GainDb: driven ? 0 : null,
    c3RelativeChange: driven ? c3Change : null, c3RuleGainDb: driven ? 0 : null,
  }
}

describe("control voltage measurement", () => {
  test("save starts at least 200 cycles before every stop", () => {
    for (const stop of stopSequence(CV_FREQUENCY_HZ)) {
      const s = controlVoltageSettings(stop)
      expect(s.stepSeconds).toBe(1 / 64000)
      expect(s.maxStepSeconds).toBe(1 / 64000)
      const cycles = (s.stopSeconds - (s.saveFromSeconds ?? NaN)) * CV_FREQUENCY_HZ
      expect(cycles).toBeGreaterThanOrEqual(2 * CV_WINDOW_CYCLES)
      expect(s.saveFromSeconds).toBeCloseTo(stop - 0.2 - SAVE_MARGIN_STEPS / 64000, 12)
    }
  })

  test("zero-signal verdict uses the control rule alone", () => {
    const ok = stopVerdict(ZERO, record(0.5, false, 0, 0.0005))
    expect(ok).toEqual({ c3Settled: null, maxControlChangeVolts: ok.maxControlChangeVolts, controlSettled: true, settled: true })
    const bad = stopVerdict(ZERO, record(0.5, false, 0, 0.002))
    expect(bad.settled).toBe(false)
    expect(bad.c3Settled).toBeNull()
  })

  test("chosen stop needs both rules; C3's stop needs only C3's", () => {
    const records = [
      record(0.25, true, 0.01, 0.0001), // control holds, C3 does not
      record(0.5, true, 0.0001, 0.01), // C3 holds, control does not
      record(1, true, 0.0001, 0.0001), // both hold
      record(2, true, 0.0001, 0.0001),
    ]
    const sel = selectStops(DRIVEN, records)
    expect(sel.c3Stop?.stopSeconds).toBe(0.5)
    expect(sel.chosen.stopSeconds).toBe(1)
    expect(sel.settled).toBe(true)
  })

  test("a control change of exactly 1 mV is not settled", () => {
    const v = stopVerdict(ZERO, record(0.5, false, 0, CONTROL_AGREEMENT_VOLTS))
    expect(v.maxControlChangeVolts).toBeCloseTo(CONTROL_AGREEMENT_VOLTS, 15)
    expect(v.controlSettled).toBe(false)
  })

  test("unsettled at every stop chooses the last, with settled false", () => {
    const records = [record(0.5, true, 0.1, 0.1), record(1, true, 0.1, 0.1)]
    const sel = selectStops(DRIVEN, records)
    expect(sel.chosen.stopSeconds).toBe(1)
    expect(sel.settled).toBe(false)
    expect(sel.c3Stop).toBeNull()
    expect(() => selectStops(DRIVEN, [])).toThrow()
  })

  test("a driven record with a zero pin RMS or non-finite C3 change is refused", () => {
    const good = record(0.5, true, 0.0001, 0.0001)
    expect(() => assertDrivenRecordFinite(DRIVEN, good)).not.toThrow()
    expect(() => assertDrivenRecordFinite(DRIVEN, { ...good, c3RelativeChange: Infinity })).toThrow(/c3RelativeChange/)
    expect(() => assertDrivenRecordFinite(DRIVEN, { ...good, pin4GainDb: Infinity })).toThrow(/pin4GainDb/)
    expect(() => assertDrivenRecordFinite(DRIVEN, { ...good, c3RuleGainDb: NaN })).toThrow(/c3RuleGainDb/)
    expect(() => assertDrivenRecordFinite(ZERO, record(0.5, false, 0, 0))).not.toThrow()
  })

  test("zero-signal stop has null pin-4 and compressor fields", async () => {
    const r = await measureControlVoltageStop(ZERO, 0.5)
    expect(r.stopSeconds).toBe(0.5)
    expect(r.bands.map((b) => b.band)).toEqual([1, 2, 3, 4])
    for (const b of r.bands) {
      expect(Number.isFinite(b.controlMean)).toBe(true)
      expect(Number.isFinite(b.controlMeanEarlier)).toBe(true)
      expect(b.compressorInputRms).toBeNull()
      expect(b.compressorOutputRms).toBeNull()
    }
    expect(r.pin10Rms).toBeNull()
    expect(r.pin4Rms).toBeNull()
    expect(r.pin4GainDb).toBeNull()
    expect(r.c3RelativeChange).toBeNull()
    expect(r.c3RuleGainDb).toBeNull()
  }, 600000)
})
