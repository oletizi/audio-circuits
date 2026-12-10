/**
 * The load this board puts on Seed pin 21, VREF_A (final review M3; ruling CR-SEED-PIN21-LOAD in
 * docs/h7-seed-prototype/decisions.md). Pin 21 has no published current rating on a Seed (contract seedExceptions S-2,
 * `circuits/h7-platform/module-interface.json`), and its capacitance limit on a Seed is unpublished (S-10). So this
 * board's load is budgeted against the CONTRACT's VREF_A limits, the ones our own module guarantees
 * (module-interface.json, VREF_A `limits`: 10 mA continuous, 15 mA for at most 1 ms, 4 uF external capacitance;
 * architecture.md:227), as the reference, and the Seed is confirmed at first bring-up (bring-up.md section 7.2).
 *
 * `pin21Budget` sums EVERY component with a pin on the VREF_A net, other than the Seed socket that supplies it, and
 * REFUSES one whose role it does not recognise, naming it: a load added to pin 21 without a stated current must not
 * be left out of the sum (the same rule as the full design's `circuits/h7-platform/rail-budget.ts`). Values are read
 * from the network, not copied here. Run it on the bench's all-pots rig (`benchRig`, `./rig.ts`; bench plan Task 3): the
 * pots are off the board, wired to each position's junction, so the rig is where every pot is, and the sum is the
 * all-pots worst case; a button fit puts nothing on VREF_A (architecture.md:230). A junction pad is a row of no current
 * (what is wired to it is its own row), and a network holding a junction without its wired part refuses
 * (`requireWiredPart`), so the bare board cannot pass as a board with no pots.
 *
 * The figures follow the full design's FIG-VREF-LOAD (docs/h7-platform/analog.md:256-268) with this board's parts:
 * - a pot top: VREF_A / (R x 0.8), the B10K at -20 %, the contract's own allowance (analog.md:262, R-16);
 * - the ring reference: -5 V on the ring (analog.md:263, the ring's DC limit) through R_REF at -1 %, the BAT43's drop
 *   taken as 0 (an upper bound), plus each clamp diode's reverse leakage at the BAT43's maximum;
 * - a resistor divider: VREF_A over its top and bottom at -1 %;
 * - an op-amp's supply: the MCP6002's IQ maximum per amplifier times its amplifiers;
 * - a capacitor: no DC current; its value counts toward the capacitance;
 * - the peak adds each op-amp output charging its filter from 0 V: VREF_A over the output resistor at -1 %
 *   (analog.md:268's dynamic term), on top of the continuous sum.
 */
import type { Component, Network } from "../../lib/model/index.ts"
import { loadContract } from "../h7-platform/contract.ts"
import { RAIL_MAX_V } from "../h7-platform/rail-budget.ts"
import { offBoardItem, requireWiredPart } from "./off-board.ts"
import { OPAMP_EXPRESSION, SCHOTTKY_SIGNAL, SEED_SOCKET } from "./parts.ts"
import { isTestPad } from "./test-points.ts"

function pin21(): string {
  const p = loadContract().pins.find((x) => x.pin === 21)
  if (p === undefined || p.signal === null) {
    throw new Error("module-interface.json gives contract pin 21 no signal; pin21.ts cannot name the net it budgets")
  }
  return p.signal
}

/** Seed pin 21's net, read from the contract. */
export const PIN21_NET = pin21()

/**
 * The voltage the budget is computed at: 3.513 V, the full design's module maximum (power.md:378, `RAIL_MAX_V`), the
 * figure the contract's declared VREF_A loads use. NOT a Seed figure: a Seed's pin 21 voltage tolerance is unpublished
 * (S-10; `panel-io-figures.ts` takes 3.3 V nominal). Every current here scales with it, and bring-up measures it.
 */
export const PIN21_BUDGET_V = RAIL_MAX_V

/** module-interface.json, VREF_A `limits` (architecture.md:227): the contract's reference figures for this budget. */
export const VREF_A_LIMITS = {
  maxContinuousA: 10e-3,
  maxTransientA: 15e-3,
  maxTransientS: 1e-3,
  maxExternalCapacitanceF: 4e-6,
  /** The platform's rule (architecture.md:221): declared loads x 1.5 must fit the continuous limit. */
  margin: 1.5,
} as const

/** analog.md:262 (R-16): a B10K pot at -20 %, an allowance. */
const POT_LOW = 0.8
/** 1 % resistors at their low end (analog.md:258). */
const RESISTOR_LOW = 0.99
/** analog.md:263: -5 V on the ring, the ring's DC limit (section 10.1). */
const RING_NEGATIVE_V = -5
/**
 * Vishay 85660 Rev. 2.2 (12-May-2025) p. 2, BAT43 leakage current max 100 uA at VR 25 V, Tj 100 C. Reverse-biased by
 * about VREF_A here, at most 3.5 V, and leakage rises with VR and temperature (p. 2 Fig. 3, typical), so the row bounds it.
 */
const BAT43_LEAKAGE_MAX_A = 100e-6
/** Microchip DS20001733L p. 3, DC table: Quiescent Current per Amplifier, 170 uA maximum (IO = 0, VDD = 5.5 V). */
const MCP6002_IQ_PER_AMPLIFIER_A = 170e-6

export interface Pin21Row {
  readonly component: string
  readonly role: string
  /** Continuous worst-case current drawn from pin 21, amps. */
  readonly amps: number
  /** Extra current while an output charges its filter from 0 V, amps (the peak term); 0 for most rows. */
  readonly peakExtraA: number
  /** Capacitance this component puts directly on pin 21, farads. */
  readonly farads: number
}

export interface Pin21Budget {
  readonly rows: readonly Pin21Row[]
  readonly continuousA: number
  readonly peakA: number
  readonly capacitanceF: number
}

function connections(c: Component): ReadonlyArray<readonly [string, string]> {
  const out: Array<readonly [string, string]> = []
  for (const pins of [c.pins, ...c.units.map((u) => u.pins)]) {
    for (const [pin, conn] of Object.entries(pins)) if (conn.kind === "net") out.push([pin, conn.net])
  }
  return out
}

function netOf(c: Component, pin: string): string | undefined {
  return connections(c).find(([p]) => p === pin)?.[1]
}

function numberParameter(c: Component, name: "ohms" | "farads"): number {
  const p = c.parameters
  const v = name in p ? Object.entries(p).find(([k]) => k === name)?.[1] : undefined
  if (typeof v !== "number") throw new Error(`pin21Budget: "${c.id}" (${c.kind}) has no numeric ${name}; the budget reads values from the network and does not default them`)
  return v
}

function on(network: Network, net: string): Component[] {
  return network.components.filter((c) => connections(c).some(([, n]) => n === net))
}

/** The one resistor from `net` to GND; refused otherwise, since the divider formula describes nothing else. */
function resistorToGround(network: Network, net: string, from: Component): Component {
  const r = on(network, net).filter((c) => c.kind === "resistor" && connections(c).some(([, n]) => n === "GND"))
  const [only, ...rest] = r
  if (only === undefined || rest.length > 0) {
    throw new Error(`pin21Budget: "${from.id}" leads from ${PIN21_NET} to ${net}, which must hold exactly one resistor to GND for the divider formula; found ${r.map((c) => c.id).join(", ") || "none"}`)
  }
  return only
}

function ringReference(network: Network, d: Component, v: number): Pin21Row {
  const out = netOf(d, "cathode")
  if (out === undefined) throw new Error(`pin21Budget: diode "${d.id}" has no cathode net`)
  const here = on(network, out).filter((c) => c.id !== d.id)
  const series = here.filter((c) => c.kind === "resistor" && !connections(c).some(([, n]) => n === "GND"))
  const [rRef, ...extra] = series
  if (rRef === undefined || extra.length > 0) {
    throw new Error(`pin21Budget: the ring reference behind "${d.id}" must have exactly one series resistor on ${out}; found ${series.map((c) => c.id).join(", ") || "none"}`)
  }
  const clamps = here.filter((c) => c.kind === "diode")
  for (const c of clamps) {
    if (c.part?.mpn !== SCHOTTKY_SIGNAL.mpn) throw new Error(`pin21Budget: clamp "${c.id}" on ${out} is ${c.part?.mpn ?? "no part"}, whose leakage this budget does not hold; add its data-sheet maximum`)
  }
  const unknown = here.filter((c) => c !== rRef && !clamps.includes(c))
  if (unknown.length > 0) throw new Error(`pin21Budget: ${unknown.map((c) => c.id).join(", ")} on the ring reference node ${out} have no stated current`)
  const ringA = (v - RING_NEGATIVE_V) / (numberParameter(rRef, "ohms") * RESISTOR_LOW)
  return { component: d.id, role: "expression ring reference", amps: ringA + clamps.length * BAT43_LEAKAGE_MAX_A, peakExtraA: 0, farads: 0 }
}

function opampSupply(network: Network, c: Component, v: number): Pin21Row {
  if (c.part?.mpn !== OPAMP_EXPRESSION.mpn || netOf(c, "v+") !== PIN21_NET) {
    throw new Error(`pin21Budget: op-amp "${c.id}" (${c.part?.mpn ?? "no part"}) on ${PIN21_NET} is not the MCP6002 supplied from it; add its IQ maximum`)
  }
  let charge = 0
  for (const u of c.units) {
    const o = u.pins.out
    if (o === undefined || o.kind !== "net") continue
    // Each unit's output charges its own filter, so the units' terms add (final re-review N1); within one unit the
    // largest resistor current on its output net stands for that unit.
    let unitCharge = 0
    for (const r of on(network, o.net).filter((x) => x.kind === "resistor")) unitCharge = Math.max(unitCharge, v / (numberParameter(r, "ohms") * RESISTOR_LOW))
    charge += unitCharge
  }
  return { component: c.id, role: "expression follower supply", amps: c.units.length * MCP6002_IQ_PER_AMPLIFIER_A, peakExtraA: charge, farads: 0 }
}

function row(network: Network, c: Component, v: number): Pin21Row {
  // A test pad (CR-BENCH-TEST-POINTS) is a bare pad: a probe's load is the probe's, not the board's.
  if (isTestPad(c)) return { component: c.id, role: "test pad", amps: 0, peakExtraA: 0, farads: 0 }
  if (c.kind === "connector" && offBoardItem(c.id) !== undefined) {
    requireWiredPart(network, c.id, "pin21Budget")
    return { component: c.id, role: "junction pad", amps: 0, peakExtraA: 0, farads: 0 }
  }
  if (c.kind === "potentiometer" && netOf(c, "cw") === PIN21_NET) {
    return { component: c.id, role: "pot top", amps: v / (numberParameter(c, "ohms") * POT_LOW), peakExtraA: 0, farads: 0 }
  }
  if (c.kind === "diode" && c.part?.mpn === SCHOTTKY_SIGNAL.mpn && netOf(c, "anode") === PIN21_NET) return ringReference(network, c, v)
  if (c.kind === "opamp") return opampSupply(network, c, v)
  if (c.kind === "capacitor") {
    const other = connections(c).map(([, n]) => n).filter((n) => n !== PIN21_NET)
    if (other.join() !== "GND") throw new Error(`pin21Budget: capacitor "${c.id}" runs from ${PIN21_NET} to ${other.join(", ")}, not GND; its DC path is not stated`)
    return { component: c.id, role: "decoupling", amps: 0, peakExtraA: 0, farads: numberParameter(c, "farads") }
  }
  if (c.kind === "resistor") {
    const other = connections(c).map(([, n]) => n).find((n) => n !== PIN21_NET)
    if (other === undefined) throw new Error(`pin21Budget: resistor "${c.id}" has no net off ${PIN21_NET}`)
    const bottom = resistorToGround(network, other, c)
    return { component: c.id, role: `divider to ${other}`, amps: v / ((numberParameter(c, "ohms") + numberParameter(bottom, "ohms")) * RESISTOR_LOW), peakExtraA: 0, farads: 0 }
  }
  throw new Error(
    `pin21Budget: "${c.id}" (${c.kind}, ${c.part?.mpn ?? "no part"}) is on ${PIN21_NET} with no stated current. Pin 21 is unrated on a Seed ` +
      "(contract S-2), so every load on it is counted: add its role to circuits/h7-seed-bench/pin21.ts with a test. Not defaulted to zero",
  )
}

/** The worst-case load on pin 21 at `v` volts (the budget's figure is `PIN21_BUDGET_V`), over the composed board. */
export function pin21Budget(network: Network, v: number): Pin21Budget {
  const rows = on(network, PIN21_NET).filter((c) => c.part?.mpn !== SEED_SOCKET.mpn).map((c) => row(network, c, v))
  const continuousA = rows.reduce((s, r) => s + r.amps, 0)
  const peakA = continuousA + rows.reduce((s, r) => s + r.peakExtraA, 0)
  const capacitanceF = rows.reduce((s, r) => s + r.farads, 0)
  return { rows, continuousA, peakA, capacitanceF }
}
