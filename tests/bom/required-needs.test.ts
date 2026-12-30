import { test, expect } from "bun:test"
import { net, type Component } from "../../lib/model/types.ts"
import { boardCircuitFrom } from "../../tools/perfboard/board-circuit.ts"
import { deriveRequiredNeeds } from "../../tools/bom/needs.ts"
import type { BoardRequirements, PositionRequirement } from "../../tools/bom/requirements.ts"
import type { RequiredLine } from "../../tools/bom/types.ts"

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

function envelopeWith(named: string, max: number): PositionRequirement {
  return {
    kind: "envelope", why: "test",
    envelope: { named, audioPath: false, checks: {}, parameters: [{ name: "p", unit: "V", max, source: "s" }] },
  }
}
function resistor(id: string): Component {
  return {
    id, kind: "resistor", parameters: { ohms: 1000 },
    part: { footprint: "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal" }, pins: {},
    units: [{ name: "MAIN", pins: { a: net(`${id}_A`), b: net(`${id}_B`) } }],
  }
}
const SMALL_HEADER = "Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical"

test("two same-named envelopes with different bounds on one line refuse, naming both components", () => {
  const components = [bjt("q_a"), bjt("q_b")]
  const circuit = boardCircuitFrom({ blocks: [], components, ports: {} }, { q_a: "Q1", q_b: "Q2" }, BJT_PIN_NUMBERS)
  const run = (a: PositionRequirement, b: PositionRequirement): unknown =>
    deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({ q_a: a, q_b: b }), "m.ts")
  expect(() => run(envelopeWith("2N3904", 4.5), envelopeWith("2N3904", 5))).toThrow(/"q_a" and "q_b"/)
  // Identical but for review text: one line.
  const reworded: PositionRequirement = { ...envelopeWith("2N3904", 4.5), why: "another reason" }
  expect(run(envelopeWith("2N3904", 4.5), reworded)).toHaveLength(1)
})

test("a panel pot gives a pot line with its envelope and a header line labelled footprint", () => {
  const pot: Component = {
    id: "drive_pot", kind: "potentiometer", parameters: { ohms: 25_000, taper: { type: "linear" } },
    part: { footprint: SMALL_HEADER }, pins: {},
    units: [{ name: "MAIN", pins: { ccw: net("A"), wiper: net("B"), cw: net("C") } }],
  }
  const circuit = boardCircuitFrom({ blocks: [], components: [pot], ports: {} }, { drive_pot: "RV1" }, {})
  const lines = deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({ drive_pot: ENVELOPE("A25K") }), "m.ts")
  expect(lines).toHaveLength(2)
  const header = lines.find((l) => l.kind === "connector")
  const potLine = lines.find((l) => l.kind === "potentiometer")
  expect(header?.requirement.kind).toBe("footprint")
  expect(header?.key.endsWith("[footprint]")).toBe(true)
  expect(potLine?.requirement.kind).toBe("envelope")
  // Declaring a footprint position on a panel pot is refused.
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({ drive_pot: { kind: "footprint", why: "x" } }), "m.ts"))
    .toThrow(/panel pot/)
})

test("a footprint position is refused where the footprint does not fix the part", () => {
  const circuit = boardCircuitFrom({ blocks: [], components: [bjt("q_x")], ports: {} }, { q_x: "Q1" }, BJT_PIN_NUMBERS)
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({ q_x: { kind: "footprint", why: "x" } }), "m.ts"))
    .toThrow(/pin-header.*socket-strip/s)
})

test("a volts, esr or dielectric constraint on a resistor is refused", () => {
  const circuit = boardCircuitFrom({ blocks: [], components: [resistor("r_x")], ports: {} }, { r_x: "R1" }, {})
  const dissipation = new Map([["r_x", 0.01]])
  for (const constraint of [
    { kind: "volts", min: 10, source: "s" },
    { kind: "esr", maxOhms: 1, source: "s" },
  ] as const) {
    const position: PositionRequirement = { kind: "role", role: "supply", constraints: [constraint], why: "x" }
    expect(() => deriveRequiredNeeds(circuit, 24, dissipation, requirementsOf({ r_x: position }), "m.ts"))
      .toThrow(new RegExp(`"r_x".*"${constraint.kind}"`, "s"))
  }
})

test("a dielectric constraint with no overlap with the role is refused", () => {
  const circuit = boardCircuitFrom({ blocks: [], components: [capacitor("c_x", 1e-7)], ports: {} }, { c_x: "C1" }, {})
  const position: PositionRequirement = {
    kind: "role", role: "audio-precision", why: "x", constraints: [{ kind: "dielectric", allowed: ["X7R"], source: "s" }],
  }
  expect(() => deriveRequiredNeeds(circuit, 24, new Map(), requirementsOf({ c_x: position }), "m.ts"))
    .toThrow(/no dielectric satisfies role audio-precision and constraint X7R/)
})

test("a tolerance constraint on a 0 ohm link is refused at derivation, naming the position", () => {
  const link: Component = { ...resistor("r_link"), parameters: { ohms: 0 } }
  const circuit = boardCircuitFrom({ blocks: [], components: [link], ports: {} }, { r_link: "R1" }, {})
  const position: PositionRequirement = {
    kind: "role", role: "supply", why: "x", constraints: [{ kind: "tolerance", maxPercent: 5, source: "s" }],
  }
  expect(() => deriveRequiredNeeds(circuit, 24, new Map([["r_link", 0]]), requirementsOf({ r_link: position }), "m.ts"))
    .toThrow(/m\.ts: "r_link" is a 0 ohm link[\s\S]*tolerance/)
})

test("a declared body-height bound is carried onto upright lines only", () => {
  const circuit = boardCircuitFrom(
    { blocks: [], components: [capacitor("c_x", 1e-7), resistor("r_x")], ports: {} }, { c_x: "C1", r_x: "R1" }, {},
  )
  const requirements: BoardRequirements = {
    ...requirementsOf({ c_x: ROLE("supply"), r_x: ROLE("supply") }),
    bodyHeightMaxMm: { value: 11, source: "layout/heights.ts heightLimit()" },
  }
  const lines = deriveRequiredNeeds(circuit, 24, new Map([["r_x", 0.01]]), requirements, "m.ts")
  expect(lines.find((line) => line.kind === "capacitor")?.bodyHeightMaxMm).toBe(11)
  expect(lines.find((line) => line.kind === "resistor")?.bodyHeightMaxMm).toBeUndefined()
  const unbounded = deriveRequiredNeeds(circuit, 24, new Map([["r_x", 0.01]]), requirementsOf(requirements.positions), "m.ts")
  expect(unbounded.find((line) => line.kind === "capacitor")?.bodyHeightMaxMm).toBeUndefined()
})

/** The two laid-down footprints the h7 stack fits (circuits/h7-seed-stack/laid-down.ts, owner decision G357). */
const POWER_U2_FOOTPRINT = "Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown"
const IO_C87_FOOTPRINT = "h7_seed_stack:C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown"

function heightBoundLines(regulatorFootprint: string, capFootprint: string): readonly RequiredLine[] {
  const regulator: Component = {
    id: "u_reg", kind: "ic", parameters: {}, part: { mpn: "LM2940CT-12", footprint: regulatorFootprint }, pins: {},
    units: [{ name: "MAIN", pins: { "1": net("IN"), "2": net("GND"), "3": net("OUT") } }],
  }
  const disc: Component = {
    id: "c_hv", kind: "capacitor", parameters: { farads: 4.7e-9 }, part: { footprint: capFootprint }, pins: {},
    units: [{ name: "MAIN", pins: { a: net("A"), b: net("B") } }],
  }
  const circuit = boardCircuitFrom({ blocks: [], components: [regulator, disc], ports: {} }, { u_reg: "U2", c_hv: "C87" }, {})
  const requirements: BoardRequirements = {
    ...requirementsOf({ u_reg: ENVELOPE("LM2940-12"), c_hv: ROLE("supply") }),
    bodyHeightMaxMm: { value: 13.6, source: "layout/heights.ts heightLimit()" },
  }
  return deriveRequiredNeeds(circuit, 12, new Map(), requirements, "m.ts")
}

test("a laid-down footprint is not height-checked: the power board's U2 TO-220 and the io board's C87 disc", () => {
  const lines = heightBoundLines(POWER_U2_FOOTPRINT, IO_C87_FOOTPRINT)
  expect(lines).toHaveLength(2)
  for (const line of lines) expect(line.bodyHeightMaxMm).toBeUndefined()
})

test("an upright TO-220 and an upright disc still are height-checked", () => {
  const lines = heightBoundLines("Package_TO_SOT_THT:TO-220-3_Vertical", "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm")
  expect(lines).toHaveLength(2)
  for (const line of lines) expect(line.bodyHeightMaxMm).toBe(13.6)
})

test("a waived body-height bound (G403) puts no bound on an upright line, and carries the waiver instead", () => {
  const circuit = boardCircuitFrom(
    { blocks: [], components: [capacitor("c_x", 1e-7), resistor("r_x")], ports: {} }, { c_x: "C1", r_x: "R1" }, {},
  )
  const requirements: BoardRequirements = {
    ...requirementsOf({ c_x: ROLE("supply"), r_x: ROLE("supply") }),
    bodyHeightMaxMm: { value: 11, source: "layout/heights.ts heightLimit()", waivedForPrototype: "invented waiver" },
  }
  const lines = deriveRequiredNeeds(circuit, 24, new Map([["r_x", 0.01]]), requirements, "m.ts")
  const cap = lines.find((line) => line.kind === "capacitor")
  expect(cap?.bodyHeightMaxMm).toBeUndefined()
  expect(cap?.prototypeHeightBound).toEqual({ maxMm: 11, acceptance: "invented waiver" })
  expect(lines.find((line) => line.kind === "resistor")?.prototypeHeightBound).toBeUndefined()
})
