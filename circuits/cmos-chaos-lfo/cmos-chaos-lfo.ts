/**
 * The CMOS chaos LFO: three Schmitt-trigger relaxation oscillators on one CD40106B, coupled in a
 * ring so none of them settles into a rate of its own. A bench experiment, off-board, on the core
 * board's 5 V rail.
 *
 * SOURCE. Every component, value, net and designator is transcribed from the parts table in
 * docs/superpowers/specs/2026-12-09-off-board-experiments-design.md (circuit 1), carried into
 * docs/superpowers/plans/2026-12-10-bench-experiment-circuits.md Task 2. Nothing here was
 * reasoned from what a relaxation oscillator usually looks like.
 *
 * WHAT IS NOT HERE. No board, no BOM, no SPICE, no footprint for the panel parts. Whether the ring
 * oscillates is `oscillation.ts`'s job against the transcribed figures, and is analysis, not a
 * measurement of a chip.
 *
 * THE RING. Each oscillator is one inverter, a stop resistor from its output to a rate pot wired as
 * a rheostat, and a timing capacitor to ground on the pot's wiper side. Each timing node is also
 * fed from ANOTHER oscillator's output through a 4M7: B drives A (through the CHAOS depth
 * divider), C drives B, A drives C. A chain instead of a ring leaves one oscillator undriven and
 * uncoupled, which is not the experiment, so `assertRingClosed` refuses it at construction.
 */
import { circuit, NC, net } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import {
  HEX_SCHMITT, NON_POLARIZED_CAP, RESISTOR, panelPotDivider, panelPotRheostat, selector,
} from "./parts.ts"

type Key = "a" | "b" | "c"
type Unit = "A" | "B" | "C"

export interface OscillatorSpec {
  readonly inverterUnit: Unit
  readonly ratePotId: string
  readonly stopResistorId: string
  readonly timingCapIds: readonly string[]
  /** The resistor that drives THIS oscillator's timing node. */
  readonly couplingResistorId: string
  /** Whose output that resistor comes from. */
  readonly drivenBy: Key
  readonly timingNet: string
  readonly outputNet: string
}

export const OSCILLATORS: Readonly<Record<Key, OscillatorSpec>> = {
  a: {
    inverterUnit: "A", ratePotId: "rate_a_pot", stopResistorId: "rate_a_stop",
    timingCapIds: ["timing_cap_a_slow", "timing_cap_a_mid", "timing_cap_a_fast"],
    couplingResistorId: "coupling_b_to_a", drivenBy: "b",
    timingNet: "OSC_A_T", outputNet: "OSC_A_OUT",
  },
  b: {
    inverterUnit: "B", ratePotId: "rate_b_pot", stopResistorId: "rate_b_stop",
    timingCapIds: ["timing_cap_b"],
    couplingResistorId: "coupling_c_to_b", drivenBy: "c",
    timingNet: "OSC_B_T", outputNet: "OSC_B_OUT",
  },
  c: {
    inverterUnit: "C", ratePotId: "rate_c_pot", stopResistorId: "rate_c_stop",
    timingCapIds: ["timing_cap_c"],
    couplingResistorId: "coupling_a_to_c", drivenBy: "a",
    timingNet: "OSC_C_T", outputNet: "OSC_C_OUT",
  },
}

/** Inverters D-F: inputs to ground, outputs left as no-connects. */
export const UNUSED_INVERTERS = ["D", "E", "F"] as const

/** Id to the spec's reference designator. The only place the two vocabularies meet. */
export const DESIGNATORS: Readonly<Record<string, string>> = {
  hex_schmitt: "U1",
  rate_a_pot: "RV1", rate_a_stop: "R1",
  timing_cap_a_slow: "C1", timing_cap_a_mid: "C2", timing_cap_a_fast: "C3",
  timing_cap_select: "SW1",
  rate_b_pot: "RV2", rate_b_stop: "R2", timing_cap_b: "C4",
  rate_c_pot: "RV3", rate_c_stop: "R3", timing_cap_c: "C5",
  chaos_depth_pot: "RV4",
  coupling_b_to_a: "R12", coupling_c_to_b: "R4", coupling_a_to_c: "R13",
  shape_select: "SW2", shape_smoothing_resistor: "R5", shape_smoothing_cap: "C6",
  supply_bypass: "C7",
}

const KEYS: readonly Key[] = ["a", "b", "c"]

function pinNet(component: Component, unitName: string, pin: string): string | undefined {
  const connection = component.units.find(u => u.name === unitName)?.pins[pin]
  return connection?.kind === "net" ? connection.net : undefined
}

function mainNets(component: Component): readonly string[] {
  const unit = component.units[0]
  if (unit === undefined) return []
  return Object.values(unit.pins).flatMap(c => (c.kind === "net" ? [c.net] : []))
}

/**
 * Refuses a network whose three oscillators are not a closed ring of coupling.
 *
 * Derived from the NETS, not from the ids in `OSCILLATORS`: each inverter's timing node must touch
 * exactly one resistor (the stop resistor goes to the RATE net, so it does not), whose far end is
 * another oscillator's output or the wiper of a divider whose cw end is one. Every oscillator must
 * be driven by exactly one other and drive exactly one, and the derived drivers must equal the
 * `drivenBy` the map declares. Not defaulted: a chain would build and look fine on a page, and
 * would never couple.
 */
export function assertRingClosed(components: readonly Component[]): void {
  const hex = components.find(c => c.id === "hex_schmitt")
  if (hex === undefined) {
    throw new Error('assertRingClosed: no component "hex_schmitt"; the ring is read off its inverter units, so add U1 to the network being checked')
  }
  const keyOfOutput = new Map<string, Key>()
  for (const key of KEYS) {
    const out = pinNet(hex, OSCILLATORS[key].inverterUnit, "out")
    if (out === undefined) throw new Error(`assertRingClosed: inverter ${OSCILLATORS[key].inverterUnit} output is not on a net`)
    keyOfOutput.set(out, key)
  }

  const driverOf = new Map<Key, Key>()
  for (const key of KEYS) {
    const o = OSCILLATORS[key]
    const timing = pinNet(hex, o.inverterUnit, "in")
    if (timing === undefined) throw new Error(`assertRingClosed: inverter ${o.inverterUnit} input is not on a net`)
    const undriven = (why: string): Error => new Error(
      `assertRingClosed: oscillator "${key}" (inverter ${o.inverterUnit}, timing net ${timing}) is undriven: ${why}. `
      + `A ring needs B to drive A, C to drive B and A to drive C; restore the coupling resistor (${o.couplingResistorId}) in circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts.`,
    )
    const touching = components.filter(c => c.kind === "resistor" && mainNets(c).includes(timing))
    if (touching.length !== 1) {
      throw undriven(`${touching.length} resistors touch it where exactly one coupling resistor is required`)
    }
    const coupler = touching[0]
    const far = mainNets(coupler).find(n => n !== timing)
    if (far === undefined) throw undriven(`${coupler.id} has both pins on the timing net`)
    let source = keyOfOutput.get(far)
    if (source === undefined) {
      const divider = components.find(c => c.kind === "potentiometer" && pinNet(c, "MAIN", "wiper") === far)
      const top = divider === undefined ? undefined : pinNet(divider, "MAIN", "cw")
      source = top === undefined ? undefined : keyOfOutput.get(top)
    }
    if (source === undefined) throw undriven(`${coupler.id} reaches net ${far}, which is neither an oscillator output nor a divider tapped from one`)
    if (source === key) throw undriven(`${coupler.id} takes its drive from the oscillator's own output`)
    if (source !== o.drivenBy) {
      throw new Error(`assertRingClosed: oscillator "${key}" is driven by "${source}" in the nets but OSCILLATORS declares "${o.drivenBy}"; correct whichever is wrong`)
    }
    driverOf.set(key, source)
  }

  for (const key of KEYS) {
    const drives = [...driverOf.values()].filter(s => s === key).length
    if (drives !== 1) {
      throw new Error(`assertRingClosed: oscillator "${key}" drives ${drives} others where a ring needs exactly one`)
    }
  }
}

export function cmosChaosLfo(): Network {
  const b = circuit()

  b.add({
    id: "hex_schmitt", kind: "ic", parameters: {}, part: HEX_SCHMITT, pins: {},
    units: [
      { name: "A", pins: { in: net("OSC_A_T"), out: net("OSC_A_OUT") } },
      { name: "B", pins: { in: net("OSC_B_T"), out: net("OSC_B_OUT") } },
      { name: "C", pins: { in: net("OSC_C_T"), out: net("OSC_C_OUT") } },
      // A floating CMOS input is not a don't-care, so the unused inputs go to GND. The outputs are
      // no-connects and NOT tied to ground or to each other: that would short a CMOS driver.
      ...UNUSED_INVERTERS.map(name => ({ name, pins: { in: net("GND"), out: NC } })),
      { name: "POWER", pins: { vss: net("GND"), vdd: net("VCC") } },
    ],
  })

  // Oscillator A: rate pot, stop resistor, and three timing caps picked by SW1.
  b.add(panelPotRheostat("rate_a_pot", "500K", "RATE_A", "OSC_A_T"))
  b.resistor("rate_a_stop", "10K", { a: "OSC_A_OUT", b: "RATE_A" }, RESISTOR)
  b.capacitor("timing_cap_a_slow", "10uF", { a: "OSC_A_C1", b: "GND" }, NON_POLARIZED_CAP)
  b.capacitor("timing_cap_a_mid", "100nF", { a: "OSC_A_C2", b: "GND" }, NON_POLARIZED_CAP)
  b.capacitor("timing_cap_a_fast", "10nF", { a: "OSC_A_C3", b: "GND" }, NON_POLARIZED_CAP)
  b.add(selector(
    "timing_cap_select", "10u / 100n / 10n", ["10u", "100n", "10n"],
    { "1": "OSC_A_C1", "2": "OSC_A_C2", "3": "OSC_A_T", "4": "OSC_A_C3" },
    { "10u": [["3", "1"]], "100n": [["3", "2"]], "10n": [["3", "4"]] },
    "Switch:SW_SP3T",
  ))

  b.add(panelPotRheostat("rate_b_pot", "500K", "RATE_B", "OSC_B_T"))
  b.resistor("rate_b_stop", "10K", { a: "OSC_B_OUT", b: "RATE_B" }, RESISTOR)
  b.capacitor("timing_cap_b", "10uF", { a: "OSC_B_T", b: "GND" }, NON_POLARIZED_CAP)

  b.add(panelPotRheostat("rate_c_pot", "500K", "RATE_C", "OSC_C_T"))
  b.resistor("rate_c_stop", "10K", { a: "OSC_C_OUT", b: "RATE_C" }, RESISTOR)
  b.capacitor("timing_cap_c", "10uF", { a: "OSC_C_T", b: "GND" }, NON_POLARIZED_CAP)

  // CHAOS is a divider, not a rheostat: it scales how much of B reaches A, down to none.
  b.add(panelPotDivider("chaos_depth_pot", "100K", "GND", "CHAOS_W", "OSC_B_OUT"))
  b.resistor("coupling_b_to_a", "4M7", { a: "CHAOS_W", b: "OSC_A_T" }, RESISTOR)
  b.resistor("coupling_c_to_b", "4M7", { a: "OSC_C_OUT", b: "OSC_B_T" }, RESISTOR)
  b.resistor("coupling_a_to_c", "4M7", { a: "OSC_A_OUT", b: "OSC_C_T" }, RESISTOR)

  b.add(selector(
    "shape_select", "SHAPE", ["square", "smoothed"],
    { "1": "OSC_A_OUT", "2": "CV_OUT", "3": "CV_SMOOTH" },
    { square: [["2", "1"]], smoothed: [["2", "3"]] },
    "Switch:SW_SPDT",
  ))
  b.resistor("shape_smoothing_resistor", "10K", { a: "OSC_A_OUT", b: "CV_SMOOTH" }, RESISTOR)
  b.capacitor("shape_smoothing_cap", "10uF", { a: "CV_SMOOTH", b: "GND" }, NON_POLARIZED_CAP)

  b.capacitor("supply_bypass", "100nF", { a: "VCC", b: "GND" }, NON_POLARIZED_CAP)

  b.port("cv_out", "CV_OUT").port("vcc", "VCC").port("gnd", "GND")

  const network = b.done()
  assertRingClosed(network.components)
  return network
}
