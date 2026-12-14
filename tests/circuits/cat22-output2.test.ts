import { describe, expect, test } from "bun:test"
import { FILTER_BLOCKS } from "../../circuits/cat22/blocks/filters.ts"
import { buildNetwork, CAT22_DESIGNATORS, joinBlocks } from "../../circuits/cat22/build.ts"
import { OUTPUT2_AMPLIFIER } from "../../circuits/cat22/sheet/summation-and-outputs.ts"
import { workingValues } from "../../circuits/cat22/supplied-basis.ts"
import type { Connection, Network } from "../../lib/model/types.ts"
import type { OperatingPointEnvironment } from "../../lib/sim/netlist.ts"
import { abs, argDeg, div, operatingPoint, sampleAt, sweepNets } from "../../circuits/cat22/reference/ac.ts"

// Checks of the CAT22 Output 2 amplifier (OUTPUT2_AMPLIFIER, circuits/cat22/sheet/
// summation-and-outputs.ts; src-loc-cat22-schematic, AOC441/3 Issue 4, H-J 5-8): the
// operating point against the Task 6 bounds (asserted, bounds verbatim from the plan), and
// the AC transfers from test point 33 and from pin 7 to pin 4 at 1 kHz and 20 kHz (logged,
// NOT asserted; recorded in docs/cat22/transcription-simulated.md, "Output 2 amplifier").
//
// Modelling choices, each stated:
// - Network: the input stages, filter driver and band filters (FILTER_BLOCKS, as
//   cat22Filters) joined with OUTPUT2_AMPLIFIER. The filter driver is in the network so that
//   test point 33 carries its own DC level and source impedance: R541 runs from test point 33
//   to Q541's base, so the amplifier's bias depends on it. As in Task 6, each transfer is a
//   ratio of node voltages, so the path from the card input to test point 33 drops out of
//   the tp33 -> pin 4 figure.
// - Not in the network: the compressors and the summation (the NR signal reaches pin 7 only
//   through the external switch S1, not carried), the oscillator's switch Q808 on the
//   summing node (output2_amplifier_sum is left with only its Output 2 parts; Dolby Tone
//   off), the meter and line amplifiers, and the power supply.
// - R502 takes its working value, 22K, Estimated (CAT22_WORKING_VALUES,
//   circuits/cat22/supplied-basis.ts); it sits only on the card-input path.
// - Supplies: ideal DC sources at the sheet's rail values, as Task 6: rail_18v = 18 V,
//   rail_10v = 10 V.
// - tp33 -> pin 4: the AC source (ideal, amplitude 1, DC 0) at the card input, pin 10.
//   Pin 7 is left with what the card puts on it (R544 47K to ground and C540): nothing
//   external is connected, which is the playback position of S1.
// - pin 7 -> pin 4: the AC source (ideal, amplitude 1, DC 0) at pin 7, standing for S1 in
//   record mode driving pin 7 from a zero-impedance source. Pin 10 is left with R500 to
//   ground, so test point 33 is held only by the filter driver's own output.
// - Load: pin 4 at 1e12 ohm, the repository's "unloaded"; the card's own R549 47K is in
//   the network. The host's load on Output 2 is not stated here.
// - Devices: the registered stand-in models through TYPE_MODELS (docs/cat22/devices.md):
//   Q540 BC169C and Q541 BC169 on the BC169 model, Q542 2N4058. Nominal values throughout.

const PORTS: Readonly<Record<string, string>> = {
  input: "pin_10",
  reference_point: "tp33",
  record_in: "pin_7",
  output2: "pin_4",
  rail_18v: "rail_18v",
  rail_10v: "rail_10v",
  ground: "gnd", // the port key resolveNetwork requires (lib/model/net-preference.ts)
}

const NETWORK: Network = buildNetwork(joinBlocks("output2_check", [...FILTER_BLOCKS, OUTPUT2_AMPLIFIER]),
  workingValues(["R502"]), PORTS)

const SUPPLIES = [{ port: "rail_18v", volts: 18 }, { port: "rail_10v", volts: 10 }]
const MAIN_ENV: OperatingPointEnvironment = {
  source: { port: "input", amplitude: 1, seriesOhms: 0 },
  load: { port: "output2", ohms: 1e12 },
  supplies: SUPPLIES,
  groundPort: "ground",
}
const RECORD_ENV: OperatingPointEnvironment = { ...MAIN_ENV, source: { port: "record_in", amplitude: 1, seriesOhms: 0 } }

const OUTPUT2_ROLES = new Set(OUTPUT2_AMPLIFIER.parts.filter((p) => p.kind === "bjt").map((p) => p.role))

function pinNet(pins: Readonly<Record<string, Connection>>, pin: string): string {
  const c = pins[pin]
  if (c === undefined || c.kind !== "net") throw new Error(`pin ${pin} not on a net`)
  return c.net
}

describe("CAT22 Output 2 amplifier: the network", () => {
  test("carries the three Output 2 transistors, Q540-Q542", () => {
    const found = NETWORK.components.filter((c) => OUTPUT2_ROLES.has(c.id)).map((c) => CAT22_DESIGNATORS[c.id]).sort()
    expect(found).toEqual(["Q540", "Q541", "Q542"])
  })
})

describe("CAT22 Output 2 amplifier: operating point (R502 Estimated)", () => {
  test("every BJT has |Vbe| 0.45-0.80 V and |Vce| > 0.3 V", async () => {
    const devices = NETWORK.components.filter((c) => OUTPUT2_ROLES.has(c.id))
    const nets = devices.flatMap((d) => Object.keys(d.units[0].pins).map((p) => pinNet(d.units[0].pins, p)))
    const v = await operatingPoint(NETWORK, MAIN_ENV, [...nets, "tp33", "pin_7", "pin_4"])
    const at = (n: string): number => {
      const x = v.get(n)
      if (x === undefined) throw new Error(`no voltage for ${n}`)
      return x
    }
    console.log(`Output 2 operating point: tp33 ${at("tp33").toFixed(3)} V, tp61 ${at("tp61").toFixed(3)} V, ` +
      `tp62 ${at("tp62").toFixed(3)} V, summing node ${at("output2_amplifier_sum").toFixed(3)} V`)
    const failures: string[] = []
    for (const d of devices) {
      const pins = d.units[0].pins
      const designator = CAT22_DESIGNATORS[d.id]
      const vbe = at(pinNet(pins, "base")) - at(pinNet(pins, "emitter"))
      const vce = at(pinNet(pins, "collector")) - at(pinNet(pins, "emitter"))
      console.log(`${designator} ${d.units[0].spiceModel}: Vbe ${vbe.toFixed(3)} V, Vce ${vce.toFixed(3)} V`)
      if (Math.abs(vbe) < 0.45 || Math.abs(vbe) > 0.8) failures.push(`${designator} Vbe ${vbe.toFixed(3)}`)
      if (Math.abs(vce) <= 0.3) failures.push(`${designator} Vce ${vce.toFixed(3)}`)
    }
    expect(failures).toEqual([])
  })
})

// RECORDED, NOT ASSERTED: no tolerance or expected figure is set for these transfers.
describe("CAT22 Output 2 amplifier: AC transfers to pin 4 (logged, not asserted)", () => {
  for (const hz of [1000, 20_000]) {
    test(`tp33 -> pin 4 and pin 7 -> pin 4 at ${hz} Hz`, async () => {
      const sweep = { pointsPerDecade: 1, startHz: hz, stopHz: hz }
      const main = sampleAt(await sweepNets(NETWORK, MAIN_ENV, sweep, ["tp33", "pin_4"]), hz)
      const record = sampleAt(await sweepNets(NETWORK, RECORD_ENV, sweep, ["pin_7", "pin_4"]), hz)
      for (const [label, h] of [["tp33 -> pin 4", div(main.at("pin_4"), main.at("tp33"))],
        ["pin 7 -> pin 4", div(record.at("pin_4"), record.at("pin_7"))]] as const) {
        const db = 20 * Math.log10(abs(h))
        console.log(`Output 2 ${label} at ${hz} Hz: |H| ${abs(h).toFixed(4)} (${db.toFixed(3)} dB), ` +
          `arg ${argDeg(h).toFixed(2)} deg`)
        expect(Number.isFinite(db)).toBe(true)
      }
    })
  }
})
