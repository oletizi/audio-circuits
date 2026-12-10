/**
 * Codec levels and the level checks for the h7 Seed bench board's audio paths (h7 Seed prototype plan, Task 7;
 * Task 8 uses the same checks for the output side). Rulings CR-SEED-AUDIO-IN and CR-SEED-REV7-PROVISIONAL in
 * docs/h7-seed-prototype/decisions.md; tests/circuits/h7-seed-bench-audio-in.test.ts runs every check.
 *
 * SIGNATURES (Ruling F: exported concretely for Task 8):
 * - `type Figure`: verified (a value from a published circuit or data sheet, with its source) or provisional (a
 *   bounded assumption, its basis, and the measurement that settles it).
 * - `CODEC_PATHS[codec]`: each codec's input and output full scale (Vp-p at the codec chip's pin; the board's output
 *   is differential), the Seed's header-to-codec-pin gain (1 for the board, which has no Seed between), the codec
 *   pin's DC bias and its absolute-maximum range.
 * - `stageGain(network, from, to, trim)` (re-exported from `./nodal.ts`): |V(to) / V(from)| at 1 kHz, every trimmer
 *   at `trim`, 0 to 1 over its travel.
 * - `type LevelPath`: a network, the nets `from` and `to` the stage gain runs between, the level driven into `from`
 *   at full scale (`sourceVpp`), the gain beyond `to` up to the point the checks apply at (`beyondGain`: for an input,
 *   `headerToCodecGain`), the level wanted there (`targetVpp`), and the pin there (`pin`: its bias and absolute
 *   maximum). An output path (Task 8, `./output-paths.ts`) fills the same fields except `pin`: `from` the codec's
 *   output pin (or the Seed's header, for Rev7), `sourceVpp` the level driven there, `targetVpp` the jack level. It
 *   names no pin, because no codec pin is downstream of an output stage; `pinSafety` refuses a path without one.
 *   `inputPath` in `./input-paths.ts` builds the input paths.
 * - `levelReach(path, trimSweep)`: `pass` when some trim gives `targetVpp` within 0.5 dB.
 * - `pinSafety(path, trimSweep)`: `pass` when no trim drives the pin outside its absolute maximum: the pin's
 *   extremes are its bias plus or minus half of `sourceVpp` x stage gain x `beyondGain`.
 * - `type CheckResult`: pass, fail with a detail, or open with a detail and what settles it.
 *
 * PROVISIONAL FIGURES. A check that rests on a provisional figure is evaluated at every corner of the figures'
 * bounds. It is `pass` only when every corner passes, `fail` only when every corner fails, and `open` otherwise,
 * naming each provisional figure's `settledBy`. So a check can never pass on an assumption it fails at the other
 * end of.
 *
 * THE SWEEP covers the whole travel: at least 101 evenly spaced settings from 0 to 1, refused otherwise. A test
 * asserts the Seed level stage's gain is monotonic over it, which is what lets the sweep's ends stand for the
 * adjustment's bounds.
 */
import type { Network } from "../../lib/model/index.ts"
import { stageGain } from "./nodal.ts"

export { stageGain } from "./nodal.ts"

export type Figure =
  | { readonly status: "verified"; readonly value: number; readonly source: string }
  | { readonly status: "provisional"; readonly low: number; readonly high: number; readonly basis: string; readonly settledBy: string }

export type CodecPathKey = "seed-rev5" | "seed-rev7" | "board"

export interface PinAbsMax {
  readonly low: number
  readonly high: number
  readonly source: string
}

export interface CodecPath {
  readonly inFullScaleVpp: Figure
  readonly outFullScaleVpp: Figure
  readonly headerToCodecGain: Figure
  readonly pinBiasV: Figure
  readonly pinAbsMax: PinAbsMax
}

export type CheckResult =
  | { readonly status: "pass" }
  | { readonly status: "fail"; readonly detail: string }
  | { readonly status: "open"; readonly detail: string; readonly settledBy: string }

export interface LevelPath {
  readonly name: string
  readonly network: Network
  readonly from: string
  readonly to: string
  readonly sourceVpp: Figure
  readonly beyondGain: Figure
  readonly targetVpp: Figure
  /** The codec pin the path's stages could overdrive; absent on an output path, whose stages drive the jack. */
  readonly pin?: { readonly biasV: Figure; readonly absMax: PinAbsMax }
}

const verified = (value: number, source: string): Figure => ({ status: "verified", value, source })

const WM8731 = "Wolfson WM8731 Production Data Rev 4.0 (Feb 2005), https://cdn.sparkfun.com/datasheets/Dev/Arduino/Shields/WolfsonWM8731.pdf (Cirrus's own v4.9 refused the fetch, 2026-12-02)"
const SLAS533B = "TI SLAS533B (PCM3060, Mar 2007, rev. Mar 2008), https://www.ti.com/lit/ds/symlink/pcm3060.pdf"
const SCH_R5 = "SCH-R5 sheet 4 (DS105 p. 15, Daisy Seed datasheet v1.0.5, https://www.electrokit.com/upload/product/41020/41020659/Daisy_Seed_datasheet_v1.0.5.pdf)"
const DS120 = "DS120 p. 12 (Daisy Seed datasheet v1.2.0, https://daisy.nyc3.cdn.digitaloceanspaces.com/products/seed/Daisy_Seed_datasheet.pdf)"
const REV7 = "CR-SEED-REV7-PROVISIONAL"

/** The jack's input full scale: analog.md:176 (section 6.5), 7.63 Vp-p at 1 kHz reaches the ADC's full scale (AN-D1). */
export const JACK_FULL_SCALE_VPP: { readonly status: "verified"; readonly value: number; readonly source: string } = {
  status: "verified", value: 7.63, source: "analog.md:176 (section 6.5); analog.md:83 (the analog-interface table)",
}

/** A level check passes within this many dB of its target (plan Task 7). */
export const REACH_TOLERANCE_DB = 0.5

/** The WM8731's AVDD on Rev5: +3V3_A (SCH-R5 sheet 4, AVDD pin 14), the Seed's LP2985 3.3 V rail (contract S-10). */
const REV5_AVDD = 3.3
/** WM8731 p. 7: line input 0 dB level 1.0 Vrms x AVDD / 3.3; Rev5's AVDD 3.3 V. Peak-to-peak of a sine. */
const REV5_FS_VPP = 2 * Math.SQRT2 * 1.0 * (REV5_AVDD / 3.3)
/** The PCM3060's VCC on Rev7: "Analog VCC 4.5V provided by on board LDO" (DS120 p. 12). Its accuracy is unpublished. */
const REV7_VCC = 4.5
const REV7_VCC_SPREAD = 0.05
/** The board codec's VCC, 5V_A: analog.md:73 (power.md section 7). */
const BOARD_VCC = 5.024
/** Rev5's header-to-codec network (SCH-R5 sheet 4): R24 0R, C35 DNI, C33 2.2 uF into LLINEIN. */
const REV5_C33 = 2.2e-6
/** WM8731 p. 7: line input resistance at 0 dB gain, 20 kOhm minimum (30 k typical, no maximum). */
const WM8731_RINLINE_MIN = 20e3

/**
 * Rev5's header-to-codec-pin gain at 1 kHz: C33 into the WM8731's line input resistance, at its 20 kOhm minimum
 * (the lowest gain; the published typical 30 k and any higher value come closer to 1).
 */
export function rev5HeaderToCodecGain(): number {
  const x = 1 / (2 * Math.PI * 1000 * REV5_C33 * WM8731_RINLINE_MIN)
  return 1 / Math.sqrt(1 + x * x)
}

/** Rev5's figure with a ruled margin each way (CR-SEED-REV7-PROVISIONAL): +/-1 dB on the gain. */
const REV7_GAIN_MARGIN_DB = 1
/** Rev5's 1.65 V bias with +/-0.75 V each way, wide enough to hold the PCM3060's own 0.5 VCC (2.25 V at 4.5 V). */
const REV7_BIAS_MARGIN_V = 0.75
const REV7_SETTLE =
  "bring-up on a Rev7 Seed (Task 12): with the board unpowered, measure the DC resistance and the 1 kHz transfer from pin 16/17 to the PCM3060's VINL/VINR " +
  "and the DC level at VINL/VINR with the Seed running, and the codec's VCC; or an Electrosmith statement of the network"

export const CODEC_PATHS: Readonly<Record<CodecPathKey, CodecPath>> = {
  "seed-rev5": {
    inFullScaleVpp: verified(REV5_FS_VPP, `${WM8731} p. 7, line input 0 dB level 1.0 Vrms x AVDD/3.3 (line input gain at 0 dB); AVDD +3V3_A, 3.3 V (${SCH_R5}; contract S-10)`),
    outFullScaleVpp: verified(REV5_FS_VPP, `${WM8731} p. 8, line output 0 dBFS 1.0 Vrms x AVDD/3.3; AVDD 3.3 V`),
    headerToCodecGain: verified(rev5HeaderToCodecGain(), `${SCH_R5}: R24 0R, C35 DNI, C33 2.2 uF into LLINEIN (R26, C55, C54 for R); ${WM8731} p. 7, RINLINE 20 kOhm minimum; at 1 kHz`),
    pinBiasV: verified(REV5_AVDD / 2, `${WM8731} p. 7, VMID = AVDD/2; p. 20, the line inputs are biased internally to VMID`),
    pinAbsMax: { low: -0.3, high: REV5_AVDD + 0.3, source: `${WM8731} p. 6, analogue inputs AGND - 0.3 V to AVDD + 0.3 V; AVDD 3.3 V` },
  },
  "seed-rev7": {
    inFullScaleVpp: {
      status: "provisional", low: 0.6 * REV7_VCC * (1 - REV7_VCC_SPREAD), high: 0.6 * REV7_VCC * (1 + REV7_VCC_SPREAD),
      basis: `${SLAS533B} p. 3, full scale 0.6 VCC; VCC 4.5 V (${DS120}); the LDO's accuracy is unpublished, +/-5 % ruled (${REV7})`, settledBy: REV7_SETTLE,
    },
    outFullScaleVpp: {
      status: "provisional", low: 0.8 * REV7_VCC * (1 - REV7_VCC_SPREAD), high: 0.8 * REV7_VCC * (1 + REV7_VCC_SPREAD),
      basis: `${SLAS533B} p. 4, single-ended output 0.8 VCC; "Single-ended VoutX", VCC 4.5 V (${DS120}); +/-5 % ruled (${REV7})`, settledBy: REV7_SETTLE,
    },
    headerToCodecGain: {
      status: "provisional", low: rev5HeaderToCodecGain() * 10 ** (-REV7_GAIN_MARGIN_DB / 20), high: rev5HeaderToCodecGain() * 10 ** (REV7_GAIN_MARGIN_DB / 20),
      basis: `Rev7's network is unpublished (contract S-11, split spec section 16); Rev5's figure +/-1 dB (${REV7})`, settledBy: REV7_SETTLE,
    },
    pinBiasV: {
      status: "provisional", low: REV5_AVDD / 2 - REV7_BIAS_MARGIN_V, high: REV5_AVDD / 2 + REV7_BIAS_MARGIN_V,
      basis: `Rev5's 1.65 V +/-0.75 V, holding the PCM3060's own centre 0.5 VCC (${SLAS533B} p. 3) at 4.5 V +/-5 % (${REV7})`, settledBy: REV7_SETTLE,
    },
    pinAbsMax: {
      low: -0.3, high: REV7_VCC * (1 - REV7_VCC_SPREAD) + 0.3,
      source: `${SLAS533B} p. 2, VINL/VINR -0.3 V to VCC + 0.3 V; VCC at its ruled low bound, 4.275 V (${DS120}; ${REV7})`,
    },
  },
  board: {
    inFullScaleVpp: verified(0.6 * BOARD_VCC, `${SLAS533B} p. 3, full scale 0.6 VCC; VCC = 5V_A 5.024 V (analog.md:73)`),
    outFullScaleVpp: verified(1.6 * BOARD_VCC, `${SLAS533B} p. 4, differential output 1.6 VCC; 5V_A 5.024 V (analog.md:73, 8.038 Vp-p)`),
    headerToCodecGain: verified(1, "no Seed between: the board path's network runs to the codec's own VINL/VINR (plan Task 7)"),
    pinBiasV: verified(BOARD_VCC / 2, `analog.md:159, VBIAS_x = 5V_A / 2 through U_ADC (DC-coupled, R_O 100 Ohm); ${SLAS533B} p. 3, centre 0.5 VCC`),
    pinAbsMax: { low: -0.3, high: BOARD_VCC + 0.3, source: `${SLAS533B} p. 2, VINL/VINR -0.3 V to VCC + 0.3 V; VCC 5.024 V` },
  },
}

/** `n` evenly spaced settings from 0 to 1 over the trimmer's travel. */
export function trimSweep(n: number): number[] {
  if (!Number.isInteger(n) || n < 2) throw new Error(`trimSweep: ${n} settings cannot span the travel; ask for at least 101`)
  return Array.from({ length: n }, (_, k) => k / (n - 1))
}

function checkSweep(trims: readonly number[]): void {
  const n = trims.length
  const even = trims.every((t, k) => Math.abs(t - k / (n - 1)) < 1e-12)
  if (n < 101 || !even) {
    throw new Error(
      `level checks: the trim sweep has ${n} settings${even ? "" : ", not evenly spaced from 0 to 1"}; the plan requires at least 101 evenly ` +
        "spaced settings over the whole travel (trimSweep(101)), so the ends of the adjustment are both in it. Not widened silently",
    )
  }
}

function bounds(f: Figure): readonly number[] {
  return f.status === "verified" ? [f.value] : [f.low, f.high]
}

function provisionals(figures: readonly Figure[]): Array<Extract<Figure, { status: "provisional" }>> {
  return figures.flatMap((f) => (f.status === "provisional" ? [f] : []))
}

/** One corner's failure: what it says, and how far past its limit it is (volts past the absolute maximum, or dB outside the tolerance). */
interface CornerFailure {
  readonly message: string
  readonly excess: number
}

/**
 * Combines per-corner outcomes as the header says: all pass, all fail, or open. The detail quotes the WORST failing
 * corner, the one furthest past its limit, not the first in `corners()` order: a record that quotes the mildest
 * failure understates the excursion (final review, I1).
 */
function combine(path: LevelPath, figures: readonly Figure[], outcomes: ReadonlyArray<CornerFailure | null>): CheckResult {
  const failures = outcomes.filter((o): o is CornerFailure => o !== null)
  const [first, ...rest] = failures
  if (first === undefined) return { status: "pass" }
  const worst = rest.reduce((a, b) => (b.excess > a.excess ? b : a), first)
  const provisional = provisionals(figures)
  if (provisional.length === 0 || failures.length === outcomes.length) {
    return { status: "fail", detail: `${path.name}: ${worst.message}${failures.length > 1 ? ` (the worst of ${failures.length} failing corners)` : ""}` }
  }
  return {
    status: "open",
    detail: `${path.name}: passes at ${outcomes.length - failures.length} of ${outcomes.length} corners of its provisional figures, fails at the rest; the worst: ${worst.message}`,
    settledBy: [...new Set(provisional.map((f) => f.settledBy))].join("; "),
  }
}

function corners(figures: readonly Figure[]): number[][] {
  return figures.reduce<number[][]>((acc, f) => acc.flatMap((c) => bounds(f).map((v) => [...c, v])), [[]])
}

function gains(path: LevelPath, trims: readonly number[]): number[] {
  checkSweep(trims)
  return trims.map((t) => stageGain(path.network, path.from, path.to, t))
}

const db = (ratio: number): number => 20 * Math.log10(ratio)

/** `pass` when some trim gives `targetVpp` within 0.5 dB, at every corner of the provisional figures. */
export function levelReach(path: LevelPath, trims: readonly number[]): CheckResult {
  const g = gains(path, trims)
  const figures = [path.sourceVpp, path.beyondGain, path.targetVpp]
  const outcomes = corners(figures).map(([src = NaN, beyond = NaN, target = NaN]) => {
    const errors = g.map((gain) => db((src * gain * beyond) / target))
    const best = errors.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a))
    if (Math.abs(best) <= REACH_TOLERANCE_DB) return null
    const lo = Math.min(...errors)
    const hi = Math.max(...errors)
    return {
      message: `the trim range gives ${lo.toFixed(2)} to ${hi.toFixed(2)} dB against ${target.toFixed(3)} Vp-p (source ${src.toFixed(3)} Vp-p, beyond-gain ${beyond.toFixed(4)}); nearest ${best.toFixed(2)} dB, outside ${REACH_TOLERANCE_DB} dB`,
      excess: Math.abs(best) - REACH_TOLERANCE_DB,
    }
  })
  return combine(path, figures, outcomes)
}

/** `pass` when no trim drives the pin past its absolute maximum, at every corner of the provisional figures. */
export function pinSafety(path: LevelPath, trims: readonly number[]): CheckResult {
  const pin = path.pin
  if (pin === undefined) {
    throw new Error(
      `pinSafety: ${path.name} names no pin its stages could overdrive (an output path: its stages drive the jack, not a codec pin). ` +
        "Give the path a pin if one is downstream of it; the check is not passed by default",
    )
  }
  const g = gains(path, trims)
  const { absMax } = pin
  const figures = [path.sourceVpp, path.beyondGain, pin.biasV]
  const outcomes = corners(figures).map(([src = NaN, beyond = NaN, bias = NaN]) => {
    const worst = Math.max(...g)
    const half = (src / 2) * worst * beyond
    const top = bias + half
    const bottom = bias - half
    if (top <= absMax.high && bottom >= absMax.low) return null
    return {
      message: `at the trim's highest gain ${worst.toFixed(4)} the pin swings ${bottom.toFixed(3)} to ${top.toFixed(3)} V (bias ${bias.toFixed(3)} V) against ${absMax.low} to ${absMax.high.toFixed(3)} V (${absMax.source})`,
      excess: Math.max(top - absMax.high, absMax.low - bottom),
    }
  })
  return combine(path, figures, outcomes)
}
