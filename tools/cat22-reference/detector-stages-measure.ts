// Per-stop measurement of each band's detector stages on the control-voltage runs (plan
// docs/superpowers/plans/2026-12-13-cat22-detector-stages.md, operator decisions 2 and 3).
//
// One transient per stop, the control-voltage deck unchanged (controlVoltageDeck), saving the
// control-voltage nodes, every DetectorNodes net and the collector node's device currents. The
// control-voltage record is computed from its own nodes exactly as measureControlVoltageStop
// computes it. Each band's stages are read over the same window, the last CV_WINDOW_CYCLES
// cycles before the stop; each stage's change against the CV_WINDOW_CYCLES cycles before that
// is recorded, not judged (decision 3). Means and AC RMS use measureWindow at 64 points per
// cycle; minimum and maximum are over the saved samples inside the window.
//
// Device-current signs are ngspice's: Qn07's collector current and Qn08's base current are
// positive into the terminal, which is the convention asked for, so they are recorded as the
// engine gives them; a resistor's current is positive from its first node to its second, and
// DetectorNodes carries, per resistor, the sign that turns it into a current into the collector
// node.
import { measureWindow } from "../../lib/sim/level-sweep.ts"
import { runTransient } from "../../lib/sim/transient.ts"
import type { TransientTrace } from "../../lib/sim/transient.ts"
import {
  CV_FREQUENCY_HZ, CV_WINDOW_CYCLES, controlVoltageDeck, controlVoltageRecord, windowExtremes,
} from "./control-voltage-measure.ts"
import type { ControlVoltageRun, StopRecord } from "./control-voltage-measure.ts"
import { GAIN_STAGE_BANDS, bandNodes, detectorNodes } from "./gain-stage-deck.ts"
import type { DetectorNodes, GainStageBand } from "./gain-stage-deck.ts"
import { POINTS_PER_CYCLE } from "./settled.ts"
import { resampleTrace, stageTraceTimebase } from "./stage-trace.ts"

export { STAGE_TRACE_CYCLES, STAGE_TRACE_POINTS_PER_CYCLE } from "./stage-trace.ts"

export type StageName = "ampCollector" | "splitterCollector" | "splitterEmitter" | "rectifier" | "preIntegrator" | "follower"

export interface BandStageMeasure {
  readonly band: GainStageBand
  readonly mixRms: number | null
  readonly ampCollectorMean: number
  readonly ampLoadCurrentAmps: number // (mean V(Rn29 far end) - mean V(collector)) / Rn29
  readonly ampCollectorCurrentAmps: number // Qn07's own collector current, positive into the collector
  readonly collectorBalanceResidualAmps: number // sum of the saved currents into the collector node
  readonly splitterCollectorRms: number | null
  readonly splitterEmitterRms: number | null
  readonly splitterCollectorMean: number
  readonly splitterEmitterMean: number
  readonly ampGainCollectorDb: number | null
  readonly ampGainEmitterDb: number | null
  readonly rectifierMean: number
  readonly rectifierMin: number
  readonly rectifierMax: number
  readonly preIntegratorMean: number
  readonly preIntegratorMin: number
  readonly preIntegratorMax: number
  readonly followerMean: number
  readonly followerMin: number
  readonly followerMax: number
  // Each stage's mean over the last CV_WINDOW_CYCLES cycles minus its mean over the ones before.
  readonly stageChange: Readonly<Record<StageName, number>>
}

export interface StageTrace {
  readonly band: GainStageBand
  readonly timebaseSeconds: readonly number[]
  readonly nodeMap: Readonly<Record<string, string>> // trace name -> net
  readonly volts: Readonly<Record<string, readonly number[]>>
}

export interface DetectorStopRecord extends StopRecord {
  readonly stages: readonly BandStageMeasure[]
  readonly traces: readonly StageTrace[]
}

export interface Signal {
  readonly time: readonly number[]
  readonly volts: readonly number[] // amperes for a device current
}

// One band's saved signals: the DetectorNodes nets, then its device currents.
export type StageSignals = Readonly<Record<
  "mix" | "ampLoadOther" | StageName | "ampCollectorCurrent" | "loadCurrent" | "feedbackCurrent" |
  "splitterBaseCurrent" | "splitterBiasCurrent", Signal>>

const PERIOD = 1 / CV_FREQUENCY_HZ

function netsOfBand(n: DetectorNodes): Readonly<Record<"mix" | "ampLoadOther" | StageName, string>> {
  return {
    mix: n.mix, ampCollector: n.ampCollector, ampLoadOther: n.ampLoadOther, splitterCollector: n.splitterCollector,
    splitterEmitter: n.splitterEmitter, rectifier: n.rectifier, preIntegrator: n.preIntegrator, follower: n.follower,
  }
}

function currentsOfBand(n: DetectorNodes): readonly string[] {
  return [n.ampCollectorCurrent, n.loadCurrent, n.feedbackCurrent, n.splitterBaseCurrent, n.splitterBiasCurrent]
}

// Pure. Band `band`'s stage record from its signals, over the window that ends at the stop.
// A driven record with a zero or non-finite AC RMS or gain is refused, as the control-voltage
// record's are.
export function bandStageMeasure(band: GainStageBand, run: ControlVoltageRun, nodes: DetectorNodes,
  s: StageSignals, stopSeconds: number): BandStageMeasure {
  const driven = run.kind === "driven"
  const end = Math.round(stopSeconds * CV_FREQUENCY_HZ) * PERIOD
  const start = end - CV_WINDOW_CYCLES * PERIOD
  const earlierStart = start - CV_WINDOW_CYCLES * PERIOD
  const points = POINTS_PER_CYCLE * CV_WINDOW_CYCLES
  const win = (x: Signal, from: number, to: number) => measureWindow(x.time, x.volts, from, to, points)
  const mean = (x: Signal) => win(x, start, end).mean
  const rms = (x: Signal) => (driven ? win(x, start, end).acRms : null)
  const change = (x: Signal) => mean(x) - win(x, earlierStart, start).mean
  const extremes = (name: StageName) => windowExtremes(s[name].time, s[name].volts, start, end, `band ${band} ${name}`)
  const gain = (out: number | null, input: number | null) =>
    (out === null || input === null ? null : 20 * Math.log10(out / input))

  const mixRms = rms(s.mix)
  const splitterCollectorRms = rms(s.splitterCollector)
  const splitterEmitterRms = rms(s.splitterEmitter)
  const ampCollectorMean = mean(s.ampCollector)
  const ampCollectorCurrentAmps = mean(s.ampCollectorCurrent)
  const intoCollector = nodes.loadIntoCollector * mean(s.loadCurrent) + nodes.feedbackIntoCollector * mean(s.feedbackCurrent) +
    nodes.splitterBiasIntoCollector * mean(s.splitterBiasCurrent)
  const rect = extremes("rectifier")
  const pre = extremes("preIntegrator")
  const fol = extremes("follower")
  const measure: BandStageMeasure = {
    band,
    mixRms,
    ampCollectorMean,
    ampLoadCurrentAmps: (mean(s.ampLoadOther) - ampCollectorMean) / nodes.loadOhms,
    ampCollectorCurrentAmps,
    collectorBalanceResidualAmps: intoCollector - ampCollectorCurrentAmps - mean(s.splitterBaseCurrent),
    splitterCollectorRms,
    splitterEmitterRms,
    splitterCollectorMean: mean(s.splitterCollector),
    splitterEmitterMean: mean(s.splitterEmitter),
    ampGainCollectorDb: gain(splitterCollectorRms, mixRms),
    ampGainEmitterDb: gain(splitterEmitterRms, mixRms),
    rectifierMean: mean(s.rectifier), rectifierMin: rect.min, rectifierMax: rect.max,
    preIntegratorMean: mean(s.preIntegrator), preIntegratorMin: pre.min, preIntegratorMax: pre.max,
    followerMean: mean(s.follower), followerMin: fol.min, followerMax: fol.max,
    stageChange: {
      ampCollector: change(s.ampCollector), splitterCollector: change(s.splitterCollector),
      splitterEmitter: change(s.splitterEmitter), rectifier: change(s.rectifier),
      preIntegrator: change(s.preIntegrator), follower: change(s.follower),
    },
  }
  assertStageMeasureFinite(run, stopSeconds, measure)
  return measure
}

function assertStageMeasureFinite(run: ControlVoltageRun, stopSeconds: number, m: BandStageMeasure): void {
  const optional: readonly (readonly [string, number | null])[] = [
    ["mixRms", m.mixRms], ["splitterCollectorRms", m.splitterCollectorRms], ["splitterEmitterRms", m.splitterEmitterRms],
    ["ampGainCollectorDb", m.ampGainCollectorDb], ["ampGainEmitterDb", m.ampGainEmitterDb],
  ]
  const where = `band ${m.band} at stop ${stopSeconds} s (${run.kind === "driven" ? `${run.inputDbv} dBV` : "zero-signal"} run)`
  for (const [name, value] of optional) {
    if (run.kind === "driven" && (value === null || !Number.isFinite(value) || (name.endsWith("Rms") && value <= 0))) {
      throw new Error(`bandStageMeasure: ${name} is ${value} for ${where}`)
    }
  }
  for (const [name, value] of Object.entries(m)) {
    if (typeof value === "number" && !Number.isFinite(value)) throw new Error(`bandStageMeasure: ${name} is ${value} for ${where}`)
  }
  for (const [name, value] of Object.entries(m.stageChange)) {
    if (!Number.isFinite(value)) throw new Error(`bandStageMeasure: stageChange.${name} is ${value} for ${where}`)
  }
}

export async function measureDetectorStop(run: ControlVoltageRun, stopSeconds: number): Promise<DetectorStopRecord> {
  const deck = controlVoltageDeck(run, stopSeconds)
  const detector = GAIN_STAGE_BANDS.map((b) => detectorNodes(b))
  const detectorNets = detector.flatMap((n) => Object.values(netsOfBand(n)))
  const currents = detector.flatMap(currentsOfBand)
  const traces = await runTransient({
    netlist: deck.netlist, nodes: [...deck.names, ...detectorNets], currents, settings: deck.settings,
  })
  const control = controlVoltageRecord(run, stopSeconds, deck.names, traces.slice(0, deck.names.length))
  const byName = new Map<string, TransientTrace>(traces.map((t) => [t.node, t]))
  const signal = (name: string): Signal => {
    const t = byName.get(name)
    if (t === undefined) throw new Error(`measureDetectorStop: no trace for ${name}`)
    return { time: t.time, volts: t.volts }
  }
  const timebaseSeconds = stageTraceTimebase(stopSeconds)
  const stages: BandStageMeasure[] = []
  const stageTraces: StageTrace[] = []
  GAIN_STAGE_BANDS.forEach((band, k) => {
    const n = detector[k]
    if (n === undefined) throw new Error(`measureDetectorStop: no detector nodes for band ${band}`)
    const nets = netsOfBand(n)
    stages.push(bandStageMeasure(band, run, n, {
      mix: signal(nets.mix), ampCollector: signal(nets.ampCollector), ampLoadOther: signal(nets.ampLoadOther),
      splitterCollector: signal(nets.splitterCollector), splitterEmitter: signal(nets.splitterEmitter),
      rectifier: signal(nets.rectifier), preIntegrator: signal(nets.preIntegrator), follower: signal(nets.follower),
      ampCollectorCurrent: signal(n.ampCollectorCurrent), loadCurrent: signal(n.loadCurrent),
      feedbackCurrent: signal(n.feedbackCurrent), splitterBaseCurrent: signal(n.splitterBaseCurrent),
      splitterBiasCurrent: signal(n.splitterBiasCurrent),
    }, stopSeconds))
    const b = bandNodes(band)
    const nodeMap: Readonly<Record<string, string>> = {
      compressorInput: b.stimulus, compressorOutput: b.output, mix: n.mix,
      splitterCollector: n.splitterCollector, splitterEmitter: n.splitterEmitter, rectifier: n.rectifier,
      preIntegrator: n.preIntegrator, follower: n.follower, control: b.control,
    }
    const volts: Record<string, readonly number[]> = {}
    for (const [name, net] of Object.entries(nodeMap)) {
      const x = signal(net)
      volts[name] = resampleTrace(x.time, x.volts, timebaseSeconds, `band ${band} ${name}`)
    }
    stageTraces.push({ band, timebaseSeconds, nodeMap, volts })
  })
  return { ...control, stages, traces: stageTraces }
}
