/**
 * The h7 Seed bench board's jacks and bypass relays (h7 Seed prototype plan, Task 8): `bypassBlock()` in
 * `blocks/bypass.ts`, wired as docs/h7-platform/bypass-relay.md section 2.1 wires the full design, with the
 * through-hole relays and driver of CR-SEED-RELAY, CR-SEED-NFET and CR-SEED-RELAY-DRIVER. Rulings CR-SEED-BYPASS
 * and CR-SEED-RELAY-DRIVER-PINS in docs/h7-seed-prototype/decisions.md.
 */
import { describe, expect, test } from "bun:test"
import { isThroughHole } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { UnionFind } from "../../lib/model/union-find.ts"
import {
  BYPASS_PORTS, NFET_PADS, RELAY_CONTACTS, bypassBlock, coilDrive, flybackPeak,
} from "../../circuits/h7-seed-bench/blocks/bypass.ts"
import type { RelayState } from "../../circuits/h7-seed-bench/blocks/bypass.ts"
import { NFET_LOGIC, OPEN_PART_CHOICES, RELAY_DPDT } from "../../circuits/h7-seed-bench/parts.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-bench/footprint-library.ts"

const DIR = defaultFootprintDir(defaultKicadCli())
const CHANNELS = ["L", "R"] as const

function byId(n: Network, id: string): Component {
  const c = n.components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`no component ${id}`)
  return c
}

function pinNet(c: Component, pin: string): string {
  const conn = c.units[0]?.pins[pin]
  if (conn === undefined) throw new Error(`${c.id} has no pin ${pin}`)
  return conn.kind === "net" ? conn.net : "NC"
}

/**
 * Which nets are joined with the relays in `state` and a plug in every jack (so no tip-normal contact closes):
 * each relay's contact pairs for that state, read from RELAY_CONTACTS, and nothing else conducts.
 */
function joined(n: Network, state: RelayState): UnionFind {
  const nets = new Set<string>()
  for (const c of n.components) for (const u of c.units) for (const p of Object.values(u.pins)) if (p.kind === "net") nets.add(p.net)
  const uf = new UnionFind(nets, (a, b) => (a < b ? a : b))
  for (const c of n.components) {
    if (c.part?.mpn !== RELAY_DPDT.mpn) continue
    for (const [a, b] of RELAY_CONTACTS[state]) {
      const na = pinNet(c, a)
      const nb = pinNet(c, b)
      if (na !== "NC" && nb !== "NC") uf.union(na, nb)
    }
  }
  return uf
}

const same = (uf: UnionFind, a: string, b: string): boolean => uf.find(a) === uf.find(b)

describe("bypassBlock", () => {
  const n = bypassBlock()

  test("has exactly the plan's ports", () => {
    expect(Object.keys(n.ports).sort()).toEqual([...BYPASS_PORTS].sort())
    expect([...BYPASS_PORTS].sort()).toEqual(["FX_IN_L", "FX_IN_R", "FX_OUT_L", "FX_OUT_R", "RELAY_EN", "V_COIL", "GND"].sort())
  })

  test("holds the four audio jacks' junctions, the jacks themselves off the board (bench plan Task 3)", () => {
    for (const id of ["jn_in_l", "jn_in_r", "jn_out_l", "jn_out_r"]) expect(byId(n, id).kind).toBe("connector")
    expect(n.components.filter((c) => /^j_(in|out)_/.test(c.id)).map((c) => c.id)).toEqual([])
  })

  test("every part is through-hole", () => {
    for (const c of n.components) {
      const fp = c.part?.footprint
      if (fp === undefined) throw new Error(`${c.id} has no footprint`)
      expect([c.id, isThroughHole(fp, DIR, PROJECT_FOOTPRINT_LIBRARIES)]).toEqual([c.id, true])
    }
  })

  test("the relays' pins are bypass-relay.md:99-101's, the coils on V_COIL", () => {
    const want: Record<string, Record<string, string>> = {
      k_byp_in: { "1": "V_COIL", "2": "BYP_L", "3": "IN_TIP_L", "4": "FX_IN_L", "5": "FX_IN_R", "6": "IN_TIP_R", "7": "BYP_R", "8": "RELAY_DRV" },
      k_byp_out: { "1": "V_COIL", "2": "BYP_L", "3": "OUT_JACK_L", "4": "FX_OUT_L", "5": "FX_OUT_R", "6": "OUT_JACK_R", "7": "BYP_R", "8": "RELAY_DRV" },
    }
    for (const [id, pins] of Object.entries(want)) {
      const k = byId(n, id)
      expect(k.part?.mpn).toBe(RELAY_DPDT.mpn)
      for (const [pin, net] of Object.entries(pins)) expect([id, pin, pinNet(k, pin)]).toEqual([id, pin, net])
    }
  })

  test("the right input's tip-normal joins the left tip with no plug in the right input (bypass-relay.md:125): its junction's TN pad is on the left tip", () => {
    expect(pinNet(byId(n, "jn_in_r"), "TN")).toBe("IN_TIP_L")
  })
})

describe("the bypass", () => {
  const n = bypassBlock()

  for (const x of CHANNELS) {
    test(`bypass continuity with the coils off: input jack ${x} reaches output jack ${x}, and neither reaches the electronics`, () => {
      const uf = joined(n, "coils off")
      expect(same(uf, `IN_TIP_${x}`, `OUT_JACK_${x}`)).toBe(true)
      expect(same(uf, `IN_TIP_${x}`, `FX_IN_${x}`)).toBe(false)
      expect(same(uf, `OUT_JACK_${x}`, `FX_OUT_${x}`)).toBe(false)
    })
    test(`with the coils on, jack ${x} reaches the electronics and not the other jack`, () => {
      const uf = joined(n, "coils on")
      expect(same(uf, `IN_TIP_${x}`, `FX_IN_${x}`)).toBe(true)
      expect(same(uf, `OUT_JACK_${x}`, `FX_OUT_${x}`)).toBe(true)
      expect(same(uf, `IN_TIP_${x}`, `OUT_JACK_${x}`)).toBe(false)
    })
  }

  test("negative control: a relay wired with NC and NO swapped fails the coils-off continuity", () => {
    const swapped: Network = {
      ...n,
      components: n.components.map((c): Component => {
        if (c.id !== "k_byp_out") return c
        const unit = c.units[0]
        const two = unit?.pins["2"]
        const four = unit?.pins["4"]
        if (unit === undefined || two === undefined || four === undefined) throw new Error("k_byp_out pins missing")
        return { ...c, units: [{ ...unit, pins: { ...unit.pins, "2": four, "4": two } }] }
      }),
    }
    expect(same(joined(swapped, "coils off"), "IN_TIP_L", "OUT_JACK_L")).toBe(false)
  })

  test("no jack ESD part is fitted: the choice is open (CR-SEED-OPEN-ESD), not stood in for", () => {
    expect(OPEN_PART_CHOICES.some((o) => o.key === "JACK_ESD")).toBe(true)
    const jackNets = new Set(["IN_TIP_L", "IN_TIP_R", "OUT_JACK_L", "OUT_JACK_R"])
    const onJack = n.components.filter((c) => !c.id.startsWith("jn_") && !c.id.startsWith("k_byp") &&
      c.units.some((u) => Object.values(u.pins).some((p) => p.kind === "net" && jackNets.has(p.net))))
    expect(onJack.map((c) => c.id)).toEqual([])
  })
})

describe("the coil drive", () => {
  const n = bypassBlock()

  test("Q_BYP is the TN0702 with its pads as the data sheet's drawing gives them: 1 source, 2 gate, 3 drain", () => {
    const q = byId(n, "q_byp")
    expect(q.part?.mpn).toBe(NFET_LOGIC.mpn)
    expect(NFET_PADS).toEqual({ source: "1", gate: "2", drain: "3" })
    expect([pinNet(q, NFET_PADS.source), pinNet(q, NFET_PADS.gate), pinNet(q, NFET_PADS.drain)]).toEqual(["GND", "RELAY_GATE", "RELAY_DRV"])
  })

  test("the gate network is the full design's: R_RELAY_EN 3.9 kOhm from RELAY_EN, R_BPD 15.0 kOhm to GND", () => {
    const ohms = (id: string) => {
      const p = byId(n, id).parameters
      return "ohms" in p ? p.ohms : NaN
    }
    expect([ohms("r_relay_en"), ohms("r_bpd")]).toEqual([3.9e3, 15e3])
  })

  test("at 25 C each coil sees more than its must-operate voltage with the FET at its VGS = 2.0 V on-resistance", () => {
    const d = coilDrive()
    expect(d.gateMinV).toBeGreaterThan(d.rdsRowGateV)
    expect(d.coilMinV).toBeGreaterThan(d.mustOperateV)
  })

  test("at an 85 C coil it does NOT reach the full design's hot must-operate bound (recorded, CR-SEED-BYPASS)", () => {
    const d = coilDrive()
    expect(d.hotCoilV).toBeLessThan(d.hotMustOperateV)
  })

  test("the flyback clamp holds the drain under the TN0702's BVDSS at the same -40 C as the coil current (20 V x 0.925)", () => {
    const f = flybackPeak()
    expect(f.bvdssV).toBeCloseTo(18.5, 9)
    expect(f.drainPeakV).toBeLessThan(f.bvdssV)
  })
})
