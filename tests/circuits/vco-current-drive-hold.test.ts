/**
 * **WHETHER THE STARTUP HOLD OUTLASTS THE PT2399'S AUTO-RESET AT THE WORST COMBINATION OF TOLERANCES,
 * AND WHAT HAPPENS WHEN THE RAIL DOES NOT SWITCH ON CLEANLY.** Analysis of an RC model against
 * transcribed figures: not a measurement of a circuit.
 *
 * The reset window is read through `pt2399-datasheet.ts` and restated nowhere here. The tests that
 * quote a figure (762.7 ms, 461.6 ms) quote what `hold.ts` computes, and each has a neighbouring
 * assertion that would fail if the figure moved for the wrong reason.
 */
import { test, expect } from "bun:test"
import { writeFileSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { vcoCurrentDrive } from "../../circuits/vco-current-drive/vco-current-drive.ts"
import {
  LONGEST, NOMINAL, SHORTEST, holdSeconds, holdSecondsWithRise, peakGateVolts, permittedRiseSeconds,
  tauSeconds,
} from "../../circuits/vco-current-drive/hold.ts"
import type { HoldCorner } from "../../circuits/vco-current-drive/hold.ts"
import { MOSFET_2N7000, SUPPLY, TOLERANCE } from "../../circuits/vco-current-drive/datasheet.ts"
import { NOMINAL as BUDGET_NOMINAL, sinkMilliamps } from "../../circuits/vco-current-drive/budget.ts"
import { ohmsOf } from "../../lib/model/read.ts"
import { netOfPin, withCapacitance, withResistance } from "./network-probes.ts"
import { pin6Volts, resetMilliseconds } from "./pt2399-datasheet.ts"

const net = vcoCurrentDrive()

/** The message of the Error a call throws, or a failure if it does not throw. */
function refusal(call: () => unknown): string {
  try {
    call()
  } catch (error) {
    if (error instanceof Error) return error.message
    throw error
  }
  throw new Error("expected the call to throw, and it returned")
}

test("the hold outlasts the auto-reset at the worst corner, not at nominal", () => {
  expect(tauSeconds(net, SHORTEST)).toBeCloseTo(1.881, 3)
  expect(holdSeconds(net, SHORTEST) * 1000).toBeCloseTo(762.7, 1)
  expect(holdSeconds(net, SHORTEST) * 1000).toBeGreaterThan(resetMilliseconds())
})

test("the three corners are the figures the design states", () => {
  expect(holdSeconds(net, NOMINAL) * 1000).toBeCloseTo(1123.8, 1)
  expect(holdSeconds(net, LONGEST) * 1000).toBeCloseTo(4780.6, 1)
})

test("the corners are built from the declared allocations and pair the thresholds the right way round", () => {
  // A HIGH gate threshold means the decaying gate falls below it sooner, so the hold is SHORTER:
  // the shortest corner takes the 3.0 V bound and the longest takes the 0.8 V bound.
  expect(SHORTEST.thresholdVolts).toBe(MOSFET_2N7000.vgsThresholdMax.value)
  expect(LONGEST.thresholdVolts).toBe(MOSFET_2N7000.vgsThresholdMin.value)
  expect(SHORTEST.railVolts).toBe(SUPPLY.lowestBenchRail.value)
  expect(SHORTEST.capExcess).toBeCloseTo(-TOLERANCE.filmCap.value, 12)
  expect(SHORTEST.resistorExcess).toBeCloseTo(-TOLERANCE.resistor5pct.value, 12)
  expect(LONGEST.railVolts).toBeCloseTo(SUPPLY.nominal.value * (1 + SUPPLY.tolerance.value), 12)
  expect(LONGEST.capExcess).toBeCloseTo(TOLERANCE.filmCap.value, 12)
  // The field assertions above pin the corners to their sources, not to behaviour; the ordering
  // below is the behavioural check. Swapping the thresholds would reorder the corners: the ordering is what makes them corners.
  expect(holdSeconds(net, SHORTEST)).toBeLessThan(holdSeconds(net, NOMINAL))
  expect(holdSeconds(net, NOMINAL)).toBeLessThan(holdSeconds(net, LONGEST))
})

test("C11 at 1 uF fails this assertion, which is why it is 2.2 uF", () => {
  // 4.5 V with the part at -10 % holds 346 ms, under resetMilliseconds(). Revision 4 quoted 511 ms
  // from nominal parts at nominal rail, and a nominal-case figure said it passed.
  const oneMicro = withCapacitance(net, "startup_hold_cap", 1e-6)
  expect(holdSeconds(oneMicro, SHORTEST) * 1000).toBeCloseTo(346.7, 1)
  expect(holdSeconds(oneMicro, SHORTEST) * 1000).toBeLessThan(resetMilliseconds())
  // The same part at nominal corner clears it, which is the mistake the nominal-case figure made.
  expect(holdSeconds(oneMicro, NOMINAL) * 1000).toBeGreaterThan(resetMilliseconds())
})

test("ElectroSmash's own published values fail it across the whole threshold span", () => {
  // 100K x 1uF is a 0.1 s constant: 51 ms to 183 ms across 0.8-3.0 V, every one shorter than the
  // 400 ms it is meant to outlast. Asserted so the reason this topology is ours is a check rather
  // than a paragraph. Nominal rail, nominal parts, so the figures are the most generous ones.
  const es = withCapacitance(withResistance(net, "startup_hold_resistor", 100e3), "startup_hold_cap", 1e-6)
  const at = (thresholdVolts: number): HoldCorner => ({ ...NOMINAL, thresholdVolts })
  expect(tauSeconds(es, NOMINAL)).toBeCloseTo(0.1, 6)
  expect(holdSeconds(es, at(3.0)) * 1000).toBeCloseTo(51.1, 1)
  expect(holdSeconds(es, at(0.8)) * 1000).toBeCloseTo(183.3, 1)
  expect(holdSeconds(es, at(0.8)) * 1000).toBeLessThan(resetMilliseconds())
})

test("the hold still clears the reset at the rise time BENCH.md permits", () => {
  const rise = permittedRiseSeconds()
  expect(rise).toBeCloseTo(1.0, 3)
  // The plan quoted 3.493 V and 463 ms. An independent forward-Euler integration of the same
  // RC (dt = 100 ns) gives 3.4904 V and 461.64 ms, which the closed form reproduces; 463 was off.
  expect(peakGateVolts(net, SHORTEST, rise)).toBeCloseTo(3.4904, 3)
  expect(holdSecondsWithRise(net, SHORTEST, rise) * 1000).toBeCloseTo(461.6, 1)
  expect(holdSecondsWithRise(net, SHORTEST, rise) * 1000).toBeGreaterThan(resetMilliseconds())
})

test("the ramp model reduces to the step model as the rise shrinks, and never exceeds it", () => {
  // A rail that rises instantly is the step the corner figures assume. If the ramp algebra were
  // wrong this limit would not meet them, and the 463 ms above would have nothing under it.
  const fast = 1e-6
  expect(peakGateVolts(net, SHORTEST, fast)).toBeCloseTo(SHORTEST.railVolts, 3)
  expect(holdSecondsWithRise(net, SHORTEST, fast)).toBeCloseTo(holdSeconds(net, SHORTEST), 4)
  for (const rise of [0.1, 0.5, 1.0]) {
    expect(holdSecondsWithRise(net, SHORTEST, rise)).toBeLessThan(holdSeconds(net, SHORTEST))
  }
})

test("a rail advanced over two seconds never holds, and the limit moves with the values but never goes away", () => {
  expect(peakGateVolts(net, SHORTEST, 2.0)).toBeLessThan(SHORTEST.thresholdVolts)
  expect(holdSecondsWithRise(net, SHORTEST, 2.0)).toBe(0)
  // THIS IS NOT A FAILING DESIGN, IT IS A CONDITION: no assertion over component values can
  // constrain how the operator switches on, so the condition lives in BENCH.md and the release is
  // measured at the summing node. It is also a limit of what the circuit can promise, not a figure
  // a bigger part removes. The gate is capacitor-coupled, so it answers the rail's RATE of change:
  // its peak is about V * tau / T_r for a slow rise, and for ANY fixed tau a rise slow enough
  // leaves the peak under any threshold. A larger C11 moves where that happens (a rise of two
  // seconds is rescued by about a quarter more tau than the shortest corner has) and pays for it
  // in dead time after every ordinary power-on, so the limit is relocated, not removed.
  for (const farads of [2.2e-6, 4.7e-6, 22e-6, 100e-6]) {
    const big = withCapacitance(net, "startup_hold_cap", farads)
    const slow = 20 * tauSeconds(big, SHORTEST)
    expect(peakGateVolts(big, SHORTEST, slow)).toBeLessThan(SHORTEST.thresholdVolts)
    expect(holdSecondsWithRise(big, SHORTEST, slow)).toBe(0)
  }
  const bigger = withCapacitance(net, "startup_hold_cap", 4.7e-6)
  expect(holdSecondsWithRise(bigger, SHORTEST, 2.0)).toBeGreaterThan(0)
  // ...and what rescuing the two-second rise costs: the nominal hold is then past two seconds.
  expect(holdSeconds(bigger, NOMINAL)).toBeGreaterThan(2.0)
})

test("C11 is non-polarized and D1 clamps the gate", () => {
  // C11's symbol is the non-polarized one: the gate side goes below ground on power-down, which is
  // what D1 is for, and a polarized part there is fitted backwards half the time.
  expect(netOfPin(net, "startup_hold_clamp_diode", "MAIN", "cathode")).toBe("HOLD_GATE")
  expect(netOfPin(net, "startup_hold_clamp_diode", "MAIN", "anode")).toBe("GND")
  const c11 = net.components.find(c => c.id === "startup_hold_cap")
  expect(c11?.part?.symbol).toBe("Device:C")
})

test("the cheaper version is ruled out by a number", () => {
  // A capacitor on the summing node big enough to hold through the reset window is about 48 uF
  // against the node's 8.3 kOhm, a corner near 0.4 Hz, which destroys the audio-rate FM the LFO
  // exists to produce. The node's resistance is the summer with both wipers at the rail, built
  // from the network's own parts.
  const r6 = ohmsOf(net, "depth_summing_resistor")
  const r7 = ohmsOf(net, "centre_summing_resistor")
  const r11 = ohmsOf(net, "control_clamp_resistor")
  const nodeOhms = 1 / (1 / r6 + 1 / r7 + 1 / r11)
  expect(nodeOhms).toBeCloseTo(8333, -1)
  const farads = (resetMilliseconds() / 1000) / nodeOhms
  expect(farads * 1e6).toBeCloseTo(48, 0)
  // The corner of 8333 ohms against that 48 uF is about 0.4 Hz, but the node resistance cancels
  // out of that (it is 1 / (2 pi t_reset)), so it is not asserted as a claim about the circuit.
})

test("permittedRiseSeconds resolves the document from the module, whatever the working directory", () => {
  const before = process.cwd()
  try {
    process.chdir(tmpdir())
    expect(permittedRiseSeconds()).toBeCloseTo(1.0, 3)
  } finally {
    process.chdir(before)
  }
})

test("permittedRiseSeconds refuses naming the sentinel line when it is gone or reshaped", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "hold-bench-"))
  try {
    const gone = path.join(dir, "gone.md")
    writeFileSync(gone, "# bench\n\nno sentinel here\n")
    const message = refusal(() => permittedRiseSeconds(gone))
    expect(message).toContain("- **PERMITTED RAIL RISE TIME: 1.0 s maximum.**")
    expect(message).toContain("docs/vco-current-drive/BENCH.md")
    // A reshaped line (no bold markers) must be REFUSED, naming the file it was read from: a regex
    // that accepted it would return 1 instead of throwing, and refusal() fails on a return.
    const reshaped = path.join(dir, "reshaped.md")
    writeFileSync(reshaped, "- PERMITTED RAIL RISE TIME: 1.0 s maximum.\n")
    expect(refusal(() => permittedRiseSeconds(reshaped))).toContain(reshaped)
    const missing = path.join(dir, "absent.md")
    expect(refusal(() => permittedRiseSeconds(missing))).toContain(missing)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("Q2 must sink the summer's short-circuit current, V/R6 + V/R7, which is 100 uA at 5 V", () => {
  const r6 = ohmsOf(net, "depth_summing_resistor")
  const r7 = ohmsOf(net, "centre_summing_resistor")
  const microamps = (SUPPLY.nominal.value / r6 + SUPPLY.nominal.value / r7) * 1e6
  expect(microamps).toBeCloseTo(100, 6)
  // It moves with the resistors, which is what makes it a computed figure rather than a quoted one.
  const halved = ohmsOf(withResistance(net, "depth_summing_resistor", r6 / 2), "depth_summing_resistor")
  expect((SUPPLY.nominal.value / halved + SUPPLY.nominal.value / r7) * 1e6).toBeCloseTo(150, 6)
  // The release point is conservative because the threshold is DEFINED at a drain current a factor
  // of ten above that demand (at the datasheet's own VDS = VGS test condition; the argument does not
  // extend to Q2's smaller operating VDS, which the sheet gives no current for).
  const demandAmps = SUPPLY.nominal.value / r6 + SUPPLY.nominal.value / r7
  expect(MOSFET_2N7000.thresholdTestCurrentAmps.value / demandAmps).toBeCloseTo(10, 6)
})

test("the hold models refuse what they cannot compute rather than returning a number", () => {
  expect(refusal(() => peakGateVolts(net, SHORTEST, 0))).toContain("riseSeconds")
  expect(refusal(() => holdSecondsWithRise(net, SHORTEST, -1))).toContain("riseSeconds")
})

test("the modulation ratio across RANGE's travel is the figure BENCH.md quotes", () => {
  // Total pin-6 current at full control over the fixed current alone, nominal parts and rail, with
  // the fixed resistor at the datasheet reader's derived pin-6 voltage. BENCH.md quotes the two
  // ends as about 14:1 and 1.7:1.
  const fixedMilliamps = pin6Volts() / ohmsOf(net, "fixed_delay_resistor") * 1e3
  const ratio = (range: number): number => (sinkMilliamps(net, range, BUDGET_NOMINAL) + fixedMilliamps) / fixedMilliamps
  expect(ratio(0)).toBeCloseTo(14.1, 1)
  expect(ratio(1)).toBeCloseTo(1.74, 2)
  expect(ratio(0)).toBeGreaterThan(ratio(0.5))
  expect(ratio(0.5)).toBeGreaterThan(ratio(1))
})
