/**
 * The h7 Seed bench board's audio output (h7 Seed prototype plan, Task 8): per channel, the Seed-side output level stage,
 * the output selector and the common output stage. Rulings CR-SEED-AUDIO-OUT, CR-SEED-SEED-OUT-COUPLING and
 * CR-SEED-AUDIO-OUT-PARTS in docs/h7-seed-prototype/decisions.md; the level checks are `../levels.ts`, run on the
 * analysis networks of `../output-paths.ts` by tests/circuits/h7-seed-bench-audio-out.test.ts.
 *
 * Per channel x = L, R:
 * - THE SEED LEVEL STAGE, a TLC2272 unit inverting about VMID_PROTO. From the Seed's output pin (SEED_AUDIO_OUT_x,
 *   pin 18 or 19): C_SO, a 10 uF bipolar electrolytic, so our VMID_PROTO never reaches the Seed's pin whatever its
 *   revision couples the pin to, with R_SO_BLEED 1 MOhm from the pin to GND (CR-SEED-SEED-OUT-COUPLING, mirroring
 *   Task 7's CR-SEED-SEED-COUPLING); then R_OLIN 20.0 kOhm in, feedback R_OLF 36.0 kOhm plus a 20 kOhm trimmer wired
 *   as a rheostat, gain -(36 k + trim x 20 k) / 20 k = -1.80 to -2.80 over the travel. Its output is the
 *   selector's Seed-side pin, at VMID_PROTO DC through the feedback.
 * - THE SELECTOR, sel_out_x, a 1 x 3 header: pin 1 the Seed side (the level stage's output), pin 2 the centre (the
 *   common stage's input), pin 3 the codec side, CODEC_OUT_x, in the full design the difference amplifier's output.
 *   All three sit at VMID_PROTO DC: pin 1 as above; pin 3 through r_cobias_x 1 MOhm to VMID_PROTO; the centre through
 *   r_obias_x 1 MOhm to VMID_PROTO when no shunt is on. SINCE THE OWNER'S G343 the board codec's path (the bench's
 *   former blocks/codec-path.ts) is not on this board, so pin 3 reaches only r_cobias_x, and CODEC_OUT_x is this
 *   block's own net on the board (ruling R37e; CR-BENCH-G343).
 * - THE COMMON OUTPUT STAGE: a TLC2272 unit as a unity follower (U_OCOM), AC-coupled from the centre through C_OIN
 *   10 uF bipolar and biased through R_OCBIAS 100 kOhm at VBIAS_OUT, 0.421 of VA_PROTO (33 kOhm over 24 kOhm, 10 uF at
 *   the node, shared by both channels); then analog.md sections 7.3-7.4 verbatim after it: R_S 100 Ohm after the
 *   follower's feedback tap, C_O 220 pF C0G from the R_S / C_DC node to GND, C_DC 22 uF aluminium (+ toward the
 *   op-amp) to FX_OUT_x, R_B 100 kOhm from FX_OUT_x to GND.
 *   - Why a follower: the passive network alone would load the selected stage with about 9.2 kOhm at mid band, under
 *     the 10 kOhm the OPA1688's guaranteed output edge is stated at (SBOS724A, analog.md:119; the Task 6 carry); the
 *     follower's input network presents about 100 kOhm instead. It is non-inverting, so the board path keeps the
 *     full design's polarity (analog.md:198).
 *   - Why biased below VMID_PROTO: a follower's input stops 1.5 V under its supply (SLOS190H p. 5) while its output
 *     reaches within 0.15 V of GND (p. 8), so a follower centred on VA_PROTO / 2 would clip first at the top, at
 *     5.31 Vp-p at a 9 V adapter; centred at 0.421 VA_PROTO it balances the two limits (`biasedFollowerVpp`,
 *     `../output-paths.ts`). The coupling keeps the centre itself at VMID_PROTO, as the selector requires.
 *
 * Inversions from the Seed's codec pin to the jack: one (the level stage). With the input side's one (Task 7's level
 * stage) the Seed path inverts twice jack to jack; docs/h7-seed-prototype/firmware-notes.md states it.
 */
import type { Network } from "../../../lib/model/index.ts"
import { block, capacitor, dualOpamp, part, potentiometer, resistor } from "../../h7-platform/pedal/build.ts"
import { PROTOTYPE_RESERVED_NETS } from "../../h7-platform/interface-check.ts"
import { contractNet } from "../../h7-platform/pedal/nets.ts"
import {
  BULK_10U, C0G_220P, CERAMIC_100N, DC_BLOCK_CAPACITOR, OPAMP_DUAL, SEED_COUPLING_10U, SELECTOR_HEADER, TRIMMER_20K,
  metalFilmResistor,
} from "../parts.ts"

const GND = contractNet("GND")
const VA = "VA_PROTO"
const VMID = "VMID_PROTO"
/** The common output stage's bias, block-private. */
export const VBIAS_OUT = "VBIAS_OUT"
/** VBIAS_OUT's divider, ohms: r_vbo_top from VA_PROTO, r_vbo_bot to GND. */
export const VBIAS_OUT_DIVIDER = { topOhms: 33e3, bottomOhms: 24e3 } as const
const RULING = "CR-SEED-AUDIO-OUT"
const COUPLING = "CR-SEED-SEED-OUT-COUPLING"
const PARTS = "CR-SEED-AUDIO-OUT-PARTS"

function seedPin(x: "L" | "R"): string {
  const net = PROTOTYPE_RESERVED_NETS[x === "L" ? 18 : 19]
  if (net === undefined) {
    throw new Error("circuits/h7-platform/interface-check.ts PROTOTYPE_RESERVED_NETS has no net for pin 18 or 19; the Seed output pins are named there, not here")
  }
  return net
}

/** One channel's nets, so tests and the analysis networks name them from here rather than retyping them. */
export function audioOutNets(x: "L" | "R") {
  return {
    /** The Seed's output pin, 18 or 19. */
    header: seedPin(x),
    /** C_SO's stage side: R_OLIN's input. */
    coupled: `OLVL_IN_${x}`,
    inv: `OLVL_INV_${x}`, fb: `OLVL_FB_${x}`,
    /** The level stage's output: the selector's Seed-side pin. */
    seedSide: `SEL_OUT_SEED_${x}`,
    /** The selector's centre: the common stage's input. */
    common: `OUT_COMMON_${x}`,
    codecSide: `CODEC_OUT_${x}`,
    /** The follower's input, after C_OIN. */
    followerIn: `OCOM_IN_${x}`,
    /** The follower's output, the feedback tap R_S follows. */
    oa: `OUT_OA_${x}`,
    /** The R_S / C_DC node. */
    s: `OUT_S_${x}`,
    fx: `FX_OUT_${x}`,
  } as const
}

export const AUDIO_OUT_PORTS: readonly string[] = [
  seedPin("L"), seedPin("R"), "CODEC_OUT_L", "CODEC_OUT_R", "FX_OUT_L", "FX_OUT_R", VA, VMID, GND,
]

function channel(x: "L" | "R") {
  const n = audioOutNets(x)
  const lc = x.toLowerCase()
  const S73 = "analog.md:207 (section 7.3)"
  const S74 = "analog.md:211 (section 7.4)"
  return [
    capacitor(`c_so_${lc}`, "10u", n.header, n.coupled, SEED_COUPLING_10U,
      `${COUPLING}: bipolar, so our VMID_PROTO never reaches the Seed's output pin and no polarity rests on Rev7's unpublished pin bias; CR-SEED-AUDIO-IN-PARTS (UES1H100MPM)`),
    resistor(`r_so_bleed_${lc}`, "1M", n.header, GND, metalFilmResistor("1M"), `${COUPLING}: holds the pin's side of C_SO at a DC level with no Seed fitted`),
    resistor(`r_olin_${lc}`, "20.0k", n.coupled, n.inv, metalFilmResistor("20K"), `${RULING}: the Seed output level stage's input resistor; ${PARTS}`),
    resistor(`r_olf_${lc}`, "36.0k", n.inv, n.fb, metalFilmResistor("36K"), `${RULING}: the level stage's fixed feedback; ${PARTS}`),
    potentiometer(`rv_olvl_${lc}`, "20k", { ccw: n.fb, wiper: n.seedSide, cw: n.seedSide }, TRIMMER_20K,
      `${RULING}: the output level trimmer, a rheostat in the feedback; ${PARTS}`),
    part(`sel_out_${lc}`, "connector", { "1": n.seedSide, "2": n.common, "3": n.codecSide }, SELECTOR_HEADER,
      `spec "What each selector pin carries" (output selectors); plan Task 8 (pin 1 Seed side, 2 centre, 3 codec side, as Task 7); CR-SEED-HEADERS`),
    resistor(`r_cobias_${lc}`, "1M", n.codecSide, VMID, metalFilmResistor("1M"),
      `${RULING}: holds the codec-side pin at VMID_PROTO when the difference amplifier is not fitted (spec "both outer pins of a selector sit at the same DC level")`),
    resistor(`r_obias_${lc}`, "1M", n.common, VMID, metalFilmResistor("1M"),
      `${RULING}: holds the centre at VMID_PROTO with no shunt on, so fitting a shunt puts no DC step on C_OIN`),
    capacitor(`c_oin_${lc}`, "10u", n.common, n.followerIn, SEED_COUPLING_10U,
      `${RULING}: couples the centre (VMID_PROTO) to the follower (VBIAS_OUT); bipolar, since the sign across it reverses as the rails come up; CR-SEED-AUDIO-IN-PARTS (UES1H100MPM)`),
    resistor(`r_ocbias_${lc}`, "100k", n.followerIn, VBIAS_OUT, metalFilmResistor("100K"), `${RULING}: biases the follower at VBIAS_OUT; ${PARTS}`),
    resistor(`r_s_${lc}`, "100", n.oa, n.s, metalFilmResistor("100R"), `${S74}: R_S 100 Ohm in series after the feedback tap; schematic-checklist.md:166 (AIO-16); ${PARTS}`),
    capacitor(`c_o_${lc}`, "220p", n.s, GND, C0G_220P, `${S74}: C_O 220 pF C0G from the R_S/C_DC node to GND; schematic-checklist.md:166 (AIO-16); ${PARTS}`),
    capacitor(`c_dc_${lc}`, "22u", n.s, n.fx, DC_BLOCK_CAPACITOR,
      `${S73}: C_DC 22 uF aluminium, + toward the op-amp; schematic-checklist.md:167 (AIO-17); CR-SEED-DC-BLOCK (UPJ1V220MDD)`),
    resistor(`r_b_${lc}`, "100k", n.fx, GND, metalFilmResistor("100K"), `${S73}: R_B 100 kOhm holds the jack at 0 V DC; schematic-checklist.md:167 (AIO-17); ${PARTS}`),
  ]
}

function decoupling(id: string) {
  return [
    capacitor(`c_${id}_hf`, "100n", VA, GND, CERAMIC_100N, "schematic-checklist.md:132 (PWR-11, V+ with 100 nF + 10 uF to GND); CR-SEED-SUPPLY-PASSIVES"),
    capacitor(`c_${id}_bulk`, "10u", VA, GND, BULK_10U, "schematic-checklist.md:132 (PWR-11); CR-SEED-SUPPLY-PASSIVES"),
  ]
}

export function audioOutBlock(): Network {
  const l = audioOutNets("L")
  const r = audioOutNets("R")
  return block([
    ...channel("L"),
    ...channel("R"),
    dualOpamp("u_olvl", { "in+": VMID, "in-": l.inv, out: l.seedSide }, { "in+": VMID, "in-": r.inv, out: r.seedSide },
      { "v+": VA, "v-": GND }, OPAMP_DUAL,
      `${RULING}; CR-SEED-OPAMP; on VA_PROTO (CR-SEED-VA-PROTO, VA_ALLOCATION: the Seed output level stages' dual); A = L, B = R (schematic-checklist.md:149)`),
    ...decoupling("uolvl"),
    dualOpamp("u_ocom", { "in+": l.followerIn, "in-": l.oa, out: l.oa }, { "in+": r.followerIn, "in-": r.oa, out: r.oa },
      { "v+": VA, "v-": GND }, OPAMP_DUAL,
      `${RULING}; CR-SEED-OPAMP; on VA_PROTO (VA_ALLOCATION: the common output stage's dual), unity followers; A = L, B = R`),
    ...decoupling("uocom"),
    resistor("r_vbo_top", VBIAS_OUT_DIVIDER.topOhms, VA, VBIAS_OUT, metalFilmResistor("33K"), `${RULING}: VBIAS_OUT = 24 / 57 of VA_PROTO, 0.421; ${PARTS}`),
    resistor("r_vbo_bot", VBIAS_OUT_DIVIDER.bottomOhms, VBIAS_OUT, GND, metalFilmResistor("24K"), `${RULING}: VBIAS_OUT's lower leg; ${PARTS}`),
    capacitor("c_vbo", "10u", VBIAS_OUT, GND, BULK_10U, `${RULING}: VBIAS_OUT's filter, 10 uF into 13.9 kOhm (1.1 Hz); CR-SEED-SUPPLY-PASSIVES`),
  ], AUDIO_OUT_PORTS)
}
