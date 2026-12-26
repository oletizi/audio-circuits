/**
 * The h7 Seed stack audio-in board's parts-list conditions (`boards/h7-seed-stack-audio-in/perfboard.json`
 * `"bomConditions"`): the shared rails (`./conditions.ts`) and a bound for each part the 12.6 V rail alone refuses.
 * Values and topology are read from circuits/h7-seed-bench/blocks/audio-in.ts (the parts as the stack carries them).
 *
 * Refused by the rail, per channel (L and R are the same circuit):
 * - audio_in_r_rf 1.00 kOhm, below 1270 ohms;
 * - audio_in_rv_lvl, the 10 kOhm level trimmer, wired as a rheostat (wiper on its cw end), so it takes a current bound.
 *
 * Not refused: every other resistor is 2.2 kOhm or more and is rated over the whole rail.
 */
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import type { PartBound } from "../../../tools/bom/rail-bound.ts"
import { VA_MAX_V, sig, stackBomConditions } from "./conditions.ts"

/** docs/h7-platform/analog.md:181: the audio input's "External DC limit +/-12 V". */
const INPUT_LIMIT_V = 12

/**
 * The input node audio_in_IN_RF's smallest impedance to AC ground across the audio band, at 20 kHz, from the block's
 * values: c_rf 100 pF to GND (79.6 kOhm) in parallel with the coupling path c_in 47 nF (0.169 kOhm) + r_div_top 1.5 MOhm
 * || c_div_top 110 pF (72.3 kOhm) + c_t 160 pF || r_div_bot 1 MOhm to VMID (49.7 kOhm), about 122 kOhm, and r_pd 22 MOhm.
 * Every branch is taken at its capacitive reactance (the parallel resistors only raise the impedance), and the
 * reactances' admittances are summed: 1/79.6k + 1/122.2k + 1/22M = 20.8 uS, so 48.1 kOhm.
 */
const TWENTY_KHZ = 20e3
const reactance = (farads: number): number => 1 / (2 * Math.PI * TWENTY_KHZ * farads)
const RF_BRANCH_OHMS = reactance(100e-12)
const COUPLING_BRANCH_OHMS = reactance(47e-9) + reactance(110e-12) + reactance(160e-12)
const IN_RF_OHMS = 1 / (1 / RF_BRANCH_OHMS + 1 / COUPLING_BRANCH_OHMS + 1 / 22e6)
const RF_SIGNAL_A = INPUT_LIMIT_V / IN_RF_OHMS
/** Declared above the audio-band figure, rounded up to 1 mA: content above 20 kHz reaches the 100 pF before the
 * filter attenuates it, and 1 mA corresponds to the whole 12 V at about 12 kOhm, the 100 pF's reactance at 130 kHz. */
const RF_BOUND_A = 0.001

/** The level stage's input resistor, through which the trimmer's whole current flows (block values). */
const R_LIN_OHMS = 22e3
const LVL_A = VA_MAX_V / R_LIN_OHMS

function rfBound(side: string): PartBound {
  return {
    amps: RF_BOUND_A,
    basis:
      `between FX_IN_${side} (the input jack's tip through the bypass relay) and audio_in_IN_RF_${side}, which follows ` +
      `the jack at DC (its only DC load is r_pd 22 MOhm), so no DC voltage stands across it; it carries the current ` +
      `into IN_RF's capacitors. Judgement: the jack at the platform's ${INPUT_LIMIT_V} V external limit (analog.md:181), ` +
      `IN_RF's least impedance across the audio band ${sig(IN_RF_OHMS / 1e3)} kOhm at 20 kHz (c_rf 100 pF ` +
      `${sig(RF_BRANCH_OHMS / 1e3)} kOhm || the c_in / divider path ${sig(COUPLING_BRANCH_OHMS / 1e3)} kOhm || 22 MOhm): ` +
      `${INPUT_LIMIT_V} V / ${sig(IN_RF_OHMS / 1e3)} kOhm = ${sig(RF_SIGNAL_A * 1e3)} mA, declared at ${RF_BOUND_A * 1e3} mA ` +
      "to cover content above 20 kHz (1 mA is the whole 12 V into about 12 kOhm, the 100 pF at 130 kHz). A step onto " +
      "the jack charges 100 pF and 47 nF through it, a transient of at most 1/2 C V^2 = 3.4 uJ, not a dissipation",
  }
}

function lvlBound(side: string): PartBound {
  return {
    amps: LVL_A,
    basis:
      `the level trimmer, a rheostat between audio_in_LVL_FB_${side} and audio_in_LVL_SENSE_${side}, in series with r_lf ` +
      `15 kOhm in the inverting stage's feedback; LVL_FB meets only r_lf and the trimmer, and LVL_INV meets only r_lin, ` +
      `r_lf and the TLC2272's input (pA bias), so the trimmer carries r_lin's current. r_lin 22 kOhm runs from ` +
      `audio_in_SEL_SEED_${side} (the input follower's output through the selector header, 0 V to VA_PROTO) to LVL_INV ` +
      `(held between the same rails, saturated or not): at most ${sig(VA_MAX_V)} V (VA_PROTO, vaProtoMax) / 22 kOhm = ` +
      `${sig(LVL_A * 1e3)} mA`,
  }
}

export const bomConditions: BomConditionsExport = (): BomConditions =>
  stackBomConditions("audio-in", {
    audio_in_r_rf_l: rfBound("L"),
    audio_in_r_rf_r: rfBound("R"),
    audio_in_rv_lvl_l: lvlBound("L"),
    audio_in_rv_lvl_r: lvlBound("R"),
  })
