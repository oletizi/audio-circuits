import { describe, expect, test } from "bun:test"
import { cat22Filters } from "../../circuits/cat22/blocks/filters.ts"
import { CAT22_DESIGNATORS } from "../../circuits/cat22/build.ts"
import type { SuppliedValues } from "../../circuits/cat22/build.ts"
import type { Connection, Network } from "../../lib/model/types.ts"
import type { OperatingPointEnvironment } from "../../lib/sim/netlist.ts"
import {
  abs, add, argDeg, div, operatingPoint, sampleAt, sub, sweepNets, twoPole, worstDeviation,
} from "./cat22-ac.ts"
import type { Sample } from "./cat22-ac.ts"

// Transcription checks of the CAT22 input stages, filter driver and band filters
// (src-loc-cat22-schematic, AOC441/3 Issue 4; data in circuits/cat22/sheet/io-and-filters.ts)
// against the corners Derived in docs/cat22/manuals.md, "Band filters". They compare the
// model with the derivations; they are not the design's acceptance criteria. Tolerances and
// expected figures are the plan's (Task 6) and are not to be changed to make a check pass.
//
// R502 (Q500's base series resistor) has no value printed on AOC441/3
// (docs/cat22/transcription.md, "R502 (U6)"). Every network here needs one to be built
// from the card input, so the checks run with this TEST-ONLY value:
//   R502 = 22K, ESTIMATED. Basis: drawing ADC 441 (serial 15000 upwards) prints 22K
//   (src-361-manual-jl11201 p. 75; src-360-manual p. 49). It is not evidence for AOC441/3.
// Results of the checks R502 can change are recorded in transcription.md as conditional
// on it. The band-split check is one it cannot change (R502 is upstream of its reference);
// the last test below measures that rather than assuming it.
const R502_ESTIMATED = "22K"
const SUPPLIED: Partial<SuppliedValues> = { R502: R502_ESTIMATED }

// Modelling choices, each stated:
// - Source: ideal, amplitude 1, no series resistance, at the card input (pin 10, "Input",
//   the input stage's R500/C500 node). Amplitude 1 makes each node voltage its transfer
//   from the card input.
// - Load: 1e12 ohms on band 1's output, the repository's way of writing "unloaded"; every
//   other node read is unloaded, which is the same high-impedance probe.
// - Supplies: ideal DC sources at the sheet's rail values. rail_18v = 18 V (the stabilised
//   line, pin 13 "+18v to other circuits"); rail_10v = 10 V (test point 15, the +10 V line
//   of src-360-manual p. 60). The power supply that makes them is not in this network.
// - Devices: the registered stand-in models of docs/cat22/devices.md, through the type
//   table in circuits/cat22/build.ts. Nominal values throughout (no tolerance spread).
const ENV: OperatingPointEnvironment = {
  source: { port: "input", amplitude: 1, seriesOhms: 0 },
  load: { port: "band1_out", ohms: 1e12 },
  supplies: [{ port: "rail_18v", volts: 18 }, { port: "rail_10v", volts: 10 }],
  groundPort: "ground",
}

const TOLERANCE_DB = 0.5 // proposed by the plan (Task 6)
const PER_DECADE = 40

function portNet(network: Network, port: string): string {
  const n = network.ports[port]
  if (n === undefined) throw new Error(`cat22Filters() declares no port ${port}`)
  return n
}

const NETWORK = cat22Filters(SUPPLIED)
const N = {
  input: portNet(NETWORK, "input"),
  band1: portNet(NETWORK, "band1_out"),
  band2: portNet(NETWORK, "band2_out"),
  band3: portNet(NETWORK, "band3_out"),
  band4: portNet(NETWORK, "band4_out"),
  driver: portNet(NETWORK, "filter_driver_out"),
  twoPoleIn: portNet(NETWORK, "two_pole_in"),
  inputOut: portNet(NETWORK, "input_out"),
}
const ALL_NETS = Object.values(N)

async function sweep(network: Network, lo: number, hi: number): Promise<readonly Sample[]> {
  return sweepNets(network, ENV, { pointsPerDecade: PER_DECADE, startHz: lo, stopHz: hi }, ALL_NETS)
}


describe("CAT22 filters: the network", () => {
  test("the band outputs are the test points the sheet reads", () => {
    expect(N.band1).toBe("tp78")
    expect(N.band2).toBe("tp51")
    expect(N.band3).toBe("tp32")
    expect(N.band4).toBe("tp14")
    expect(N.driver).toBe("tp33")
    expect(N.input).toBe("pin_10")
  })

  test("every component is a sheet part, by its semantic id", () => {
    for (const c of NETWORK.components) expect(CAT22_DESIGNATORS[c.id], c.id).toBeDefined()
    expect(NETWORK.components).toHaveLength(87)
  })
})

interface Check {
  readonly label: string
  readonly shape: "lowpass" | "highpass"
  readonly f0: number
  readonly q: number
  readonly normHz: number
  readonly lo: number
  readonly hi: number
}

const BAND1: Check = { label: "band 1", shape: "lowpass", f0: 80.8, q: 0.73, normHz: 10, lo: 10, hi: 800 }
const BAND3: Check = { label: "band 3", shape: "highpass", f0: 2980, q: 0.7, normHz: 20_000, lo: 300, hi: 20_000 }
// The band 4 corner rests on R482, read as 4.75K from "4 75K": Estimated (manuals.md).
const BAND4: Check = { label: "band 4", shape: "highpass", f0: 9580, q: 0.79, normHz: 20_000, lo: 1000, hi: 20_000 }
// The plan names no normalisation frequency for the input stage; 1 kHz, the end of the
// range away from the corner, as the band checks are normalised (chosen before any run).
const INPUT_TWO_POLE: Check = { label: "input two-pole stage", shape: "lowpass", f0: 34_600, q: 1.31, normHz: 1000, lo: 1000, hi: 40_000 }

async function deviation(check: Check, output: string, reference: string, referenceName: string): Promise<number> {
  const samples = await sweep(NETWORK, check.lo, check.hi)
  const dev = worstDeviation(samples, (s) => div(s.at(output), s.at(reference)),
    (f) => twoPole(check.shape, check.f0, check.q, f), check.normHz, check.lo, check.hi)
  console.log(`${check.label} relative to ${referenceName}: worst ${dev.db.toFixed(3)} dB at ${dev.hz.toFixed(1)} Hz`)
  return Math.abs(dev.db)
}

// The plan's checks, as worded: the network driven at the card input, each band output
// relative to the card input, normalised at the stated frequency.
describe("CAT22 filters: plan checks, card-input-referred (0.5 dB; R502 Estimated)", () => {
  test("band 1 low-pass, f0 80.8 Hz, Q 0.73, within 0.5 dB 10-800 Hz, normalised at 10 Hz", async () => {
    expect(await deviation(BAND1, N.band1, N.input, "the card input")).toBeLessThanOrEqual(TOLERANCE_DB)
  })

  // FINDING, recorded in docs/cat22/transcription.md ("Simulated: input stages and band
  // filters"): fails as worded, -1.510 dB at 2597 Hz. The whole deviation is the input path:
  // from the card input to the filter-driver output the response is +1.47 dB at 20 kHz (the
  // input low-pass, re-read on the scan and unchanged), so normalising there shifts the
  // band down. Relative to the filter-driver output the band is within 0.120 dB (below).
  // Marked failing so the suite stays green while the finding stands; it goes red if the
  // check starts to pass. The assertion is the plan's, unchanged.
  test.failing("band 3 high-pass, f0 2.98 kHz, Q 0.70, within 0.5 dB 300 Hz-20 kHz, normalised at 20 kHz", async () => {
    expect(await deviation(BAND3, N.band3, N.input, "the card input")).toBeLessThanOrEqual(TOLERANCE_DB)
  })

  // FINDING, as band 3: fails as worded, -1.404 dB at 1779 Hz, for the same reason;
  // relative to the filter-driver output the band is within 0.052 dB (below).
  test.failing("band 4 high-pass, f0 9.58 kHz, Q 0.79, within 0.5 dB 1-20 kHz, normalised at 20 kHz (R482 Estimated)", async () => {
    expect(await deviation(BAND4, N.band4, N.input, "the card input")).toBeLessThanOrEqual(TOLERANCE_DB)
  })

  // The Derived 34.6 kHz, Q 1.31 is "for the two-pole stage alone" (manuals.md), so the
  // transfer is the stage's own: test point 34 relative to the stage's input node (Q502's
  // emitter, R510's input end), the network driven at the card input. This reading was
  // chosen before any run.
  test("input two-pole stage, 34.6 kHz, Q 1.31, within 0.5 dB 1-40 kHz (the stage's own transfer)", async () => {
    expect(await deviation(INPUT_TWO_POLE, N.inputOut, N.twoPoleIn, "the stage input")).toBeLessThanOrEqual(TOLERANCE_DB)
  })

  // FINDING: read card-input-referred instead, the same check fails, -1.968 dB at 40 kHz:
  // the passive R506/C503 and R507/C504 sections ahead of the stage (corners near 106 and
  // 109 kHz) are in that path. Recorded, not asserted as passing.
  test.failing("input two-pole stage read card-input-referred, within 0.5 dB 1-40 kHz", async () => {
    expect(await deviation(INPUT_TWO_POLE, N.inputOut, N.input, "the card input")).toBeLessThanOrEqual(TOLERANCE_DB)
  })
})

// Diagnostics, not plan checks: each band filter relative to its own input, the
// filter-driver output (test point 33), which is what the Derived corners describe
// ("assuming unity gain", manuals.md). Same analytic responses, same 0.5 dB.
describe("CAT22 filters: band filters relative to the filter-driver output (diagnostic, 0.5 dB)", () => {
  test("band 1", async () => {
    expect(await deviation(BAND1, N.band1, N.driver, "test point 33")).toBeLessThanOrEqual(TOLERANCE_DB)
  })
  test("band 3", async () => {
    expect(await deviation(BAND3, N.band3, N.driver, "test point 33")).toBeLessThanOrEqual(TOLERANCE_DB)
  })
  test("band 4 (R482 Estimated)", async () => {
    expect(await deviation(BAND4, N.band4, N.driver, "test point 33")).toBeLessThanOrEqual(TOLERANCE_DB)
  })
})

// Band 2 is the wideband signal minus bands 1 and 3 (src-360-manual pp. 44-45), so
// H = (band1 + band2 + band3) / filter-driver output should be flat in magnitude AND
// phase. k = H(1 kHz); |H(f) - k| / |k| <= 0.06 from 20 Hz to 20 kHz.
async function bandSplit(network: Network): Promise<{ readonly worst: number; readonly hz: number;
  readonly k: { re: number; im: number }; readonly h: ReadonlyMap<number, { re: number; im: number }> }> {
  const nets = [portNet(network, "band1_out"), portNet(network, "band2_out"), portNet(network, "band3_out"),
    portNet(network, "filter_driver_out")]
  const [b1, b2, b3, drv] = nets
  const env = { pointsPerDecade: PER_DECADE }
  const h = (s: Sample) => div(add(s.at(b1), s.at(b2), s.at(b3)), s.at(drv))
  const ref = await sweepNets(network, ENV, { ...env, startHz: 1000, stopHz: 1000 }, nets)
  const k = h(sampleAt(ref, 1000))
  const samples = await sweepNets(network, ENV, { ...env, startHz: 20, stopHz: 20_000 }, nets)
  let worst = 0
  let hz = Number.NaN
  const all = new Map<number, { re: number; im: number }>()
  for (const s of samples) {
    const value = h(s)
    all.set(s.hz, value)
    const r = abs(sub(value, k)) / abs(k)
    if (Number.isNaN(hz) || r > worst) { worst = r; hz = s.hz }
  }
  return { worst, hz, k, h: all }
}

describe("CAT22 filters: band split", () => {
  test("bands 1+2+3 against the filter-driver output: complex residual <= 0.06, 20 Hz-20 kHz", async () => {
    const split = await bandSplit(NETWORK)
    console.log(`band split: worst residual ${split.worst.toFixed(4)} at ${split.hz.toFixed(1)} Hz; ` +
      `|k| ${abs(split.k).toFixed(4)}, arg(k) ${argDeg(split.k).toFixed(2)} deg`)
    expect(split.worst).toBeLessThanOrEqual(0.06)
  })

  // Sensitivity probe for the claim that R502 cannot change the band-split result: the same
  // check with R502 at half and at double the Estimated value. These are probe values, not
  // estimates of R502. The bound (1e-3 of |k| at every frequency) is this test's own; it
  // backs the transcription.md claim, it is not a plan tolerance.
  test("the band-split result does not depend on R502", async () => {
    const base = await bandSplit(NETWORK)
    for (const probe of ["11K", "44K"]) {
      const other = await bandSplit(cat22Filters({ R502: probe }))
      let most = 0
      for (const [hz, value] of base.h) {
        const v = other.h.get(hz)
        if (v === undefined) throw new Error(`no point at ${hz} Hz for R502 ${probe}`)
        most = Math.max(most, abs(sub(value, v)) / abs(base.k))
      }
      console.log(`band split, R502 ${probe} against ${R502_ESTIMATED}: largest change ${most.toExponential(2)} of |k|`)
      expect(most).toBeLessThanOrEqual(1e-3)
    }
  })
})

describe("CAT22 filters: operating point (R502 Estimated)", () => {
  test("every BJT has |Vbe| 0.45-0.80 V and |Vce| > 0.3 V; every JFET |Vds| > 0.5 V", async () => {
    const devices = NETWORK.components.filter((c) => c.kind === "bjt" || c.kind === "jfet")
    const pinNet = (pins: Readonly<Record<string, Connection>>, pin: string): string => {
      const c = pins[pin]
      if (c === undefined || c.kind !== "net") throw new Error(`pin ${pin} not on a net`)
      return c.net
    }
    const nets = devices.flatMap((d) => Object.keys(d.units[0].pins).map((p) => pinNet(d.units[0].pins, p)))
    const v = await operatingPoint(NETWORK, ENV, nets)
    const at = (n: string): number => {
      const x = v.get(n)
      if (x === undefined) throw new Error(`no voltage for ${n}`)
      return x
    }
    const failures: string[] = []
    for (const d of devices) {
      const pins = d.units[0].pins
      const designator = CAT22_DESIGNATORS[d.id]
      if (d.kind === "bjt") {
        const vbe = at(pinNet(pins, "base")) - at(pinNet(pins, "emitter"))
        const vce = at(pinNet(pins, "collector")) - at(pinNet(pins, "emitter"))
        console.log(`${designator} ${d.units[0].spiceModel}: Vbe ${vbe.toFixed(3)} V, Vce ${vce.toFixed(3)} V`)
        if (Math.abs(vbe) < 0.45 || Math.abs(vbe) > 0.8) failures.push(`${designator} Vbe ${vbe.toFixed(3)}`)
        if (Math.abs(vce) <= 0.3) failures.push(`${designator} Vce ${vce.toFixed(3)}`)
      } else {
        const vds = at(pinNet(pins, "drain")) - at(pinNet(pins, "source"))
        const vgs = at(pinNet(pins, "gate")) - at(pinNet(pins, "source"))
        console.log(`${designator} ${d.units[0].spiceModel}: Vgs ${vgs.toFixed(3)} V, Vds ${vds.toFixed(3)} V`)
        if (Math.abs(vds) <= 0.5) failures.push(`${designator} Vds ${vds.toFixed(3)}`)
      }
    }
    expect(failures).toEqual([])
  })
})
