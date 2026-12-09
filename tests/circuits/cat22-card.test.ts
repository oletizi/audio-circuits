import { describe, expect, test } from "bun:test"
import * as fs from "node:fs"
import * as path from "node:path"
import { mixResistor } from "../../circuits/cat22/blocks/compressors.ts"
import { cat22MeterAmplifier } from "../../circuits/cat22/blocks/outputs.ts"
import { buildBlock, CAT22_DESIGNATORS } from "../../circuits/cat22/build.ts"
import type { SuppliedValues } from "../../circuits/cat22/build.ts"
import { cat22Card } from "../../circuits/cat22/index.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { CAT22_WORKING_VALUES, workingValue } from "../../circuits/cat22/supplied-basis.ts"
import { COMPRESSOR_BAND3, COMPRESSORS } from "../../circuits/cat22/sheet/compressors.ts"
import { SUPPLIED_DESIGNATORS } from "../../circuits/cat22/sheet/exclusions.ts"
import {
  BAND1_FILTER, BAND2_DERIVATION, BAND3_FILTER, BAND4_FILTER, FILTER_DRIVER, INPUT_STAGES,
} from "../../circuits/cat22/sheet/io-and-filters.ts"
import { LINE_AMPLIFIER, POWER_SUPPLY } from "../../circuits/cat22/sheet/line-and-power.ts"
import {
  METER_AMPLIFIER, OUTPUT2_AMPLIFIER, R583_CHECK, SUMMATION, TONE_SWITCH,
} from "../../circuits/cat22/sheet/summation-and-outputs.ts"
import type { SheetBlock } from "../../circuits/cat22/sheet/types.ts"
import { circuit } from "../../lib/model/builder.ts"
import type { Network } from "../../lib/model/types.ts"
import type { OperatingPointEnvironment } from "../../lib/sim/netlist.ts"
import { abs, sampleAt, sweepNets } from "./cat22-ac.ts"

// The whole CAT22 card (src-loc-cat22-schematic, AOC441/3 Issue 4) as one network, the
// band-off rule (decision.md, "Operator decisions, as made", item 5), the lift check on the
// transcribed Rn09 values, and the R583 check by the convention of R583_CHECK. Tolerances
// and expected figures are the plan's (Task 7) and are not to be changed to make a check pass.

// STRUCTURAL PLACEHOLDER, test-only: every supplied designator gets "10k" so the card can be
// built; no simulation in this file uses it. ?M9-1 is a transistor and takes a registered
// model name, not a resistance ("10k" names no model and the build would refuse it), so it
// gets its working value from CAT22_WORKING_VALUES (circuits/cat22/supplied-basis.ts: 2N4058,
// Estimated, the sheet's BC416LC note).
// Spelled out so the type checker proves every supplied designator is present.
const R = "10k"
const M9_1 = workingValue("?M9-1")
const PLACEHOLDER: SuppliedValues = {
  R101: R, R102: R, R111: R, R112: R, R117: R, R201: R, R202: R, R211: R, R212: R, R217: R,
  R301: R, R302: R, R311: R, R312: R, R317: R, R401: R, R402: R, R411: R, R412: R, R417: R,
  R583: R, R502: R, "?M9-1": M9_1,
}

const CARRIED: readonly SheetBlock[] = [
  INPUT_STAGES, FILTER_DRIVER, BAND1_FILTER, BAND2_DERIVATION, BAND3_FILTER, BAND4_FILTER,
  ...COMPRESSORS, SUMMATION, TONE_SWITCH, OUTPUT2_AMPLIFIER, METER_AMPLIFIER, LINE_AMPLIFIER, POWER_SUPPLY,
]
const CARRIED_PARTS = CARRIED.flatMap((b) => [...b.parts])

function ids(network: Network): string[] {
  return network.components.map((c) => c.id).sort()
}

const STOCK = cat22Card({ supplied: PLACEHOLDER, bandsOff: [] })

describe("cat22Card: the network", () => {
  test("its component count is the number of carried sheet parts", () => {
    console.log(`cat22Card: ${STOCK.components.length} components, ${CARRIED_PARTS.length} carried sheet parts`)
    expect(STOCK.components).toHaveLength(CARRIED_PARTS.length)
  })

  test("every component id is in CAT22_DESIGNATORS, and every designator maps back to exactly one id", () => {
    for (const c of STOCK.components) expect(CAT22_DESIGNATORS[c.id], c.id).toBeDefined()
    const byDesignator = new Map<string, string[]>()
    for (const id of ids(STOCK)) {
      const d = CAT22_DESIGNATORS[id]
      byDesignator.set(d, [...(byDesignator.get(d) ?? []), id])
    }
    for (const [d, list] of byDesignator) expect(list, d).toHaveLength(1)
    expect(byDesignator.size).toBe(Object.keys(CAT22_DESIGNATORS).length)
  })

  test("a missing supplied value throws, naming the designator", () => {
    const { R317: _dropped, ...rest } = PLACEHOLDER
    expect(() => buildBlock(COMPRESSOR_BAND3, rest)).toThrow(
      new Error("CAT22 part R317 has no value (aot): pass it in SuppliedValues"))
  })
})

describe("cat22Card: a band that is off loses its Rn09 and nothing else", () => {
  const without = (off: readonly BandNumber[]): string[] => {
    const removed = new Set(off.map((n) => `R${n}09`))
    return ids(STOCK).filter((id) => !removed.has(CAT22_DESIGNATORS[id]))
  }

  test("bandsOff [1, 2], the studio trick, removes exactly R109 and R209", () => {
    const off = cat22Card({ supplied: PLACEHOLDER, bandsOff: [1, 2] })
    expect(ids(off)).toEqual(without([1, 2]))
    expect(STOCK.components.length - off.components.length).toBe(2)
  })

  for (const n of [1, 2, 3, 4] as const) {
    test(`bandsOff [${n}] removes exactly R${n}09`, () => {
      const off = cat22Card({ supplied: PLACEHOLDER, bandsOff: [n] })
      expect(ids(off)).toEqual(without([n]))
      expect(ids(STOCK).filter((id) => !ids(off).includes(id)).map((id) => CAT22_DESIGNATORS[id])).toEqual([`R${n}09`])
    })
  }
})

describe("the Estimated list in docs/cat22/transcription.md", () => {
  const doc = fs.readFileSync(path.join(import.meta.dir, "../../docs/cat22/transcription.md"), "utf-8")
  const start = doc.indexOf("<!-- estimated-list:start -->")
  const end = doc.indexOf("<!-- estimated-list:end -->")
  const list = doc.slice(start, end)
  const listed = (d: string): boolean => new RegExp(`(^|[\\s,(])${d.replace(/[?]/g, "\\?")}(?=[\\s,:;)])`, "m").test(list)

  test("has its markers", () => {
    expect(start).toBeGreaterThan(-1)
    expect(end).toBeGreaterThan(start)
  })

  test("names every part classed Estimated and every supplied designator", () => {
    const estimated = CARRIED_PARTS.filter((p) => p.evidence === "Estimated").map((p) => p.designator)
    for (const d of [...estimated, ...SUPPLIED_DESIGNATORS]) expect(listed(d), d).toBe(true)
  })
})

// LIFT CHECK on the transcribed values. The derivation's assumption (modification.md, lift
// row): the compressor outputs are ideal voltage sources. The network is the four Rn09 read
// from the sheet data into the common line, loaded by nothing else. One band's emitter net
// is driven at 1 V AC; the other three are held at 0 V by ideal sources (supplies at 0 V,
// which are AC ground), so they keep their stock loading on the node. The modified case
// removes R109 and R209, and their sources with them.
const LIFT_EXPECTED_DB = 5.22
const LIFT_TOLERANCE_DB = 0.05 // proposed by the plan (Task 7)
const OUTPUT_NET: Readonly<Record<BandNumber, string>> = { 1: "pin_b", 2: "pin_h", 3: "pin_l", 4: "pin_r" }

function mixNetwork(present: readonly BandNumber[]): Network {
  const block: SheetBlock = {
    block: "lift_check", parts: present.map(mixResistor), testPoints: [],
    ports: [...present.map((n) => OUTPUT_NET[n]), "summation_common_line"],
  }
  const b = circuit()
  for (const c of buildBlock(block).components) b.add(c)
  // Test-only: the network needs a component on the ground net. 1e12 ohm is the
  // repository's "unloaded" (as the deck's own load on the line); together they put
  // 5e11 ohm on a node of about 2.5K, an error near 5e-9 of the reading.
  b.resistor("test_unloaded_probe_r", "1e12", { a: "summation_common_line", b: "gnd" })
  for (const n of present) b.port(`band${n}_out`, OUTPUT_NET[n])
  b.port("line", "summation_common_line")
  b.port("ground", "gnd")
  return b.done()
}

async function lineGain(driven: BandNumber, present: readonly BandNumber[]): Promise<number> {
  const env: OperatingPointEnvironment = {
    source: { port: `band${driven}_out`, amplitude: 1, seriesOhms: 0 },
    load: { port: "line", ohms: 1e12 },
    supplies: present.filter((n) => n !== driven).map((n) => ({ port: `band${n}_out`, volts: 0 })),
    groundPort: "ground",
  }
  const samples = await sweepNets(mixNetwork(present), env, { pointsPerDecade: 1, startHz: 1000, stopHz: 1000 },
    ["summation_common_line"])
  return abs(sampleAt(samples, 1000).at("summation_common_line"))
}

describe("lift check: the band 3 and band 4 contributions rise 5.22 dB ± 0.05 dB with R109 and R209 removed", () => {
  for (const band of [3, 4] as const) {
    test(`band ${band}`, async () => {
      const stock = await lineGain(band, [1, 2, 3, 4])
      const lifted = await lineGain(band, [3, 4])
      const rise = 20 * Math.log10(lifted / stock)
      console.log(`lift check band ${band}: stock ${stock.toFixed(5)}, lifted ${lifted.toFixed(5)}, rise ${rise.toFixed(4)} dB`)
      expect(Math.abs(rise - LIFT_EXPECTED_DB)).toBeLessThanOrEqual(LIFT_TOLERANCE_DB)
    })
  }
})

// R583 CHECK, by the convention Task 5 transcribed (R583_CHECK, analysis "ac"): an AC
// analysis of METER_AMPLIFIER at 850 Hz, 300 mV at the reference point (tp33), reading the
// AC voltage on pin 2. R583 is the Task 5 Derived value, 344 ohm (transcription.md,
// "R583 (U7)"). ?M9-1 is supplied as "2N4058", Estimated (basis: the sheet's BC416LC note).
// Both are read from CAT22_WORKING_VALUES (circuits/cat22/supplied-basis.ts), which records
// each class and basis.
// Rails: 18 V and 10.2 V, the 360 manual's dc voltages for the +18 V line and the +10 V line
// (test point 15) (src-360-manual p. 60). Pin 2 is read at high impedance (1e12 ohm): the
// test set's input impedance is not stated; the card's own R587 100K is in the network.
const R583_DERIVED = workingValue("R583")
const R583_EXPECTED_V = 1.85
const R583_TOLERANCE = 0.02 // ±2%, proposed by the plan (Task 7)

describe("R583 check (convention: R583_CHECK)", () => {
  test("the convention is an AC analysis, so the check runs rather than being carried", () => {
    expect(R583_CHECK.analysis).toBe("ac")
  })

  test("the working values this check uses carry the classes its title states", () => {
    expect(CAT22_WORKING_VALUES.R583?.evidence).toBe("Derived")
    expect(CAT22_WORKING_VALUES["?M9-1"]?.evidence).toBe("Estimated")
  })

  test("pin 2 reads 1.85 V ± 2% for 300 mV at tp33, 850 Hz, with R583 = 344 ohm (Derived)", async () => {
    const network = cat22MeterAmplifier({ R583: R583_DERIVED, "?M9-1": M9_1 })
    const env: OperatingPointEnvironment = {
      source: { port: "reference_point", amplitude: 0.3, seriesOhms: 0 },
      load: { port: "meter_out", ohms: 1e12 },
      supplies: [{ port: "rail_18v", volts: 18 }, { port: "rail_10v", volts: 10.2 }],
      groundPort: "ground",
    }
    const samples = await sweepNets(network, env, { pointsPerDecade: 1, startHz: 850, stopHz: 850 }, ["pin_2", "tp33"])
    const v = abs(sampleAt(samples, 850).at("pin_2"))
    console.log(`R583 check: pin 2 ${v.toFixed(4)} V for ${abs(sampleAt(samples, 850).at("tp33")).toFixed(3)} V at tp33 ` +
      `(${((v / R583_EXPECTED_V - 1) * 100).toFixed(2)}% from 1.85 V)`)
    expect(Math.abs(v / R583_EXPECTED_V - 1)).toBeLessThanOrEqual(R583_TOLERANCE)
  })
})
