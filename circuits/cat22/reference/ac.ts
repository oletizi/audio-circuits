// Measurement helpers for the CAT22 transcription checks
// (tests/circuits/cat22-filters.test.ts): multi-node AC sweeps of one network, complex
// ratios between nodes, the analytic two-pole responses the checks compare against, and
// the worst-case deviation over a frequency range. Nothing here chooses a source, load,
// supply or tolerance: each caller states its own.
import { resolveNetwork } from "../../../lib/model/control-state.ts"
import type { ControlState } from "../../../lib/model/control-state.ts"
import type { Network } from "../../../lib/model/types.ts"
import { runAcSweep } from "../../../lib/sim/ac.ts"
import type { AcPoint } from "../../../lib/sim/ac.ts"
import { spiceNodeName, toSpiceNetlist, toSpiceOperatingPointNetlist } from "../../../lib/sim/netlist.ts"
import type { OperatingPointEnvironment, SweepModel } from "../../../lib/sim/netlist.ts"
import { runOperatingPoint } from "../../../lib/sim/operating-point.ts"
// No pot or switch is set: this network carries no controls.
const NO_CONTROLS: ControlState = { potPositions: {}, switchPositions: {} }

export interface Complex {
  readonly re: number
  readonly im: number
}

export function div(a: Complex, b: Complex): Complex {
  const d = b.re * b.re + b.im * b.im
  if (d === 0) throw new Error("complex division by zero")
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d }
}

export function sub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im }
}

export function add(...terms: readonly Complex[]): Complex {
  return terms.reduce((s, t) => ({ re: s.re + t.re, im: s.im + t.im }), { re: 0, im: 0 })
}

export function abs(a: Complex): number {
  return Math.hypot(a.re, a.im)
}

export function argDeg(a: Complex): number {
  return (Math.atan2(a.im, a.re) * 180) / Math.PI
}

// One frequency's complex voltage at every requested net.
export interface Sample {
  readonly hz: number
  readonly at: (net: string) => Complex
}

// Runs one AC sweep of `network` and returns, per sweep point, the complex voltage of
// every net in `nets`. The SPICE node for a net is taken from the emitter's own rule
// (spiceNodeName), so a net is named here exactly as the network names it.
export async function sweepNets(network: Network, environment: OperatingPointEnvironment,
  sweep: SweepModel, nets: readonly string[]): Promise<readonly Sample[]> {
  const resolved = resolveNetwork(network, NO_CONTROLS)
  return sweepDeck(toSpiceNetlist(resolved, { ...environment, sweep }), nets)
}

// As sweepNets, for an AC deck already emitted (and perhaps edited, as withPerturbation does).
export async function sweepDeck(netlist: string, nets: readonly string[]): Promise<readonly Sample[]> {
  const nodes = nets.map(spiceNodeName)
  const sweeps = await runAcSweep({ netlist, nodes })
  const byNet = new Map<string, readonly AcPoint[]>(nets.map((n, i) => [n, sweeps[i].points]))
  const first = sweeps[0].points
  return first.map((point, index) => ({
    hz: point.frequency,
    at: (net: string): Complex => {
      const points = byNet.get(net)
      if (points === undefined) throw new Error(`net not swept: ${net}`)
      const p = points[index]
      return { re: p.real, im: p.imaginary }
    },
  }))
}

// The sample at `hz`, matched to 1e-9 relative: ngspice lands both ends of a decade sweep
// on the requested start and stop frequencies.
export function sampleAt(samples: readonly Sample[], hz: number): Sample {
  const found = samples.find((s) => Math.abs(s.hz - hz) <= hz * 1e-9)
  if (found === undefined) throw new Error(`no sweep point at ${hz} Hz`)
  return found
}

// The analytic two-pole response at f, unity in its passband:
// low-pass 1 / (1 - x^2 + j x / Q), high-pass -x^2 / (1 - x^2 + j x / Q), x = f / f0.
export function twoPole(shape: "lowpass" | "highpass", f0: number, q: number, f: number): Complex {
  const x = f / f0
  const den: Complex = { re: 1 - x * x, im: x / q }
  const num: Complex = shape === "lowpass" ? { re: 1, im: 0 } : { re: -x * x, im: 0 }
  return div(num, den)
}

export interface Deviation {
  readonly db: number // signed: simulated minus analytic, both normalised
  readonly hz: number
}

// Worst-case magnitude deviation, in dB, of a simulated transfer against an analytic one,
// both normalised to their own magnitude at `normHz`, over every sample in [lo, hi].
export function worstDeviation(samples: readonly Sample[], transfer: (s: Sample) => Complex,
  analytic: (hz: number) => Complex, normHz: number, lo: number, hi: number): Deviation {
  const simNorm = abs(transfer(sampleAt(samples, normHz)))
  const anaNorm = abs(analytic(normHz))
  let worst: Deviation = { db: 0, hz: Number.NaN }
  for (const s of samples) {
    if (s.hz < lo * (1 - 1e-9) || s.hz > hi * (1 + 1e-9)) continue
    const sim = 20 * Math.log10(abs(transfer(s)) / simNorm)
    const ana = 20 * Math.log10(abs(analytic(s.hz)) / anaNorm)
    const db = sim - ana
    if (Number.isNaN(worst.hz) || Math.abs(db) > Math.abs(worst.db)) worst = { db, hz: s.hz }
  }
  if (Number.isNaN(worst.hz)) throw new Error(`no sweep point in ${lo}-${hi} Hz`)
  return worst
}

// DC operating point: the voltage of every net in `nets` ("0" for the ground net).
export async function operatingPoint(network: Network, environment: OperatingPointEnvironment,
  nets: readonly string[]): Promise<ReadonlyMap<string, number>> {
  const resolved = resolveNetwork(network, NO_CONTROLS)
  const ground = resolved.ports[environment.groundPort]
  if (ground === undefined) throw new Error(`ground port not present: ${environment.groundPort}`)
  const live = [...new Set(nets.filter((n) => n !== ground))]
  const values = await runOperatingPoint({
    netlist: toSpiceOperatingPointNetlist(resolved, environment), nodes: live.map(spiceNodeName),
  })
  const out = new Map<string, number>([[ground, 0]])
  for (const n of live) {
    const v = values[spiceNodeName(n)]
    if (v === undefined) throw new Error(`no operating-point voltage for ${n}`)
    out.set(n, v)
  }
  return out
}
