/**
 * **WHETHER PIN 6'S VOLTAGE CAN SUPPLY THE STACK THE VCO CURRENT DRIVE HANGS OFF IT, AND WHAT THE
 * RANGE CONTROL REACHES.** Analysis against transcribed figures: not a measurement of a chip.
 *
 * Every PT2399 figure is read through `pt2399-datasheet.ts`, the one reader of
 * docs/pt2399-core/DATASHEET.md, and none is restated here. Where an assertion holds only inside a
 * stated condition, the comment says which, so a margin is not read as unconditional.
 */
import { test, expect } from "bun:test"
import { vcoCurrentDrive } from "../../circuits/vco-current-drive/vco-current-drive.ts"
import {
  ACTIVE_REGION_VCE_MIN, DIODE_1N4148, SUPPLY, TLC2272, TOLERANCE, TRANSISTOR_2N3904,
} from "../../circuits/vco-current-drive/datasheet.ts"
import {
  NOMINAL, WORST_CORNER, assertBaseDriveClears, assertBudgetHolds, assertFloorClears,
  baseCurrentAvailableAmps, baseCurrentNeededAmps, budgetMarginVolts, collectorEmitterVolts,
  controlVolts, equivalentOhms, floorOhmsWorstCase, pinSixDemandVolts, pinSixMilliamps,
  senseOhms, sinkMilliamps,
} from "../../circuits/vco-current-drive/budget.ts"
import { ohmsOf, withResistance } from "./network-probes.ts"
import {
  delayMillisecondsFor, iccMaxMilliamps, noteFiveFloorOhms, pin6Volts, recommendedMinOhms, tableOne, vccRecommended,
} from "./pt2399-datasheet.ts"
import type { Network } from "../../lib/model/types.ts"

const net = vcoCurrentDrive()
const V6 = pin6Volts()

/** The network with one component deleted: a deliberately different circuit, built in memory. */
function without(network: Network, id: string): Network {
  const components = network.components.filter(c => c.id !== id)
  if (components.length !== network.components.length - 1) throw new Error(`no component "${id}" to remove`)
  return { blocks: [], ports: network.ports, components }
}

/** The message of the Error a call throws, or a failure if it does not throw. */
function refusal(call: () => unknown): string {
  try {
    call()
  } catch (error) {
    if (error instanceof Error) return error.message
    throw new Error("the call threw something that is not an Error")
  }
  throw new Error("expected a refusal and the call returned")
}

test("the clamp holds V_ctrl under a volt at both the nominal and the worst corner", () => {
  expect(controlVolts(net, NOMINAL)).toBeCloseTo(0.8333, 4)
  expect(controlVolts(net, WORST_CORNER)).toBeCloseTo(0.9504, 4)
  expect(controlVolts(net, WORST_CORNER)).toBeLessThan(1)
})

test("the corners are built from the declared supply and tolerance allocations", () => {
  expect(WORST_CORNER.railVolts).toBeCloseTo(SUPPLY.nominal.value * (1 + SUPPLY.tolerance.value), 10)
  expect(WORST_CORNER.summerDeficit).toBe(TOLERANCE.resistor5pct.value)
  expect(WORST_CORNER.clampExcess).toBe(TOLERANCE.resistor5pct.value)
  expect(NOMINAL.railVolts).toBe(SUPPLY.nominal.value)
})

test("the whole pin-6 budget fits, with the margin stated", () => {
  expect(pinSixDemandVolts(net, WORST_CORNER)).toBeCloseTo(2.4504, 4)
  expect(budgetMarginVolts(net, WORST_CORNER, V6)).toBeCloseTo(0.0416, 3)
  expect(() => assertBudgetHolds(net, WORST_CORNER, V6)).not.toThrow()
})

test("the budget holds at both ends of RANGE's travel", () => {
  // V_CE = V6 - V_F - V_ctrl, and not one of those three terms involves R9 or RV7. So V_CE does not
  // depend on R_sense at all, and that is what makes RANGE safe to hand to a person: no position of
  // that knob can pull Q1 out of its active region, because the knob is not in that loop. This is
  // true by construction of the formula, so it is NOT asserted by varying R9 and watching nothing
  // move (a test that cannot fail). What is asserted is the floor, which is a real property, and
  // then what DOES vary across the travel and could fail: the sink current, and the base drive.
  expect(collectorEmitterVolts(net, WORST_CORNER, V6)).toBeGreaterThanOrEqual(ACTIVE_REGION_VCE_MIN.value)

  // The two absolute sink currents at the nominal corner, V_ctrl / R_sense: 0.83333 V over 1200 ohm
  // and over 21200 ohm. Pinned as figures rather than as their ratio, because in a ratio V_ctrl
  // cancels and the assertion could not fail. Four decimals of a milliamp is 0.1 uA, far below the
  // tens of uA that a 5 percent change in R9 or in the summer moves them, so a change to R6, R7,
  // R11, R9 or RV7 breaks this. slow < fast also fails if RV7 is miswired or missing.
  const fast = sinkMilliamps(net, 0, NOMINAL)
  const slow = sinkMilliamps(net, 1, NOMINAL)
  expect(fast).toBeCloseTo(0.6944, 4)
  expect(slow).toBeCloseTo(0.0393, 4)
  expect(slow).toBeLessThan(fast)

  // The base current needed is largest at the fast end (that follows from the sink falling, and is
  // not independent evidence), and must be cleared at both ends. The slow end is far from binding:
  // its sink draws about 39 uA, so Q1 needs about 1 uA of base current against about 270 uA available.
  // assertBaseDriveClears below exercises the refusal path at the worst corner, not the sums above.
  const hfe = TRANSISTOR_2N3904.hfeMinAt100uA.value
  const available = baseCurrentAvailableAmps(net, WORST_CORNER)
  for (const fraction of [0, 1]) {
    expect(available).toBeGreaterThan(baseCurrentNeededAmps(net, fraction, WORST_CORNER, hfe))
  }
  expect(baseCurrentNeededAmps(net, 0, WORST_CORNER, hfe)).toBeGreaterThan(baseCurrentNeededAmps(net, 1, WORST_CORNER, hfe))
  expect(() => assertBaseDriveClears(net, WORST_CORNER)).not.toThrow()
})

test("raising R11 until the budget no longer closes fails, and the failure names the control law", () => {
  const raised = withResistance(net, "control_clamp_resistor", 12000)
  expect(pinSixDemandVolts(raised, WORST_CORNER)).toBeCloseTo(2.6007, 4)
  expect(budgetMarginVolts(raised, WORST_CORNER, V6)).toBeCloseTo(-0.1087, 3)
  const message = refusal(() => assertBudgetHolds(raised, WORST_CORNER, V6))
  expect(message).toContain("I = V_ctrl / R_sense")
  expect(message).toContain("control_clamp_resistor")
  expect(message.toLowerCase()).toContain("not defaulted")
})

test("removing the clamp fails", () => {
  const unclamped = without(net, "control_clamp_resistor")
  const message = refusal(() => controlVolts(unclamped, WORST_CORNER))
  expect(message).toContain("control_clamp_resistor")
  expect(message).toContain("clamp")
  expect(refusal(() => assertBudgetHolds(unclamped, WORST_CORNER, V6))).toContain("control_clamp_resistor")
})

test("the budget is NOT demonstrable at the datasheet's maximum Vcc, and that is recorded", () => {
  // At vccRecommended().max = 5.5 V the worst-case demand is 2.4957 V against a derived V6 of
  // 2.4920 V: short by about 3.7 mV, which is inside the spread between the two derivations of V6.
  // docs/vco-current-drive/BENCH.md states the rail is the core board's 5 V and not a supply wound
  // up to 5.5. This is a recorded limit, not a refusal: nothing here throws because of it.
  const atMax = { ...WORST_CORNER, railVolts: vccRecommended().max }
  expect(pinSixDemandVolts(net, atMax)).toBeCloseTo(2.4957, 4)
  expect(budgetMarginVolts(net, atMax, V6)).toBeLessThan(0)
  expect(budgetMarginVolts(net, atMax, V6)).toBeGreaterThan(-0.01)
})

test("the floor clears note 5 at R9's worst case with RANGE at zero", () => {
  expect(floorOhmsWorstCase(net)).toBeCloseTo(1188, 0)
  expect(floorOhmsWorstCase(net)).toBeGreaterThan(noteFiveFloorOhms())
  expect(floorOhmsWorstCase(net)).toBeCloseTo(ohmsOf(net, "sense_floor_resistor") * (1 - TOLERANCE.resistor1pct.value), 6)
  expect(() => assertFloorClears(net, noteFiveFloorOhms())).not.toThrow()
})

test("lowering R9 below the floor fails, and the failure teaches", () => {
  const lowered = withResistance(net, "sense_floor_resistor", 470)
  expect(floorOhmsWorstCase(lowered)).toBeLessThan(noteFiveFloorOhms())
  const message = refusal(() => assertFloorClears(lowered, noteFiveFloorOhms()))
  expect(message).toContain("note 5")
  expect(message).toContain("RANGE")
  expect(message.toLowerCase()).toContain("not defaulted")
  for (const measure of ["pin voltage", "sink current", "supply current", "clock", "staged"]) {
    expect(message).toContain(measure)
  }
})

test("the base drive clears the transcribed h_FE minimum by 14.8x at the fitted R9", () => {
  expect(baseCurrentAvailableAmps(net, NOMINAL)).toBeCloseTo(256.7e-6, 7)
  const needed = baseCurrentNeededAmps(net, 0, NOMINAL, TRANSISTOR_2N3904.hfeMinAt100uA.value)
  expect(needed).toBeCloseTo(17.4e-6, 7)
  expect(baseCurrentAvailableAmps(net, NOMINAL) / needed).toBeCloseTo(14.8, 1)
})

test("the base drive still clears at every R9 the owner question tables", () => {
  // Recomputed from the network, not quoted. Revision 4 had no such check and shipped an R9 table
  // whose lower half the circuit could not reach.
  //
  // WHY TWO hFE FIGURES IN ONE TEST: the datasheet specifies hFE at several currents, and the sink
  // moves across two of those rows as R9 falls. The ratios are deliberately taken with the 100 uA
  // minimum (40) at EVERY R9, which overstates the base current needed and so errs toward refusing a
  // circuit that would work. The 1 mA minimum (70) is applied as a cross-check where the sink
  // genuinely draws over a milliamp, to show the conclusion does not depend on that conservatism:
  // the table's 1.8x worst case is a floor, not an estimate. Both rows are specified at V_CE = 1.0 V
  // and Q1 runs below that (see the V_CE test), so both are indicative.
  const rows: ReadonlyArray<{ r9: number; conservativeRatio: number }> = [
    { r9: 1200, conservativeRatio: 14.8 },
    { r9: 470, conservativeRatio: 5.8 },
    { r9: 220, conservativeRatio: 2.7 },
    { r9: 150, conservativeRatio: 1.8 },
  ]
  const crossChecked: number[] = []
  for (const { r9, conservativeRatio } of rows) {
    const candidate = withResistance(net, "sense_floor_resistor", r9)
    const available = baseCurrentAvailableAmps(candidate, NOMINAL)
    const conservative = baseCurrentNeededAmps(candidate, 0, NOMINAL, TRANSISTOR_2N3904.hfeMinAt100uA.value)
    // conservativeRatio is the brief's one-decimal figure. The computed ratios are 14.784, 5.790,
    // 2.710 and 1.848, so a 0.1 bound on either side keeps at least 0.05 spare at every row; the
    // 150 ohm row sat 0.002 from failing under a one-decimal toBeCloseTo.
    expect(available / conservative).toBeGreaterThan(conservativeRatio - 0.1)
    expect(available / conservative).toBeLessThan(conservativeRatio + 0.1)

    const milliamps = sinkMilliamps(candidate, 0, NOMINAL)
    if (milliamps > 1) {
      const applicable = baseCurrentNeededAmps(candidate, 0, NOMINAL, TRANSISTOR_2N3904.hfeMinAt1mA.value)
      const ratio = available / applicable
      expect(ratio).toBeCloseTo(available / conservative * TRANSISTOR_2N3904.hfeMinAt1mA.value / TRANSISTOR_2N3904.hfeMinAt100uA.value, 6)
      expect(ratio).toBeGreaterThan(conservativeRatio)
      crossChecked.push(Math.round(ratio * 10) / 10)
    }
    // At the worst corner too, with the conservative figure: the rail and V_ctrl both move against it.
    expect(() => assertBaseDriveClears(candidate, WORST_CORNER)).not.toThrow()
  }
  // Recomputed with hFE 70 at the three values below the fitted one: 10.1x, 4.7x, 3.2x.
  expect(crossChecked).toEqual([10.1, 4.7, 3.2])
  // The 1 mA row is genuinely used: at 470 ohms the sink is above 1 mA and 70 beats 40.
  const at470 = withResistance(net, "sense_floor_resistor", 470)
  expect(sinkMilliamps(at470, 0, NOMINAL)).toBeGreaterThan(1)
  expect(baseCurrentNeededAmps(at470, 0, NOMINAL, TRANSISTOR_2N3904.hfeMinAt1mA.value))
    .toBeLessThan(baseCurrentNeededAmps(at470, 0, NOMINAL, TRANSISTOR_2N3904.hfeMinAt100uA.value))
})

test("raising R8 past the margin fails", () => {
  // The margin is available/needed = 14.8x at the nominal corner, so R8 would have to grow by more
  // than that for the stopper to starve Q1. 220K is past it at the worst corner as well.
  const starved = withResistance(net, "base_stopper", 220000)
  expect(baseCurrentAvailableAmps(starved, WORST_CORNER))
    .toBeLessThan(baseCurrentNeededAmps(starved, 0, WORST_CORNER, TRANSISTOR_2N3904.hfeMinAt100uA.value))
  const message = refusal(() => assertBaseDriveClears(starved, WORST_CORNER))
  expect(message).toContain("base_stopper")
  expect(message).toContain("I = V_ctrl / R_sense")
  expect(message.toLowerCase()).toContain("not defaulted")
})

test("RANGE's travel reaches the figures the design tabulates", () => {
  // The brief tabulated 3344, 5787, 9175, 27027 ohm and 68.0, 96.0, 134.8, 339.4, 568.3 ms. Those
  // match a pin-6 voltage of 2.5 V; this reads pin6Volts() from the datasheet transcription
  // (2.4920 V), so the figures here are the computed ones, about 0.3 percent lower in ohms.
  const rows: ReadonlyArray<{ ohms: number; ms: number; equivalent: number }> = [
    { ohms: 1200, ms: 68.03, equivalent: 3334 },
    { ohms: 2200, ms: 96.05, equivalent: 5771 },
    { ohms: 3800, ms: 134.91, equivalent: 9151 },
    { ohms: 21200, ms: 340.0, equivalent: 26990 },
  ]
  const travel = ohmsOf(net, "range_pot")
  for (const row of rows) {
    const fraction = (row.ohms - ohmsOf(net, "sense_floor_resistor")) / travel
    expect(senseOhms(net, fraction)).toBeCloseTo(row.ohms, 6)
    const milliamps = pinSixMilliamps(net, fraction, NOMINAL, V6)
    expect(delayMillisecondsFor(milliamps)).toBeCloseTo(row.ms, 1)
    expect(equivalentOhms(net, fraction, NOMINAL, V6)).toBeCloseTo(row.equivalent, 0)
  }
  const sinkOff = V6 / ohmsOf(net, "fixed_delay_resistor") * 1e3 // milliamps
  expect(delayMillisecondsFor(sinkOff)).toBeCloseTo(570.05, 1)
})

test("the bottom of RANGE's travel runs the chip past its recommended clock, and the rest is inside", () => {
  // recommendedMinOhms() is a MINIMUM resistance: lower resistance is a faster clock, so R at or
  // above 9.2K is INSIDE the recommended conditions and R below it is outside. Equivalent
  // resistance rises with RANGE, so the bottom eighth or so of the knob's rotation runs the
  // PT2399 faster than its recommended conditions allow and the rest of the travel is inside them.
  // The brief also quoted "about 2.0x and not 2.95x"; the 2.95x reproduces as top / minimum (2.93
  // here) but the 2.0x could not be reproduced from the model and is NOT asserted. Everything is
  // read from the network, so a changed R10 or R9 moves the assertion.
  const boundaryOhms = recommendedMinOhms()
  expect(equivalentOhms(net, 0, NOMINAL, V6)).toBeLessThan(boundaryOhms)
  expect(equivalentOhms(net, 1, NOMINAL, V6)).toBeGreaterThan(boundaryOhms)
  let crossed: number | undefined
  for (let step = 0; step <= 1000; step++) {
    if (equivalentOhms(net, step / 1000, NOMINAL, V6) >= boundaryOhms) {
      crossed = step / 1000
      break
    }
  }
  if (crossed === undefined) throw new Error("the equivalent resistance never reaches the boundary")
  expect(crossed).toBeGreaterThan(0.1)
  expect(crossed).toBeLessThan(0.2)
  const top = equivalentOhms(net, 1, NOMINAL, V6)
  expect(top / boundaryOhms).toBeCloseTo(2.94, 1)
  const reach = top / equivalentOhms(net, 0, NOMINAL, V6)
  // What D2 and R10 cost: the sweep reaches 8.1x from its fast end, against R_sense's own 17.7x.
  // The absolute figure is the check. "reach < R_sense's own ratio" is NOT: it is an identity of
  // the formula's shape (adding a fixed parallel current can only compress the ratio), and it held
  // with R10 at 100x its fitted value, so it could not see the cost it names.
  expect(reach).toBeCloseTo(8.0956, 3)
})

test("every delay the sink can reach lands inside the span Table 1 tabulates", () => {
  const rows = tableOne()
  const fastest = delayMillisecondsFor(pinSixMilliamps(net, 0, NOMINAL, V6))
  expect(fastest).toBeGreaterThan(rows[rows.length - 1].milliseconds)
  expect(fastest).toBeLessThan(rows[0].milliseconds)
  const slowest = delayMillisecondsFor(pinSixMilliamps(net, 1, NOMINAL, V6))
  expect(slowest).toBeGreaterThan(rows[rows.length - 1].milliseconds)
  expect(slowest).toBeLessThan(rows[0].milliseconds)
})

test("the predicted pin-6 draw is stated against Icc's maximum and NOT claimed as margin", () => {
  // The draw is recorded and sits under iccMaxMilliamps(). A predicted current added to a TYPICAL
  // Icc cannot establish margin against a MAXIMUM, so no ratio is asserted: that is why R9 stays at
  // 1K2 until the staged-load measurement, and why this assertion is an ordering and no more.
  const worst = pinSixMilliamps(net, 0, WORST_CORNER, V6)
  expect(worst).toBeGreaterThan(0)
  expect(worst).toBeLessThan(iccMaxMilliamps())
})

test("the worst-case V_CE sits below the h_FE test condition, so the hFE minima are applied outside it", () => {
  // Both hFE minima are specified at V_CE = 1.0 V. The worst-case stack puts Q1 at about 0.54 V,
  // a little above this design's own 0.5 V floor and about half the datasheet's test condition,
  // where hFE is lower than the specified minimum. The base-drive margin is large and very probably
  // absorbs this, but it is not unconditional. This is a statement of a limit, not a refusal; the
  // bench measurement settles it.
  const vce = collectorEmitterVolts(net, WORST_CORNER, V6)
  expect(vce).toBeCloseTo(0.5416, 3)
  expect(vce).toBeLessThan(TRANSISTOR_2N3904.hfeTestVce.value)
  expect(vce).toBeGreaterThan(ACTIVE_REGION_VCE_MIN.value)
})

test("D2 replaces a fault path with one that leaks only its reverse current", () => {
  // Without D2 a Q1 whose collector fell below its base would pass the base drive into pin 6.
  // The most it can be asked for is baseCurrentAvailableAmps; the blocked path leaks only the
  // diode's reverse maximum. The ratio is the diode's whole justification.
  const fault = baseCurrentAvailableAmps(net, WORST_CORNER)
  const leak = DIODE_1N4148.reverseAmpsMaxAt25C.value
  expect(fault / leak).toBeGreaterThan(1e3)
  // At a 150 C junction the blocked path leaks 50 uA, so the fault current is only about 5x the
  // leak: D2 still blocks, but the three-orders-of-magnitude justification holds at room
  // temperature and a hot bench is a separate question. fault is computed from the network and the
  // hot leak is transcribed, so a change to R8, the summer or the rail moves this ratio.
  const hotRatio = fault / DIODE_1N4148.reverseAmpsMaxAtTj150C.value
  expect(hotRatio).toBeGreaterThan(1)
  expect(hotRatio).toBeCloseTo(5.4, 1)
})

test("the summing node sits inside the op-amp's common-mode range at the worst corner", () => {
  // U2A's non-inverting input sits on the summing node, whose worst voltage is V_ctrl. The upper
  // limit is the rail less vicrBelowTop; at the lowest bench rail it is tightest.
  const sum = controlVolts(net, WORST_CORNER)
  const limit = SUPPLY.lowestBenchRail.value - TLC2272.vicrBelowTop.value
  expect(sum).toBeLessThan(limit)
  expect(limit - sum).toBeGreaterThan(2)
  expect(WORST_CORNER.railVolts - TLC2272.vicrBelowTop.value - sum).toBeGreaterThan(2.5)
})

test("the 5 V rail and the lowest bench rail lie inside the op-amp's single-supply range", () => {
  for (const rail of [SUPPLY.nominal.value, WORST_CORNER.railVolts, SUPPLY.lowestBenchRail.value]) {
    expect(rail).toBeGreaterThanOrEqual(TLC2272.vddMinSingleSupply.value)
    expect(rail).toBeLessThanOrEqual(TLC2272.vddMaxSingleSupply.value)
  }
})
