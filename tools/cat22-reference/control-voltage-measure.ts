// Per-stop measurement of the stock card's control-line voltage at 1 kHz, and the stop selection.
//
// One transient per stop (stopSequence(1000): 0.5, 1, 2, 4 s), nothing removed or forced, the
// loop closed. Everything is read from that one trace over the last CV_WINDOW_CYCLES cycles
// before the stop; the control mean of the CV_WINDOW_CYCLES cycles before that gives the
// settling check. C3's own 20-cycle rule on pin 4 is kept alongside (windowPair), as
// measureStop in settled.ts computes it. 64 points per cycle.
import { NOMINAL, referenceTransientDeck } from "../../circuits/cat22/reference/network.ts"
import { measureWindow } from "../../lib/sim/level-sweep.ts"
import { runTransient } from "../../lib/sim/transient.ts"
import type { TransientTrace } from "../../lib/sim/transient.ts"
import type { TransientSettings } from "../../lib/sim/transient-stimulus.ts"
import { GAIN_STAGE_BANDS, bandNodes } from "./gain-stage-deck.ts"
import type { GainStageBand } from "./gain-stage-deck.ts"
import { POINTS_PER_CYCLE, SAVE_MARGIN_STEPS, WINDOW_CYCLES, isSettled, windowPair } from "./settled.ts"

export const CV_FREQUENCY_HZ = 1000
export const CV_WINDOW_CYCLES = 100
export const CONTROL_AGREEMENT_VOLTS = 0.001
export const CV_DRIVEN_LEVELS_DBV = [-45, -40, -30] as const

export type ControlVoltageRun =
  | { readonly kind: "zero-signal" }
  | { readonly kind: "driven"; readonly inputDbv: -45 | -40 | -30 }

export interface BandStopMeasure {
  readonly band: GainStageBand
  readonly controlMean: number
  readonly controlMeanEarlier: number
  readonly controlMin: number
  readonly controlMax: number
  readonly compressorInputRms: number | null
  readonly compressorOutputRms: number | null
}

export interface StopRecord {
  readonly stopSeconds: number
  readonly bands: readonly BandStopMeasure[]
  readonly pin10Rms: number | null
  readonly pin4Rms: number | null
  readonly pin4GainDb: number | null
  readonly c3RelativeChange: number | null
  readonly c3RuleGainDb: number | null
}

const PERIOD = 1 / CV_FREQUENCY_HZ
const STEP = PERIOD / POINTS_PER_CYCLE

export function controlVoltageSettings(stopSeconds: number): TransientSettings {
  const stopCycles = Math.round(stopSeconds * CV_FREQUENCY_HZ)
  const stop = stopCycles * PERIOD
  return {
    stepSeconds: STEP, stopSeconds: stop, maxStepSeconds: STEP,
    saveFromSeconds: Math.max(0, stop - 2 * CV_WINDOW_CYCLES * PERIOD - SAVE_MARGIN_STEPS * STEP),
  }
}

function amplitudeOf(run: ControlVoltageRun): number {
  return run.kind === "zero-signal" ? 0 : Math.SQRT2 * 10 ** (run.inputDbv / 20)
}

// The minimum and maximum of the saved samples inside [start, stop]; `what` names the trace
// in the error when there are none.
export function windowExtremes(time: readonly number[], volts: readonly number[], start: number, stop: number,
  what: string): { min: number; max: number } {
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < time.length; i++) {
    if (time[i] < start || time[i] > stop) continue
    if (volts[i] < min) min = volts[i]
    if (volts[i] > max) max = volts[i]
  }
  if (!Number.isFinite(min)) throw new Error(`${what}: no saved sample inside the window ${start} to ${stop} s`)
  return { min, max }
}

export interface ControlVoltageDeck {
  readonly netlist: string
  readonly settings: TransientSettings
  // The nodes the control-voltage record reads, in the order controlVoltageRecord expects:
  // pin 10, pin 4, then per band its control line, compressor input and compressor output.
  readonly names: readonly string[]
}

// The deck of one control-voltage stop: the stock card, nothing removed or forced, the sine of
// `run` on pin 10.
export function controlVoltageDeck(run: ControlVoltageRun, stopSeconds: number): ControlVoltageDeck {
  const settings = controlVoltageSettings(stopSeconds)
  const deck = referenceTransientDeck("stock", NOMINAL,
    { kind: "sine", amplitude: amplitudeOf(run), frequencyHz: CV_FREQUENCY_HZ, offset: 0 }, settings)
  const nodes = GAIN_STAGE_BANDS.map((b) => bandNodes(b))
  const names = [deck.inputNode, deck.outputNode, ...nodes.flatMap((n) => [n.control, n.stimulus, n.output])]
  return { netlist: deck.netlist, settings, names }
}

export async function measureControlVoltageStop(run: ControlVoltageRun, stopSeconds: number): Promise<StopRecord> {
  const deck = controlVoltageDeck(run, stopSeconds)
  const traces = await runTransient({ netlist: deck.netlist, nodes: deck.names, settings: deck.settings })
  return controlVoltageRecord(run, stopSeconds, deck.names, traces)
}

// The stop record from the traces of `names` (controlVoltageDeck's), in that order.
export function controlVoltageRecord(run: ControlVoltageRun, stopSeconds: number, names: readonly string[],
  traces: readonly TransientTrace[]): StopRecord {
  const driven = run.kind === "driven"
  const stopCycles = Math.round(stopSeconds * CV_FREQUENCY_HZ)
  const trace = (i: number) => {
    const t = traces[i]
    if (t === undefined) throw new Error(`control voltage: no trace for ${names[i]}`)
    return t
  }
  const end = stopCycles * PERIOD
  const start = end - CV_WINDOW_CYCLES * PERIOD
  const earlierStart = start - CV_WINDOW_CYCLES * PERIOD
  const points = POINTS_PER_CYCLE * CV_WINDOW_CYCLES
  const win = (i: number, from: number, to: number) => measureWindow(trace(i).time, trace(i).volts, from, to, points)
  const bands = GAIN_STAGE_BANDS.map((band, k): BandStopMeasure => {
    const c = 2 + 3 * k
    const later = win(c, start, end)
    const { min, max } = windowExtremes(trace(c).time, trace(c).volts, start, end, "control voltage")
    return {
      band, controlMean: later.mean, controlMeanEarlier: win(c, earlierStart, start).mean,
      controlMin: min, controlMax: max,
      compressorInputRms: driven ? win(c + 1, start, end).acRms : null,
      compressorOutputRms: driven ? win(c + 2, start, end).acRms : null,
    }
  })
  if (!driven) {
    return { stopSeconds, bands, pin10Rms: null, pin4Rms: null, pin4GainDb: null, c3RelativeChange: null, c3RuleGainDb: null }
  }
  const pin10 = win(0, start, end).acRms
  const pin4 = win(1, start, end).acRms
  const c3Pin4 = windowPair(trace(1).time, trace(1).volts, stopCycles, CV_FREQUENCY_HZ)
  const c3Pin10 = measureWindow(trace(0).time, trace(0).volts, end - WINDOW_CYCLES * PERIOD, end, POINTS_PER_CYCLE * WINDOW_CYCLES)
  const record: StopRecord = {
    stopSeconds, bands, pin10Rms: pin10, pin4Rms: pin4, pin4GainDb: 20 * Math.log10(pin4 / pin10),
    c3RelativeChange: c3Pin4.relativeChange, c3RuleGainDb: 20 * Math.log10(c3Pin4.later.acRms / c3Pin10.acRms),
  }
  assertDrivenRecordFinite(run, record)
  return record
}

// A driven stop whose pin RMS is zero or non-finite would record an unsettled or infinite
// gain as data; as settledLevel does, refuse it.
export function assertDrivenRecordFinite(run: ControlVoltageRun, record: StopRecord): void {
  if (run.kind !== "driven") return
  const fields: readonly (readonly [string, number | null])[] = [
    ["pin10Rms", record.pin10Rms], ["pin4Rms", record.pin4Rms], ["pin4GainDb", record.pin4GainDb],
    ["c3RelativeChange", record.c3RelativeChange], ["c3RuleGainDb", record.c3RuleGainDb],
    ...record.bands.flatMap((b): (readonly [string, number | null])[] => [
      [`band ${b.band} compressorInputRms`, b.compressorInputRms], [`band ${b.band} compressorOutputRms`, b.compressorOutputRms]]),
  ]
  for (const [name, value] of fields) {
    if (value === null || !Number.isFinite(value)) {
      throw new Error(`measureControlVoltageStop: ${name} is ${value} for the ${run.inputDbv} dBV run at stop ${record.stopSeconds} s`)
    }
  }
}

export interface StopVerdict {
  readonly c3Settled: boolean | null
  readonly maxControlChangeVolts: number
  readonly controlSettled: boolean
  readonly settled: boolean
}

export function stopVerdict(run: ControlVoltageRun, record: StopRecord): StopVerdict {
  const maxControlChangeVolts = Math.max(...record.bands.map((b) => Math.abs(b.controlMean - b.controlMeanEarlier)))
  const controlSettled = maxControlChangeVolts < CONTROL_AGREEMENT_VOLTS
  if (run.kind === "zero-signal") return { c3Settled: null, maxControlChangeVolts, controlSettled, settled: controlSettled }
  if (record.c3RelativeChange === null) throw new Error(`stopVerdict: driven record at ${record.stopSeconds} s has no c3RelativeChange`)
  const c3Settled = isSettled(record.c3RelativeChange)
  return { c3Settled, maxControlChangeVolts, controlSettled, settled: c3Settled && controlSettled }
}

export function selectStops<R extends StopRecord>(run: ControlVoltageRun, records: readonly R[]):
  { chosen: R; c3Stop: R | null; settled: boolean } {
  const last = records[records.length - 1]
  if (last === undefined) throw new Error("selectStops: no stop records")
  const verdicts = records.map((r) => stopVerdict(run, r))
  const firstSettled = verdicts.findIndex((v) => v.settled)
  const firstC3 = verdicts.findIndex((v) => v.c3Settled === true)
  return {
    chosen: firstSettled >= 0 ? recordAt(records, firstSettled) : last,
    c3Stop: firstC3 >= 0 ? recordAt(records, firstC3) : null,
    settled: firstSettled >= 0,
  }
}

function recordAt<R extends StopRecord>(records: readonly R[], index: number): R {
  const r = records[index]
  if (r === undefined) throw new Error(`selectStops: no record at index ${index} of ${records.length}`)
  return r
}
