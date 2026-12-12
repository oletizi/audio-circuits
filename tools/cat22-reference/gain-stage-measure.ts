// The settled large-signal measurement of the gain-stage sweep at a forced control voltage (plan
// docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md, Task 5; operator decisions 3 and 5).
//
// The stop and window logic is settledLevel's (settled.ts), unchanged: per stop (0.5, 1, 2, 4 s,
// keeping those of at least 40 cycles) one transient of the forced deck is run, 64 points per
// cycle, and the output net's AC RMS over the 20-cycle window ending at the stop is compared with
// the window 20 cycles earlier. The first settled stop gives the point; if none settles, the last
// stop's point is returned with settled false and its relative change.
//
// On the later window:
// - inputRms and outputRms are the AC RMS of the stimulus node and the output net (measureWindow);
// - gainDb = 20 log10(outputRms / inputRms);
// - limiterPeakVolts is the largest |V(limiter)|: Dn00/Dn01 run from the limiter test point to
//   ground, so the voltage across them is the node's own voltage;
// - limiterSwingVolts is the largest |V(limiter) - window mean| over the same window;
// - limiterActive = limiterSwingVolts >= kneeVolts, the flag the level walk stops on, and
//   limiterAbsoluteActive = limiterPeakVolts >= kneeVolts (decision 3 as amended by ruling P7:
//   the node's DC, about 36 mV in band 1, comes only from the Estimated U33 leakage resistors on
//   Cn04/Cn05, and no result may depend on their exact value).
// achievedControlVolts is the forced .op's control-line voltage (the hold's achievedVolts).
import { spiceNodeName } from "../../lib/sim/netlist.ts"
import { measureWindow } from "../../lib/sim/level-sweep.ts"
import { runTransient } from "../../lib/sim/transient.ts"
import type { TransientSettings } from "../../lib/sim/transient-stimulus.ts"
import { bandNodes, forcedTransientDeck, solveHold } from "./gain-stage-deck.ts"
import type { Baseline, GainStageBand } from "./gain-stage-deck.ts"
import { isSettled, POINTS_PER_CYCLE, SAVE_MARGIN_STEPS, stopSequence, WINDOW_CYCLES, windowPair } from "./settled.ts"

export interface GainStagePoint {
  readonly inputRms: number
  readonly outputRms: number
  readonly gainDb: number
  readonly settled: boolean
  readonly relativeChange: number
  readonly stopSeconds: number
  readonly limiterPeakVolts: number
  readonly limiterSwingVolts: number
  readonly limiterActive: boolean // the swing reaches the knee; the walk stops on it
  readonly limiterAbsoluteActive: boolean // the absolute peak reaches the knee
  readonly achievedControlVolts: number
}

interface StopMeasure {
  readonly inputRms: number
  readonly outputRms: number
  readonly relativeChange: number
  readonly limiterPeakVolts: number
  readonly limiterSwingVolts: number
}

async function measureStop(band: GainStageBand, baseline: Baseline, controlVolts: number, frequencyHz: number,
  rmsVolts: number, stopSeconds: number): Promise<StopMeasure> {
  const nodes = bandNodes(band)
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
  const netlist = await forcedTransientDeck(band, baseline, controlVolts, rmsVolts, frequencyHz, settings)
  const [input, output, limiter] = await runTransient({
    netlist, nodes: [nodes.stimulus, nodes.output, nodes.limiter].map(spiceNodeName), settings,
  })
  if (input === undefined || output === undefined || limiter === undefined) {
    throw new Error(`settledForcedPoint: band ${band}: the transient did not return the stimulus, output and limiter traces`)
  }
  const points = POINTS_PER_CYCLE * WINDOW_CYCLES
  const inLater = measureWindow(input.time, input.volts, laterStart, laterStop, points)
  const out = windowPair(output.time, output.volts, stopCycles, frequencyHz)
  const limiterWindow = measureWindow(limiter.time, limiter.volts, laterStart, laterStop, points)
  const limiterLow = -measureWindow(limiter.time, limiter.volts.map((v) => -v), laterStart, laterStop, points).max
  return {
    inputRms: inLater.acRms,
    outputRms: out.later.acRms,
    relativeChange: out.relativeChange,
    limiterPeakVolts: Math.max(Math.abs(limiterWindow.max), Math.abs(limiterLow)),
    limiterSwingVolts: limiterWindow.peakDeviation,
  }
}

// One settled point of band `band` with its control line forced to `controlVolts`, a sine of
// `rmsVolts` at `frequencyHz` on the stimulus node. Throws on a non-finite measurement.
export async function settledForcedPoint(band: GainStageBand, baseline: Baseline, controlVolts: number,
  frequencyHz: number, rmsVolts: number, kneeVolts: number): Promise<GainStagePoint> {
  if (!(rmsVolts > 0) || !Number.isFinite(rmsVolts)) throw new Error(`settledForcedPoint: rmsVolts must be finite and positive, got ${rmsVolts}`)
  if (!(kneeVolts > 0) || !Number.isFinite(kneeVolts)) throw new Error(`settledForcedPoint: kneeVolts must be finite and positive, got ${kneeVolts}`)
  const what = `band ${band}, ${controlVolts} V control, ${frequencyHz} Hz, ${rmsVolts} V RMS`
  const held = await solveHold(band, baseline, controlVolts)
  let last: { stop: number; measure: StopMeasure } | undefined
  for (const stop of stopSequence(frequencyHz)) {
    const measure = await measureStop(band, baseline, controlVolts, frequencyHz, rmsVolts, stop)
    for (const [name, value] of Object.entries(measure)) {
      if (!Number.isFinite(value)) throw new Error(`settledForcedPoint: non-finite ${name} (${value}) for ${what}, stop ${stop} s`)
    }
    last = { stop, measure }
    if (isSettled(measure.relativeChange)) break
  }
  if (last === undefined) throw new Error(`settledForcedPoint: no stop was run for ${what}`)
  const { stop, measure } = last
  const gainDb = 20 * Math.log10(measure.outputRms / measure.inputRms)
  if (!Number.isFinite(gainDb)) {
    throw new Error(`settledForcedPoint: non-finite gain (output ${measure.outputRms} V, input ${measure.inputRms} V RMS) for ${what}`)
  }
  return {
    inputRms: measure.inputRms,
    outputRms: measure.outputRms,
    gainDb,
    settled: isSettled(measure.relativeChange),
    relativeChange: measure.relativeChange,
    stopSeconds: stop,
    limiterPeakVolts: measure.limiterPeakVolts,
    limiterSwingVolts: measure.limiterSwingVolts,
    limiterActive: measure.limiterSwingVolts >= kneeVolts,
    limiterAbsoluteActive: measure.limiterPeakVolts >= kneeVolts,
    achievedControlVolts: held.achievedVolts,
  }
}
