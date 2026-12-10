/**
 * The worst-case current into the Seed's codec input pin when the Seed level stage is overdriven (h7 Seed prototype
 * plan, Task 7 fix round 1; controller ruling CR-SEED-SEED-OVERDRIVE in docs/h7-seed-prototype/decisions.md).
 * Accepted with a computed bound, not prevented: tests/circuits/h7-seed-prototype-audio-in.test.ts computes it.
 *
 * THE BOUND, and what each term rests on:
 * - The level stage's output swings at most from 0 V to VA_PROTO's maximum, 12.6 V (`vaProtoMax`, CR-SEED-VA-PROTO).
 *   SLOS190H p. 1 says the TLC2272's output swing includes both rails; its guaranteed rows (p. 8) stop short of them,
 *   so taking the full rails over-states the swing.
 * - That swing reaches the pin through C_SEED (and on Rev5 C33 as well), so a rail-to-rail step can move the pin by the
 *   whole 12.6 V from wherever the coupling had settled: from its bias, the pin is driven toward bias + 12.6 V or
 *   bias - 12.6 V.
 * - The pin's input clamp is taken at its supply rails exactly (0 V and the codec's supply). Neither data sheet gives a
 *   clamp diode's forward voltage: WM8731 Rev 4.0 p. 6 and SLAS533B p. 2 give only the -0.3 V to supply + 0.3 V
 *   voltage range, so a clamp starting at the rail itself, with no diode drop, over-states the current.
 * - Only R_S (r_s_x, read from the block) limits it; the Seed's own series parts and the capacitors' ESR are not
 *   credited.
 * So the bound is max(bias + swing - supply, swing - bias) / R_S over the pin bias's bounds.
 *
 * WHAT IT IS COMPARED WITH: the PCM3060 rates any non-supply pin at +/-10 mA (SLAS533B p. 2, absolute maximum). The
 * WM8731's absolute-maximum table (Rev 4.0 p. 6) states no input current at all: on Rev5 the figure is unrated. Each
 * peak is a transient that decays with R_S and the series coupling capacitance; it recurs on every overdriven edge.
 */
import { audioInBlock } from "./blocks/audio-in.ts"
import { CODEC_PATHS } from "./levels.ts"
import type { Figure } from "./levels.ts"
import { vaProtoMax } from "./supplies.ts"

/** SLAS533B p. 2: input current, any pin except supplies, +/-10 mA (absolute maximum). */
export const PCM3060_INPUT_CURRENT_MAX_A = 0.01

export interface OverdriveBound {
  readonly amps: number
  readonly seriesOhms: number
  readonly swingV: number
  /** The rating it is compared with, or null where the data sheet states none. */
  readonly ratingA: number | null
  readonly detail: string
}

function rSeries(): number {
  const r = audioInBlock().components.find((c) => c.id === "r_s_l")
  const p = r?.parameters
  if (p === undefined || !("ohms" in p)) {
    throw new Error("overdrive: audioInBlock has no r_s_l resistor; the bound is R_S's, so it is not defaulted (blocks/audio-in.ts)")
  }
  return p.ohms
}

function bounds(f: Figure): readonly number[] {
  return f.status === "verified" ? [f.value] : [f.low, f.high]
}

export function overdrivePinCurrent(codec: "seed-rev5" | "seed-rev7"): OverdriveBound {
  const path = CODEC_PATHS[codec]
  const supply = path.pinAbsMax.high - 0.3
  const swing = vaProtoMax()
  const r = rSeries()
  const amps = Math.max(...bounds(path.pinBiasV).map((bias) => Math.max(bias + swing - supply, swing - bias) / r))
  const ratingA = codec === "seed-rev7" ? PCM3060_INPUT_CURRENT_MAX_A : null
  return {
    amps, seriesOhms: r, swingV: swing, ratingA,
    detail: `${codec}: ${(amps * 1e3).toFixed(2)} mA peak through R_S ${r} Ohm for a ${swing.toFixed(2)} V swing, clamp at 0 V and ${supply.toFixed(3)} V; ` +
      (ratingA === null ? "the WM8731 data sheet rates no input current" : `against the PCM3060's +/-${ratingA * 1e3} mA (SLAS533B p. 2)`),
  }
}
