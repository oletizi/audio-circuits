import { test, expect } from "bun:test"
import { circuit } from "../../lib/model/index.ts"
import { NC, net } from "../../lib/model/types.ts"
import type { Connection, Network } from "../../lib/model/types.ts"
import { railBoundResistorWatts } from "../../tools/bom/rail-bound.ts"
import type { RailBoundPower } from "../../tools/bom/rail-bound.ts"
import { railBoundMinimumOhms, requiredResistorWatts } from "../../tools/bom/ratings.ts"

const RES = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal"
const WHERE = "tests/bom/rail-bound.test.ts fixture"

const OWNER_WORDS =
  'the owner, 2026-10-30: "pt2399 is a 5 volt dsp chip. It doesn\'t need to be above 1/4 watt"'

/** Two resistors across the rail: one comfortably large, one whose value the test names.
 * `smallest` is the one the threshold is exercised against. */
function fixture(smallest: string): Network {
  return circuit()
    .resistor("bias", "10K", { a: "VCC", b: "GND" }, { footprint: RES })
    .resistor("sense", smallest, { a: "VCC", b: "GND" }, { footprint: RES })
    .port("vcc", "VCC")
    .port("ground", "GND")
    .done()
}

function railBound(volts: number, overrides: Partial<RailBoundPower> = {}): RailBoundPower {
  return {
    supplies: [{ port: "vcc", volts }],
    ratedWatts: 0.25,
    basis: OWNER_WORDS,
    ...overrides,
  }
}

test("a rail bound is the whole rail across each resistor: P = V^2 / R, with no simulation", () => {
  const watts = railBoundResistorWatts(fixture("2.7K"), railBound(5), WHERE)
  expect([...watts.keys()].sort()).toEqual(["bias", "sense"])
  // 25 / 10000 and 25 / 2700 - arithmetic, not an operating point.
  expect(watts.get("bias")).toBeCloseTo(0.0025, 9)
  expect(watts.get("sense")).toBeCloseTo(25 / 2700, 9)
})

test("the bound a 1/4 W part covers at 5 V still covers the whole of pt2399-core's smallest resistor", () => {
  // The margin, computed from the declaration rather than written down: 200 ohms is the
  // threshold a 1/4 W part honours under requiredResistorWatts, and 2.7K is 13.5x it.
  expect(railBoundMinimumOhms(5, 0.25)).toBeCloseTo(200, 9)
  const watts = railBoundResistorWatts(fixture("2.7K"), railBound(5), WHERE)
  const worst = Math.max(...watts.values())
  expect(requiredResistorWatts(worst)).toBeCloseTo(0.25, 9)
})

/** REFUSAL ARM ONE. */
test("a resistor below the implied minimum resistance is REFUSED, by name", () => {
  expect(() => railBoundResistorWatts(fixture("47"), railBound(5), WHERE)).toThrow(
    /resistor "sense" is 47 ohms/,
  )
  expect(() => railBoundResistorWatts(fixture("47"), railBound(5), WHERE)).toThrow(/200 ohms/)
  expect(() => railBoundResistorWatts(fixture("47"), railBound(5), WHERE)).toThrow(/0\.25 W/)
  // The basis is quoted in the refusal: the claim being contradicted is named, not just the number.
  expect(() => railBoundResistorWatts(fixture("47"), railBound(5), WHERE)).toThrow(/5 volt dsp chip/)
})

/** REFUSAL ARM TWO: the threshold is not a constant - it moves with the declared rail. */
test("raising the rail moves the threshold past a resistor that passed at the lower rail", () => {
  const board = fixture("220")
  // 220 ohms is above the 200-ohm threshold at 5 V, so it passes.
  expect(railBoundMinimumOhms(5, 0.25)).toBeCloseTo(200, 9)
  expect(railBoundResistorWatts(board, railBound(5), WHERE).get("sense")).toBeCloseTo(25 / 220, 9)
  // At 12 V the threshold is 2 x 144 / 0.25 = 1152 ohms, and the same part is refused.
  expect(railBoundMinimumOhms(12, 0.25)).toBeCloseTo(1152, 9)
  expect(() => railBoundResistorWatts(board, railBound(12), WHERE)).toThrow(
    /resistor "sense" is 220 ohms/,
  )
  expect(() => railBoundResistorWatts(board, railBound(12), WHERE)).toThrow(/1152 ohms/)
  // And `bias` at 10K is still fine at 12 V, so the refusal names the one part, not the board.
  expect(() => railBoundResistorWatts(board, railBound(12), WHERE)).not.toThrow(/"bias"/)
})

test("a bipolar pair is bounded by the rail furthest from ground, by magnitude", () => {
  const bipolar = railBound(5, { supplies: [{ port: "vcc", volts: 5 }, { port: "ground", volts: -15 }] })
  // 15 V across 10K is 22.5 mW, not the 2.5 mW the +5 V rail alone would give.
  expect(railBoundResistorWatts(fixture("2.7K"), bipolar, WHERE).get("bias")).toBeCloseTo(0.0225, 9)
})

test("a supply on a port the circuit does not declare is refused, naming the ports it does", () => {
  const unknownPort = railBound(5, { supplies: [{ port: "v_plus", volts: 5 }] })
  expect(() => railBoundResistorWatts(fixture("2.7K"), unknownPort, WHERE)).toThrow(
    /"v_plus", which is not a port this circuit declares/,
  )
  expect(() => railBoundResistorWatts(fixture("2.7K"), unknownPort, WHERE)).toThrow(/ground, vcc/)
})

test("no supplies at all is refused: there is no rail to bound anything by", () => {
  expect(() => railBoundResistorWatts(fixture("2.7K"), railBound(5, { supplies: [] }), WHERE)).toThrow(
    /declares no supplies/,
  )
})

test("a non-positive rail is refused rather than yielding a bound of zero watts", () => {
  expect(() => railBoundResistorWatts(fixture("2.7K"), railBound(0), WHERE)).toThrow(/0 V/)
})

test("a potentiometer is refused: a wiper that can reach 0 ohms has no rail bound", () => {
  const withPot: Network = {
    blocks: [],
    components: [
      {
        id: "level", kind: "potentiometer",
        parameters: { ohms: 10_000, taper: { type: "linear" } },
        pins: {},
        units: [{ name: "MAIN", pins: { a: net("VCC"), wiper: net("OUT"), b: net("GND") } }],
      },
      {
        id: "bias", kind: "resistor", parameters: { ohms: 10_000 },
        pins: {}, units: [{ name: "MAIN", pins: { a: net("VCC"), b: net("GND") } }],
      },
    ],
    ports: { vcc: "VCC", ground: "GND" },
  }
  expect(() => railBoundResistorWatts(withPot, railBound(5), WHERE)).toThrow(
    /potentiometer "level"/,
  )
})

test("railBoundMinimumOhms inverts requiredResistorWatts exactly at the threshold", () => {
  // Not a restatement of the formula: the threshold is the resistance at which the rule
  // deriveRequiredNeeds actually applies asks for exactly the rating claimed, and one ohm below
  // it asks for more. If requiredResistorWatts changes, this is what catches the drift.
  for (const [volts, rated] of [[5, 0.25], [12, 0.5], [24, 1]] as const) {
    const threshold = railBoundMinimumOhms(volts, rated)
    expect(requiredResistorWatts((volts ** 2) / threshold)).toBeCloseTo(rated, 9)
    expect(requiredResistorWatts((volts ** 2) / (threshold - 1))).toBeGreaterThan(rated)
  }
})

test("railBoundMinimumOhms refuses a rating below the floor requiredResistorWatts applies", () => {
  expect(() => railBoundMinimumOhms(5, 0.125)).toThrow(/0\.25 W/)
})

/** PER-PART BOUNDS. A 12 V rail and a 1/4 W claim cover nothing below 1152 ohms, so a
 * small resistor there needs a statement of the most voltage across it, or the most
 * current through it, with a reason - or it refuses. */
const RAIL_WORDS = "the stack's claim: 1/4 W parts throughout"
const RAIL_12 = railBound(12, { basis: RAIL_WORDS })

function withBounds(bounds: RailBoundPower["bounds"]): RailBoundPower {
  return { ...RAIL_12, bounds }
}

function smallResistor(value: string): Network {
  return circuit()
    .resistor("bias", "10K", { a: "VCC", b: "GND" }, { footprint: RES })
    .resistor("led_resistor", value, { a: "VCC", b: "LED" }, { footprint: RES })
    .port("vcc", "VCC")
    .port("led", "LED")
    .port("ground", "GND")
    .done()
}

test("a resistor whose V^2/R over the rail exceeds ratedWatts and has no bound refuses, naming it and the basis", () => {
  const run = () => railBoundResistorWatts(smallResistor("100"), RAIL_12, WHERE)
  expect(run).toThrow(/resistor "led_resistor" is 100 ohms/)
  expect(run).toThrow(/1152 ohms/)
  expect(run).toThrow(/1\/4 W parts throughout/)
  // The refusal names the way to settle it that does not involve a bigger part.
  expect(run).toThrow(/bomConditions\(\)\.railBound\.bounds\["led_resistor"\]/)
})

test("a volts bound rates V^2/R", () => {
  const bounds = withBounds({ led_resistor: { volts: 3, basis: "the LED drops 9 V of the 12" } })
  const watts = railBoundResistorWatts(smallResistor("100"), bounds, WHERE)
  expect(watts.get("led_resistor")).toBeCloseTo(9 / 100, 9)
  // The unbounded part is still rated over the whole rail.
  expect(watts.get("bias")).toBeCloseTo(144 / 10_000, 9)
})

test("an amps bound rates I^2 R", () => {
  const bounds = withBounds({ led_resistor: { amps: 0.05, basis: "the load draws at most 50 mA" } })
  const watts = railBoundResistorWatts(smallResistor("10"), bounds, WHERE)
  expect(watts.get("led_resistor")).toBeCloseTo(0.05 ** 2 * 10, 9)
})

test("a 0 ohm resistor without an amps bound refuses", () => {
  expect(() => railBoundResistorWatts(smallResistor("0"), RAIL_12, WHERE)).toThrow(
    /resistor "led_resistor" is 0 ohms.*"amps" bound/,
  )
  const voltsOnly = withBounds({ led_resistor: { volts: 1, basis: "a link" } })
  expect(() => railBoundResistorWatts(smallResistor("0"), voltsOnly, WHERE)).toThrow(
    /resistor "led_resistor" is 0 ohms.*"amps" bound/,
  )
  const amps = withBounds({ led_resistor: { amps: 0.3, basis: "the board's fuse" } })
  expect(railBoundResistorWatts(smallResistor("0"), amps, WHERE).get("led_resistor")).toBe(0)
})

test("a bound whose result exceeds ratedWatts refuses", () => {
  // 5 V across 100 ohms is 0.25 W, which requiredResistorWatts doubles to 0.5 W.
  const loose = withBounds({ led_resistor: { volts: 5, basis: "the 5 V regulator's output" } })
  const run = () => railBoundResistorWatts(smallResistor("100"), loose, WHERE)
  expect(run).toThrow(/resistor "led_resistor"/)
  expect(run).toThrow(/0\.25 W/)
  expect(run).toThrow(/0\.5 W/)
  expect(run).toThrow(/the 5 V regulator's output/)
  expect(run).toThrow(/1\/4 W parts throughout/)
})

const RULING = "the owner: buy this one part at 0.6 W"

test("a bound over the board's claim passes when that part claims its own, higher rating", () => {
  // 50 mA through 100 ohms is 0.25 W, doubled 0.5 W: over the board's 1/4 W, inside the part's 0.6 W.
  const bounds = withBounds({
    led_resistor: { amps: 0.05, basis: "the op-amp's maximum output", rated: { watts: 0.6, basis: RULING } },
  })
  const watts = railBoundResistorWatts(smallResistor("100"), bounds, WHERE)
  // The figure is the bound's arithmetic, not the claim: the line still asks for the doubled 0.5 W.
  expect(watts.get("led_resistor")).toBeCloseTo(0.25, 9)
  // The unbounded part is still rated over the whole rail against the board's claim.
  expect(watts.get("bias")).toBeCloseTo(144 / 10_000, 9)
})

test("a bound over even the part's own rating refuses, naming that rating's basis", () => {
  // 0.1733 A through 10 ohms is 0.300 W, doubled 0.6003 W: over a 0.6 W part.
  const bounds = withBounds({
    led_resistor: { amps: 0.17325, basis: "a mis-patched MIDI OUT", rated: { watts: 0.6, basis: RULING } },
  })
  const run = () => railBoundResistorWatts(smallResistor("10"), bounds, WHERE)
  expect(run).toThrow(/above the 0\.6 W this part's own rating claims/)
  expect(run).toThrow(/buy this one part at 0\.6 W/)
})

test("a part rating not above the board's claim is refused: it would say nothing, or lower the claim", () => {
  for (const watts of [0.25, 0.125]) {
    const bounds = withBounds({ led_resistor: { volts: 1, basis: "a small drop", rated: { watts, basis: RULING } } })
    expect(() => railBoundResistorWatts(smallResistor("100"), bounds, WHERE)).toThrow(
      new RegExp(`bounds\\["led_resistor"\\]\\.rated claims ${watts} W, not above the 0\\.25 W`),
    )
  }
})

test("a bound on an id the circuit lacks refuses", () => {
  const ghost = withBounds({ ghost: { volts: 1, basis: "a part since removed" } })
  expect(() => railBoundResistorWatts(fixture("2.7K"), { ...ghost, supplies: [{ port: "vcc", volts: 5 }] }, WHERE))
    .toThrow(/bounds\["ghost"\].*no component/)
})

test("a bound on a part that is neither a resistor nor a potentiometer refuses", () => {
  const network = circuit()
    .resistor("bias", "10K", { a: "VCC", b: "GND" }, { footprint: RES })
    .capacitor("decoupling", "100nF", { a: "VCC", b: "GND" })
    .port("vcc", "VCC")
    .port("ground", "GND")
    .done()
  const onCap = { ...railBound(5), bounds: { decoupling: { volts: 5, basis: "x" } } }
  expect(() => railBoundResistorWatts(network, onCap, WHERE)).toThrow(/"decoupling" is a capacitor/)
})

function potNetwork(wiper: string): Network {
  return {
    blocks: [],
    components: [{
      id: "trim", kind: "potentiometer",
      parameters: { ohms: 10_000, taper: { type: "linear" } },
      pins: {},
      units: [{ name: "MAIN", pins: { ccw: net("VCC"), wiper: net(wiper), cw: net("GND") } }],
    }],
    ports: { vcc: "VCC", ground: "GND" },
  }
}

test("a potentiometer with no bound still refuses", () => {
  const other = withBounds({})
  expect(() => railBoundResistorWatts(potNetwork("OUT"), other, WHERE)).toThrow(/potentiometer "trim"/)
  expect(() => railBoundResistorWatts(potNetwork("OUT"), other, WHERE)).toThrow(/bounds\["trim"\]/)
})

test("a divider-wired pot with a volts bound is rated over its end-to-end resistance", () => {
  const bounds = withBounds({ trim: { volts: 12, basis: "the rail across its ends" } })
  // 144 / 10K = 14.4 mW, doubled 28.8 mW: under 1/4 W.
  expect(railBoundResistorWatts(potNetwork("OUT"), bounds, WHERE).get("trim")).toBeCloseTo(0.0144, 9)
})

test("a rheostat-wired pot with a volts bound refuses", () => {
  const bounds = withBounds({ trim: { volts: 12, basis: "the rail across its ends" } })
  // The wiper on an end's net: the section between its terminals reaches 0 ohms.
  expect(() => railBoundResistorWatts(potNetwork("GND"), bounds, WHERE)).toThrow(
    /potentiometer "trim".*wiper.*"amps" bound/,
  )
  const amps = withBounds({ trim: { amps: 0.001, basis: "a 1 mA bias current" } })
  expect(railBoundResistorWatts(potNetwork("GND"), amps, WHERE).get("trim")).toBeCloseTo(0.001 ** 2 * 10_000, 12)
})

function potWithEnd(cw: Connection | undefined): Network {
  const pins: Record<string, Connection> = { ccw: net("VCC"), wiper: net("OUT") }
  if (cw !== undefined) pins["cw"] = cw
  return {
    blocks: [],
    components: [{
      id: "trim", kind: "potentiometer",
      parameters: { ohms: 10_000, taper: { type: "linear" } },
      pins: {},
      units: [{ name: "MAIN", pins }],
    }],
    ports: { vcc: "VCC", out: "OUT" },
  }
}

test("a two-terminal rheostat, one end no-connect, with a volts bound refuses", () => {
  const bounds = withBounds({ trim: { volts: 12, basis: "the rail across it" } })
  // ccw to wiper is the only path, and it reaches 0 ohms at one extreme.
  expect(() => railBoundResistorWatts(potWithEnd(NC), bounds, WHERE)).toThrow(
    /potentiometer "trim".*not connected.*"amps" bound/,
  )
  // An end left off the unit entirely is the same wiring.
  expect(() => railBoundResistorWatts(potWithEnd(undefined), bounds, WHERE)).toThrow(
    /potentiometer "trim".*"amps" bound/,
  )
  const amps = withBounds({ trim: { amps: 0.001, basis: "a 1 mA bias current" } })
  expect(railBoundResistorWatts(potWithEnd(NC), amps, WHERE).get("trim")).toBeCloseTo(0.001 ** 2 * 10_000, 12)
})

test("a pot with all three pins on distinct nets still takes a volts bound", () => {
  const bounds = withBounds({ trim: { volts: 12, basis: "the rail across its ends" } })
  expect(railBoundResistorWatts(potWithEnd(net("GND")), { ...bounds, supplies: [{ port: "vcc", volts: 12 }] }, WHERE)
    .get("trim")).toBeCloseTo(144 / 10_000, 9)
})
