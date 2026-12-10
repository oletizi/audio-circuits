import type { ResolvedNetwork } from "../model/control-state.ts"
import { toSpiceTransientNetlist, runTransient } from "./transient.ts"
import type { TransientEnvironment, TransientSettings } from "./transient.ts"

export interface LevelSweepRequest {
  readonly network: ResolvedNetwork
  readonly environment: Omit<TransientEnvironment, "source" | "settings"> & {
    readonly sourcePort: string
    readonly seriesOhms: number
  }
  readonly outputNode: string
  readonly frequencyHz: number
  readonly levelsVoltsPeak: readonly number[]
  /** Cycles simulated before measuring. */
  readonly settleCycles: number
  /** Whole cycles measured. */
  readonly measureCycles: number
  /** Sets stepSeconds and maxStepSeconds = period / pointsPerCycle. */
  readonly pointsPerCycle: number
}

export interface LevelPoint {
  /** The ideal source's amplitude, before seriesOhms. */
  readonly generatorPeak: number
  /** Measured at sourcePort (after seriesOhms), AC part. */
  readonly inputRms: number
  /** max |v - mean| over the window. */
  readonly outputPeak: number
  readonly outputMean: number
  /** AC part. */
  readonly outputRms: number
  /** 20 log10(outputRms / inputRms): port-referred. */
  readonly gainDb: number
}

export interface WindowMeasure {
  readonly mean: number
  readonly acRms: number
  readonly peakDeviation: number
  readonly max: number
}

/** Relative slack (of the window length) allowed when the window ends touch the trace ends. */
const EDGE_RELATIVE_TOLERANCE = 1e-9

/** ngspice's first saved sample lands up to one step after tstart (measured: 0.7 step), so the
 * save starts this many steps early and the window is interpolated inside the saved trace. */
const SAVE_MARGIN_STEPS = 2

function interpolate(time: readonly number[], volts: readonly number[], t: number, hint: number): { value: number; index: number } {
  let i = hint
  while (i < time.length - 1 && time[i + 1] < t) i++
  const t0 = time[i]
  const t1 = time[i + 1]
  const f = (t - t0) / (t1 - t0)
  return { value: volts[i] + f * (volts[i + 1] - volts[i]), index: i }
}

/** Pure. Resamples [start, stop] onto a uniform grid of `points` samples by linear
 * interpolation (both ends interpolated, never snapped to the nearest sample), then
 * integrates by the trapezoid rule: mean = integral v dt / T, acRms = sqrt(integral (v - mean)^2 dt / T). */
export function measureWindow(
  time: readonly number[], volts: readonly number[], start: number, stop: number, points: number,
): WindowMeasure {
  if (time.length !== volts.length) {
    throw new Error(`measureWindow: time has ${time.length} samples but volts has ${volts.length}`)
  }
  if (time.length < 2) throw new Error(`measureWindow: need at least 2 samples, got ${time.length}`)
  if (!Number.isInteger(points) || points < 2) {
    throw new Error(`measureWindow: points must be an integer of at least 2, got ${points}`)
  }
  if (!Number.isFinite(start) || !Number.isFinite(stop) || stop <= start) {
    throw new Error(`measureWindow: need finite start < stop, got ${start}, ${stop}`)
  }
  const slack = EDGE_RELATIVE_TOLERANCE * (stop - start)
  if (time[0] > start + slack) {
    throw new Error(`measureWindow: trace starts at ${time[0]} s, after the window start ${start} s`)
  }
  if (time[time.length - 1] < stop - slack) {
    throw new Error(`measureWindow: trace ends at ${time[time.length - 1]} s, before the window stop ${stop} s`)
  }
  const dt = (stop - start) / (points - 1)
  const samples: number[] = []
  let hint = 0
  for (let k = 0; k < points; k++) {
    const t = Math.min(Math.max(start + k * dt, time[0]), time[time.length - 1])
    const r = interpolate(time, volts, t, hint)
    hint = r.index
    samples.push(r.value)
  }
  const length = stop - start
  let integral = 0
  let max = -Infinity
  for (let k = 0; k < points; k++) {
    if (k > 0) integral += 0.5 * (samples[k] + samples[k - 1]) * dt
    if (samples[k] > max) max = samples[k]
  }
  const mean = integral / length
  let square = 0
  let peakDeviation = 0
  for (let k = 0; k < points; k++) {
    const d = samples[k] - mean
    if (k > 0) square += 0.5 * (d * d + (samples[k - 1] - mean) ** 2) * dt
    if (Math.abs(d) > peakDeviation) peakDeviation = Math.abs(d)
  }
  return { mean, acRms: Math.sqrt(square / length), peakDeviation, max }
}

function assertCount(value: number, minimum: number, label: string): void {
  if (!Number.isInteger(value) || value < minimum) {
    throw new Error(`${label} must be an integer of at least ${minimum}, got ${value}`)
  }
}

function assertRequest(request: LevelSweepRequest): void {
  assertCount(request.settleCycles, 0, "settleCycles")
  assertCount(request.measureCycles, 1, "measureCycles")
  assertCount(request.pointsPerCycle, 1, "pointsPerCycle")
  if (!Number.isFinite(request.frequencyHz) || request.frequencyHz <= 0) {
    throw new Error(`frequencyHz must be a finite number greater than zero, got ${request.frequencyHz}`)
  }
  if (request.levelsVoltsPeak.length === 0) {
    throw new Error("levelsVoltsPeak must name at least one level, got an empty list")
  }
  for (const level of request.levelsVoltsPeak) {
    if (!Number.isFinite(level) || level <= 0) {
      throw new Error(`levelsVoltsPeak entries must be finite and greater than zero, got ${level}`)
    }
  }
}

async function runLevel(request: LevelSweepRequest, level: number): Promise<LevelPoint> {
  const { environment, network } = request
  const period = 1 / request.frequencyHz
  const windowStart = request.settleCycles * period
  const windowStop = (request.settleCycles + request.measureCycles) * period
  const step = period / request.pointsPerCycle
  const settings: TransientSettings = {
    stepSeconds: step, stopSeconds: windowStop, saveFromSeconds: Math.max(0, windowStart - SAVE_MARGIN_STEPS * step), maxStepSeconds: step,
  }
  const { sourcePort, seriesOhms, ...rest } = environment
  const full: TransientEnvironment = {
    ...rest,
    source: {
      port: sourcePort, seriesOhms,
      stimulus: { kind: "sine", amplitude: level, frequencyHz: request.frequencyHz, offset: 0 },
    },
    settings,
  }
  const sourceNode = network.ports[sourcePort]
  if (sourceNode === undefined) throw new Error(`sourcePort ${sourcePort} is not a port of the network`)
  const [input, output] = await runTransient({
    netlist: toSpiceTransientNetlist(network, full),
    nodes: [sourceNode, request.outputNode],
    settings,
  })
  const points = request.pointsPerCycle * request.measureCycles
  const inM = measureWindow(input.time, input.volts, windowStart, windowStop, points)
  const outM = measureWindow(output.time, output.volts, windowStart, windowStop, points)
  return {
    generatorPeak: level,
    inputRms: inM.acRms,
    outputPeak: outM.peakDeviation,
    outputMean: outM.mean,
    outputRms: outM.acRms,
    gainDb: 20 * Math.log10(outM.acRms / inM.acRms),
  }
}

export async function runLevelSweep(request: LevelSweepRequest): Promise<readonly LevelPoint[]> {
  assertRequest(request)
  const points: LevelPoint[] = []
  for (const level of request.levelsVoltsPeak) points.push(await runLevel(request, level))
  return points
}
