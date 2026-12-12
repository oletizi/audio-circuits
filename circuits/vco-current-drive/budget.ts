/**
 * Whether the voltage at the PT2399's pin 6 can supply the stack the VCO current drive hangs off it,
 * at the worst corner, with the diode drop and the transistor's active-region floor paid for; and
 * what the RANGE control reaches.
 *
 * ANALYSIS AGAINST TRANSCRIBED FIGURES, NOT A MEASUREMENT OF A CHIP. Pin 6's voltage is passed IN by
 * the caller, because the one reader of docs/pt2399-core/DATASHEET.md lives under tests/ and a module
 * under circuits/ may not import from there. For the same reason a delay figure is not a function
 * here: the test composes `pinSixMilliamps` with the datasheet's delay law.
 *
 * `Corner.railVolts` is here and deliberately not in the sibling `oscillation.ts` corner type. In the
 * LFO analysis a 5.25 V rail would require extrapolating CMOS thresholds between datasheet columns,
 * which this project refuses to do; here the rail enters the summer's arithmetic directly.
 *
 * The `assert*` functions are the refusals. The arithmetic functions never throw on a budget that
 * fails (a negative margin is a number to be reported); the asserts turn that number into a refusal
 * that says what to do next.
 */
import type { Network } from "../../lib/model/index.ts"
import { ohmsOf } from "../../lib/model/read.ts"
import {
  ACTIVE_REGION_VCE_MIN, DIODE_1N4148, SUPPLY, TLC2272, TOLERANCE, TRANSISTOR_2N3904,
} from "./datasheet.ts"

export interface Corner {
  readonly railVolts: number
  /** Fraction removed from R6 and R7. */
  readonly summerDeficit: number
  /** Fraction added to R11. */
  readonly clampExcess: number
}

export const NOMINAL: Corner = { railVolts: SUPPLY.nominal.value, summerDeficit: 0, clampExcess: 0 }
export const WORST_CORNER: Corner = {
  railVolts: SUPPLY.nominal.value * (1 + SUPPLY.tolerance.value),
  summerDeficit: TOLERANCE.resistor5pct.value,
  clampExcess: TOLERANCE.resistor5pct.value,
}

/** R11, refusing by name when the clamp is absent: without it nothing holds V_ctrl under a volt. */
function clampOhms(network: Network): number {
  if (!network.components.some(c => c.id === "control_clamp_resistor")) {
    throw new Error(
      'budget: no component "control_clamp_resistor" (R11). Without the clamp to ground the summing '
      + "node is not held under a volt: with both wipers at the rail the summer would sit at half the "
      + "rail or more, the pin-6 budget could not close, and Q1 would leave its active region so that "
      + "I = V_ctrl / R_sense stops holding. Restore it in circuits/vco-current-drive/vco-current-drive.ts. "
      + "It is not defaulted because there is no value this analysis could invent for a part that is not there.",
    )
  }
  return ohmsOf(network, "control_clamp_resistor")
}

/** The three-resistor summer with both wipers at the rail, `(V/R6 + V/R7) / (1/R6 + 1/R7 + 1/R11)`. */
export function controlVolts(network: Network, corner: Corner): number {
  const r6 = ohmsOf(network, "depth_summing_resistor") * (1 - corner.summerDeficit)
  const r7 = ohmsOf(network, "centre_summing_resistor") * (1 - corner.summerDeficit)
  const r11 = clampOhms(network) * (1 + corner.clampExcess)
  return (corner.railVolts / r6 + corner.railVolts / r7) / (1 / r6 + 1 / r7 + 1 / r11)
}

/** What pin 6 must sit at: V_ctrl, D2's drop, and Q1's active-region floor. */
export function pinSixDemandVolts(network: Network, corner: Corner): number {
  return controlVolts(network, corner) + DIODE_1N4148.forwardVoltsMaxAt10mA.value + ACTIVE_REGION_VCE_MIN.value
}

/** Pin 6's voltage less the demand. Negative is a failed budget, reported rather than thrown. */
export function budgetMarginVolts(network: Network, corner: Corner, pin6Volts: number): number {
  return pin6Volts - pinSixDemandVolts(network, corner)
}

/** R9 plus the RANGE pot at `rangeFraction` of its travel (0 to 1). */
export function senseOhms(network: Network, rangeFraction: number): number {
  if (!(rangeFraction >= 0 && rangeFraction <= 1)) {
    throw new Error(`senseOhms: rangeFraction ${rangeFraction} is outside 0..1`)
  }
  return ohmsOf(network, "sense_floor_resistor") + rangeFraction * ohmsOf(network, "range_pot")
}

/**
 * R9 at its declared tolerance low, RV7 at zero. The pot can only raise R_sense, so its minimum is
 * the only case that can violate note 5's floor.
 */
export function floorOhmsWorstCase(network: Network): number {
  return ohmsOf(network, "sense_floor_resistor") * (1 - TOLERANCE.resistor1pct.value)
}

/** V_CE = V6 - V_F - V_ctrl. It does not depend on R_sense, which is what makes RANGE safe to hand over. */
export function collectorEmitterVolts(network: Network, corner: Corner, pin6Volts: number): number {
  return pin6Volts - DIODE_1N4148.forwardVoltsMaxAt10mA.value - controlVolts(network, corner)
}

/** What U2B can push into Q1's base through R8, with its output at the single-supply swing limit. */
export function baseCurrentAvailableAmps(network: Network, corner: Corner): number {
  return (
    corner.railVolts - TLC2272.vohDrop1mA.value - TRANSISTOR_2N3904.vbeSatMax.value
    - controlVolts(network, corner)
  ) / ohmsOf(network, "base_stopper")
}

/** `I_C / hFE`, with the caller choosing which transcribed minimum to apply. */
export function baseCurrentNeededAmps(
  network: Network, rangeFraction: number, corner: Corner, hfeMin: number,
): number {
  return sinkMilliamps(network, rangeFraction, corner) * 1e-3 / hfeMin
}

export function sinkMilliamps(network: Network, rangeFraction: number, corner: Corner): number {
  return controlVolts(network, corner) / senseOhms(network, rangeFraction) * 1e3
}

/** Everything pin 6 sources: the sink plus R10's share. */
export function pinSixMilliamps(
  network: Network, rangeFraction: number, corner: Corner, pin6Volts: number,
): number {
  return sinkMilliamps(network, rangeFraction, corner) + pin6Volts / ohmsOf(network, "fixed_delay_resistor") * 1e3
}

export function equivalentOhms(
  network: Network, rangeFraction: number, corner: Corner, pin6Volts: number,
): number {
  return pin6Volts / (pinSixMilliamps(network, rangeFraction, corner, pin6Volts) * 1e-3)
}

/** Refuses when the worst-case demand exceeds pin 6's voltage. */
export function assertBudgetHolds(network: Network, corner: Corner, pin6Volts: number): void {
  const margin = budgetMarginVolts(network, corner, pin6Volts)
  if (margin >= 0) return
  throw new Error(
    `assertBudgetHolds: the stack demands ${pinSixDemandVolts(network, corner).toFixed(4)} V of pin 6 `
    + `against ${pin6Volts.toFixed(4)} V available (margin ${margin.toFixed(4)} V). Q1 would leave its `
    + "active region, and that breaks the control law I = V_ctrl / R_sense: the current would no longer "
    + "follow the control voltage. V_ctrl is set by the summer and the clamp, so look first at "
    + `control_clamp_resistor (R11, now ${ohmsOf(network, "control_clamp_resistor")} ohm) being too large, or depth_summing_resistor / `
    + "centre_summing_resistor being too small, in circuits/vco-current-drive/vco-current-drive.ts. "
    + "Not defaulted: the budget is the circuit's reason to exist and there is no value to fall back to.",
  )
}

/**
 * Refuses when R9 at its worst case is under the PT2399's note-5 floor, which the caller reads from the
 * datasheet transcription.
 */
export function assertFloorClears(network: Network, noteFiveFloorOhms: number): void {
  const floor = floorOhmsWorstCase(network)
  if (floor > noteFiveFloorOhms) return
  throw new Error(
    `assertFloorClears: sense_floor_resistor (R9) reaches ${floor.toFixed(0)} ohm at its tolerance low, `
    + `not above the ${noteFiveFloorOhms} ohm below which the PT2399's note 5 does not recommend the `
    + "pin-6 resistance at power-on. This check refuses AT the floor as well as under it, deliberately, "
    + "where note 5's own sentence says 'below': refusing at equality is the conservative choice. "
    + "Note 5 is a latch-up boundary, and it is not the RANGE knob's "
    + "business: RANGE can only raise R_sense, so R9 alone sets the minimum, and moving it is a decision "
    + "to run the chip outside its recommended conditions, which the knob's travel must not make by "
    + "accident. Before anyone lowers R9, measure on a bench PT2399 with staged loads: pin voltage, sink "
    + "current, supply current and clock, at each R9 value. Not defaulted: nothing here can state what "
    + "the chip does below the floor, so the floor is kept until that measurement exists.",
  )
}

/**
 * Refuses when the base drive cannot feed Q1 at RANGE's fast end. Applies the 100 uA hFE minimum, the
 * lowest transcribed one, so the check errs toward refusing.
 */
export function assertBaseDriveClears(network: Network, corner: Corner): void {
  const available = baseCurrentAvailableAmps(network, corner)
  const needed = baseCurrentNeededAmps(network, 0, corner, TRANSISTOR_2N3904.hfeMinAt100uA.value)
  if (available >= needed) return
  throw new Error(
    `assertBaseDriveClears: U2B can supply ${(available * 1e6).toFixed(1)} uA of base current through `
    + `base_stopper (R8) and Q1 needs ${(needed * 1e6).toFixed(1)} uA at hFE ${TRANSISTOR_2N3904.hfeMinAt100uA.value}. `
    + "Starved of base current Q1 stops following the loop, so I = V_ctrl / R_sense no longer holds. "
    + "Lower R8 in circuits/vco-current-drive/vco-current-drive.ts. Not defaulted: R8 is a stopper chosen "
    + "to leave margin, and this analysis cannot pick a different one for you.",
  )
}
