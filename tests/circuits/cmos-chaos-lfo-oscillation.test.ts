import { expect, test } from "bun:test"
import type { Network } from "../../lib/model/index.ts"
import { OSCILLATORS, cmosChaosLfo } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts"
import { CD40106B, TOLERANCE } from "../../circuits/cmos-chaos-lfo/datasheet.ts"
import {
  HOT_CORNER, WORST_CORNER, asymptotesFor, cycles, cyclingMarginVolts, periodCoefficient,
  periodSeconds, periodSpread, rateRangeRatio,
} from "../../circuits/cmos-chaos-lfo/oscillation.ts"
import { ohmsOf, withResistance } from "./network-probes.ts"

/** A copy of the network with one POT's total resistance replaced. withResistance refuses a pot. */
function withPotOhms(network: Network, id: string, ohms: number): Network {
  const target = network.components.find(c => c.id === id)
  if (target === undefined || target.kind !== "potentiometer") {
    throw new Error(`"${id}" is not a potentiometer in this network`)
  }
  return {
    ...network,
    components: network.components.map(c => (c.id === id ? { ...c, parameters: { ...c.parameters, ohms } } : c)),
  }
}

test("every oscillator cycles at the worst corner, against the MIN and MAX thresholds", () => {
  for (const which of ["a", "b", "c"] as const) {
    const a = asymptotesFor(cmosChaosLfo(), which, WORST_CORNER)
    expect(a.ratio).toBeGreaterThan(1) // k <= 1 cannot oscillate at any threshold
    expect(cycles(a)).toBe(true)
  }
})

test("the 500K rate pot clears the guaranteed low threshold by about 200 mV", () => {
  const a = asymptotesFor(cmosChaosLfo(), "b", WORST_CORNER)
  expect(a.ratio).toBeCloseTo(7.31, 2)
  expect(a.low).toBeCloseTo(0.693, 3)
  expect(cyclingMarginVolts(a).low).toBeCloseTo(0.207, 3)
  // The high side is asserted too: a sign error on its leakage term moves it by about 54 mV and
  // would never cross the threshold cycles() tests, so only a figure catches it.
  expect(a.high).toBeCloseTo(4.307, 3)
  expect(cyclingMarginVolts(a).high).toBeCloseTo(0.707, 3)
})

test("a 1M rate pot stalls, which is what the 500K value is for", () => {
  const a = asymptotesFor(withPotOhms(cmosChaosLfo(), "rate_b_pot", 1e6), "b", WORST_CORNER)
  expect(cycles(a)).toBe(false)
  // The failure is on the low side: the asymptote sits above VNmin, so the margin against it is negative.
  const margin = cyclingMarginVolts(a)
  expect(a.low).toBeGreaterThan(CD40106B.vnMinAt5V.value)
  expect(margin.low).toBeLessThan(0)
})

test("lowering a coupling resistor stalls", () => {
  const a = asymptotesFor(withResistance(cmosChaosLfo(), "coupling_c_to_b", 1e6), "b", WORST_CORNER)
  expect(a.ratio).toBeLessThan(asymptotesFor(cmosChaosLfo(), "b", WORST_CORNER).ratio)
  expect(a.low).toBeGreaterThan(CD40106B.vnMinAt5V.value)
  expect(cycles(a)).toBe(false)
  // With the coupling this low the ring fails on BOTH sides at once: high lands near 3.0 V, under VPmax.
  expect(a.high).toBeCloseTo(2.996, 3)
  expect(cyclingMarginVolts(a).high).toBeCloseTo(-0.604, 3)
})

test("the coupling that is varied belongs to the oscillator being asked about", () => {
  // coupling_c_to_b drives b's node, so it moves b and leaves a and c where they were.
  const mutated = withResistance(cmosChaosLfo(), "coupling_c_to_b", 1e6)
  for (const which of ["a", "c"] as const) {
    expect(asymptotesFor(mutated, which, WORST_CORNER)).toEqual(asymptotesFor(cmosChaosLfo(), which, WORST_CORNER))
  }
})

test("the ring stalls at the part's 85 C input current, which is why this is a bench circuit", () => {
  // A TEMPERATURE BOUNDARY, recorded as a property rather than hidden: SCHS097F p. 8's
  // IINmax row is 0.1 uA at 25 C and 1 uA at 85 C and above, one specification over
  // temperature. At HOT_CORNER 500K/4M7 misses by about 277 mV and 500K/10M by about
  // 20 mV, and a 250K rate pot would clear by about 241 mV - so no value in the design's
  // option space survives 85 C, and nothing needs to, on a breadboard at room
  // temperature. BENCH.md states the boundary and names 250K as the fix if an output is
  // ever found sitting at a rail.
  const hot = (network: Network) => cyclingMarginVolts(asymptotesFor(network, "b", HOT_CORNER)).low
  expect(cycles(asymptotesFor(cmosChaosLfo(), "b", HOT_CORNER))).toBe(false)
  expect(hot(cmosChaosLfo())).toBeCloseTo(-0.277, 2)
  expect(hot(withResistance(withPotOhms(cmosChaosLfo(), "rate_b_pot", 500e3), "coupling_c_to_b", 10e6))).toBeCloseTo(-0.02, 2)
  const quarterMeg = withPotOhms(cmosChaosLfo(), "rate_b_pot", 250e3)
  expect(ohmsOf(quarterMeg, "rate_b_pot")).toBe(250e3)
  expect(hot(quarterMeg)).toBeCloseTo(0.241, 2)
})

test("the period coefficient comes out of the transcribed thresholds", () => {
  const vp = CD40106B.vpTypAt5V.value
  const vn = CD40106B.vnTypAt5V.value
  expect(periodCoefficient(vp, vn)).toBeCloseTo(0.8123, 4)
  expect(periodCoefficient(CD40106B.vpMaxAt5V.value, CD40106B.vnMinAt5V.value)).toBeCloseTo(2.4608, 4)
  expect(periodSeconds(1e6, 1e-6, vp, vn)).toBeCloseTo(0.8123, 4)
})

test("the legitimate part-to-part spread is searched over the datasheet envelope", () => {
  // SEARCHED, not quoted. The fastest pair sits on the VH minimum rather than at a table corner.
  // The slowest is NOT the (VPmax, VNmin) corner the brief expected: that pair is a 2.7 V
  // hysteresis against a 1.6 V maximum, which the part cannot have, so the constrained slowest is
  // (2.5 V, 0.9 V) on the VH maximum, 1.5163, and the spread is 6.31:1 and not the brief's 10.24:1.
  const s = periodSpread()
  expect(s.fastest.coefficient).toBeCloseTo(0.2403, 4)
  expect(s.fastest.vPlus - s.fastest.vMinus).toBeCloseTo(CD40106B.hysteresisMin.value, 3)
  expect(s.slowest.coefficient).toBeCloseTo(1.5163, 4)
  expect(s.slowest.vPlus - s.slowest.vMinus).toBeCloseTo(CD40106B.hysteresisMax.value, 3)
  expect(s.ratio).toBeCloseTo(6.31, 2)
  // The unconstrained corner is faster to reach than the part permits, and must not be the answer.
  expect(s.slowest.coefficient).toBeLessThan(periodCoefficient(3.6, 0.9))
  // The three RATE knobs therefore will not track each other and may not overlap.
})

test("each cap covers about 51:1 of rate range at nominal values", () => {
  // CORRECTION OF RECORD. An earlier version of this comment said the spec's 64:1 "implies an 8K
  // stop". That was WRONG: the spec is internally consistent. rateRangeRatio is the NOMINAL ratio,
  // (500K + 10K) / 10K = 51.00, and the spec's 64:1 is the WORST-CASE ratio over the same two
  // components, asserted in the next test. Two quantities, both right. Commit 2e20fee0's message
  // carries the same wrong cause and cannot be rewritten because it is pushed, so this comment is
  // the correction of record.
  for (const which of ["a", "b", "c"] as const) {
    expect(rateRangeRatio(cmosChaosLfo(), which)).toBeCloseTo(51, 6)
  }
})

test("the spec's 64:1 and 127:1 are the worst-case ratios over the mandated components", () => {
  // The spec's own formula (design spec, worst-case table): R_t = 1.2 x pot + 1.05 x stop at the
  // slow end, over 0.95 x stop at the fast end. Computed here from the tolerances and the
  // network's own component values rather than read back from rateRangeRatio, so it is a second
  // computation: an edit to either component or either tolerance moves it.
  const worstCase = (network: Network, which: "a" | "b" | "c"): number => {
    const o = OSCILLATORS[which]
    const pot = ohmsOf(network, o.ratePotId)
    const stop = ohmsOf(network, o.stopResistorId)
    const potTol = TOLERANCE.pot.value
    const resTol = TOLERANCE.resistor.value
    return ((1 + potTol) * pot + (1 + resTol) * stop) / ((1 - resTol) * stop)
  }
  for (const which of ["a", "b", "c"] as const) {
    expect(worstCase(cmosChaosLfo(), which)).toBeCloseTo(64.26, 2)
    // The nominal ratio is a different number and must stay one.
    expect(worstCase(cmosChaosLfo(), which)).not.toBeCloseTo(rateRangeRatio(cmosChaosLfo(), which), 0)
  }
  // The 1M pot the 500K value gives up: the spec's 127:1.
  const oneMeg = withPotOhms(cmosChaosLfo(), "rate_b_pot", 1e6)
  expect(worstCase(oneMeg, "b")).toBeCloseTo(127.42, 2)
})
