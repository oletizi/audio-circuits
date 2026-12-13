/**
 * A small complex nodal solver for the h7 Seed bench board's level checks (h7 Seed prototype plan, Task 7).
 * `levels.ts` stands on it; `tests/circuits/h7-seed-bench-nodal.test.ts` checks it against answers worked by
 * hand.
 *
 * WHAT IT MODELS, AND WHAT IT REFUSES.
 * - Resistors, capacitors and inductors by their admittance at `hz`. At 0 Hz a capacitor is open and an inductor
 *   a short.
 * - A linear potentiometer as two resistors, ccw-wiper = trim x R and wiper-cw = (1 - trim) x R, `trim` from 0 to
 *   1 over the travel. A segment of 0 ohm (an end of the travel) and a 0 ohm resistor are node merges, never a
 *   large conductance (see `lib/board/scaffold/admittance.ts` for the arithmetic that forbids that). The PT6's
 *   residual resistance (0.5 % Rn) is not modelled: it narrows the travel's ends by that much.
 * - Each op-amp unit as an ideal one: in+ and in- at one voltage, the output whatever current that takes. Supply
 *   pins are not stamped. Swing, offset and finite gain are not modelled; the swing is checked separately
 *   against the TLC2272's guaranteed rows (`supplies.ts`, `stageHeadroom`).
 * - An `electricallyInert` connector (a header) carries nothing and is skipped: a shunt is a net merge
 *   `population.ts` makes before this solver sees the network.
 * Every other part (an ic, a diode, a switch, a switching connector) is refused by name: this solver cannot say
 * what it does, and a part silently left out would make a gain that is not the circuit's.
 *
 * AC GROUND. `stageGain`, `stageResponse` and `solveAc` hold the nets in `options.acGround` at 0 V (the
 * prototype's supply and reference nets, `AC_GROUND_NETS`, unless the caller names its own) and drive one net.
 */
import type { Component, Network } from "../../lib/model/index.ts"

export interface Complex {
  readonly re: number
  readonly im: number
}

/**
 * The prototype's supply and reference nets, all held at AC ground: each is a supply or a buffered reference. The board
 * codec's 5V_A and 5V_A_CODEC went with its path (the owner's G343; CR-BENCH-G343).
 */
export const AC_GROUND_NETS: readonly string[] = ["GND", "VA_PROTO", "VMID_PROTO", "VIN_9V"]

export interface AcOptions {
  /** Frequency in hertz; the level checks use 1 kHz. */
  readonly hz: number
  /** Trimmer setting, 0 to 1 over the travel, applied to every potentiometer in the network. */
  readonly trim: number
  readonly acGround?: readonly string[]
}

const c = (re: number, im = 0): Complex => ({ re, im })
const add = (a: Complex, b: Complex): Complex => c(a.re + b.re, a.im + b.im)
const sub = (a: Complex, b: Complex): Complex => c(a.re - b.re, a.im - b.im)
const mul = (a: Complex, b: Complex): Complex => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
const div = (a: Complex, b: Complex): Complex => {
  const d = b.re * b.re + b.im * b.im
  return c((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d)
}
const abs = (a: Complex): number => Math.hypot(a.re, a.im)
const ZERO = c(0)

interface Branch {
  readonly id: string
  readonly a: string
  readonly b: string
  readonly y: Complex
}

interface OpampUnit {
  readonly id: string
  readonly plus: string
  readonly minus: string
  readonly out: string
}

interface Stamps {
  readonly branches: readonly Branch[]
  readonly shorts: ReadonlyArray<readonly [string, string]>
  readonly opamps: readonly OpampUnit[]
  /** Every net a modelled part touches, an open capacitor's included, so a net left floating is found. */
  readonly touched: readonly string[]
}

function pinNet(comp: Component, unitPins: Readonly<Record<string, { readonly kind: string; readonly net?: string }>>, pin: string): string {
  const conn = unitPins[pin]
  if (conn === undefined || conn.kind !== "net" || conn.net === undefined) {
    throw new Error(`nodal: ${comp.id} pin "${pin}" is not on a net; the solver needs every pin of a part it models on a net (fix the model)`)
  }
  return conn.net
}

function checkTrim(trim: number): void {
  if (!(trim >= 0 && trim <= 1)) {
    throw new Error(`nodal: trim ${trim} is outside 0 to 1, the trimmer's travel; pass a setting on the travel, it is not clamped`)
  }
}

/** Every part's contribution at `hz` and `trim` (`trim` undefined refuses a potentiometer). */
function stamps(network: Network, hz: number, trim: number | undefined): Stamps {
  const omega = 2 * Math.PI * hz
  const branches: Branch[] = []
  const shorts: Array<readonly [string, string]> = []
  const opamps: OpampUnit[] = []
  const touched: string[] = []
  const resistive = (id: string, a: string, b: string, ohms: number) => {
    if (ohms === 0) shorts.push([a, b])
    else branches.push({ id, a, b, y: c(1 / ohms) })
  }
  for (const comp of network.components) {
    const unit = comp.units[0]
    const p = comp.parameters
    if (comp.kind === "resistor" && unit !== undefined && "ohms" in p) {
      resistive(comp.id, pinNet(comp, unit.pins, "a"), pinNet(comp, unit.pins, "b"), p.ohms)
    } else if (comp.kind === "capacitor" && unit !== undefined && "farads" in p) {
      const a = pinNet(comp, unit.pins, "a")
      const b = pinNet(comp, unit.pins, "b")
      touched.push(a, b)
      if (hz > 0) branches.push({ id: comp.id, a, b, y: c(0, omega * p.farads) })
    } else if (comp.kind === "inductor" && unit !== undefined && "henries" in p) {
      const a = pinNet(comp, unit.pins, "a")
      const b = pinNet(comp, unit.pins, "b")
      if (hz === 0 || p.henries === 0) shorts.push([a, b])
      else branches.push({ id: comp.id, a, b, y: c(0, -1 / (omega * p.henries)) })
    } else if (comp.kind === "potentiometer" && unit !== undefined && "taper" in p) {
      if (p.taper.type !== "linear") {
        throw new Error(`nodal: ${comp.id} has a ${p.taper.type} taper; only a linear trimmer is modelled (a log law needs its curve, which this solver does not take)`)
      }
      if (trim === undefined) {
        throw new Error(`nodal: ${comp.id} is a potentiometer and no trim was given; pass the setting, it is not defaulted`)
      }
      checkTrim(trim)
      const wiper = pinNet(comp, unit.pins, "wiper")
      resistive(`${comp.id}.ccw`, pinNet(comp, unit.pins, "ccw"), wiper, trim * p.ohms)
      resistive(`${comp.id}.cw`, wiper, pinNet(comp, unit.pins, "cw"), (1 - trim) * p.ohms)
    } else if (comp.kind === "opamp") {
      for (const u of comp.units) {
        opamps.push({ id: `${comp.id}.${u.name}`, plus: pinNet(comp, u.pins, "in+"), minus: pinNet(comp, u.pins, "in-"), out: pinNet(comp, u.pins, "out") })
      }
    } else if (comp.kind === "connector" && comp.part?.electricallyInert === true) {
      continue
    } else {
      throw new Error(
        `nodal: cannot model ${comp.id} (kind ${comp.kind}); the solver takes resistors, capacitors, inductors, linear ` +
          "potentiometers, ideal op-amp units and inert headers. Leave the part out of the analysis network or model it; it is not skipped silently",
      )
    }
  }
  return { branches, shorts, opamps, touched }
}

class Merge {
  private readonly parent = new Map<string, string>()
  find(x: string): string {
    let r = x
    for (let p = this.parent.get(r); p !== undefined && p !== r; p = this.parent.get(r)) r = p
    this.parent.set(x, r)
    return r
  }
  union(a: string, b: string): void {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) this.parent.set(rb, ra)
  }
}

/** Solves A x = b in place by Gaussian elimination with partial pivoting; `names` label the unknowns. */
function solveLinear(a: Complex[][], b: Complex[], names: readonly string[], why: string): Complex[] {
  const n = b.length
  const scale = Math.max(1e-300, ...a.flat().map(abs))
  for (let k = 0; k < n; k++) {
    let piv = k
    for (let r = k + 1; r < n; r++) if (abs(a[r]?.[k] ?? ZERO) > abs(a[piv]?.[k] ?? ZERO)) piv = r
    const rowP = a[piv]
    const rowK = a[k]
    if (rowP === undefined || rowK === undefined || abs(rowP[k] ?? ZERO) < scale * 1e-14) {
      throw new Error(`nodal: the network is singular at "${names[k] ?? "?"}": ${why}. Fix the analysis network; nothing is assumed for it`)
    }
    a[piv] = rowK
    a[k] = rowP
    const bp = b[piv] ?? ZERO
    b[piv] = b[k] ?? ZERO
    b[k] = bp
    for (let r = k + 1; r < n; r++) {
      const row = a[r]
      if (row === undefined) continue
      const f = div(row[k] ?? ZERO, rowP[k] ?? ZERO)
      if (f.re === 0 && f.im === 0) continue
      for (let col = k; col < n; col++) row[col] = sub(row[col] ?? ZERO, mul(f, rowP[col] ?? ZERO))
      b[r] = sub(b[r] ?? ZERO, mul(f, b[k] ?? ZERO))
    }
  }
  const x: Complex[] = new Array<Complex>(n).fill(ZERO)
  for (let k = n - 1; k >= 0; k--) {
    const row = a[k] ?? []
    let s = b[k] ?? ZERO
    for (let col = k + 1; col < n; col++) s = sub(s, mul(row[col] ?? ZERO, x[col] ?? ZERO))
    x[k] = div(s, row[k] ?? c(1))
  }
  return x
}

/** Node voltages with `fixed` nets held, at `hz`; every net of the network is in the result. */
function solve(network: Network, fixed: ReadonlyMap<string, Complex>, hz: number, trim: number | undefined): Map<string, Complex> {
  const { branches, shorts, opamps, touched } = stamps(network, hz, trim)
  const m = new Merge()
  for (const [a, b] of shorts) m.union(a, b)
  const known = new Map<string, Complex>()
  for (const [net, v] of fixed) {
    const r = m.find(net)
    const prior = known.get(r)
    if (prior !== undefined && abs(sub(prior, v)) > 1e-12) {
      throw new Error(`nodal: fixed nets joined by a short hold different voltages at "${net}"; the analysis network contradicts its sources`)
    }
    known.set(r, v)
  }
  const nets = new Set<string>()
  for (const br of branches) nets.add(m.find(br.a)).add(m.find(br.b))
  for (const t of touched) nets.add(m.find(t))
  for (const [x, y] of shorts) nets.add(m.find(x)).add(m.find(y))
  for (const u of opamps) nets.add(m.find(u.plus)).add(m.find(u.minus)).add(m.find(u.out))
  const unknown = [...nets].filter((n) => !known.has(n))
  const index = new Map(unknown.map((n, i) => [n, i]))
  const size = unknown.length + opamps.length
  const a: Complex[][] = Array.from({ length: size }, () => new Array<Complex>(size).fill(ZERO))
  const b: Complex[] = new Array<Complex>(size).fill(ZERO)
  const at = (r: number, col: number, v: Complex) => {
    const row = a[r]
    if (row !== undefined) row[col] = add(row[col] ?? ZERO, v)
  }
  for (const br of branches) {
    const p = m.find(br.a)
    const q = m.find(br.b)
    if (p === q) continue
    const ip = index.get(p)
    const iq = index.get(q)
    if (ip !== undefined) {
      at(ip, ip, br.y)
      if (iq !== undefined) at(ip, iq, c(-br.y.re, -br.y.im))
      else b[ip] = add(b[ip] ?? ZERO, mul(br.y, known.get(q) ?? ZERO))
    }
    if (iq !== undefined) {
      at(iq, iq, br.y)
      if (ip !== undefined) at(iq, ip, c(-br.y.re, -br.y.im))
      else b[iq] = add(b[iq] ?? ZERO, mul(br.y, known.get(p) ?? ZERO))
    }
  }
  opamps.forEach((u, k) => {
    const row = unknown.length + k
    const out = index.get(m.find(u.out))
    if (out === undefined) {
      throw new Error(`nodal: op-amp ${u.id}'s output is on a fixed net (${u.out}); an ideal output cannot be held, so the analysis network is wrong there`)
    }
    at(out, row, c(-1))
    for (const [net, sign] of [[u.plus, 1], [u.minus, -1]] as const) {
      const i = index.get(m.find(net))
      if (i !== undefined) at(row, i, c(sign))
      else b[row] = sub(b[row] ?? ZERO, mul(c(sign), known.get(m.find(net)) ?? ZERO))
    }
  })
  const names = [...unknown, ...opamps.map((u) => `${u.id} output current`)]
  const why = hz === 0 ? "a net with no DC path to a fixed net, or an op-amp with both inputs fixed" : "a floating net, or an op-amp with both inputs fixed"
  const x = solveLinear(a, b, names, why)
  const result = new Map<string, Complex>()
  const all = new Set<string>([...fixed.keys(), ...touched, ...shorts.flat(), ...branches.flatMap((br) => [br.a, br.b]), ...opamps.flatMap((u) => [u.plus, u.minus, u.out])])
  for (const net of all) {
    const r = m.find(net)
    const i = index.get(r)
    const v = i !== undefined ? x[i] : known.get(r)
    if (v !== undefined) result.set(net, v)
  }
  return result
}

/** AC node voltages with `drive` at `volts` and the AC ground nets at 0 V. */
export function solveAc(network: Network, drive: string, volts: number, options: AcOptions): Map<string, Complex> {
  checkTrim(options.trim)
  const fixed = new Map<string, Complex>()
  for (const g of options.acGround ?? AC_GROUND_NETS) fixed.set(g, ZERO)
  if (fixed.has(drive)) throw new Error(`nodal: the driven net "${drive}" is an AC ground net; drive a signal net`)
  fixed.set(drive, c(volts))
  return solve(network, fixed, options.hz, options.trim)
}

/** The complex transfer V(to) / V(from) at `options.hz` (1 kHz unless given). */
export function stageResponse(network: Network, from: string, to: string, trim: number, options?: { readonly hz?: number; readonly acGround?: readonly string[] }): Complex {
  const v = solveAc(network, from, 1, { hz: options?.hz ?? 1000, trim, ...(options?.acGround ? { acGround: options.acGround } : {}) })
  const out = v.get(to)
  if (out === undefined) throw new Error(`nodal: net "${to}" is not in the network's solution; name a net a modelled part touches`)
  return out
}

/** |V(to) / V(from)| at 1 kHz with every trimmer at `trim` (0 to 1 over its travel). */
export function stageGain(network: Network, from: string, to: string, trim: number, options?: { readonly hz?: number; readonly acGround?: readonly string[] }): number {
  return abs(stageResponse(network, from, to, trim, options))
}

/** The current leaving `net` through the modelled parts, from a solution of the same network. */
export function nodeOutflow(network: Network, net: string, voltages: ReadonlyMap<string, Complex>, options: AcOptions): Complex {
  const { branches } = stamps(network, options.hz, options.trim)
  const here = voltages.get(net)
  if (here === undefined) throw new Error(`nodal: net "${net}" is not in the solution; name a net a modelled part touches`)
  let sum = ZERO
  for (const br of branches) {
    const other = br.a === net ? br.b : br.b === net ? br.a : undefined
    if (other === undefined || other === net) continue
    const v = voltages.get(other)
    if (v === undefined) throw new Error(`nodal: net "${other}" is missing from the solution`)
    sum = add(sum, mul(br.y, sub(here, v)))
  }
  return sum
}

/** DC node voltages with the `fixed` nets held; `trim` is required when the network has a potentiometer. */
export function solveDc(network: Network, fixed: Readonly<Record<string, number>>, options?: { readonly trim?: number }): Map<string, number> {
  const held = new Map(Object.entries(fixed).map(([k, v]) => [k, c(v)]))
  const out = new Map<string, number>()
  for (const [net, v] of solve(network, held, 0, options?.trim)) out.set(net, v.re)
  return out
}
