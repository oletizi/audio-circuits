/**
 * The h7 Seed bench board's power entry and supplies (h7 Seed prototype plan, Task 5): the block's ports, the
 * series reverse-polarity diode between J_DC and VIN_MOD, the supplies' current budgets against each
 * regulator's rating with the 1.5x rule (architecture.md section 4.7), VA_PROTO's bound under the
 * TLC2272's 16 V, and VA_PROTO's headroom for the audio stages. Every figure is computed here from the
 * data-sheet figures `supplies.ts` carries, each with its citation; nothing below restates a result.
 */
import { describe, expect, test } from "bun:test"
import { isThroughHole } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { powerBlock, POWER_NETS } from "../../circuits/h7-seed-bench/blocks/power.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-bench/footprint-library.ts"
import {
  ADAPTER, LM2940_12, R78E_3V3, SCHOTTKY, TLC2272, OPAMP_SWING_NEEDED,
  rail3v3Budget, railVaBudget, vaProtoMax, vaProtoTrackingMax, vaProtoMin, VA_ALLOCATION, vin9vCurrent, stageHeadroom,
} from "../../circuits/h7-seed-bench/supplies.ts"

const DIR = defaultFootprintDir(defaultKicadCli())
const PORTS = ["VIN_9V", "VIN_MOD", "V_COIL", "V_LED", "V_MIDI", "3V3_PU", "VA_PROTO", "VMID_PROTO", "GND"]

/** Every (component id, pin) on `net`, across units and package pins. */
function members(network: Network, net: string): string[] {
  const out: string[] = []
  for (const c of network.components) {
    const all = [Object.entries(c.pins), ...c.units.map((u) => Object.entries(u.pins))]
    for (const pins of all) for (const [pin, conn] of pins) if (conn.kind === "net" && conn.net === net) out.push(`${c.id}.${pin}`)
  }
  return out.sort()
}

function component(network: Network, id: string): Component {
  const c = network.components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`powerBlock has no component "${id}"`)
  return c
}

function netOf(c: Component, pin: string): string {
  const conn = c.units[0]?.pins[pin] ?? c.pins[pin]
  if (conn === undefined || conn.kind !== "net") throw new Error(`${c.id} pin ${pin} is on no net`)
  return conn.net
}

describe("powerBlock", () => {
  const block = powerBlock()

  test("its ports, each named by the net it carries", () => {
    expect(Object.keys(block.ports).sort()).toEqual([...PORTS].sort())
    for (const p of PORTS) expect(block.ports[p]).toBe(p)
  })

  test("the reverse-polarity diode sits in series between the 9V junction (J_DC's place) and VIN_MOD", () => {
    const jack = component(block, "jn_9v")
    const sleeve = netOf(jack, "+9V")
    expect(sleeve).toBe(POWER_NETS.jack)
    expect(netOf(jack, "GND")).toBe("GND")
    const dMod = component(block, "d_mod")
    expect(netOf(dMod, "anode")).toBe(sleeve)
    expect(netOf(dMod, "cathode")).toBe("VIN_MOD")
    // Nothing else reaches VIN_MOD in this block, and nothing on the jack's +V net bypasses a diode.
    expect(members(block, "VIN_MOD")).toEqual(["d_mod.cathode"])
    expect(members(block, sleeve)).toEqual(["d_9v.anode", "d_mod.anode", "jn_9v.+9V"])
    expect(netOf(component(block, "d_9v"), "cathode")).toBe("VIN_9V")
    expect(component(block, "d_mod").part?.mpn).toBe("1N5819RLG")
  })

  test("the 3.3 V rails come from the through-hole regulator on VIN_9V, never from Seed pin 38", () => {
    const reg = component(block, "u_3v3")
    expect(reg.part?.mpn).toBe("R-78E3.3-0.5")
    expect(netOf(reg, "1")).toBe("VIN_9V")
    expect(netOf(reg, "2")).toBe("GND")
    const rail = netOf(reg, "3")
    for (const branch of ["V_COIL", "V_LED", "V_MIDI", "3V3_PU"]) {
      const link = block.components.filter((c) => c.kind === "resistor" && members(block, branch).includes(`${c.id}.b`))
      expect(link.length).toBe(1)
      const [only] = link
      if (only === undefined) throw new Error(`no 0 Ohm link from the 3.3 V rail to ${branch}`)
      expect(netOf(only, "a")).toBe(rail)
      expect(only.parameters).toEqual({ ohms: 0 })
    }
    const nets = new Set(block.components.flatMap((c) => c.units.flatMap((u) => Object.values(u.pins))).flatMap((x) => (x.kind === "net" ? [x.net] : [])))
    expect(nets.has("3V3_D")).toBe(false)
  })

  test("no dummy load on the 3.3 V rail (R-78E minimum-load note 3 is ripple only; CR-SEED-3V3-RAILS)", () => {
    const rail = netOf(component(block, "u_3v3"), "3")
    const railNets = [rail, "V_COIL", "V_LED", "V_MIDI", "3V3_PU"]
    const toGround = block.components.filter((c) => c.kind === "resistor" &&
      railNets.includes(netOf(c, "a")) && netOf(c, "b") === "GND")
    expect(toGround).toEqual([])
  })

  test("VA_PROTO is the LM2940CT-12's output on VIN_9V, with its minimum-load resistor and its output capacitor", () => {
    const reg = component(block, "u_va")
    expect(reg.part?.mpn).toBe("LM2940CT-12/NOPB")
    expect(netOf(reg, "1")).toBe("VIN_9V")
    expect(netOf(reg, "2")).toBe("GND")
    expect(netOf(reg, "3")).toBe("VA_PROTO")
    const load = component(block, "r_va_load")
    expect([netOf(load, "a"), netOf(load, "b")]).toEqual(["VA_PROTO", "GND"])
    const cout = component(block, "c_va_out")
    expect([netOf(cout, "a"), netOf(cout, "b")]).toEqual(["VA_PROTO", "GND"])
    expect(cout.parameters).toEqual({ farads: 100e-6 })
    expect(100e-6).toBeGreaterThanOrEqual(LM2940_12.coutMinF.value)
  })

  test("VMID_PROTO is a TLC2272 follower on a divider from VA_PROTO", () => {
    const u = component(block, "u_vmid")
    expect(u.part?.mpn).toBe("TLC2272ACP")
    expect(u.pins["v+"]).toEqual({ kind: "net", net: "VA_PROTO" })
    expect(u.pins["v-"]).toEqual({ kind: "net", net: "GND" })
    const a = u.units.find((x) => x.name === "A")
    expect(a?.pins.out).toEqual({ kind: "net", net: "VMID_PROTO" })
    expect(a?.pins["in-"]).toEqual({ kind: "net", net: "VMID_PROTO" })
    const top = component(block, "r_vmid_top")
    const bottom = component(block, "r_vmid_bottom")
    expect(netOf(top, "a")).toBe("VA_PROTO")
    expect(netOf(top, "b")).toBe(POWER_NETS.vmidDivider)
    expect([netOf(bottom, "a"), netOf(bottom, "b")]).toEqual([POWER_NETS.vmidDivider, "GND"])
    expect(top.parameters).toEqual(bottom.parameters)
  })

  test("every component is through-hole, carries a part number (or is the 9V junction, holes with no part) and states its source", () => {
    for (const c of block.components) {
      const fp = c.part?.footprint
      if (fp === undefined) throw new Error(`${c.id} has no footprint`)
      expect(isThroughHole(fp, DIR, PROJECT_FOOTPRINT_LIBRARIES)).toBe(true)
      if (c.id === "jn_9v") expect(c.part?.mpn).toBeUndefined()
      else expect(c.part?.mpn ?? "").not.toBe("")
      expect(c.provenance?.source ?? "").not.toBe("")
    }
  })
})

describe("the 3.3 V supply budget (R-78E3.3-0.5)", () => {
  const budget = rail3v3Budget()

  test("normal load x 1.5 is under the 0.5 A rating (architecture.md section 4.7, the 1.5x rule)", () => {
    expect(budget.normalA * 1.5).toBeLessThan(R78E_3V3.ratedA.value)
  })

  test("the faulted load (MIDI OUT into a shorted cable) is under the rating", () => {
    expect(budget.faultedA).toBeLessThan(R78E_3V3.ratedA.value)
  })

  test("with every load switched off the rail is under the 2 % minimum load, which the data sheet says costs ripple only", () => {
    expect(budget.idleA).toBeLessThan(R78E_3V3.minLoadFraction.value * R78E_3V3.ratedA.value)
  })
})

describe("VA_PROTO (LM2940CT-12)", () => {
  test("its budget x 1.5 is under the 1 A rating", () => {
    expect(railVaBudget().totalA * 1.5).toBeLessThan(LM2940_12.ratedA.value)
  })

  test("the allocation counts five TLC2272 duals, and the 500 uA output-sink allocation covers the jack load", () => {
    expect(VA_ALLOCATION.opampPackages.value).toBe(5)
    // analog.md:94: 100 ohm series into 10 kOhm || 100 kOhm, at the 7.677 Vp-p peak.
    const jackLoadA = (OPAMP_SWING_NEEDED.outputVpp.value / 2) / (100 + 1 / (1 / 10e3 + 1 / 100e3))
    expect(jackLoadA).toBeLessThan(VA_ALLOCATION.outputSinkA.value)
    expect(VA_ALLOCATION.outputSinkA.value).toBeLessThanOrEqual(VA_ALLOCATION.channelOutputA.value)
  })

  test("the minimum-load resistor alone holds the 5 mA the output-voltage row is stated at", () => {
    expect(railVaBudget().minLoadResistorA).toBeGreaterThanOrEqual(LM2940_12.minLoadA.value)
  })

  test("its worst-case output is under the TLC2272's 16 V absolute maximum, for any input up to the LM2940's 26 V", () => {
    // Both cases computed from cited inputs: tracking (S-1's 12 V + 5 %, no drop credited) and regulating (12.6 V).
    expect(vaProtoTrackingMax()).toBeLessThan(TLC2272.vddMax.value)
    expect(LM2940_12.voutMax.value).toBeLessThan(TLC2272.vddMax.value)
    expect(vaProtoMax()).toBeGreaterThanOrEqual(vaProtoTrackingMax())
    expect(vaProtoMax()).toBeGreaterThanOrEqual(LM2940_12.voutMax.value)
    expect(vaProtoMax()).toBeLessThan(TLC2272.vddMax.value)
    expect(LM2940_12.vinMax.value).toBeGreaterThan(ADAPTER.maxV.value * (1 + ADAPTER.tolerance.value))
    expect(SCHOTTKY.vrrm.value).toBeGreaterThan(LM2940_12.vinMax.value)
  })

  test("the VIN_9V diode carries its branch x 1.5 inside its 1.0 A rating", () => {
    expect(vin9vCurrent(ADAPTER.minV.value * (1 - ADAPTER.tolerance.value)) * 1.5).toBeLessThan(SCHOTTKY.ratedA.value)
  })
})

describe("VA_PROTO headroom for the audio stages (SLOS190H guaranteed rows)", () => {
  const twelveLow = ADAPTER.maxV.value * (1 - ADAPTER.tolerance.value)
  const nineLow = ADAPTER.minV.value * (1 - ADAPTER.tolerance.value)

  test("a 12 V adapter 5 % low gives the output op-amp 7.677 Vp-p and the input follower its common mode", () => {
    const h = stageHeadroom(vaProtoMin(twelveLow))
    expect(h.outputVpp).toBeGreaterThanOrEqual(OPAMP_SWING_NEEDED.outputVpp.value)
    expect(h.followerVpp).toBeGreaterThanOrEqual(OPAMP_SWING_NEEDED.inputFollowerVpp.value)
  })

  test("a 9 V adapter does NOT give the output op-amp 7.677 Vp-p on the guaranteed rows (recorded, CR-SEED-VA-PROTO)", () => {
    expect(stageHeadroom(vaProtoMin(ADAPTER.minV.value)).outputVpp).toBeLessThan(OPAMP_SWING_NEEDED.outputVpp.value)
    expect(stageHeadroom(vaProtoMin(nineLow)).outputVpp).toBeLessThan(OPAMP_SWING_NEEDED.outputVpp.value)
  })

  test("a 9 V adapter does give the full design's input follower its 3.05 Vp-p common mode", () => {
    expect(stageHeadroom(vaProtoMin(nineLow)).followerVpp).toBeGreaterThanOrEqual(OPAMP_SWING_NEEDED.inputFollowerVpp.value)
  })
})
