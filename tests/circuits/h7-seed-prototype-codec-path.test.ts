/**
 * The Seed prototype's board codec path (h7 Seed prototype plan, Task 6): the PCM3060, its supply, the SAI
 * isolation, the ADC drivers and the difference amplifiers, on the board as surface-mount footprints and not
 * fitted in the Seed default. Checks the ports, the leg assignment (analog.md:198), the reused blocks' ids
 * under their prefixes, PF_TRIP tied inactive, every footprint SMD, and the board-codec configuration's
 * supply budgets and headroom (CR-SEED-CODEC-PATH-SUPPLY), each computed from `codec-supplies.ts`'s cited
 * figures.
 */
import { describe, expect, test } from "bun:test"
import { footprintPadKinds } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { codecPathBlock, CODEC_PATH_REUSED } from "../../circuits/h7-seed-prototype/blocks/codec-path.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import {
  CODEC_5VA, OPA1688_FIG, codecOutputHeadroom, codecVaExtraA, codecVin9vExtraA, ldoInputMin,
} from "../../circuits/h7-seed-prototype/codec-supplies.ts"
import {
  ADAPTER, LM2940_12, OPAMP_SWING_NEEDED, SCHOTTKY, railVaBudget, vaProtoMinWith, vin9vCurrentWith,
} from "../../circuits/h7-seed-prototype/supplies.ts"

const DIR = defaultFootprintDir(defaultKicadCli())
const PORTS = [
  "CODEC_IN_L", "CODEC_IN_R", "CODEC_OUT_L", "CODEC_OUT_R",
  "CODEC_DOUT", "CODEC_DIN", "CODEC_LRCK", "CODEC_BCK",
  "3V3_D", "VIN_9V", "VA_PROTO", "VMID_PROTO", "GND",
]
/** architecture.md:221, the platform's 1.5x rule. */
const RULE = 1.5

function members(network: Network, net: string): string[] {
  const out: string[] = []
  for (const c of network.components) {
    for (const [pin, conn] of Object.entries(c.pins)) if (conn.kind === "net" && conn.net === net) out.push(`${c.id}.${pin}`)
    for (const u of c.units) for (const [pin, conn] of Object.entries(u.pins)) if (conn.kind === "net" && conn.net === net) out.push(`${c.id}.${u.name}.${pin}`)
  }
  return out.sort()
}

function component(network: Network, id: string): Component {
  const c = network.components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`codecPathBlock has no component "${id}"`)
  return c
}

/** The other end of a two-terminal part entered on `net`. */
function otherEnd(c: Component, net: string): string | undefined {
  const pins = c.units[0]?.pins ?? {}
  const a = pins.a
  const b = pins.b
  if (a?.kind !== "net" || b?.kind !== "net") return undefined
  if (a.net === net) return b.net
  if (b.net === net) return a.net
  return undefined
}

/**
 * Op-amp input pins reached from `start` through series resistors and capacitors, never through a supply,
 * a ground or a feedback node (a net already holding an op-amp output).
 */
function opampInputsReached(network: Network, start: string): string[] {
  const stop = new Set(["GND", "VA_PROTO", "VMID_PROTO", "5V_A"])
  const seen = new Set<string>([start])
  const frontier = [start]
  const found: string[] = []
  while (frontier.length > 0) {
    const net = frontier.pop() as string
    for (const m of members(network, net)) {
      const [id, unit, pin] = m.split(".")
      const c = component(network, id as string)
      if (c.kind === "opamp" && pin !== undefined && (pin === "in-" || pin === "in+")) found.push(`${id}.${unit}.${pin}`)
      if (c.kind !== "resistor" && c.kind !== "capacitor") continue
      const next = otherEnd(c, net)
      if (next === undefined || seen.has(next) || stop.has(next)) continue
      if (members(network, next).some((x) => x.endsWith(".out"))) continue
      seen.add(next)
      frontier.push(next)
    }
  }
  return found.sort()
}

describe("codecPathBlock", () => {
  const block = codecPathBlock()

  test("its ports, each named by the net it carries", () => {
    expect(Object.keys(block.ports).sort()).toEqual([...PORTS].sort())
    for (const p of PORTS) expect(block.ports[p]).toBe(p)
  })

  test("VOUTL+ reaches the left difference amplifier's inverting input, VOUTL- its non-inverting input (analog.md:198)", () => {
    expect(opampInputsReached(block, "VOUTL+")).toEqual(["diff_u_out.A.in-"])
    expect(opampInputsReached(block, "VOUTL-")).toEqual(["diff_u_out.A.in+"])
    expect(opampInputsReached(block, "VOUTR+")).toEqual(["diff_u_out.B.in-"])
    expect(opampInputsReached(block, "VOUTR-")).toEqual(["diff_u_out.B.in+"])
  })

  test("each difference amplifier carries analog.md section 7.1's values and drives CODEC_OUT_x directly", () => {
    for (const x of ["l", "r"]) {
      expect(component(block, `diff_r_d1_${x}`).parameters).toEqual({ ohms: 20.0e3 })
      expect(component(block, `diff_r_d2_${x}`).parameters).toEqual({ ohms: 20.0e3 })
      expect(component(block, `diff_r_fo_${x}`).parameters).toEqual({ ohms: 19.1e3 })
      expect(component(block, `diff_r_go_${x}`).parameters).toEqual({ ohms: 19.1e3 })
      expect(component(block, `diff_c_fo_${x}`).parameters).toEqual({ farads: 47e-12 })
      expect(component(block, `diff_c_go_${x}`).parameters).toEqual({ farads: 47e-12 })
      expect(component(block, `diff_c_ap_${x}`).parameters).toEqual({ farads: 10e-6 })
      expect(component(block, `diff_c_am_${x}`).parameters).toEqual({ farads: 10e-6 })
    }
    // No DC block, series resistor, RF capacitor or bleed: those are the common stage's (Task 8).
    expect(members(block, "CODEC_OUT_L")).toEqual(["diff_c_fo_l.MAIN.b", "diff_r_fo_l.MAIN.b", "diff_u_out.A.out"])
    expect(members(block, "CODEC_OUT_R")).toEqual(["diff_c_fo_r.MAIN.b", "diff_r_fo_r.MAIN.b", "diff_u_out.B.out"])
    // R_G and C_G return to VMID_PROTO (CR-SEED-CODEC-PATH-SUPPLY).
    expect(members(block, "VMID_PROTO")).toEqual([
      "diff_c_go_l.MAIN.b", "diff_c_go_r.MAIN.b", "diff_r_go_l.MAIN.b", "diff_r_go_r.MAIN.b",
    ])
  })

  test("U_OUT is on VA_PROTO and U_ADC on the codec path's own 5V_A, the LDO's output on VIN_9V", () => {
    const uOut = component(block, "diff_u_out")
    expect(uOut.pins["v+"]).toEqual({ kind: "net", net: "VA_PROTO" })
    expect(uOut.pins["v-"]).toEqual({ kind: "net", net: "GND" })
    const uAdc = component(block, "adc_drv_u_adc")
    expect(uAdc.pins["v+"]).toEqual({ kind: "net", net: "5V_A" })
    const ldo = component(block, "supply_u_ldo")
    expect(ldo.units[0]?.pins["1"]).toEqual({ kind: "net", net: "5V_A" })
    expect(ldo.units[0]?.pins["8"]).toEqual({ kind: "net", net: "VIN_9V" })
    const link = component(block, "supply_r_5va")
    expect([otherEnd(link, "5V_A"), link.parameters]).toEqual(["5V_A_CODEC", { ohms: 0 }])
    // VA_PROTO feeds only U_OUT and its decoupling: no other codec-path load on Task 5's rail.
    expect(members(block, "VA_PROTO")).toEqual(["diff_c_uout_bulk.MAIN.a", "diff_c_uout_hf.MAIN.a", "diff_u_out.v+"])
  })

  test("the ADC drivers take CODEC_IN_x and drive the codec's VINL and VINR", () => {
    expect(members(block, "CODEC_IN_L")).toEqual(["adc_drv_c_ac_l.MAIN.a"])
    expect(members(block, "CODEC_IN_R")).toEqual(["adc_drv_c_ac_r.MAIN.a"])
    expect(members(block, "VINL")).toContain("codec_u_codec.MAIN.25")
    expect(members(block, "VINL")).toContain("adc_drv_r_o_l.MAIN.b")
    expect(members(block, "VINR")).toContain("codec_u_codec.MAIN.26")
    expect(members(block, "VINR")).toContain("adc_drv_r_o_r.MAIN.b")
  })

  test("PF_TRIP, which the prototype has no supervisor for, is tied to its inactive level: Q_PFR's gate on GND", () => {
    const q = component(block, "codec_sup_q_pfr")
    expect(q.units[0]?.pins["1"]).toEqual({ kind: "net", net: "GND" })
    expect(members(block, "PF_TRIP")).toEqual([])
  })

  test("the reused blocks' part ids appear unchanged under their include prefix", () => {
    const ids = new Set(block.components.map((c) => c.id))
    for (const { prefix, build } of CODEC_PATH_REUSED) {
      for (const c of build().components) expect(ids.has(`${prefix}_${c.id}`)).toBe(true)
    }
    expect(CODEC_PATH_REUSED.map((r) => r.prefix).sort()).toEqual(["adc_drv", "codec", "codec_sup", "sai_iso"])
  })

  test("every component has a footprint, and every one is surface-mount by package (no exception)", () => {
    for (const c of block.components) {
      const fp = c.part?.footprint
      if (fp === undefined) throw new Error(`${c.id} has no footprint`)
      const { tht, smd } = footprintPadKinds(fp, DIR, PROJECT_FOOTPRINT_LIBRARIES)
      expect({ id: c.id, tht, smdPositive: smd > 0 }).toEqual({ id: c.id, tht: 0, smdPositive: true })
    }
  })
})

describe("the board-codec configuration's supplies (CR-SEED-CODEC-PATH-SUPPLY)", () => {
  const nineLow = ADAPTER.minV.value * (1 - ADAPTER.tolerance.value)
  const twelveLow = ADAPTER.maxV.value * (1 - ADAPTER.tolerance.value)

  test("VA_PROTO's budget with U_OUT added, x 1.5, is under the LM2940's 1 A", () => {
    expect(codecVaExtraA()).toBeCloseTo(2 * OPA1688_FIG.iqMaxPerChannelA.value + 2 * OPA1688_FIG.channelOutputA.value, 9)
    expect((railVaBudget().totalA + codecVaExtraA()) * RULE).toBeLessThan(LM2940_12.ratedA.value)
  })

  test("the VIN_9V diode carries Task 5's branch plus the codec path, x 1.5, inside its 1.0 A", () => {
    expect(codecVin9vExtraA()).toBeGreaterThan(CODEC_5VA.loadA.value)
    expect(vin9vCurrentWith(nineLow, codecVin9vExtraA()) * RULE).toBeLessThan(SCHOTTKY.ratedA.value)
  })

  test("the 5V_A LDO keeps its dropout at the lowest S-1 adapter", () => {
    expect(ldoInputMin(nineLow)).toBeGreaterThan(CODEC_5VA.voutV.value + CODEC_5VA.dropoutV.value)
  })

  test("a 12 V adapter 5 % low gives U_OUT on VA_PROTO its 7.677 Vp-p (SBOS724A's guaranteed edge)", () => {
    const va = vaProtoMinWith(twelveLow, codecVin9vExtraA())
    expect(codecOutputHeadroom(va)).toBeGreaterThanOrEqual(OPAMP_SWING_NEEDED.outputVpp.value)
  })

  test("a 9 V adapter does NOT give U_OUT 7.677 Vp-p on the guaranteed edge (recorded, CR-SEED-CODEC-PATH-SUPPLY)", () => {
    expect(codecOutputHeadroom(vaProtoMinWith(ADAPTER.minV.value, codecVin9vExtraA()))).toBeLessThan(OPAMP_SWING_NEEDED.outputVpp.value)
    expect(codecOutputHeadroom(vaProtoMinWith(nineLow, codecVin9vExtraA()))).toBeLessThan(OPAMP_SWING_NEEDED.outputVpp.value)
  })
})
