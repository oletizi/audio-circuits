// The settled-level transient measurement of the reference curves C3, C4, C6 and the refined
// G4 sweep: pin 10 driven by a sine of a given RMS at a given frequency, pin 4 read.
//
// Per stop (0.5, 1, 2, 4 s, keeping the stops that hold at least 40 cycles) one transient is
// run and both 20-cycle windows are measured from that one trace: the window ending at the
// stop and the one ending 20 cycles earlier. The point is settled when their output AC RMS
// differs by less than SETTLED_RELATIVE (0.2%). The first settled stop gives the point; if
// none settles by 4 s the last stop's point is returned with settled false and its change.
// 64 points per cycle.
import { SETTLED_RELATIVE } from "../../circuits/cat22/fit/cat35-measure.ts"
import type { VariantId } from "../../circuits/cat22/reference/format.ts"
import { referenceTransientDeck } from "../../circuits/cat22/reference/network.ts"
import type { Perturbation } from "../../circuits/cat22/reference/network.ts"
import { measureWindow } from "../../lib/sim/level-sweep.ts"
import { runTransient } from "../../lib/sim/transient.ts"
import type { TransientSettings } from "../../lib/sim/transient-stimulus.ts"

export const WINDOW_CYCLES = 20
export const POINTS_PER_CYCLE = 64
const MIN_STOP_CYCLES = 2 * WINDOW_CYCLES
const STOP_CANDIDATES_SECONDS: readonly number[] = [0.5, 1, 2, 4]
// ngspice's first saved sample lands up to one step after tstart, so saving starts early.
export const SAVE_MARGIN_STEPS = 2

// The approved settling rule, shared with the C6 timing measurement: the change of the AC RMS
// between the earlier and the later 20-cycle window, relative to the later one.
export function windowRelativeChange(earlier: number, later: number): number {
  return Math.abs(later - earlier) / later
}

export function isSettled(relativeChange: number): boolean {
  return relativeChange < SETTLED_RELATIVE
}

export interface SettledPoint {
  readonly inputRms: number
  readonly outputRms: number
  readonly outputMean: number
  readonly settled: boolean
  readonly relativeChange: number
  readonly stopSeconds: number
  readonly wallSeconds: number
}

export function stopSequence(frequencyHz: number): readonly number[] {
  if (!Number.isFinite(frequencyHz) || frequencyHz <= 0) {
    throw new Error(`stopSequence: frequencyHz must be finite and greater than zero, got ${frequencyHz}`)
  }
  const stops = STOP_CANDIDATES_SECONDS.filter((s) => s * frequencyHz >= MIN_STOP_CYCLES)
  if (stops.length === 0) {
    throw new Error(`stopSequence: no stop up to ${STOP_CANDIDATES_SECONDS[STOP_CANDIDATES_SECONDS.length - 1]} s holds ${MIN_STOP_CYCLES} cycles at ${frequencyHz} Hz`)
  }
  return stops
}

interface StopMeasure {
  readonly inputRms: number
  readonly outputRms: number
  readonly outputMean: number
  readonly relativeChange: number
}

async function measureStop(variant: VariantId, perturbation: Perturbation, frequencyHz: number,
  rmsVolts: number, stopSeconds: number): Promise<StopMeasure> {
  const period = 1 / frequencyHz
  const stopCycles = Math.round(stopSeconds * frequencyHz)
  const step = period / POINTS_PER_CYCLE
  const earlierStart = (stopCycles - 2 * WINDOW_CYCLES) * period
  const laterStart = (stopCycles - WINDOW_CYCLES) * period
  const laterStop = stopCycles * period
  const settings: TransientSettings = {
    stepSeconds: step, stopSeconds: laterStop,
    saveFromSeconds: Math.max(0, earlierStart - SAVE_MARGIN_STEPS * step), maxStepSeconds: step,
  }
  const deck = referenceTransientDeck(variant, perturbation,
    { kind: "sine", amplitude: rmsVolts * Math.SQRT2, frequencyHz, offset: 0 }, settings)
  const [input, output] = await runTransient({ netlist: deck.netlist, nodes: [deck.inputNode, deck.outputNode], settings })
  const points = POINTS_PER_CYCLE * WINDOW_CYCLES
  const inLater = measureWindow(input.time, input.volts, laterStart, laterStop, points)
  const outEarlier = measureWindow(output.time, output.volts, earlierStart, laterStart, points)
  const outLater = measureWindow(output.time, output.volts, laterStart, laterStop, points)
  return {
    inputRms: inLater.acRms,
    outputRms: outLater.acRms,
    outputMean: outLater.mean,
    relativeChange: windowRelativeChange(outEarlier.acRms, outLater.acRms),
  }
}

export async function settledLevel(variant: VariantId, perturbation: Perturbation, frequencyHz: number,
  rmsVolts: number): Promise<SettledPoint> {
  const started = Date.now()
  const stops = stopSequence(frequencyHz)
  let last: { stop: number; measure: StopMeasure } | undefined
  for (const stop of stops) {
    const measure = await measureStop(variant, perturbation, frequencyHz, rmsVolts, stop)
    if (!Number.isFinite(measure.relativeChange)) {
      throw new Error(`settledLevel: non-finite relative change (output RMS ${measure.outputRms} V) for ${variant}, `
        + `${perturbation.id}, ${frequencyHz} Hz, ${rmsVolts} V RMS input, stop ${stop} s`)
    }
    last = { stop, measure }
    if (isSettled(measure.relativeChange)) break
  }
  if (last === undefined) throw new Error("settledLevel: no stop was run")
  const { stop, measure } = last
  return {
    inputRms: measure.inputRms, outputRms: measure.outputRms, outputMean: measure.outputMean,
    settled: isSettled(measure.relativeChange), relativeChange: measure.relativeChange,
    stopSeconds: stop, wallSeconds: (Date.now() - started) / 1000,
  }
}
