import { Simulation } from "eecircuit-engine"
import { genuineErrors } from "./ac.ts"
import { withSavedCurrents } from "./transient-currents.ts"
import { assertTransientSettings } from "./transient-stimulus.ts"
import type { TransientSettings } from "./transient-stimulus.ts"

export type { TransientSettings, TransientStimulus } from "./transient-stimulus.ts"
export type { TransientEnvironment } from "./netlist.ts"
export { toSpiceTransientNetlist } from "./netlist.ts"

export interface TransientTrace {
  readonly node: string
  readonly time: readonly number[]
  readonly volts: readonly number[]
}

export interface TransientRequest {
  /** Complete SPICE deck including its .tran line and .end. */
  readonly netlist: string
  /** Node names to extract, without the v() wrapper. */
  readonly nodes: readonly string[]
  /**
   * Device-current vectors to extract, in ngspice's `@device[quantity]` form with the
   * device named as the deck emits it (for example `@q107[ic]`, `@r129[i]`). runTransient
   * adds them to the deck with `.save all <currents>` (so every default vector is still
   * saved; the engine reports the vector as `i(@device[quantity])`) and returns one trace
   * per name, under the name as requested, after the node traces, in request order; such a
   * trace's `volts` holds amperes. The sign is ngspice's: a resistor's current is positive
   * from its first node to its second, a BJT's terminal current is positive into the
   * terminal. A name the deck cannot supply throws, naming it, before the engine runs
   * (withSavedCurrents says why).
   */
  readonly currents?: readonly string[]
  readonly settings: TransientSettings
}

/** Relative tolerance on a run's last sample against stopSeconds. */
const STOP_RELATIVE_TOLERANCE = 1e-9
/** Relative tolerance on a sample gap against maxStepSeconds. */
const GAP_RELATIVE_TOLERANCE = 1e-6

/**
 * Pure. Throws, naming the node and the defect, on a trace that is not a complete,
 * adequately sampled run. Called by runTransient on every trace before returning, so no
 * caller ever receives a partial result.
 */
export function validateTrace(trace: TransientTrace, settings: TransientSettings): void {
  const { node, time, volts } = trace
  assertTransientSettings(settings)
  if (time.length !== volts.length) {
    throw new Error(`Trace ${node}: time has ${time.length} samples but volts has ${volts.length}`)
  }
  if (time.length < 2) throw new Error(`Trace ${node}: has ${time.length} samples, need at least 2`)
  for (let i = 0; i < time.length; i++) {
    if (!Number.isFinite(time[i])) throw new Error(`Trace ${node}: non-finite time ${time[i]} at sample ${i}`)
    if (!Number.isFinite(volts[i])) throw new Error(`Trace ${node}: non-finite voltage ${volts[i]} at sample ${i}`)
  }
  const gapLimit = settings.maxStepSeconds * (1 + GAP_RELATIVE_TOLERANCE)
  for (let i = 1; i < time.length; i++) {
    const gap = time[i] - time[i - 1]
    if (gap <= 0) {
      throw new Error(`Trace ${node}: timestamps not strictly increasing at sample ${i} (${time[i - 1]} then ${time[i]})`)
    }
    if (gap > gapLimit) {
      throw new Error(
        `Trace ${node}: sampling gap ${gap} s at sample ${i} exceeds maxStepSeconds ${settings.maxStepSeconds}`,
      )
    }
  }
  const firstLimit = settings.saveFromSeconds + settings.stepSeconds
  if (time[0] > firstLimit) {
    throw new Error(`Trace ${node}: first sample at ${time[0]} s is later than saveFromSeconds + stepSeconds (${firstLimit})`)
  }
  const lastLimit = settings.stopSeconds - STOP_RELATIVE_TOLERANCE * settings.stopSeconds
  const last = time[time.length - 1]
  if (last < lastLimit) {
    throw new Error(`Trace ${node}: run ended early, last sample at ${last} s, stopSeconds is ${settings.stopSeconds}`)
  }
}

/** Runs one transient analysis. Throws on engine error, non-real output, a missing node,
 * or any trace validateTrace rejects. */
export async function runTransient(request: TransientRequest): Promise<readonly TransientTrace[]> {
  if (request.nodes.length === 0) {
    throw new Error("Empty node request: TransientRequest.nodes must name at least one node")
  }

  const currents = request.currents ?? []
  const simulation = new Simulation()
  await simulation.start()
  simulation.setNetList(currents.length > 0 ? withSavedCurrents(request.netlist, currents) : request.netlist)
  const result = await simulation.runSim()

  const rawErrors = simulation.getError()
  const errors = genuineErrors(rawErrors)
  if (errors.length > 0) {
    throw new Error(
      `Simulation error: ${errors.join("; ")}. Full unfiltered engine output: ${JSON.stringify(rawErrors)}`,
    )
  }
  if (result.dataType !== "real") {
    throw new Error(`Unexpected simulation data type: ${result.dataType} (expected real; check the .tran line)`)
  }

  const timeVector = result.data.find(d => d.name.toLowerCase() === "time")
  if (!timeVector) throw new Error("Simulation output contains no time vector")
  if (timeVector.values.length !== result.numPoints) {
    throw new Error(`Time vector length ${timeVector.values.length} does not match reported numPoints ${result.numPoints}`)
  }

  const extract = (name: string, wanted: string, missing: string): TransientTrace => {
    const vector = result.data.find(d => d.name.toLowerCase() === wanted)
    if (!vector) throw new Error(`${missing} not present in simulation output: ${name}`)
    const trace: TransientTrace = { node: name, time: timeVector.values, volts: vector.values }
    validateTrace(trace, request.settings)
    return trace
  }
  return [
    ...request.nodes.map(node => extract(node, `v(${node.toLowerCase()})`, "Node")),
    // The engine names a saved device-current vector i(@device[quantity]).
    ...currents.map(current => extract(current, `i(${current.toLowerCase()})`, "Device current")),
  ]
}
