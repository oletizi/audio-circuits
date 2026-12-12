import { test, expect } from "bun:test"
import type { ResolvedNetwork } from "../../lib/model/control-state.ts"
import { toSpiceNetlist, toSpiceOperatingPointNetlist } from "../../lib/sim/netlist.ts"
import type { OperatingPointEnvironment, SimulationEnvironment } from "../../lib/sim/netlist.ts"
import { runOperatingPoint } from "../../lib/sim/operating-point.ts"

/** One SPF321 as a source follower: drain on a +10 V rail, a 10k source resistor to
 * ground, the gate driven from the deck's signal source. The output is the source node.
 */
const follower: ResolvedNetwork = {
  ports: { input: "gate", output: "src", ground: "0", vdd: "vdd" },
  components: [
    { id: "follower", kind: "jfet", parameters: {}, pins: {},
      units: [{ name: "MAIN", pins: { drain: "vdd", gate: "gate", source: "src" }, spiceModel: "SPF321" }] },
    { id: "source_load", kind: "resistor", parameters: { ohms: 10000 }, pins: {},
      units: [{ name: "MAIN", pins: { a: "src", b: "0" } }] },
  ],
}

const opEnvironment: OperatingPointEnvironment = {
  source: { port: "input", amplitude: 1, seriesOhms: 0 },
  load: { port: "output", ohms: 1e12 },
  supplies: [{ port: "vdd", volts: 10 }],
  groundPort: "ground",
}

const acEnvironment: SimulationEnvironment = {
  ...opEnvironment,
  sweep: { pointsPerDecade: 10, startHz: 10, stopHz: 100000 },
}

test("a jfet emits one J line, drain gate source, against its model", () => {
  const deck = toSpiceNetlist(follower, acEnvironment)
  expect(deck).toMatch(/^J\S+ \S+ \S+ \S+ SPF321$/m)
  // SPICE fixes a J line's order as drain, gate, source; the fixture's pin names are
  // distinct nets so a permuted order would be visible here.
  expect(deck).toMatch(/^Jfollower vdd gate src SPF321$/m)
  expect(deck.match(/^J/gm)?.length).toBe(1)
  // The model text travels with the line that needs it.
  expect(deck).toMatch(/^\.model\s+SPF321\s+NJF\(/im)
})

test("the follower's operating point puts the source node between the rails", async () => {
  const deck = toSpiceOperatingPointNetlist(follower, opEnvironment)
  const v = await runOperatingPoint({ netlist: deck, nodes: ["src"] })
  const source = v["src"]
  expect(Number.isFinite(source)).toBe(true)
  expect(source).toBeGreaterThan(0)
  expect(source).toBeLessThan(10)
})
