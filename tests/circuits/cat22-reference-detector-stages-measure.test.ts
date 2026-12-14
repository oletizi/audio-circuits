import { describe, expect, test } from "bun:test"
import { NOMINAL, referenceNetwork } from "../../circuits/cat22/reference/network.ts"
import { CV_FREQUENCY_HZ, measureControlVoltageStop, selectStops } from "../../tools/cat22-reference/control-voltage-measure.ts"
import type { BandStopMeasure, ControlVoltageRun, StopRecord } from "../../tools/cat22-reference/control-voltage-measure.ts"
import {
  STAGE_TRACE_CYCLES, STAGE_TRACE_POINTS_PER_CYCLE, bandStageMeasure, measureDetectorStop,
} from "../../tools/cat22-reference/detector-stages-measure.ts"
import type { DetectorStopRecord, StageSignals } from "../../tools/cat22-reference/detector-stages-measure.ts"
import { resampleTrace } from "../../tools/cat22-reference/stage-trace.ts"
import { GAIN_STAGE_BANDS, SHEET, detectorNodes, netsOf, part, pin } from "../../tools/cat22-reference/gain-stage-deck.ts"
import type { GainStageBand } from "../../tools/cat22-reference/gain-stage-deck.ts"

const ZERO: ControlVoltageRun = { kind: "zero-signal" }
const DRIVEN: ControlVoltageRun = { kind: "driven", inputDbv: -30 }
const PERIOD = 1 / CV_FREQUENCY_HZ
const SLOW = 1200000

// The real-deck zero-signal stop at 0.5 s, run once and shared by the tests that read it.
let zeroStopRun: Promise<DetectorStopRecord> | undefined
function zeroStop(): Promise<DetectorStopRecord> {
  if (zeroStopRun === undefined) {
    const t0 = performance.now()
    zeroStopRun = measureDetectorStop(ZERO, 0.5).then((r) => {
      console.log(`measureDetectorStop zero-signal 0.5 s: ${((performance.now() - t0) / 1000).toFixed(1)} s`)
      return r
    })
  }
  return zeroStopRun
}

describe("detector stage nodes", () => {
  test("detectorNodes satisfies the four node relations in every band", () => {
    const nets = netsOf(referenceNetwork("stock", NOMINAL))
    for (const band of GAIN_STAGE_BANDS) {
      const block = SHEET[band]
      const n = detectorNodes(band)
      expect(pin(part(block, `D${band}02`), "cathode")).toBe(n.rectifier)
      expect(pin(part(block, `D${band}03`), "cathode")).toBe(n.rectifier)
      expect(pin(part(block, `Q${band}08`), "base")).toBe(n.ampCollector)
      expect(pin(part(block, `Q${band}07`), "collector")).toBe(n.ampCollector)
      const r36 = part(block, `R${band}36`)
      expect([pin(r36, "a"), pin(r36, "b")]).toContain(n.preIntegrator)
      for (const net of [n.mix, n.ampCollector, n.ampLoadOther, n.splitterCollector, n.splitterEmitter,
        n.rectifier, n.preIntegrator, n.follower]) {
        expect(nets.has(net)).toBe(true)
      }
      expect(n.loadOhms).toBeGreaterThan(0)
      for (const c of [n.ampCollectorCurrent, n.loadCurrent, n.feedbackCurrent, n.splitterBaseCurrent, n.splitterBiasCurrent]) {
        expect(c).toMatch(/^@[a-z0-9_]+\[[a-z]+\]$/)
      }
      console.log(`band ${band}: ${JSON.stringify(n)}`)
    }
  })
})

// A synthetic band: every stage flat at `level`, except `drifting`, which rises linearly by
// `drift` V per window; the control line is flat (settled).
function synthetic(drifting: keyof StageSignals | null, drift: number): StageSignals {
  const time: number[] = []
  const step = PERIOD / 64
  for (let t = 0; t <= 0.5 + 1e-12; t += step) time.push(t)
  const windowSeconds = 100 * PERIOD
  const flat = (level: number) => ({ time, volts: time.map(() => level) })
  const ramp = (level: number) => ({ time, volts: time.map((t) => level + drift * t / windowSeconds) })
  const pick = (name: keyof StageSignals, level: number) => (name === drifting ? ramp(level) : flat(level))
  return {
    mix: pick("mix", 0), ampCollector: pick("ampCollector", 5), ampLoadOther: pick("ampLoadOther", 18),
    splitterCollector: pick("splitterCollector", 12), splitterEmitter: pick("splitterEmitter", 4),
    rectifier: pick("rectifier", 3), preIntegrator: pick("preIntegrator", 2.5), follower: pick("follower", 1.9),
    ampCollectorCurrent: pick("ampCollectorCurrent", 1e-3), loadCurrent: pick("loadCurrent", 1.3e-3),
    feedbackCurrent: pick("feedbackCurrent", -1e-4), splitterBaseCurrent: pick("splitterBaseCurrent", 1e-5),
    splitterBiasCurrent: pick("splitterBiasCurrent", 2.8e-4),
  }
}

describe("detector stage measurement", () => {
  test("a drifting stage under a settled control line reports its own change", () => {
    const signals = synthetic("rectifier", 0.004)
    const m = bandStageMeasure(1, ZERO, detectorNodes(1), signals, 0.5)
    expect(m.stageChange.rectifier).toBeCloseTo(0.004, 9)
    for (const other of ["ampCollector", "splitterCollector", "splitterEmitter", "preIntegrator", "follower"] as const) {
      expect(m.stageChange[other]).toBeCloseTo(0, 12)
    }
    expect(m.rectifierMax).toBeGreaterThan(m.rectifierMin)
    expect(m.mixRms).toBeNull()
    expect(m.ampGainCollectorDb).toBeNull()
  })

  test("zero-signal stage record has null AC fields and finite means", async () => {
    const r = await zeroStop()
    expect(r.stages.map((s) => s.band)).toEqual([1, 2, 3, 4])
    for (const s of r.stages) {
      expect(s.mixRms).toBeNull()
      expect(s.splitterCollectorRms).toBeNull()
      expect(s.splitterEmitterRms).toBeNull()
      expect(s.ampGainCollectorDb).toBeNull()
      expect(s.ampGainEmitterDb).toBeNull()
      const finite = [s.ampCollectorMean, s.ampLoadCurrentAmps, s.ampCollectorCurrentAmps, s.collectorBalanceResidualAmps,
        s.splitterCollectorMean, s.splitterEmitterMean, s.rectifierMean, s.rectifierMin, s.rectifierMax,
        s.preIntegratorMean, s.preIntegratorMin, s.preIntegratorMax, s.followerMean, s.followerMin, s.followerMax,
        ...Object.values(s.stageChange)]
      for (const v of finite) expect(Number.isFinite(v)).toBe(true)
    }
  }, SLOW)

  test("collector balance residual is recorded", async () => {
    const r = await zeroStop()
    for (const s of r.stages) {
      console.log(`band ${s.band}: ic ${s.ampCollectorCurrentAmps} A, load ${s.ampLoadCurrentAmps} A, ` +
        `residual ${s.collectorBalanceResidualAmps} A`)
      expect(s.ampCollectorCurrentAmps).toBeGreaterThan(0)
      expect(Number.isFinite(s.collectorBalanceResidualAmps)).toBe(true)
    }
  }, SLOW)

  test("traces share one timebase of 1280 samples ending at the stop", async () => {
    const r = await zeroStop()
    expect(r.traces.map((t) => t.band)).toEqual([1, 2, 3, 4])
    const [first] = r.traces
    if (first === undefined) throw new Error("no traces")
    const n = STAGE_TRACE_CYCLES * STAGE_TRACE_POINTS_PER_CYCLE
    expect(n).toBe(1280)
    expect(first.timebaseSeconds.length).toBe(n)
    expect(first.timebaseSeconds[n - 1]).toBeCloseTo(0.5, 12)
    expect(first.timebaseSeconds[1] - first.timebaseSeconds[0]).toBeCloseTo(PERIOD / 64, 15)
    for (const t of r.traces) {
      expect(t.timebaseSeconds).toEqual(first.timebaseSeconds)
      expect(Object.keys(t.volts).sort()).toEqual(Object.keys(t.nodeMap).sort())
      for (const v of Object.values(t.volts)) expect(v.length).toBe(n)
    }
    expect(Object.keys(first.nodeMap).sort()).toEqual([
      "compressorInput", "compressorOutput", "control", "follower", "mix", "preIntegrator", "rectifier",
      "splitterCollector", "splitterEmitter",
    ])
  }, SLOW)

  test("extra saved nodes and currents leave the control fields unchanged", async () => {
    const r = await zeroStop()
    const t1 = performance.now()
    const control = await measureControlVoltageStop(ZERO, 0.5)
    console.log(`measureControlVoltageStop zero-signal 0.5 s: ${((performance.now() - t1) / 1000).toFixed(1)} s`)
    expect(r.bands).toEqual(control.bands)
  }, SLOW)

  test("a driven stop reproduces every control-voltage field", async () => {
    const t0 = performance.now()
    const { stages, traces, ...detectorControl } = await measureDetectorStop(DRIVEN, 0.5)
    const t1 = performance.now()
    const control = await measureControlVoltageStop(DRIVEN, 0.5)
    console.log(`driven -30 dBV 0.5 s: measureDetectorStop ${((t1 - t0) / 1000).toFixed(1)} s, ` +
      `measureControlVoltageStop ${((performance.now() - t1) / 1000).toFixed(1)} s`)
    expect(stages.length).toBe(4)
    expect(traces.length).toBe(4)
    for (const b of control.bands) {
      expect(b.compressorInputRms).not.toBeNull()
      expect(b.compressorOutputRms).not.toBeNull()
    }
    expect(control.pin4Rms).not.toBeNull()
    expect(detectorControl.bands).toEqual(control.bands)
    expect(detectorControl).toEqual(control)
  }, SLOW)

  test("resampling refuses duplicate timestamps and non-finite values, naming the trace", () => {
    expect(() => resampleTrace([0, 1, 1, 2], [0, 1, 2, 3], [1.5], "band 1 mix")).toThrow(/band 1 mix.*strictly increasing/)
    expect(() => resampleTrace([0, 1, 2], [0, NaN, 2], [0.5], "band 2 rectifier")).toThrow(/band 2 rectifier.*non-finite/)
    expect(resampleTrace([0, 1, 2], [0, 1, 4], [0.5, 1.5, 2], "ok")).toEqual([0.5, 2.5, 4])
  })

  test("selectStops keeps the record type", () => {
    const bands: BandStopMeasure[] = GAIN_STAGE_BANDS.map((band: GainStageBand) => ({
      band, controlMean: 1, controlMeanEarlier: 1, controlMin: 1, controlMax: 1,
      compressorInputRms: null, compressorOutputRms: null,
    }))
    const base: StopRecord = {
      stopSeconds: 0.5, bands, pin10Rms: null, pin4Rms: null, pin4GainDb: null, c3RelativeChange: null, c3RuleGainDb: null,
    }
    const record: DetectorStopRecord = { ...base, stages: [], traces: [] }
    const sel = selectStops(ZERO, [record])
    const chosen: DetectorStopRecord = sel.chosen // compile-level: selectStops returns the record type it was given
    const c3: DetectorStopRecord | null = sel.c3Stop
    expect(chosen.stages).toEqual([])
    expect(c3).toBeNull()
  })
})
