/**
 * **WHAT THE VCO CURRENT DRIVE'S NETWORK SAYS ABOUT ITSELF, AND NOTHING ELSE.**
 *
 * Connectivity and declared parts only: which pin sits on which net, which parts are specified
 * tightly, what refuses. Nothing here is evidence the pin-6 voltage budget closes (that is
 * `budget.ts`'s analysis against the transcribed figures) or that the startup hold outlasts the
 * chip's reset (`hold.ts`), and nothing here has run a PT2399. The network is read through the
 * probes in `network-probes.ts`, which throw on an absent id or pin.
 */
import { test, expect } from "bun:test"
import {
  DESIGNATORS, SENSE_NET, SUMMING_NET, assertBlockingDiode, vcoCurrentDrive,
} from "../../circuits/vco-current-drive/vco-current-drive.ts"
import {
  ACTIVE_REGION_VCE_MIN, DIODE_1N4148, MOSFET_2N7000, SUPPLY, TLC2272, TOLERANCE, TRANSISTOR_2N3904,
} from "../../circuits/vco-current-drive/datasheet.ts"
import { NFET_PADS, PRECISION_RESISTOR, RESISTOR } from "../../circuits/vco-current-drive/parts.ts"
import { componentById, netOfPin, netsTouched, ohmsOf, packageNet } from "./network-probes.ts"
import type { Component, Network } from "../../lib/model/types.ts"

const net = vcoCurrentDrive()

/** Every (component id, pin) on a net, package pins and unit pins alike. */
function membersOf(network: Network, name: string): readonly string[] {
  const out: string[] = []
  for (const c of network.components) {
    for (const [pin, conn] of Object.entries(c.pins)) {
      if (conn.kind === "net" && conn.net === name) out.push(`${c.id}.${pin}`)
    }
    for (const unit of c.units) {
      for (const [pin, conn] of Object.entries(unit.pins)) {
        if (conn.kind === "net" && conn.net === name) out.push(`${c.id}.${unit.name}.${pin}`)
      }
    }
  }
  return out
}

function without(network: Network, id: string): Network {
  return { ...network, components: network.components.filter(c => c.id !== id) }
}

/** D2 with its two nets exchanged: a deliberately different circuit, built in memory. */
function withD2Reversed(network: Network): Network {
  const swap = (c: Component): Component => {
    const unit = c.units[0]
    const anode = unit.pins.anode
    const cathode = unit.pins.cathode
    return { ...c, units: [{ ...unit, pins: { ...unit.pins, anode: cathode, cathode: anode } }] }
  }
  return { ...network, components: network.components.map(c => (c.id === "collector_blocking_diode" ? swap(c) : c)) }
}

test("the network validates and declares exactly four ports", () => {
  expect(Object.keys(vcoCurrentDrive().ports).sort()).toEqual(["cv_in", "gnd", "vcc", "vco_drive"])
  expect(net.ports).toEqual({ cv_in: "CV_IN", vco_drive: "VCO_DRIVE", vcc: "VCC", gnd: "GND" })
  // CV_IN carries one component pin and is legal only because it is a declared port.
  expect(membersOf(net, "CV_IN")).toEqual(["depth_pot.MAIN.cw"])
})

test("stage A is a follower over a passive three-resistor summer", () => {
  for (const id of ["depth_summing_resistor", "centre_summing_resistor", "control_clamp_resistor"]) {
    expect(netsTouched(componentById(net, id))).toContain(SUMMING_NET)
  }
  expect(netOfPin(net, "control_opamp", "A", "in+")).toBe(SUMMING_NET)
  expect(netOfPin(net, "control_opamp", "A", "out")).toBe("CTRL")
  expect(netOfPin(net, "control_opamp", "A", "in-")).toBe("CTRL")
  expect(netOfPin(net, "depth_summing_resistor", "MAIN", "a")).toBe("DEPTH_W")
  expect(netOfPin(net, "centre_summing_resistor", "MAIN", "a")).toBe("CENTRE_W")
  expect(netOfPin(net, "control_clamp_resistor", "MAIN", "b")).toBe("GND")
  // the wipers are the dividers' taps, with CV on one cw end and VCC on the other
  expect(netOfPin(net, "depth_pot", "MAIN", "cw")).toBe("CV_IN")
  expect(netOfPin(net, "centre_pot", "MAIN", "cw")).toBe("VCC")
})

test("stage B senses the emitter and drives the base through R8", () => {
  expect(netOfPin(net, "control_opamp", "B", "in+")).toBe(netOfPin(net, "control_opamp", "A", "out"))
  expect(netOfPin(net, "control_opamp", "B", "in-")).toBe(SENSE_NET)
  expect(netOfPin(net, "control_opamp", "B", "out")).toBe("DRIVE")
  expect(netOfPin(net, "base_stopper", "MAIN", "a")).toBe("DRIVE")
  expect(netOfPin(net, "base_stopper", "MAIN", "b")).toBe(netOfPin(net, "sink_transistor", "MAIN", "base"))
  expect(netOfPin(net, "sink_transistor", "MAIN", "emitter")).toBe(SENSE_NET)
  expect(netOfPin(net, "loop_compensation_cap", "MAIN", "a")).toBe("DRIVE")
  expect(netOfPin(net, "loop_compensation_cap", "MAIN", "b")).toBe(SENSE_NET)
})

test("D2's anode is on vco_drive and its cathode on Q1's collector", () => {
  expect(netOfPin(net, "collector_blocking_diode", "MAIN", "anode")).toBe("VCO_DRIVE")
  expect(netOfPin(net, "collector_blocking_diode", "MAIN", "cathode")).toBe("Q1_COLLECTOR")
  expect(() => assertBlockingDiode(net)).not.toThrow()
})

test("reversing or removing D2 fails, and the failure says why there is no safe value", () => {
  const why = /NOT STATED[^]*maximum current|maximum current[^]*NOT STATED/
  expect(() => assertBlockingDiode(without(net, "collector_blocking_diode"))).toThrow(why)
  expect(() => assertBlockingDiode(withD2Reversed(net))).toThrow(why)
  // and the refusal names the document it leans on and where to fix the network
  expect(() => assertBlockingDiode(withD2Reversed(net))).toThrow(/DATASHEET\.md/)
  expect(() => assertBlockingDiode(withD2Reversed(net))).toThrow(/vco-current-drive\.ts/)
})

test("Q1's collector reaches pin 6 only through D2", () => {
  expect([...membersOf(net, "Q1_COLLECTOR")].sort())
    .toEqual(["collector_blocking_diode.MAIN.cathode", "sink_transistor.MAIN.collector"])
  // the base does not reach VCO_DRIVE except through D2 either: R8's far end is the drive stage
  expect(membersOf(net, "VCO_DRIVE").some(m => m.startsWith("sink_transistor"))).toBe(false)
  expect(membersOf(net, "VCO_DRIVE").some(m => m.startsWith("base_stopper"))).toBe(false)
})

test("Q2 shunts the summing node and is not in the pin-6 path", () => {
  expect(netOfPin(net, "startup_hold_fet", "MAIN", NFET_PADS.drain)).toBe(SUMMING_NET)
  expect(netOfPin(net, "startup_hold_fet", "MAIN", NFET_PADS.source)).toBe("GND")
  expect(netOfPin(net, "startup_hold_fet", "MAIN", NFET_PADS.gate)).toBe("HOLD_GATE")
  expect(netsTouched(componentById(net, "startup_hold_fet"))).not.toContain("VCO_DRIVE")
  // the gate is held down by R13, up by C11 from VCC, and clamped from below by D1
  expect(netOfPin(net, "startup_hold_cap", "MAIN", "a")).toBe("VCC")
  expect(netOfPin(net, "startup_hold_cap", "MAIN", "b")).toBe("HOLD_GATE")
  expect(netOfPin(net, "startup_hold_resistor", "MAIN", "b")).toBe("GND")
  expect(netOfPin(net, "startup_hold_clamp_diode", "MAIN", "anode")).toBe("GND")
  expect(netOfPin(net, "startup_hold_clamp_diode", "MAIN", "cathode")).toBe("HOLD_GATE")
  // C11 is NOT polarized: the gate side is driven below ground on power-down, which D1 clamps
  expect(componentById(net, "startup_hold_cap").part?.symbol).toBe("Device:C")
})

test("RANGE fails to its maximum resistance", () => {
  // Wiper strapped to cw: an open wiper leaves the whole 20K in circuit, never zero. This is the
  // one control the owner turns, and zero is what lands pin 6 under note 5's floor.
  expect(netOfPin(net, "range_pot", "MAIN", "wiper")).toBe(netOfPin(net, "range_pot", "MAIN", "cw"))
  expect(netOfPin(net, "range_pot", "MAIN", "ccw")).toBe("GND")
  expect(netOfPin(net, "range_pot", "MAIN", "cw")).toBe("RANGE")
  expect(ohmsOf(net, "range_pot")).toBe(20_000)
})

test("R9 is in the current path and not the control path", () => {
  expect([...netsTouched(componentById(net, "sense_floor_resistor"))].sort()).toEqual(["RANGE", SENSE_NET])
  // so a collector-emitter short in Q1 still leaves R9 between SENSE and ground, in series with pin 6
  expect(netOfPin(net, "range_pot", "MAIN", "cw")).toBe("RANGE")
})

test("R9 is specified at 1 percent and is the only part so specified", () => {
  const tight = net.components.filter(c => c.part === PRECISION_RESISTOR)
  expect(tight.map(c => c.id)).toEqual(["sense_floor_resistor"])
  expect(PRECISION_RESISTOR.mpn).toMatch(/^MFR-25FBF52-/)
  expect(TOLERANCE.resistor1pct.value).toBe(0.01)
  expect(ohmsOf(net, "sense_floor_resistor")).toBe(1200)
  // every other resistor is the ordinary 5 percent spec
  for (const r of net.components.filter(c => c.kind === "resistor" && c.id !== "sense_floor_resistor")) {
    expect(r.part, r.id).toBe(RESISTOR)
  }
})

test("U2 is decoupled and bulk-bypassed at the package", () => {
  expect(packageNet(net, "control_opamp", "v+")).toBe("VCC")
  expect(packageNet(net, "control_opamp", "v-")).toBe("GND")
  for (const id of ["supply_bypass", "supply_bulk"]) {
    expect([...netsTouched(componentById(net, id))].sort()).toEqual(["GND", "VCC"])
  }
  // the bulk part is the electrolytic, plus on VCC; every other capacitor is non-polarized
  const bulk = componentById(net, "supply_bulk")
  expect(bulk.part?.symbol).toBe("Device:C_Polarized")
  expect(netOfPin(net, "supply_bulk", "MAIN", "a")).toBe("VCC")
  for (const c of net.components.filter(k => k.kind === "capacitor" && k.id !== "supply_bulk")) {
    expect(c.part?.symbol, c.id).toBe("Device:C")
  }
})

test("every component has a designator and no designator is spelled twice", () => {
  expect(Object.keys(DESIGNATORS).sort()).toEqual(net.components.map(c => c.id).sort())
  const letters = Object.values(DESIGNATORS)
  expect(new Set(letters).size).toBe(letters.length)
  expect(DESIGNATORS.control_opamp).toBe("U2")
  expect(DESIGNATORS.startup_hold_fet).toBe("Q2")
  expect(DESIGNATORS.startup_hold_clamp_diode).toBe("D1")
  expect(DESIGNATORS.collector_blocking_diode).toBe("D2")
})

test("the transcribed figures carry their own page and the allocations say they are allocations", () => {
  expect(TLC2272.vddMinSingleSupply.value).toBe(4.4)
  expect(TRANSISTOR_2N3904.hfeMinAt100uA.value).toBe(40)
  expect(TRANSISTOR_2N3904.hfeMinAt1mA.value).toBe(70)
  expect(TRANSISTOR_2N3904.vbeSatMax.value).toBe(0.85)
  expect(MOSFET_2N7000.vgsThresholdMin.value).toBe(0.8)
  expect(MOSFET_2N7000.vgsThresholdMax.value).toBe(3)
  expect(DIODE_1N4148.forwardVoltsMaxAt10mA.value).toBe(1)
  expect(ACTIVE_REGION_VCE_MIN.value).toBe(0.5)
  expect(ACTIVE_REGION_VCE_MIN.source).toMatch(/this design's own floor, not a datasheet figure/)
  expect(SUPPLY.tolerance.source).toMatch(/allocation/)
  expect(TOLERANCE.resistor5pct.source).toMatch(/allocation/)
  for (const f of [TLC2272.vohDrop1mA, TRANSISTOR_2N3904.hfeMinAt100uA, MOSFET_2N7000.vgsThresholdMax, DIODE_1N4148.reverseAmpsMaxAt25C]) {
    expect(f.source).toMatch(/ p\. \d+/)
  }
})
