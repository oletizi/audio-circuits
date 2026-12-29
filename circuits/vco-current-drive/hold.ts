/**
 * **WHETHER THE STARTUP HOLD OUTLASTS THE PT2399'S AUTO-RESET, AND HOW IT DEPENDS ON HOW THE RAIL
 * SWITCHES ON.** An RC model of C11 into R13 against Q2's gate threshold: analysis, not a
 * measurement of a circuit.
 *
 * The reset window is NOT read here: the one reader of docs/pt2399-core/DATASHEET.md lives under
 * `tests/` and a module under `circuits/` may not import from there, so the test compares these
 * durations against it. The one document this module does read is the bench procedure, for the
 * rail rise time it permits (`permittedRiseSeconds`).
 *
 * THE MODEL. C11 couples the rail's change onto the gate and R13 bleeds it away, so the gate is a
 * high-pass of the rail with time constant tau = R13 * C11. Q2 conducts while the gate is above its
 * threshold, shorting the summing node to ground, so the HOLD is the time the gate spends above the
 * threshold.
 *
 *   step rail V:      gate = V * exp(-t / tau)             hold = tau * ln(V / Vth)
 *   linear rise to V over T_r:
 *                     gate = (V / T_r) * tau * (1 - exp(-t / tau))        while rising
 *                     peak = (V / T_r) * tau * (1 - exp(-T_r / tau))      at t = T_r
 *                     then it decays from the peak with the same tau.
 *
 * WHY THE RELEASE POINT ERRS TOWARD A LONGER HOLD, AND WHERE THAT ARGUMENT STOPS. The model releases
 * the node when the gate falls to the threshold. The threshold is DEFINED at a drain current of 1.0 mA
 * (MOSFET_2N7000.thresholdTestCurrentAmps, the condition of the same datasheet row, at VDS = VGS), so
 * at that instant the part passes 1.0 mA under the test condition. What Q2 must sink is the summer's
 * short-circuit current with both wipers at the rail, V/R6 + V/R7 (100 uA at 5 V with R6 = R7 =
 * 100K): a tenth of the test current. The hold test computes both and asserts the ratio. The
 * argument is limited to the test condition: the datasheet gives no drain current at Q2's own, much
 * smaller, VDS, so the margin there is not established by this figure. Also not modelled: the
 * summing node's own recovery after release, and D1's forward knee.
 */
import type { Network } from "../../lib/model/index.ts"
import { faradsOf, ohmsOf } from "../../lib/model/read.ts"
import { readFileSync } from "node:fs"
import path from "node:path"
import { MOSFET_2N7000, SUPPLY, TOLERANCE } from "./datasheet.ts"

export interface HoldCorner {
  readonly railVolts: number
  /** Fraction added to C11; negative removes. */
  readonly capExcess: number
  /** Fraction added to R13; negative removes. */
  readonly resistorExcess: number
  readonly thresholdVolts: number
}

/**
 * A HIGH gate threshold means the decaying gate falls below it sooner, so the hold is SHORTER.
 * The shortest corner therefore takes the small parts, the low rail and the 3.0 V bound; the longest
 * takes the large parts, the high rail and the 0.8 V bound. Both bounds are datasheet figures for
 * the same part.
 */
export const SHORTEST: HoldCorner = {
  railVolts: SUPPLY.lowestBenchRail.value,
  capExcess: -TOLERANCE.filmCap.value,
  resistorExcess: -TOLERANCE.resistor5pct.value,
  thresholdVolts: MOSFET_2N7000.vgsThresholdMax.value,
}
export const NOMINAL: HoldCorner = {
  railVolts: SUPPLY.nominal.value, capExcess: 0, resistorExcess: 0,
  thresholdVolts: MOSFET_2N7000.vgsThresholdMax.value,
}
export const LONGEST: HoldCorner = {
  railVolts: SUPPLY.nominal.value * (1 + SUPPLY.tolerance.value),
  capExcess: TOLERANCE.filmCap.value,
  resistorExcess: TOLERANCE.resistor5pct.value,
  thresholdVolts: MOSFET_2N7000.vgsThresholdMin.value,
}

/** R13 * C11 at the corner's tolerances, in seconds. */
export function tauSeconds(network: Network, corner: HoldCorner): number {
  const ohms = ohmsOf(network, "startup_hold_resistor") * (1 + corner.resistorExcess)
  const farads = faradsOf(network, "startup_hold_cap") * (1 + corner.capExcess)
  return ohms * farads
}

/** How long a step of the rail holds the gate above the threshold: `tau * ln(V / Vth)`. */
export function holdSeconds(network: Network, corner: HoldCorner): number {
  if (!(corner.railVolts > corner.thresholdVolts)) return 0
  return tauSeconds(network, corner) * Math.log(corner.railVolts / corner.thresholdVolts)
}

function assertRise(riseSeconds: number, where: string): void {
  if (!(riseSeconds > 0)) {
    throw new Error(
      `${where}: riseSeconds ${riseSeconds} is not positive. A rise time is how long the rail takes to `
      + "reach its value; zero or negative has no ramp to model. For an instantaneous step use "
      + "holdSeconds, which is the limit this model approaches as riseSeconds shrinks. Not defaulted "
      + "because the rise time is the bench condition the whole figure depends on.",
    )
  }
}

/** The gate's voltage at the end of a linear rail rise over `riseSeconds`, its highest value. */
export function peakGateVolts(network: Network, corner: HoldCorner, riseSeconds: number): number {
  assertRise(riseSeconds, "peakGateVolts")
  const tau = tauSeconds(network, corner)
  return (corner.railVolts / riseSeconds) * tau * (1 - Math.exp(-riseSeconds / tau))
}

/**
 * The time the gate spends above the threshold when the rail rises linearly over `riseSeconds`: the
 * part of the ramp after the gate crosses it, plus the decay from the peak. Zero when the peak never
 * reaches the threshold, which is where a slowly advanced supply lands.
 */
export function holdSecondsWithRise(network: Network, corner: HoldCorner, riseSeconds: number): number {
  assertRise(riseSeconds, "holdSecondsWithRise")
  const peak = peakGateVolts(network, corner, riseSeconds)
  if (!(peak > corner.thresholdVolts)) return 0
  const tau = tauSeconds(network, corner)
  const slope = corner.railVolts / riseSeconds
  const crossing = -tau * Math.log(1 - corner.thresholdVolts / (slope * tau))
  return (riseSeconds - crossing) + tau * Math.log(peak / corner.thresholdVolts)
}

const BENCH_DOCUMENT = path.resolve(import.meta.dir, "..", "..", "docs", "vco-current-drive", "BENCH.md")
const SENTINEL_EXAMPLE = "- **PERMITTED RAIL RISE TIME: 1.0 s maximum.** The rail is switched, not advanced."
const SENTINEL = /^- \*\*PERMITTED RAIL RISE TIME: ([0-9]+(?:\.[0-9]+)?) s maximum\.\*\*/m

/**
 * The rail rise time the bench document permits, parsed from its one sentinel line. The path is
 * resolved from this module, so the working directory cannot change the answer.
 */
export function permittedRiseSeconds(file: string = BENCH_DOCUMENT): number {
  let text: string
  try {
    text = readFileSync(file, "utf8")
  } catch (error) {
    throw new Error(
      `permittedRiseSeconds: cannot read ${file} (${error instanceof Error ? error.message : String(error)}). `
      + `The bench procedure is docs/vco-current-drive/BENCH.md and it must carry the line "${SENTINEL_EXAMPLE}"`,
    )
  }
  const match = SENTINEL.exec(text)
  if (match === null) {
    throw new Error(
      `permittedRiseSeconds: ${file} has no line of the form "${SENTINEL_EXAMPLE}". Restore it in `
      + "docs/vco-current-drive/BENCH.md exactly in that shape (a list item whose bold text begins "
      + "PERMITTED RAIL RISE TIME: and ends s maximum.). The rise time the startup hold is analysed "
      + "at is read from that line and is not defaulted, because the hold depends on how the rail "
      + "switches on and a figure invented here would make the condition appear to hold.",
    )
  }
  return Number(match[1])
}
