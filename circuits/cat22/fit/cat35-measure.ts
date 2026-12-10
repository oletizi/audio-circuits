// One settled Cat. 35 measurement of a network that carries a drive port, an output port and
// a band's control line: the run-length and settling rule shared by the per-band harness
// (cat35-harness.ts) and the encoder composition (cat35-encoder.ts).
//
// - The drive is an ideal source (series 0 ohm) at the drive port: sine, offset the pin's DC,
//   amplitude inputRms x sqrt(2), CAT35_FREQUENCY_HZ.
// - The output port is read at 1e12 ohm.
// - The run lasts `initialSeconds`; the last two windows of `windowCycles` cycles each are
//   compared with measureWindow. The run is settled when the control line's mean and the
//   output's AC RMS each change by less than SETTLED_RELATIVE between them. If not, the run
//   is repeated at double the length, up to `maxSeconds`, and then throws "not settled"
//   with both figures.
// - Every trace passes validateTrace before anything is computed from it.
// - The figures are the last window's: output AC RMS, output mean, control-line mean.
import { resolveNetwork } from "../../../lib/model/control-state.ts"
import type { ControlState } from "../../../lib/model/control-state.ts"
import type { Network } from "../../../lib/model/types.ts"
import { measureWindow } from "../../../lib/sim/level-sweep.ts"
import type { WindowMeasure } from "../../../lib/sim/level-sweep.ts"
import type { SupplyModel } from "../../../lib/sim/netlist.ts"
import { spiceNodeName } from "../../../lib/sim/netlist.ts"
import { runTransient, toSpiceTransientNetlist, validateTrace } from "../../../lib/sim/transient.ts"
import type { TransientEnvironment, TransientSettings, TransientTrace } from "../../../lib/sim/transient.ts"
import type { BandNumber } from "../index.ts"
import { CAT35_FREQUENCY_HZ } from "./cat35.ts"
import type { Cat35Condition } from "./cat35.ts"
import { withFetCandidate } from "./fet-candidate.ts"
import type { FetCandidate } from "./fet-candidate.ts"
import type { Cat35Measure } from "./objective.ts"

export interface Cat35RunOptions {
  readonly initialSeconds: number
  readonly maxSeconds: number
  readonly windowCycles: number
  readonly pointsPerCycle: number
}

export const CAT35_RUN: Cat35RunOptions = { initialSeconds: 0.5, maxSeconds: 4, windowCycles: 20, pointsPerCycle: 64 }

export const SETTLED_RELATIVE = 0.002 // the brief's 0.2%
export const OUTPUT_LOAD_OHMS = 1e12 // the repository's "unloaded"
const SAVE_MARGIN_STEPS = 2 // ngspice's first saved sample can land up to a step after tstart

const NO_CONTROLS: ControlState = { potPositions: {}, switchPositions: {} } // the card has no pots or switches

// What one fixture gives the measurement: its network, ports and DC sources.
export interface Cat35Fixture {
  readonly band: BandNumber
  readonly network: Network
  readonly drivePort: string
  readonly driveDc: number // the drive pin's DC, the sine's offset
  readonly outputPort: string
  readonly controlNet: string
  readonly supplies: readonly SupplyModel[]
  readonly fet: FetCandidate
}

export interface Cat35Settled {
  readonly measure: Cat35Measure
  readonly stopSeconds: number // the run length that settled
  readonly wallSeconds: number // wall-clock for the whole measurement, every run included
}

function checkRun(run: Cat35RunOptions): void {
  for (const [k, v] of Object.entries(run)) {
    if (!Number.isFinite(v) || v <= 0) throw new Error(`Cat35RunOptions.${k} must be finite and greater than zero, got ${v}`)
  }
  if (!Number.isInteger(run.windowCycles) || !Number.isInteger(run.pointsPerCycle)) {
    throw new Error(`Cat35RunOptions windowCycles and pointsPerCycle must be integers, got ${run.windowCycles}, ${run.pointsPerCycle}`)
  }
  if (run.maxSeconds < run.initialSeconds) {
    throw new Error(`Cat35RunOptions.maxSeconds (${run.maxSeconds}) is less than initialSeconds (${run.initialSeconds})`)
  }
  const twoWindows = (2 * run.windowCycles) / CAT35_FREQUENCY_HZ
  if (twoWindows >= run.initialSeconds) {
    throw new Error(`Cat35RunOptions: two windows of ${run.windowCycles} cycles (${twoWindows} s) do not fit in ` +
      `initialSeconds ${run.initialSeconds}`)
  }
}

function environment(fixture: Cat35Fixture, inputRms: number, settings: TransientSettings): TransientEnvironment {
  return {
    source: {
      port: fixture.drivePort, seriesOhms: 0,
      stimulus: { kind: "sine", amplitude: inputRms * Math.SQRT2, frequencyHz: CAT35_FREQUENCY_HZ, offset: fixture.driveDc },
    },
    load: { port: fixture.outputPort, ohms: OUTPUT_LOAD_OHMS },
    supplies: fixture.supplies,
    groundPort: "ground",
    settings,
  }
}

// The deck one run of `fixture` simulates, with the FET candidate applied.
export function cat35Deck(fixture: Cat35Fixture, inputRms: number, settings: TransientSettings): string {
  const resolved = resolveNetwork(fixture.network, NO_CONTROLS)
  return withFetCandidate(toSpiceTransientNetlist(resolved, environment(fixture, inputRms, settings)), fixture.fet)
}

function portNet(fixture: Cat35Fixture, port: string): string {
  const n = fixture.network.ports[port]
  if (n === undefined) throw new Error(`Cat. 35 fixture band ${fixture.band}: no port ${port}`)
  return n
}

interface Windows { readonly output: readonly [WindowMeasure, WindowMeasure]; readonly control: readonly [WindowMeasure, WindowMeasure] }

async function runOnce(fixture: Cat35Fixture, inputRms: number, stop: number, run: Cat35RunOptions): Promise<Windows> {
  const period = 1 / CAT35_FREQUENCY_HZ
  const step = period / run.pointsPerCycle
  const w = run.windowCycles * period
  const settings: TransientSettings = {
    stepSeconds: step, stopSeconds: stop, saveFromSeconds: Math.max(0, stop - 2 * w - SAVE_MARGIN_STEPS * step), maxStepSeconds: step,
  }
  const outputNode = spiceNodeName(portNet(fixture, fixture.outputPort))
  const controlNode = spiceNodeName(fixture.controlNet)
  const traces = await runTransient({ netlist: cat35Deck(fixture, inputRms, settings), nodes: [outputNode, controlNode], settings })
  for (const t of traces) validateTrace(t, settings)
  const [out, ctl] = traces
  if (out === undefined || ctl === undefined) throw new Error(`Cat. 35 run band ${fixture.band}: expected two traces, got ${traces.length}`)
  const points = run.windowCycles * run.pointsPerCycle + 1
  const pair = (t: TransientTrace): readonly [WindowMeasure, WindowMeasure] => [
    measureWindow(t.time, t.volts, stop - 2 * w, stop - w, points),
    measureWindow(t.time, t.volts, stop - w, stop, points),
  ]
  return { output: pair(out), control: pair(ctl) }
}

function relativeChange(a: number, b: number): number {
  return Math.abs(b - a) / Math.abs(b)
}

export async function measureSettled(fixture: Cat35Fixture, condition: Cat35Condition, inputRms: number,
  run: Cat35RunOptions): Promise<Cat35Settled> {
  checkRun(run)
  if (!Number.isFinite(inputRms) || inputRms <= 0) throw new Error(`Cat. 35 inputRms must be finite and greater than zero, got ${inputRms}`)
  const started = performance.now()
  let stop = run.initialSeconds
  for (;;) {
    const { output, control } = await runOnce(fixture, inputRms, stop, run)
    const acChange = relativeChange(output[0].acRms, output[1].acRms)
    const controlChange = relativeChange(control[0].mean, control[1].mean)
    if (acChange < SETTLED_RELATIVE && controlChange < SETTLED_RELATIVE) {
      return {
        measure: {
          band: fixture.band, condition, inputRms,
          outputAcRms: output[1].acRms, outputDc: output[1].mean, controlDc: control[1].mean,
        },
        stopSeconds: stop,
        wallSeconds: (performance.now() - started) / 1000,
      }
    }
    if (stop >= run.maxSeconds) {
      throw new Error(`Cat. 35 band ${fixture.band} ${condition} at ${inputRms} V RMS: not settled at ${stop} s ` +
        `(maxSeconds ${run.maxSeconds}): output AC RMS ${output[0].acRms} then ${output[1].acRms} V ` +
        `(change ${(acChange * 100).toFixed(4)}%), control DC ${control[0].mean} then ${control[1].mean} V ` +
        `(change ${(controlChange * 100).toFixed(4)}%); both must change by less than ${SETTLED_RELATIVE * 100}%`)
    }
    stop = Math.min(2 * stop, run.maxSeconds)
  }
}
