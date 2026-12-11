/**
 * **WHAT THE CMOS CHAOS LFO'S NETWORK SAYS ABOUT ITSELF, AND NOTHING ELSE.**
 *
 * Every assertion here is about connectivity and the parts declared: which pin sits on which net,
 * what a switch shorts in each position, what a pot does when its wiper lifts. The network is
 * read through the probes in `network-probes.ts`, which throw on an absent id or pin, so a rename
 * fails a test instead of comparing two absent things.
 *
 * **WHAT THIS TEST IS NOT EVIDENCE FOR.** It says nothing about whether the circuit oscillates, at
 * what rate, or whether the three oscillators couple into anything chaotic: that is the job of
 * `oscillation.ts` against the transcribed data-sheet figures, and it is analysis rather than a
 * measurement of a chip. Nothing here has run a 40106. A network that passes every test below can
 * still sit still on the bench.
 *
 * The ring test derives the ring from the nets rather than reading it off `OSCILLATORS`, then
 * compares the two, so a wrong entry in the map is a failure here and not a quiet agreement.
 */
import { test, expect } from "bun:test"
import {
  DESIGNATORS, OSCILLATORS, UNUSED_INVERTERS, assertRingClosed, cmosChaosLfo,
} from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts"
import { CERAMIC_CAP, FILM_CAP } from "../../circuits/cmos-chaos-lfo/parts.ts"
import {
  componentById, netOfPin, netsTouched, parameterOf, unitPin,
} from "./network-probes.ts"
import type { Component, Network } from "../../lib/model/types.ts"

const net = cmosChaosLfo()
const UNITS = ["A", "B", "C"] as const
const KEYS = ["a", "b", "c"] as const

function pinNets(component: Component): readonly string[] {
  return netsTouched(component)
}

/** The net on a two-terminal part's pin, by unit "MAIN". */
function end(id: string, pin: string): string {
  return netOfPin(net, id, "MAIN", pin)
}

test("the network validates and declares exactly three ports", () => {
  expect(Object.keys(cmosChaosLfo().ports).sort()).toEqual(["cv_out", "gnd", "vcc"])
  expect(net.ports).toEqual({ cv_out: "CV_OUT", vcc: "VCC", gnd: "GND" })
})

test("each oscillator is an inverter with its own resistor leg and timing cap", () => {
  for (const key of KEYS) {
    const o = OSCILLATORS[key]
    const unit = o.inverterUnit
    // the inverter's input is the timing net and its output is the oscillator's output net
    expect(netOfPin(net, "hex_schmitt", unit, "in")).toBe(o.timingNet)
    expect(netOfPin(net, "hex_schmitt", unit, "out")).toBe(o.outputNet)
    // the stop resistor joins that output to the rate pot's ccw end
    const stopOut = end(o.stopResistorId, "a")
    const stopFar = end(o.stopResistorId, "b")
    expect(stopOut).toBe(o.outputNet)
    expect(netOfPin(net, o.ratePotId, "MAIN", "ccw")).toBe(stopFar)
    // the pot's wiper side is the timing net, which is not the ccw net
    expect(netOfPin(net, o.ratePotId, "MAIN", "wiper")).toBe(o.timingNet)
    expect(stopFar).not.toBe(o.timingNet)
    // every timing cap hangs on the timing node (directly, or through SW1 for A) and on GND
    expect(o.timingCapIds.length).toBeGreaterThan(0)
    for (const capId of o.timingCapIds) {
      expect(end(capId, "b")).toBe("GND")
    }
  }
  // B and C wire their cap to the timing net directly; A's three go through SW1
  expect(end("timing_cap_b", "a")).toBe("OSC_B_T")
  expect(end("timing_cap_c", "a")).toBe("OSC_C_T")
  expect(netOfPin(net, "timing_cap_select", "MAIN", "3")).toBe("OSC_A_T")
  expect(OSCILLATORS.a.timingCapIds).toEqual(["timing_cap_a_slow", "timing_cap_a_mid", "timing_cap_a_fast"])
})

test("the ring is closed: B drives A, C drives B, A drives C", () => {
  // Re-derived from the nets. The timing node of each inverter touches exactly one resistor (the
  // stop resistor goes to the RATE net instead), and that resistor's far end is either another
  // oscillator's output or the wiper of a divider whose cw end is one.
  const outputOwner = new Map<string, string>()
  for (const unit of UNITS) outputOwner.set(netOfPin(net, "hex_schmitt", unit, "out"), unit)

  const drivenBy = new Map<string, string>()
  for (const unit of UNITS) {
    const timing = netOfPin(net, "hex_schmitt", unit, "in")
    const resistors = net.components.filter(
      c => c.kind === "resistor" && pinNets(c).includes(timing),
    )
    expect(resistors.length).toBe(1)
    const coupler = resistors[0]
    const [a, b] = [end(coupler.id, "a"), end(coupler.id, "b")]
    const far = a === timing ? b : a
    let source = outputOwner.get(far)
    if (source === undefined) {
      const divider = net.components.find(
        c => c.kind === "potentiometer" && c.units[0].pins.wiper?.kind === "net" && netOfPin(net, c.id, "MAIN", "wiper") === far,
      )
      if (divider === undefined) throw new Error(`net ${far} is neither an oscillator output nor a divider wiper`)
      source = outputOwner.get(netOfPin(net, divider.id, "MAIN", "cw"))
    }
    if (source === undefined) throw new Error(`the coupling into ${timing} reaches no oscillator output`)
    drivenBy.set(unit, source)
  }

  // B drives A, C drives B, A drives C
  expect(Object.fromEntries(drivenBy)).toEqual({ A: "B", B: "C", C: "A" })
  // every oscillator drives exactly one other
  expect([...drivenBy.values()].sort()).toEqual(["A", "B", "C"])
  // the declared map agrees with what the nets say
  for (const key of KEYS) {
    const o = OSCILLATORS[key]
    expect(drivenBy.get(o.inverterUnit)).toBe(OSCILLATORS[o.drivenBy].inverterUnit)
    expect(pinNets(componentById(net, o.couplingResistorId))).toContain(o.timingNet)
  }
  expect(() => assertRingClosed(net.components)).not.toThrow()
})

test("a chain fails", () => {
  const chain: Network = {
    ...net,
    components: net.components.filter(c => c.id !== "coupling_a_to_c"),
  }
  // C is the oscillator A used to drive, so it is the one left undriven
  expect(() => assertRingClosed(chain.components)).toThrow(/oscillator "c".*undriven/)
  // and so a missing leg anywhere else names its own oscillator
  const noB = net.components.filter(c => c.id !== "coupling_c_to_b")
  expect(() => assertRingClosed(noB)).toThrow(/oscillator "b".*undriven/)
})

test("CHAOS is a divider and not a rheostat", () => {
  const ccw = netOfPin(net, "chaos_depth_pot", "MAIN", "ccw")
  const wiper = netOfPin(net, "chaos_depth_pot", "MAIN", "wiper")
  const cw = netOfPin(net, "chaos_depth_pot", "MAIN", "cw")
  expect(ccw).toBe("GND")
  expect(cw).toBe(OSCILLATORS.b.outputNet)
  expect(pinNets(componentById(net, "coupling_b_to_a"))).toContain(wiper)
  expect(ccw).not.toBe(wiper)
  expect(wiper).not.toBe(cw)
})

test("every rate pot fails to its maximum resistance", () => {
  // Wiper strapped to cw: lifting the wiper leaves the whole element in circuit, so the leg
  // fails HIGH, never open and never zero.
  for (const key of KEYS) {
    const id = OSCILLATORS[key].ratePotId
    const wiper = netOfPin(net, id, "MAIN", "wiper")
    expect(wiper).toBe(netOfPin(net, id, "MAIN", "cw"))
    expect(netOfPin(net, id, "MAIN", "ccw")).not.toBe(wiper)
    expect(parameterOf(net, id, "ohms")).toBe(500_000)
  }
})

test("the three unused inverter inputs are on gnd and their outputs are no-connects", () => {
  expect([...UNUSED_INVERTERS]).toEqual(["D", "E", "F"])
  for (const unit of UNUSED_INVERTERS) {
    expect(netOfPin(net, "hex_schmitt", unit, "in")).toBe("GND")
    expect(unitPin(net, "hex_schmitt", unit, "out")).toEqual({ kind: "nc" })
  }
  expect(netOfPin(net, "hex_schmitt", "POWER", "vss")).toBe("GND")
  expect(netOfPin(net, "hex_schmitt", "POWER", "vdd")).toBe("VCC")
})

test("SW1 shorts exactly one timing cap in each position", () => {
  const sw = componentById(net, "timing_cap_select")
  const params = sw.parameters
  if (!("contacts" in params)) throw new Error("SW1 carries no contacts parameter")
  expect(params.positions.length).toBe(3)
  const throws: string[] = []
  for (const position of params.positions) {
    const pairs = params.contacts[position]
    expect(pairs.length).toBe(1)
    const [x, y] = pairs[0]
    expect(x).toBe("3") // the common
    throws.push(y)
  }
  expect([...throws].sort()).toEqual(["1", "2", "4"])
  expect(new Set(throws).size).toBe(3)
  // and each throw lands on its own cap's node
  expect(netOfPin(net, "timing_cap_select", "MAIN", "1")).toBe("OSC_A_C1")
  expect(netOfPin(net, "timing_cap_select", "MAIN", "2")).toBe("OSC_A_C2")
  expect(netOfPin(net, "timing_cap_select", "MAIN", "4")).toBe("OSC_A_C3")
  expect(end("timing_cap_a_slow", "a")).toBe("OSC_A_C1")
  expect(end("timing_cap_a_mid", "a")).toBe("OSC_A_C2")
  expect(end("timing_cap_a_fast", "a")).toBe("OSC_A_C3")
})

test("SW2 selects the square output or the smoothed one", () => {
  const sw = componentById(net, "shape_select")
  expect(netOfPin(net, "shape_select", "MAIN", "2")).toBe("CV_OUT")
  expect(netOfPin(net, "shape_select", "MAIN", "1")).toBe("OSC_A_OUT")
  expect(netOfPin(net, "shape_select", "MAIN", "3")).toBe("CV_SMOOTH")
  const params = sw.parameters
  if (!("contacts" in params)) throw new Error("SW2 carries no contacts parameter")
  const throws = params.positions.map(p => {
    expect(params.contacts[p].length).toBe(1)
    return params.contacts[p][0][1]
  })
  expect([...throws].sort()).toEqual(["1", "3"])
  expect(end("shape_smoothing_resistor", "a")).toBe("OSC_A_OUT")
  expect(end("shape_smoothing_resistor", "b")).toBe("CV_SMOOTH")
  expect(end("shape_smoothing_cap", "a")).toBe("CV_SMOOTH")
})

test("the three A caps and both 10 uF timing caps are film", () => {
  // C1..C5 carry the non-polarized symbol. Leakage is why: at RATE maximum the timing node sits
  // behind a megohm-scale resistance, and an electrolytic's leakage there moves the threshold
  // crossing. C6 and C7 are the smoothing and bypass parts and are not timing parts.
  const film = ["timing_cap_a_slow", "timing_cap_a_mid", "timing_cap_a_fast", "timing_cap_b", "timing_cap_c"]
  for (const id of film) {
    const part = componentById(net, id).part
    expect(part).toEqual(FILM_CAP)
    expect(part?.symbol).toBe("Device:C")
  }
  for (const id of ["shape_smoothing_cap", "supply_bypass"]) {
    expect(componentById(net, id).part).toEqual(CERAMIC_CAP)
  }
})

test("U1 is decoupled at the package", () => {
  expect([...netsTouched(componentById(net, "supply_bypass"))].sort()).toEqual(["GND", "VCC"])
})

test("every component has a designator and no designator is spelled twice", () => {
  const ids = net.components.map(c => c.id).sort()
  expect(Object.keys(DESIGNATORS).sort()).toEqual(ids)
  const letters = Object.values(DESIGNATORS)
  expect(new Set(letters).size).toBe(letters.length)
  expect(DESIGNATORS.hex_schmitt).toBe("U1")
  expect(DESIGNATORS.coupling_a_to_c).toBe("R13")
})
