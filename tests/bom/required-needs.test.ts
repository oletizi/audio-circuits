import { test, expect } from "bun:test"
import { net, type Component } from "../../lib/model/types.ts"
import { boardCircuitFrom } from "../../tools/perfboard/board-circuit.ts"
import { deriveRequiredNeeds } from "../../tools/bom/needs.ts"
import type { BoardRequirements, PositionRequirement } from "../../tools/bom/requirements.ts"

const CAP_FOOTPRINT = "Capacitor_THT:CP_Radial_D5.0mm_P2.00mm"
const TO92_FOOTPRINT = "Package_TO_SOT_THT:TO-92_Inline"
const BJT_PIN_NUMBERS = { bjt: { emitter: "1", base: "2", collector: "3" } }

function capacitor(id: string, farads: number): Component {
  return {
    id, kind: "capacitor", parameters: { farads }, part: { footprint: CAP_FOOTPRINT }, pins: {},
    units: [{ name: "MAIN", pins: { a: net(`${id}_A`), b: net(`${id}_B`) } }],
  }
}

function bjt(id: string): Component {
  return {
    id, kind: "bjt", parameters: {},
    part: { mpn: "2N3904", footprint: TO92_FOOTPRINT }, pins: {},
    units: [{ name: "MAIN", pins: { emitter: net("E"), base: net("B"), collector: net("C") } }],
  }
}

// deriveRequiredNeeds: lines grouped by the position's full requirement.

const OPERATING = { ambientC: { min: 0, max: 40 }, statement: "test fixture" } as const
const ROLE = (role: "supply" | "control" | "audio-precision"): PositionRequirement =>
  ({ kind: "role", role, constraints: [], why: "test" })
const ENVELOPE = (named: string): PositionRequirement => ({
  kind: "envelope", why: "test", envelope: { named, parameters: [], audioPath: false, checks: {} },
})
function requirementsOf(
  positions: Record<string, PositionRequirement>, couplings: BoardRequirements["couplings"] = [],
): BoardRequirements {
  return { positions, couplings, operating: OPERATING }
}

test("two 100 nF capacitors on one footprint with roles supply and control yield two lines", () => {
  const components = [capacitor("decouple_cap", 1e-7), capacitor("debounce_cap", 1e-7)]
  const circuit = boardCircuitFrom({ blocks: [], components, ports: {} }, { decouple_cap: "C1", debounce_cap: "C2" }, {})
  const lines = deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({
    decouple_cap: ROLE("supply"), debounce_cap: ROLE("control"),
  }), "circuits/x/x.ts")
  expect(lines).toHaveLength(2)
  expect(lines.map((l) => l.key).sort()).toEqual([
    "capacitor .1uF CP_Radial_D5.0mm_P2.00mm [control]",
    "capacitor .1uF CP_Radial_D5.0mm_P2.00mm [supply]",
  ])
  expect(lines[0]?.componentIds).toHaveLength(1)
})

test("same role on one footprint still groups, and the part number is dropped from a capacitor key", () => {
  const withMpn = (id: string): Component => ({ ...capacitor(id, 1e-7), part: { footprint: CAP_FOOTPRINT, mpn: "X" } })
  const components = [capacitor("a_cap", 1e-7), withMpn("b_cap")]
  const circuit = boardCircuitFrom({ blocks: [], components, ports: {} }, { a_cap: "C1", b_cap: "C2" }, {})
  const lines = deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({
    a_cap: ROLE("supply"), b_cap: ROLE("supply"),
  }), "m.ts")
  expect(lines).toHaveLength(1)
  expect(lines[0]?.componentIds).toEqual(["a_cap", "b_cap"])
  expect(lines[0]?.quantity).toBe(2)
})

test("a capacitor with no role refuses, naming the component, bomRequirements, the module and the vocabulary", () => {
  const circuit = boardCircuitFrom({ blocks: [], components: [capacitor("c_x", 1e-7)], ports: {} }, { c_x: "C1" }, {})
  const run = (): unknown => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({}), "circuits/x/x.ts")
  expect(run).toThrow(/"c_x"/)
  expect(run).toThrow(/bomRequirements/)
  expect(run).toThrow(/circuits\/x\/x\.ts/)
  expect(run).toThrow(/audio-precision/)
})

test("a bought non-passive with no envelope refuses; a kind mismatch refuses; an unknown id refuses", () => {
  const circuit = boardCircuitFrom({ blocks: [], components: [bjt("q_x"), capacitor("c_x", 1e-7)], ports: {} }, { q_x: "Q1", c_x: "C1" }, BJT_PIN_NUMBERS)
  const ok = { c_x: ROLE("supply") }
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf(ok), "m.ts")).toThrow(/"q_x".*envelope/s)
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({ ...ok, q_x: ROLE("supply") }), "m.ts"))
    .toThrow(/"q_x".*role/s)
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({ q_x: ENVELOPE("2N3904"), c_x: ENVELOPE("x") }), "m.ts"))
    .toThrow(/"c_x"/)
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({ q_x: ENVELOPE("2N3904"), ...ok, ghost: ROLE("supply") }), "m.ts"))
    .toThrow(/"ghost"/)
  expect(deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({ q_x: ENVELOPE("2N3904"), ...ok }), "m.ts")).toHaveLength(2)
})

test("a coupling must name a regulator with an envelope and a capacitor with a role", () => {
  const circuit = boardCircuitFrom({ blocks: [], components: [bjt("q_x"), capacitor("c_x", 1e-7)], ports: {} }, { q_x: "Q1", c_x: "C1" }, BJT_PIN_NUMBERS)
  const positions = { q_x: ENVELOPE("2N3904"), c_x: ROLE("supply") }
  const coupling = (regulator: string, cap: string): BoardRequirements["couplings"] =>
    [{ kind: "output-capacitor-stability", regulator, capacitor: cap, source: "x" }]
  expect(deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf(positions, coupling("q_x", "c_x")), "m.ts")).toHaveLength(2)
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf(positions, coupling("nope", "c_x")), "m.ts")).toThrow(/"nope"/)
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf(positions, coupling("q_x", "nope")), "m.ts")).toThrow(/"nope"/)
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf(positions, coupling("c_x", "c_x")), "m.ts")).toThrow(/envelope/)
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf(positions, coupling("q_x", "q_x")), "m.ts")).toThrow(/role/)
})
