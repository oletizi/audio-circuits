import { test, expect } from "bun:test"
import {
  transistorPreampStaged, DESIGNATORS, PIN_NUMBERS, START, controlStateFor, schematicNotes, powerUpChecks,
  bomConditions,
} from "../../circuits/transistor-preamp/staged-board.ts"
import { resistorDissipation } from "../../tools/bom/dissipation.ts"
import type { StagedSetting } from "../../circuits/transistor-preamp/staged-board.ts"
import * as buffered from "../../circuits/transistor-preamp/buffered-board.ts"
import { toImportedNetlist } from "../../lib/kicad/from-network.ts"
import { importNetlist } from "../../lib/kicad/netlist.ts"
import { validateNetwork } from "../../lib/model/validate.ts"
import type { Component, Network } from "../../lib/model/types.ts"
import { resolveNetwork } from "../../lib/model/control-state.ts"
import { spiceNodeName, toSpiceNetlist, toSpiceOperatingPointNetlist } from "../../lib/sim/netlist.ts"
import { runAcSweep } from "../../lib/sim/ac.ts"
import { runOperatingPoint } from "../../lib/sim/operating-point.ts"
import { STAGED_BOARD_ENVIRONMENT } from "../../circuits/transistor-preamp/staged-environment.ts"
import { expectSameCircuit } from "../../tests/circuits/committed-schematic.ts"
import type { BoardUnderTest } from "../../tests/circuits/committed-schematic.ts"

function byId(network: Network, id: string): Component {
  const found = network.components.find((c) => c.id === id)
  if (found === undefined) throw new Error(`no "${id}"`)
  return found
}

function netOf(component: Component, pin: string): string {
  const connection = component.units[0]?.pins[pin]
  if (connection === undefined || connection.kind !== "net") {
    throw new Error(`"${component.id}" pin "${pin}" is not on a net`)
  }
  return connection.net
}

function twoPin(network: Network, id: string): readonly [string, string] {
  const component = byId(network, id)
  return [netOf(component, "a"), netOf(component, "b")]
}

const REMOVED_STAGE_ONE_TRIMS = [
  "feedback_floor", "feedback_trim", "base_ground_floor", "base_ground_trim",
  "collector_floor", "collector_trim", "emitter_bypass_trim",
]

test("the staged board validates: 30 parts, the buffered board's remaining ids and designators unchanged", () => {
  const network = transistorPreampStaged()
  expect(() => validateNetwork(network)).not.toThrow()
  const designators = Object.values(DESIGNATORS)
  expect(new Set(designators).size).toBe(designators.length)
  expect(network.components.length).toBe(30)
  for (const [id, designator] of Object.entries(buffered.DESIGNATORS)) {
    if (REMOVED_STAGE_ONE_TRIMS.includes(id)) expect(DESIGNATORS[id]).toBeUndefined()
    else expect(DESIGNATORS[id]).toBe(designator)
  }
  // The removed trims' designators are not reused.
  for (const gone of ["RV1", "RV2", "RV3", "RV4"]) expect(designators).not.toContain(gone)
})

test("every component has a designator, and every designator names a component", () => {
  const ids = transistorPreampStaged().components.map((c) => c.id)
  for (const id of ids) expect(DESIGNATORS[id]).toBeDefined()
  for (const id of Object.keys(DESIGNATORS)) expect(ids).toContain(id)
})

test("stage 1 is fixed: R1 820k feedback, R2 270k base to ground, R3 2.7k collector, C1 straight to GND", () => {
  const n = transistorPreampStaged()
  const fixed: readonly (readonly [string, string, readonly [string, string], number])[] = [
    ["feedback_resistor", "R1", ["COLLECTOR", "BASE"], 820e3],
    ["base_ground_resistor", "R2", ["BASE", "GND"], 270e3],
    ["collector_resistor", "R3", ["VCC", "COLLECTOR"], 2.7e3],
  ]
  for (const [id, designator, nets, ohms] of fixed) {
    expect(DESIGNATORS[id]).toBe(designator)
    expect(twoPin(n, id)).toEqual(nets)
    const part = byId(n, id)
    expect(part.kind).toBe("resistor")
    if (!("ohms" in part.parameters)) throw new Error(`"${id}" carries no ohms parameter`)
    expect(part.parameters.ohms).toBe(ohms)
  }
  expect(twoPin(n, "emitter_bypass_cap")).toEqual(["EMITTER", "GND"])
  const pots = n.components.filter((c) => c.kind === "potentiometer").map((c) => DESIGNATORS[c.id]).sort()
  expect(pots).toEqual(["RV5", "RV6", "RV7"])
})

test("DRIVE and TRANSFORMER DRIVE are each wired cap - pot - cap, with + terminals on the biased side", () => {
  const n = transistorPreampStaged()
  expect(twoPin(n, "output_coupling_cap")).toEqual(["COLLECTOR", "DRIVE_TOP"])
  const drive = byId(n, "drive_pot")
  expect([netOf(drive, "ccw"), netOf(drive, "wiper"), netOf(drive, "cw")]).toEqual(["GND", "DRIVE_WIPER", "DRIVE_TOP"])
  expect(twoPin(n, "drive_coupling_cap")).toEqual(["Q3_BASE", "DRIVE_WIPER"])
  expect(twoPin(n, "q3_output_cap")).toEqual(["Q3_COLLECTOR", "TRANSFORMER_DRIVE_TOP"])
  const level = byId(n, "transformer_drive_pot")
  expect([netOf(level, "ccw"), netOf(level, "wiper"), netOf(level, "cw")])
    .toEqual(["GND", "TRANSFORMER_DRIVE_WIPER", "TRANSFORMER_DRIVE_TOP"])
  expect(twoPin(n, "buffer_input_cap")).toEqual(["BUFFER_BASE", "TRANSFORMER_DRIVE_WIPER"])
})

test("CHARACTER is a rheostat in a bypass branch beside R11, which alone carries Q3's emitter DC", () => {
  const n = transistorPreampStaged()
  expect(twoPin(n, "character_bypass_cap")).toEqual(["Q3_EMITTER", "CHARACTER_CAP"])
  expect(twoPin(n, "character_floor")).toEqual(["CHARACTER_CAP", "CHARACTER_FLOOR"])
  const character = byId(n, "character_pot")
  expect([netOf(character, "ccw"), netOf(character, "wiper"), netOf(character, "cw")])
    .toEqual(["CHARACTER_FLOOR", "GND", "GND"])
  const emitterToGround = n.components.filter((c) => c.kind === "resistor" &&
    [netOf(c, "a"), netOf(c, "b")].sort().join() === ["GND", "Q3_EMITTER"].sort().join())
  expect(emitterToGround.map((c) => c.id)).toEqual(["q3_emitter_resistor"])
})

test("the board lowers to a VeroRoute netlist: panel pots on 3-pin headers", () => {
  const lowered = toImportedNetlist(transistorPreampStaged(), DESIGNATORS, PIN_NUMBERS)
  const typeOf = (designator: string): string | undefined =>
    lowered.components.find((c) => c.designator === designator)?.footprint
  expect(typeOf("Q3")).toBe("TO92")
  for (const pot of ["RV5", "RV6", "RV7"]) expect(typeOf(pot)).toBe("SIP3")
  expect(typeOf("C7")).toBe("CAP_ELECTRO_400")
})

test("the schematic notes state stage 1's fixed values, then the follower, then the three panel controls", () => {
  const notes = schematicNotes()
  expect(notes[0]).toBe(
    "STAGE 1 is fixed at the values tuned by hand on the buffered board: R1 820k feedback, " +
      "R2 270k base to ground, R3 2.7k collector, emitter fully bypassed.",
  )
  const follower = [...buffered.followerNotes()]
  expect(notes.slice(1, 1 + follower.length)).toEqual(follower)
  const text = notes.join("\n")
  for (const gone of ["RV1", "RV2", "RV3", "RV4", "STARTING SETTINGS"]) expect(text).not.toContain(gone)
  for (const control of ["DRIVE (RV5)", "CHARACTER (RV6)", "TRANSFORMER DRIVE (RV7)"]) expect(text).toContain(control)
})

const ENVIRONMENT = STAGED_BOARD_ENVIRONMENT

test("at 24 V all three transistors are active and Q3's collector is centred", async () => {
  const deck = toSpiceOperatingPointNetlist(resolveNetwork(transistorPreampStaged(), controlStateFor(START)), ENVIRONMENT)
  const names = ["EMITTER", "COLLECTOR", "Q3_EMITTER", "Q3_COLLECTOR", "BUFFER_EMITTER"]
  const nodes = names.map(spiceNodeName)
  const v = await runOperatingPoint({ netlist: deck, nodes })
  const [ve1, vc1, ve3, vc3, ve2] = nodes.map((n) => v[n])
  if (ve1 === undefined || vc1 === undefined || ve3 === undefined || vc3 === undefined || ve2 === undefined) {
    throw new Error("operating point is missing a node")
  }
  expect(ve1 / 1500).toBeGreaterThan(1e-4)
  expect(vc1 - ve1).toBeGreaterThan(1)
  expect(ve3 / 1200).toBeGreaterThan(1e-4)
  expect(vc3 - ve3).toBeGreaterThan(1)
  expect(ve2 / 1500).toBeGreaterThan(1e-4)
  expect(24 - ve2).toBeGreaterThan(1)
  const centred = (vc3 - ve3) / (24 - ve3)
  expect(centred).toBeGreaterThan(0.4)
  expect(centred).toBeLessThan(0.6)
})

test("resistorDissipation pins R10 and R11 against an independent operating-point run, at START", async () => {
  const conditions = await bomConditions()
  // THIS BOARD IS SIMULATED, and that is an assertion here rather than an assumption:
  // `BomConditions` has two arms since 2026-10-30, and a board that declared a rail
  // bound instead (tools/bom/rail-bound.ts) has no environment to solve. This board can
  // be simulated, so it must keep being simulated - a declared bound is the narrower
  // claim for a board that cannot, never a cheaper route for one that can.
  if (conditions.railBound !== undefined) {
    throw new Error(
      "the staged board derives every resistor's dissipation from an operating point, so its " +
        "bomConditions() must declare environment and not railBound",
    )
  }
  const resolved = resolveNetwork(transistorPreampStaged(), conditions.controlState)
  const deck = toSpiceOperatingPointNetlist(resolved, conditions.environment)
  const nodes = ["Q3_COLLECTOR", "Q3_EMITTER"].map(spiceNodeName)
  const v = await runOperatingPoint({ netlist: deck, nodes })
  const vCollector = v[spiceNodeName("Q3_COLLECTOR")]
  const vEmitter = v[spiceNodeName("Q3_EMITTER")]
  if (vCollector === undefined || vEmitter === undefined) throw new Error("missing Q3 bias node")

  const expectedR10 = ((24 - vCollector) ** 2) / 5600
  const expectedR11 = (vEmitter ** 2) / 1200

  const dissipation = await resistorDissipation(transistorPreampStaged(), conditions)
  const r10 = dissipation.get("q3_collector_resistor")
  const r11 = dissipation.get("q3_emitter_resistor")
  if (r10 === undefined || r11 === undefined) throw new Error("missing R10/R11 dissipation")

  expect(r10).toBeGreaterThan(0.001)
  expect(r11).toBeGreaterThan(0.001)
  expect(r10 / expectedR10).toBeGreaterThan(0.99)
  expect(r10 / expectedR10).toBeLessThan(1.01)
  expect(r11 / expectedR11).toBeGreaterThan(0.99)
  expect(r11 / expectedR11).toBeLessThan(1.01)

  // Sanity ceiling: every physical resistor (not a pot's expanded, sometimes
  // zero-ohm sections - deriveNeeds never reads those) runs well under a 1/8 W part
  // at START.
  const physicalResistorIds = transistorPreampStaged().components
    .filter((component) => component.kind === "resistor")
    .map((component) => component.id)
  expect(physicalResistorIds.length).toBeGreaterThan(0)
  for (const id of physicalResistorIds) {
    const watts = dissipation.get(id)
    if (watts === undefined) throw new Error(`missing dissipation for physical resistor "${id}"`)
    expect(watts).toBeLessThan(0.125)
  }
})

test("powerUpChecks: one accurate conditions statement, then the supply, Q1, Q3, Q2 and C5's transformer side", async () => {
  const { conditions, checks } = await powerUpChecks()

  // One stated condition covering everything the readings depend on: the
  // supply, stage 1's fixed legs R1-R3 (no trims on this board) and the
  // panel controls RV5-RV7 - with START's actual values, not just "START"
  // asserted by name.
  expect(conditions).toContain("24 V")
  for (const designator of ["RV5", "RV6", "RV7"]) expect(conditions).toContain(designator)
  for (const gone of ["RV1", "RV2", "RV3", "RV4"]) expect(conditions).not.toContain(gone)
  expect(conditions).toContain("START")
  expect(conditions).toContain("R1 820k feedback")
  expect(conditions).toContain("R2 270k base to ground")
  expect(conditions).toContain("R3 2.7k collector")
  expect(conditions).toContain("emitter fully bypassed")
  expect(conditions).toContain("272R") // RV6 CHARACTER, formatted from START.character
  expect(conditions).toContain("50%") // RV5 DRIVE and RV7 TRANSFORMER DRIVE, both 0.5

  // Row labels are plain - the conditions line carries the settings context,
  // not a per-row qualifier.
  expect(checks.map((c) => c.label)).toEqual([
    "Supply (+24V at J3)",
    "Q1 base",
    "Q1 emitter",
    "Q1 collector",
    "Q3 base",
    "Q3 emitter",
    "Q3 collector",
    "Q2 base",
    "Q2 emitter",
    "C5 transformer side",
  ])
  expect(checks.map((c) => c.node)).toEqual([
    "VCC", "BASE", "EMITTER", "COLLECTOR",
    "Q3_BASE", "Q3_EMITTER", "Q3_COLLECTOR",
    "BUFFER_BASE", "BUFFER_EMITTER", "OUT",
  ])

  const byNode = new Map(checks.map((c) => [c.node, c.expectedVolts]))
  const at = (node: string): number => {
    const volts = byNode.get(node)
    if (volts === undefined) throw new Error(`no check for node "${node}"`)
    return volts
  }

  expect(at("VCC")).toBe(24)
  // Consistent with the operating-point test above: both transistors' emitter
  // and collector well apart, Q3 roughly centred between ground and the rail.
  expect(at("EMITTER")).toBeGreaterThan(0)
  expect(at("COLLECTOR") - at("EMITTER")).toBeGreaterThan(1)
  expect(at("Q3_EMITTER")).toBeGreaterThan(0)
  expect(at("Q3_COLLECTOR") - at("Q3_EMITTER")).toBeGreaterThan(1)
  const centred = (at("Q3_COLLECTOR") - at("Q3_EMITTER")) / (24 - at("Q3_EMITTER"))
  expect(centred).toBeGreaterThan(0.4)
  expect(centred).toBeLessThan(0.6)
  expect(at("BUFFER_EMITTER")).toBeGreaterThan(0)
  expect(24 - at("BUFFER_EMITTER")).toBeGreaterThan(1)
  // The transformer side of C5 is DC-isolated by the coupling cap: at rest, 0 V.
  expect(at("OUT")).toBe(0)

  // Every reading is rounded to a multimeter's two decimals.
  for (const check of checks) expect(check.expectedVolts).toBe(Math.round(check.expectedVolts * 100) / 100)
})

interface Reading { readonly gain: number; readonly phase: number }

async function readAt(setting: StagedSetting, names: readonly string[], hz: number): Promise<Record<string, Reading>> {
  const deck = toSpiceNetlist(resolveNetwork(transistorPreampStaged(), controlStateFor(setting)), ENVIRONMENT)
  const sweeps = await runAcSweep({ netlist: deck, nodes: names.map(spiceNodeName) })
  const out: Record<string, Reading> = {}
  for (const name of names) {
    const sweep = sweeps.find((s) => s.node.toLowerCase() === spiceNodeName(name).toLowerCase())
    const p = [...(sweep?.points ?? [])].sort(
      (a, b) => Math.abs(Math.log(a.frequency / hz)) - Math.abs(Math.log(b.frequency / hz)))[0]
    if (p === undefined) throw new Error(`no sweep at ${name}`)
    out[name] = { gain: Math.hypot(p.real, p.imaginary), phase: (Math.atan2(p.imaginary, p.real) * 180) / Math.PI }
  }
  return out
}

function gainOf(readings: Record<string, Reading>, name: string): number {
  const r = readings[name]
  if (r === undefined) throw new Error(`no reading at ${name}`)
  return r.gain
}

test("CHARACTER sets Q3's gain: falling as its resistance rises, over at least 10:1", async () => {
  const q3Gains: number[] = []
  for (const character of ["22", "272", "1022"]) {
    const r = await readAt({ ...START, character }, ["Q3_BASE", "Q3_COLLECTOR"], 1000)
    q3Gains.push(gainOf(r, "Q3_COLLECTOR") / gainOf(r, "Q3_BASE"))
  }
  const [low, mid, high] = q3Gains
  if (low === undefined || mid === undefined || high === undefined) throw new Error("missing gains")
  expect(low).toBeGreaterThan(mid)
  expect(mid).toBeGreaterThan(high)
  expect(low / high).toBeGreaterThanOrEqual(10)
})

test("DRIVE and TRANSFORMER DRIVE each raise the level into the next stage as they turn up", async () => {
  const drive: number[] = []
  const transformer: number[] = []
  for (const position of [0.1, 0.5, 0.9]) {
    drive.push(gainOf(await readAt({ ...START, drive: position }, ["Q3_BASE"], 1000), "Q3_BASE"))
    transformer.push(gainOf(await readAt({ ...START, transformerDrive: position }, ["BUFFER_BASE"], 1000), "BUFFER_BASE"))
  }
  for (const series of [drive, transformer]) {
    const [a, b, c] = series
    if (a === undefined || b === undefined || c === undefined) throw new Error("missing readings")
    expect(a).toBeLessThan(b)
    expect(b).toBeLessThan(c)
  }
})

test("Q3 and its networks cost less than 0.5 dB at 20 Hz", async () => {
  const ratio = async (hz: number) => {
    const r = await readAt(START, ["COLLECTOR", "OUT"], hz)
    return gainOf(r, "OUT") / gainOf(r, "COLLECTOR")
  }
  expect((await ratio(20)) / (await ratio(1000))).toBeGreaterThan(0.944)
})

test("the chain is non-inverting at 1 kHz", async () => {
  const r = await readAt(START, ["OUT"], 1000)
  const out = r["OUT"]
  if (out === undefined) throw new Error("no output reading")
  expect(Math.abs(out.phase)).toBeLessThan(45)
})

const STAGED_BOARD: BoardUnderTest = {
  network: transistorPreampStaged(), designators: DESIGNATORS, pinNumbers: PIN_NUMBERS,
}

/**
 * "KiCad reads the generated stub as the same circuit" is deleted with `lib/kicad/schematic.ts`'s
 * `writeSchematicStub`, the only caller of which it exercised. It proved that a FRESHLY WRITTEN
 * stub, generated from this board's live model and exported with the real `kicad-cli`, agreed with
 * the model by net-membership partition, per-designator value and per-component footprint - the
 * same three claims `expectSameCircuit` makes below. `integration/circuits/transistor-preamp-kicad-round-trip.test.ts`
 * (Task 5) is the remaining proof: it runs the real `kicad-cli`, inside `bun test`, on this board's
 * actual committed `circuits/transistor-preamp/staged-board.kicad_sch` and asserts the same
 * `expectSameCircuit` comparison against the model - the live-`kicad-cli`, model-vs-schematic proof
 * for this board now that the stub it used to write is gone.
 */

test("the schematic's netlist export describes the same circuit as the model", async () => {
  expectSameCircuit(
    importNetlist(await Bun.file("tests/fixtures/transistor-preamp-staged.net").text()), STAGED_BOARD)
})
