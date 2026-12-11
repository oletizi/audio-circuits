/**
 * Whether the CMOS chaos LFO's ring can START, and how far two legitimate CD40106B parts can differ
 * in period. Analysis against transcribed datasheet figures, not a measurement of a chip.
 *
 * THE MODEL. Each oscillator is an inverter driving its timing node through (rate pot + stop) and
 * being pulled by ONE coupling resistor toward another oscillator's output. With the capacitor
 * out of the picture the node settles toward a divider between its own output and the coupling
 * source, and the oscillator only runs if that resting point, the asymptote, lies beyond BOTH
 * Schmitt thresholds: below V_T- on the low side and above V_T+ on the high side. If it does not,
 * the node never reaches a threshold and the output sticks at a rail.
 *
 * WHICH COLUMN IS READ, AND WHY THE TYPICAL ONE IS NOT. `cycles()` reads the datasheet's MIN and
 * MAX columns only: the low asymptote must clear the GUARANTEED lowest V_T- (VNmin) and the high
 * asymptote the guaranteed highest V_T+ (VPmax). The typical thresholds are not used by any
 * function that decides whether the ring runs. An earlier revision was designed against the
 * typical pair, asserted against that same pair, and so agreed with itself; against the guaranteed
 * columns the ratio it shipped stalls. Asserting against the typical column is the mistake this
 * module exists to make impossible.
 *
 * RAIL. This is a VDD = 5 V analysis and cannot honestly be anything else. The asymptotes use VOH
 * min and VOL max and the thresholds the VP/VN MIN and MAX columns, all stated by the datasheet at
 * VDD = 5, 10 and 15 V only; a 5.25 V corner would mean extrapolating both between columns, which
 * this project refuses to do. `SUPPLY.max` therefore does not enter here, and the cycling margin is
 * a 5 V figure, not a 5.25 V one. The one place the rail enters is `periodCoefficient`, where
 * `SUPPLY.nominal` is the charging target.
 */
import { ohmsOf } from "../../lib/model/index.ts"
import type { Network } from "../../lib/model/index.ts"
import { OSCILLATORS } from "./cmos-chaos-lfo.ts"
import { CD40106B, SUPPLY, TOLERANCE } from "./datasheet.ts"

type Key = "a" | "b" | "c"

export interface Corner {
  /** Fraction added to the rate pot. */
  readonly potExcess: number
  /** Fraction added to the series stop. */
  readonly stopExcess: number
  /** Fraction removed from the coupling resistor. */
  readonly couplingDeficit: number
  readonly inputLeakageAmps: number
}

/** Every allocation against the ring: pot +20 %, stop +5 %, coupling -5 %, 25 C leakage. */
export const WORST_CORNER: Corner = {
  potExcess: TOLERANCE.pot.value,
  stopExcess: TOLERANCE.resistor.value,
  couplingDeficit: TOLERANCE.resistor.value,
  inputLeakageAmps: CD40106B.inputCurrentMax.value,
}

/**
 * The same corner with the part at 85 C and above. A temperature boundary of ONE input-current
 * specification, recorded as a property of the part, not as a disagreement between documents.
 */
export const HOT_CORNER: Corner = {
  ...WORST_CORNER,
  inputLeakageAmps: CD40106B.inputCurrentMaxHot.value,
}

export interface Asymptotes {
  readonly timingOhms: number
  readonly couplingOhms: number
  readonly ratio: number
  readonly low: number
  readonly high: number
}

function parallel(a: number, b: number): number {
  return (a * b) / (a + b)
}

/**
 * The asymptotes of one oscillator's timing node at a corner, read off the network's own values.
 * Oscillator A's coupling source is treated as a full-swing output, which is true only at full
 * CHAOS depth (RV4's wiper on its cw end): that is the case that couples, and intermediate depths
 * are neither modelled nor tested.
 * A VDD = 5 V figure: see the module comment's RAIL paragraph for why no rail field exists here.
 */
export function asymptotesFor(network: Network, which: Key, corner: Corner): Asymptotes {
  const o = OSCILLATORS[which]
  const timingOhms =
    ohmsOf(network, o.ratePotId) * (1 + corner.potExcess)
    + ohmsOf(network, o.stopResistorId) * (1 + corner.stopExcess)
  const couplingOhms = ohmsOf(network, o.couplingResistorId) * (1 - corner.couplingDeficit)
  const voh = CD40106B.vohMinAt5V.value
  const vol = CD40106B.volMaxAt5V.value
  const leak = corner.inputLeakageAmps * parallel(timingOhms, couplingOhms)
  const sum = timingOhms + couplingOhms
  return {
    timingOhms,
    couplingOhms,
    ratio: couplingOhms / timingOhms,
    // Own output low, the coupling source high, leakage pushing the node up.
    low: (vol * couplingOhms + voh * timingOhms) / sum + leak,
    // Own output high, the coupling source low, leakage pulling the node down.
    high: (voh * couplingOhms + vol * timingOhms) / sum - leak,
  }
}

/** Runs only if the low asymptote clears the guaranteed lowest V_T- and the high one the highest V_T+. */
export function cycles(a: Asymptotes): boolean {
  return a.low < CD40106B.vnMinAt5V.value && a.high > CD40106B.vpMaxAt5V.value
}

/** Volts of clearance on each side; negative means that side stalls. `low` is VNmin minus the low asymptote. */
export function cyclingMarginVolts(a: Asymptotes): { readonly low: number; readonly high: number } {
  return {
    low: CD40106B.vnMinAt5V.value - a.low,
    high: a.high - CD40106B.vpMaxAt5V.value,
  }
}

/** Period over R*C for a given threshold pair, with the output swinging between the nominal rails. */
export function periodCoefficient(vPlus: number, vMinus: number): number {
  const v = SUPPLY.nominal.value
  return Math.log(((v - vMinus) / (v - vPlus)) * (vPlus / vMinus))
}

export function periodSeconds(timingOhms: number, farads: number, vPlus: number, vMinus: number): number {
  return timingOhms * farads * periodCoefficient(vPlus, vMinus)
}

export interface ThresholdPair {
  readonly coefficient: number
  readonly vPlus: number
  readonly vMinus: number
}

export interface Spread {
  readonly slowest: ThresholdPair
  readonly fastest: ThresholdPair
  readonly ratio: number
}

/**
 * The slowest and fastest period coefficients any threshold pair the datasheet permits can give.
 *
 * A SEARCH, not three multiplications: V_T+ in [VPmin, VPmax], V_T- in [VNmin, VNmax], and the
 * hysteresis V_T+ minus V_T- in [VHmin, VHmax]. The hysteresis constraint is what rules out pairs
 * the table's columns allow arithmetically and the part cannot have (VPmax with VNmin is a 2.7 V
 * hysteresis against a 1.6 V maximum), and it puts the extremes on that constraint's edge rather
 * than at a corner of the threshold table.
 *
 * STEP. 1 mV on an integer millivolt grid. The coefficient is smooth in both thresholds, with a
 * slope of order 1 per volt, so a 1 mV grid places an extreme within about a millivolt of its true
 * position and the reported coefficient within about 1e-3 of true; and both extremes lie on grid
 * points (2.500/0.900 and 2.650/2.350), since the datasheet figures are multiples of 0.1 V and 0.3
 * V, so the result does not move with a finer step.
 */
export function periodSpread(): Spread {
  const mv = (volts: number): number => Math.round(volts * 1000)
  const [pLo, pHi] = [mv(CD40106B.vpMinAt5V.value), mv(CD40106B.vpMaxAt5V.value)]
  const [nLo, nHi] = [mv(CD40106B.vnMinAt5V.value), mv(CD40106B.vnMaxAt5V.value)]
  const [hLo, hHi] = [mv(CD40106B.hysteresisMin.value), mv(CD40106B.hysteresisMax.value)]
  let slowest: ThresholdPair | undefined
  let fastest: ThresholdPair | undefined
  for (let p = pLo; p <= pHi; p++) {
    for (let n = nLo; n <= nHi; n++) {
      const h = p - n
      if (h < hLo || h > hHi) continue
      const pair = { vPlus: p / 1000, vMinus: n / 1000, coefficient: periodCoefficient(p / 1000, n / 1000) }
      if (slowest === undefined || pair.coefficient > slowest.coefficient) slowest = pair
      if (fastest === undefined || pair.coefficient < fastest.coefficient) fastest = pair
    }
  }
  if (slowest === undefined || fastest === undefined) {
    throw new Error(
      "periodSpread: no threshold pair satisfies VP, VN and VH together; the transcribed figures in circuits/cmos-chaos-lfo/datasheet.ts are inconsistent with each other, so correct them rather than defaulting a spread",
    )
  }
  return { slowest, fastest, ratio: slowest.coefficient / fastest.coefficient }
}

/** Maximum over minimum timing resistance at NOMINAL values: the pot fully in against fully out, the stop always there. */
export function rateRangeRatio(network: Network, which: Key): number {
  const o = OSCILLATORS[which]
  const pot = ohmsOf(network, o.ratePotId)
  const stop = ohmsOf(network, o.stopResistorId)
  return (pot + stop) / stop
}
