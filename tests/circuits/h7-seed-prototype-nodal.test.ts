/**
 * The nodal solver `levels.ts` stands on (`circuits/h7-seed-prototype/nodal.ts`, plan Task 7), checked
 * against answers worked by hand, so the level checks are not resting on an untested solver: a divider, an
 * RC low-pass at its corner, an inverting stage with a trimmer in its feedback (both ends of the travel), a
 * follower, the DC solution of a biased stage, and the refusals.
 */
import { describe, expect, test } from "bun:test"
import { circuit } from "../../lib/model/index.ts"
import type { Network } from "../../lib/model/index.ts"
import { block, dualOpamp, potentiometer, resistor, capacitor } from "../../circuits/h7-platform/pedal/build.ts"
import { nodeOutflow, solveAc, solveDc, stageGain, stageResponse } from "../../circuits/h7-seed-prototype/nodal.ts"

const R = { footprint: "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal" }

function inverting(): Network {
  return block([
    resistor("r_in", "10k", "IN", "INV", R, "fixture"),
    resistor("r_f", "10k", "INV", "FB", R, "fixture"),
    potentiometer("rv", "10k", { ccw: "FB", wiper: "OUT", cw: "OUT" }, R, "fixture"),
    dualOpamp("u", { "in+": "GND", "in-": "INV", out: "OUT" }, { "in+": "IN", "in-": "OUT2", out: "OUT2" }, { "v+": "VA_PROTO", "v-": "GND" }, R, "fixture"),
  ], ["IN", "OUT", "OUT2", "VA_PROTO", "GND"])
}

describe("nodal solver", () => {
  test("a 1:1 divider gives 0.5", () => {
    const n = circuit().resistor("a", "10k", { a: "IN", b: "MID" }).resistor("b", "10k", { a: "MID", b: "GND" }).port("IN", "IN").port("GND", "GND").done()
    expect(stageGain(n, "IN", "MID", 0)).toBeCloseTo(0.5, 12)
  })

  test("an RC low-pass is 1/sqrt(2) at its corner, lagging 45 degrees", () => {
    const r = 1000
    const c = 1e-6
    const hz = 1 / (2 * Math.PI * r * c)
    const n = block([resistor("r", r, "IN", "OUT", R, "f"), capacitor("c", c, "OUT", "GND", R, "f")], ["IN", "OUT", "GND"])
    const h = stageResponse(n, "IN", "OUT", 0, { hz })
    expect(Math.hypot(h.re, h.im)).toBeCloseTo(Math.SQRT1_2, 12)
    expect(Math.atan2(h.im, h.re)).toBeCloseTo(-Math.PI / 4, 12)
  })

  test("an inverting stage with a trimmer in its feedback runs from -1 to -2 over the travel", () => {
    const n = inverting()
    const lo = stageResponse(n, "IN", "OUT", 0)
    const hi = stageResponse(n, "IN", "OUT", 1)
    expect(lo.re).toBeCloseTo(-1, 12)
    expect(hi.re).toBeCloseTo(-2, 12)
    expect(stageGain(n, "IN", "OUT", 0.5)).toBeCloseTo(1.5, 12)
  })

  test("a follower gives +1, and the current out of its source is what the load draws", () => {
    const n = inverting()
    expect(stageResponse(n, "IN", "OUT2", 0).re).toBeCloseTo(1, 12)
    const v = solveAc(n, "IN", 1, { hz: 1000, trim: 0 })
    expect(Math.hypot(nodeOutflow(n, "IN", v, { hz: 1000, trim: 0 }).re, 0)).toBeCloseTo(1 / 10e3, 12)
  })

  test("DC: an inverting stage biased at a fixed mid-rail sits at it", () => {
    const n = block([
      resistor("r_in", "10k", "IN", "INV", R, "f"),
      resistor("r_f", "22k", "INV", "OUT", R, "f"),
      dualOpamp("u", { "in+": "VMID_PROTO", "in-": "INV", out: "OUT" }, { "in+": "VMID_PROTO", "in-": "O2", out: "O2" }, { "v+": "VA_PROTO", "v-": "GND" }, R, "f"),
    ], ["IN", "OUT", "VA_PROTO", "VMID_PROTO", "GND"])
    const v = solveDc(n, { GND: 0, VA_PROTO: 12, VMID_PROTO: 6, IN: 6 })
    expect(v.get("OUT")).toBeCloseTo(6, 12)
    expect(v.get("INV")).toBeCloseTo(6, 12)
  })

  test("refuses a part it cannot model, naming it", () => {
    const n = circuit().resistor("a", "10k", { a: "IN", b: "MID" }).ic("chip", { "1": "MID", "2": "GND" }).port("IN", "IN").port("GND", "GND").done()
    expect(() => stageGain(n, "IN", "MID", 0)).toThrow(/chip/)
  })

  test("refuses a trim outside 0 to 1", () => {
    expect(() => stageGain(inverting(), "IN", "OUT", 1.5)).toThrow(/trim/)
  })

  test("refuses a node with no DC path, naming it", () => {
    const n = block([capacitor("c", "1u", "IN", "FLOAT", R, "f"), capacitor("c2", "1u", "FLOAT", "GND", R, "f")], ["IN", "GND"])
    expect(() => solveDc(n, { GND: 0, IN: 1 })).toThrow(/FLOAT/)
  })
})
