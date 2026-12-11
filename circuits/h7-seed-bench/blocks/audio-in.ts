/**
 * The h7 Seed bench board's audio input (h7 Seed prototype plan, Task 7): per channel, the common input stage, the
 * input selector and the Seed-side level stage. Rulings CR-SEED-AUDIO-IN, CR-SEED-AUDIO-IN-PARTS and
 * CR-SEED-REV7-PROVISIONAL in docs/h7-seed-prototype/decisions.md; the level figures and checks are
 * `../levels.ts`, run by tests/circuits/h7-seed-bench-audio-in.test.ts.
 *
 * Per channel x = L, R:
 * - THE COMMON INPUT STAGE, the full design's input stage up to its follower (analog.md sections 6.2-6.4), values
 *   verbatim: R_RF 1.0 kOhm from the jack's FX_IN_x, C_RF 100 pF and R_PD 22 MOhm to GND; C_IN 47 nF; the
 *   compensated 0.40000 divider R1 1.50 MOhm with C1 110 pF across it, and R2 1.00 MOhm to VMID_PROTO with C_T
 *   160 pF to GND at node T; a TLC2272 unit as the follower (U_IN). R2 returns to VMID_PROTO, not VMID_x
 *   (CR-SEED-VA-PROTO's one mid-rail). The divider is kept because the TLC2272's input stops 1.5 V under its
 *   supply: the follower then sees 3.05 Vp-p at full scale, not 7.63 (CR-SEED-VA-PROTO, the input headroom).
 * - THE SELECTOR, sel_in_x, a 1 x 3 header: pin 1 the Seed side (the level stage's input), pin 2 the centre (the
 *   follower's output), pin 3 the codec side, CODEC_IN_x, which in the full design is the + side of C_AC in the ADC
 *   driver. All three sit at VMID_PROTO DC: the centre as the follower of a node biased to it, pin 1 through the
 *   level stage's input resistor to its virtual node at VMID_PROTO, pin 3 through r_cbias_x 1 MOhm to VMID_PROTO.
 *   VMID_PROTO is above VBIAS_x (5V_A / 2), so C_AC's polarity holds where the ADC driver is fitted.
 *   SINCE THE OWNER'S G343 the board codec's path (the bench's former blocks/codec-path.ts) is not on this board, so pin 3
 *   reaches only r_cbias_x, and CODEC_IN_x is this block's own net on the board (ruling R37e; CR-BENCH-G343).
 * - THE SEED LEVEL STAGE, a TLC2272 unit inverting about VMID_PROTO: R_LIN 22.0 kOhm in, feedback R_LF 15.0 kOhm
 *   plus a 10 kOhm trimmer wired as a rheostat, gain -(15 k + trim x 10 k) / 22 k = -0.682 to -1.136 over the
 *   travel. R_S 2.2 kOhm in series, INSIDE the loop (the feedback is taken at LVL_SENSE_x, after R_S), so it does not
 *   change the gain and it bounds the current into the Seed's codec pin when the stage is overdriven
 *   (CR-SEED-SEED-OVERDRIVE, `../overdrive.ts`). Then C_SEED, a 10 uF bipolar electrolytic, to the Seed pin
 *   (SEED_AUDIO_IN_x, pin 16 or 17), with R_SEED_BLEED 1 MOhm from the pin to GND: our VMID_PROTO DC never reaches
 *   the Seed, whatever its revision couples the pin to (CR-SEED-SEED-COUPLING). One inversion, as the board path
 *   has one (U_ADC), so both paths reach their codec with the same polarity.
 */
import type { Network } from "../../../lib/model/index.ts"
import { block, capacitor, dualOpamp, part, potentiometer, resistor } from "../../h7-platform/pedal/build.ts"
import { PROTOTYPE_RESERVED_NETS } from "../../h7-platform/interface-check.ts"
import { contractNet } from "../../h7-platform/pedal/nets.ts"
import {
  BULK_10U, C0G_100P, C0G_110P, C0G_160P, C0G_47N, CERAMIC_100N, OPAMP_DUAL, RESISTOR_22M, SEED_COUPLING_10U, SELECTOR_HEADER, TRIMMER_10K,
  metalFilmResistor,
} from "../parts.ts"

const GND = contractNet("GND")
const VA = "VA_PROTO"
const VMID = "VMID_PROTO"
const RULING = "CR-SEED-AUDIO-IN"
const PARTS = "CR-SEED-AUDIO-IN-PARTS"

function seedPin(x: "L" | "R"): string {
  const net = PROTOTYPE_RESERVED_NETS[x === "L" ? 16 : 17]
  if (net === undefined) {
    throw new Error("circuits/h7-platform/interface-check.ts PROTOTYPE_RESERVED_NETS has no net for pin 16 or 17; the Seed input pins are named there, not here")
  }
  return net
}

/** One channel's nets, so tests and the level paths name them from here rather than retyping them. */
export function audioInNets(x: "L" | "R") {
  return {
    jack: `FX_IN_${x}`, rf: `IN_RF_${x}`, ac: `IN_AC_${x}`, t: `IN_T_${x}`,
    /** The follower's output: the selector's centre. */
    common: `IN_COMMON_${x}`,
    /** The selector's Seed-side pin: the level stage's input. */
    seedSide: `SEL_SEED_${x}`,
    codecSide: `CODEC_IN_${x}`,
    inv: `LVL_INV_${x}`, fb: `LVL_FB_${x}`,
    /** The level stage's op-amp output, before R_S. */
    levelOut: `LVL_OUT_${x}`,
    /** After R_S, where the feedback is taken: C_SEED's stage side. */
    sense: `LVL_SENSE_${x}`,
    /** The Seed's input pin, 16 or 17. */
    header: seedPin(x),
  } as const
}

export const AUDIO_IN_PORTS: readonly string[] = [
  "FX_IN_L", "FX_IN_R", "CODEC_IN_L", "CODEC_IN_R", seedPin("L"), seedPin("R"), VA, VMID, GND,
]

function channel(x: "L" | "R") {
  const n = audioInNets(x)
  const lc = x.toLowerCase()
  const S63 = "analog.md:165 (section 6.3)"
  const S64 = "analog.md:171 (section 6.4, C0G +/-2 % or tighter)"
  const S62 = "analog.md:163 (section 6.2)"
  return [
    resistor(`r_rf_${lc}`, "1.0k", n.jack, n.rf, metalFilmResistor("1K"), `${S63}: R_RF 1.0 kOhm in series from the tip; ${PARTS}`),
    capacitor(`c_rf_${lc}`, "100p", n.rf, GND, C0G_100P, `${S63}: C_RF 100 pF C0G to GND (OWN-02); ${PARTS}`),
    resistor(`r_pd_${lc}`, "22M", n.rf, GND, RESISTOR_22M, `${S62}: R_PD 22 MOhm at the jack side of C_IN; ${PARTS}`),
    capacitor(`c_in_${lc}`, "47n", n.rf, n.ac, C0G_47N, `${S63}: C_IN 47 nF C0G 50 V; ${PARTS}`),
    resistor(`r_div_top_${lc}`, "1.50M", n.ac, n.t, metalFilmResistor("1M5"), `${S62}: R1 1.50 MOhm (0.1 % in the full design, 1 % here: ${RULING})`),
    capacitor(`c_div_top_${lc}`, "110p", n.ac, n.t, C0G_110P, `${S64}: C1 110 pF across R1; ${PARTS}`),
    resistor(`r_div_bot_${lc}`, "1.00M", n.t, VMID, metalFilmResistor("1M"), `${S62}: R2 1.00 MOhm to VMID_x, here VMID_PROTO (${RULING}; CR-SEED-VA-PROTO)`),
    capacitor(`c_t_${lc}`, "160p", n.t, GND, C0G_160P, `${S64}: C_T 160 pF from node T to GND; ${PARTS}`),
    part(`sel_in_${lc}`, "connector", { "1": n.seedSide, "2": n.common, "3": n.codecSide }, SELECTOR_HEADER,
      `spec "What each selector pin carries" (input selectors); plan Task 7 (pin 1 Seed side, 2 centre, 3 codec side); CR-SEED-HEADERS`),
    resistor(`r_cbias_${lc}`, "1M", n.codecSide, VMID, metalFilmResistor("1M"),
      `${RULING}: holds the codec-side pin at VMID_PROTO when unselected (spec "both outer pins of a selector sit at the same DC level")`),
    resistor(`r_lin_${lc}`, "22.0k", n.seedSide, n.inv, metalFilmResistor("22K"), `${RULING}: the Seed level stage's input resistor`),
    resistor(`r_lf_${lc}`, "15.0k", n.inv, n.fb, metalFilmResistor("15K"), `${RULING}: the level stage's fixed feedback`),
    potentiometer(`rv_lvl_${lc}`, "10k", { ccw: n.fb, wiper: n.sense, cw: n.sense }, TRIMMER_10K,
      `${RULING}: the level trimmer, a rheostat in the feedback, taken after R_S; ${PARTS}`),
    resistor(`r_s_${lc}`, "2.2k", n.levelOut, n.sense, metalFilmResistor("2K2"),
      `${RULING}; CR-SEED-SEED-OVERDRIVE: R_S inside the loop, bounding the Seed codec pin's current when overdriven`),
    capacitor(`c_seed_${lc}`, "10u", n.sense, n.header, SEED_COUPLING_10U,
      "CR-SEED-SEED-COUPLING: bipolar, so its polarity does not rest on the Seed's unpublished pin bias (Rev7)"),
    resistor(`r_seed_bleed_${lc}`, "1M", n.header, GND, metalFilmResistor("1M"),
      "CR-SEED-SEED-COUPLING: holds the Seed pin's side of C_SEED at a DC level with no Seed fitted"),
  ]
}

function decoupling(id: string) {
  return [
    capacitor(`c_${id}_hf`, "100n", VA, GND, CERAMIC_100N, "schematic-checklist.md:132 (PWR-11, V+ with 100 nF + 10 uF to GND); CR-SEED-SUPPLY-PASSIVES"),
    capacitor(`c_${id}_bulk`, "10u", VA, GND, BULK_10U, "schematic-checklist.md:132 (PWR-11); CR-SEED-SUPPLY-PASSIVES"),
  ]
}

export function audioInBlock(): Network {
  const l = audioInNets("L")
  const r = audioInNets("R")
  return block([
    ...channel("L"),
    ...channel("R"),
    dualOpamp("u_in", { "in+": l.t, "in-": l.common, out: l.common }, { "in+": r.t, "in-": r.common, out: r.common },
      { "v+": VA, "v-": GND }, OPAMP_DUAL,
      `analog.md:172 (U_IN, a unity follower); CR-SEED-OPAMP; on VA_PROTO (CR-SEED-VA-PROTO, VA_ALLOCATION: the common input stage's dual); A = L, B = R (schematic-checklist.md:149)`),
    ...decoupling("uin"),
    dualOpamp("u_lvl", { "in+": VMID, "in-": l.inv, out: l.levelOut }, { "in+": VMID, "in-": r.inv, out: r.levelOut },
      { "v+": VA, "v-": GND }, OPAMP_DUAL,
      `${RULING}; CR-SEED-OPAMP; on VA_PROTO (VA_ALLOCATION: the Seed input level stages' dual); A = L, B = R`),
    ...decoupling("ulvl"),
  ], AUDIO_IN_PORTS)
}
