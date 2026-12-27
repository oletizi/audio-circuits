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
import type {
  BoardRequirements, BoardRequirementsExport, Constraint, PositionRequirement,
} from "../../../tools/bom/requirements.ts"
import {
  BLOCKS, VA_MAX_V, busPositions, constrained, envelope, footprintOnly, role, sig, stackBomConditions, stackRequirements,
  tlc2272a,
} from "./conditions.ts"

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

// ---- Parts-selection requirements (plan Task 9; spec sections 2, 2b) ------------------------------------------------

const B = `${BLOCKS}/audio-in.ts`
/** The model's own citation for C1 and C_T, verbatim (audio-in.ts:80, S64). */
const S64 = "analog.md:171 (section 6.4, C0G +/-2 % or tighter)"
const C0G_ONLY = (source: string): Constraint => ({ kind: "dielectric", allowed: ["C0G"], source })
/** Not polarised: the bipolar electrolytic the model fits, or any other non-polar dielectric the role allows. */
const NON_POLAR = (source: string): Constraint => ({
  kind: "dielectric", allowed: ["C0G", "film", "bipolar-electrolytic"], source,
})

function channel(x: "l" | "r"): Readonly<Record<string, PositionRequirement>> {
  const ch = x === "l" ? "left" : "right"
  return {
    [`audio_in_r_rf_${x}`]: role("audio-coupling",
      `${B}:83: R_RF 1.0 kOhm in series from the ${ch} tip; with C_RF a 959 kHz corner (analog.md:167), and the ` +
        "fast-edge current limit (analog.md:182): no figure rests on its tolerance"),
    [`audio_in_c_rf_${x}`]: constrained("audio-precision",
      `${B}:84: C_RF 100 pF to GND, the RF filter in the audio path; part of the input's 166 pF per channel that sets ` +
        "the 20 kHz loss from a 10 kOhm source (analog.md:167)", [
        C0G_ONLY(`${B}:84 and analog.md:167 (section 6.3): C_RF 100 pF C0G (OWN-02)`),
      ]),
    [`audio_in_r_pd_${x}`]: role("audio-coupling",
      `${B}:85: R_PD 22 MOhm keeps C_IN charged with no plug (analog.md:163); bias only`),
    [`audio_in_c_in_${x}`]: constrained("audio-coupling",
      `${B}:86: C_IN 47 nF, the input coupling capacitor (corner 1.35 Hz, analog.md:168)`, [
        C0G_ONLY(`analog.md:168 (section 6.3): C_IN 47 nF C0G, "C0G because it sees signal plus DC"`),
        { kind: "tolerance", maxPercent: 5, source: "analog.md:190 (section 6.7): the passband's worst corner takes C_IN +/-5 %" },
      ]),
    [`audio_in_r_div_top_${x}`]: role("audio-precision",
      `${B}:87: R1 1.50 MOhm, the compensated divider's top leg; its ratio 0.40000 sets the follower's level ` +
        "(analog.md:163) and must match C1/C_T (analog.md:172); 1 % here (CR-SEED-AUDIO-IN)"),
    [`audio_in_c_div_top_${x}`]: constrained("audio-precision",
      `${B}:88: C1 110 pF across R1, the divider's compensation`, [
        { kind: "tolerance", maxPercent: 2, source: S64 },
        C0G_ONLY(S64),
      ]),
    [`audio_in_r_div_bot_${x}`]: role("audio-precision",
      `${B}:89: R2 1.00 MOhm, the divider's lower leg to VMID_PROTO; as R1`),
    [`audio_in_c_t_${x}`]: constrained("audio-precision", `${B}:90: C_T 160 pF from node T to GND, the divider's compensation`, [
      { kind: "tolerance", maxPercent: 2, source: S64 },
      C0G_ONLY(S64),
    ]),
    [`audio_in_sel_in_${x}`]: footprintOnly(
      `${B}:91-92: the ${ch} input selector, a 1 x 3 header taking a 2.54 mm shunt; pins, rows and pitch are all it needs`),
    [`audio_in_r_cbias_${x}`]: role("audio-coupling",
      `${B}:93-94: holds the selector's codec-side pin at VMID_PROTO when unselected; bias only`),
    [`audio_in_r_lin_${x}`]: role("audio-precision", `${B}:95: the Seed level stage's input resistor, which sets its gain (${B}:21-23)`),
    [`audio_in_r_lf_${x}`]: role("audio-precision", `${B}:96: the level stage's fixed feedback, which sets its gain (${B}:21-23)`),
    [`audio_in_rv_lvl_${x}`]: envelope("PT6KV-103A2020",
      `${B}:97-98: the ${ch} level trimmer, a 10 kOhm rheostat in the gain feedback, Piher PT6 on the RM-065 pattern ` +
        "(circuits/h7-seed-bench/parts.ts:193)", true),
    [`audio_in_r_s_${x}`]: role("audio-coupling",
      `${B}:99-100: R_S 2.2 kOhm inside the loop, so it does not set the gain (${B}:23-25); it bounds the Seed pin's ` +
        "current when overdriven"),
    [`audio_in_c_seed_${x}`]: constrained("audio-coupling",
      `${B}:101-102: C_SEED 10 uF, coupling the level stage to the Seed's input pin`, [
        NON_POLAR(`${B}:101-102 (CR-SEED-SEED-COUPLING): "bipolar, so its polarity does not rest on the Seed's ` +
          "unpublished pin bias (Rev7)\"; docs/h7-seed-prototype/decisions.md:846 (\"Bipolar, not polarised\")"),
      ]),
    [`audio_in_r_seed_bleed_${x}`]: role("audio-coupling",
      `${B}:103-104: holds the Seed pin's side of C_SEED at 0 V with no Seed fitted; bias only`),
  }
}

export const bomRequirements: BoardRequirementsExport = (): BoardRequirements =>
  stackRequirements({
    ...channel("l"),
    ...channel("r"),
    audio_in_u_in: tlc2272a(`${B}:121-123: U_IN, the two input followers (analog.md:172)`),
    audio_in_u_lvl: tlc2272a(`${B}:125-127: the two Seed input level stages`),
    audio_in_c_uin_hf: role("supply", `${B}:110: U_IN's V+ 100 nF (PWR-11)`),
    audio_in_c_uin_bulk: role("supply", `${B}:111: U_IN's V+ 10 uF (PWR-11)`),
    audio_in_c_ulvl_hf: role("supply", `${B}:110: U_LVL's V+ 100 nF (PWR-11)`),
    audio_in_c_ulvl_bulk: role("supply", `${B}:111: U_LVL's V+ 10 uF (PWR-11)`),
    ...busPositions("audio_in"),
  }, [])
