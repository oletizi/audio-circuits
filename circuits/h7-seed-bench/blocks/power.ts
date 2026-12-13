/**
 * The h7 Seed bench board's power entry and supplies (h7 Seed prototype plan, Task 5). Rulings in
 * docs/h7-seed-prototype/decisions.md: CR-SEED-POWER-ENTRY, CR-SEED-3V3-RAILS, CR-SEED-VA-PROTO and
 * CR-SEED-SUPPLY-PASSIVES (this task), on Task 4's part choices (CR-SEED-SUPPLIES, CR-SEED-REVERSE-DIODE,
 * CR-SEED-DC-JACK, CR-SEED-OPAMP). The figures they are checked against are in `../supplies.ts`.
 *
 * - J_DC, the PJ-057AH: pad 1 the centre pin on GND, pad 2 the sleeve on +V ("centre pin GND, sleeve +V",
 *   schematic-checklist.md:117, PWR-01; layout-carry-forward.md:73), pad 3 the switched contact unused. **On the bench
 *   it is off the board** (bench plan Task 3): the junction `jn_9v` (+9V on the jack's +V, VIN_JACK; GND) in
 *   `../junctions.ts` takes its place, and the jack itself is in `../off-board.ts`.
 * - Two 1N5819s from the jack's +V, one per branch, as the full design has one Schottky per branch
 *   (power.md:26, D_AIN and D_MIN): d_mod to VIN_MOD, the Seed's VIN (contract pin 39, S-1), and d_9v to
 *   VIN_9V, every other supply. Separate diodes keep VIN_9V's capacitors from back-feeding VIN_MOD
 *   (architecture.md:291, rule 6).
 * - u_3v3, the R-78E3.3-0.5 on VIN_9V (CR-SEED-SUPPLIES): one 3.3 V rail, never Seed pin 38 (contract S-2),
 *   reaching V_COIL, V_LED, V_MIDI and 3V3_PU through one 0 ohm link each (CR-SEED-3V3-RAILS). No dummy load.
 * - u_va, the LM2940CT-12 on VIN_9V: VA_PROTO, never above 12.6 V, under the TLC2272's 16 V
 *   (CR-SEED-VA-PROTO), with its COUT and a 2.2 kOhm minimum load.
 * - VMID_PROTO: VA_PROTO / 2 from 2 x 100 kOhm with 10 uF at the node, buffered by a TLC2272 unit through
 *   10.0 kOhm, as the full design's U_VMID (schematic-checklist.md:130-132, PWR-09 to PWR-11; analog.md:148-149).
 */
import type { Network } from "../../../lib/model/index.ts"
import { block, capacitor, diode, dualOpamp, part, resistor } from "../../h7-platform/pedal/build.ts"
import { contractNet } from "../../h7-platform/pedal/nets.ts"
import { junctionsOf } from "../junctions.ts"
import {
  BULK_10U, CERAMIC_100N, JUMPER_0R, OPAMP_DUAL, REGULATOR_3V3, REGULATOR_VA, SCHOTTKY_POWER,
  VA_OUTPUT_CAPACITOR, metalFilmResistor,
} from "../parts.ts"

const GND = contractNet("GND")
const VIN_MOD = contractNet("VIN_MOD")
const VIN_9V = "VIN_9V"
const V_COIL = "V_COIL"
const V_LED = "V_LED"
const V_MIDI = "V_MIDI"
const V_PU = "3V3_PU"
const VA = "VA_PROTO"
const VMID = "VMID_PROTO"

/** The block's private nets, named so a test can find them. */
export const POWER_NETS = {
  jack: "VIN_JACK",
  rail3v3: "3V3_PROTO",
  vmidDivider: "VMID_DIV",
  vmidBufferIn: "VMID_BUF_IN",
  vmidSpare: "VMID_SPARE",
} as const

const ENTRY = "CR-SEED-POWER-ENTRY"
const RAILS = "CR-SEED-3V3-RAILS"
const VAR = "CR-SEED-VA-PROTO"
const PASSIVES = "CR-SEED-SUPPLY-PASSIVES"
const SNVS769J = "TI SNVS769J"
const RECOM = "RECOM R-78E-0.5 REV. 9/2025"

export function powerBlock(): Network {
  const { jack, rail3v3, vmidDivider, vmidBufferIn, vmidSpare } = POWER_NETS
  return block([
    ...junctionsOf("power"),
    diode("d_mod", jack, VIN_MOD, SCHOTTKY_POWER,
      `${ENTRY}; CR-SEED-REVERSE-DIODE; spec Decisions ("a series reverse-polarity diode"); power.md:26 (D_MIN, the module branch); contract pin 39 VIN_MOD, S-1`),
    diode("d_9v", jack, VIN_9V, SCHOTTKY_POWER,
      `${ENTRY}; CR-SEED-REVERSE-DIODE; power.md:26 (one Schottky per branch); architecture.md:291 (rule 6, VIN_MOD never back-fed)`),
    capacitor("c_vin", "10u", VIN_9V, GND, BULK_10U,
      `${PASSIVES}; ${SNVS769J} p. 15 Fig. 26 (C1, required if the regulator is far from the supply filter); ${RECOM} p. I-4 (C1, optional)`),
    capacitor("c_vin_hf", "100n", VIN_9V, GND, CERAMIC_100N, `${PASSIVES}; ${SNVS769J} p. 15 Fig. 26 (C1 0.47 uF beside the 10 uF)`),

    part("u_3v3", "ic", { "1": VIN_9V, "2": GND, "3": rail3v3 }, REGULATOR_3V3,
      `CR-SEED-SUPPLIES; ${RAILS}; ${RECOM} p. I-3 (pin 1 +Vin, 2 GND, 3 +Vout); contract S-2 (never Seed pin 38)`),
    capacitor("c_3v3_hf", "100n", rail3v3, GND, CERAMIC_100N, `${RAILS}; ${RECOM} p. I-1 note 4 (ripple measured with 100 nF MLCC across the output)`),
    capacitor("c_3v3_bulk", "10u", rail3v3, GND, BULK_10U, `${RAILS}; ${RECOM} p. I-4 (C2 10 uF, optional); p. I-1 (220 uF max. capacitive load)`),
    resistor("r_link_coil", "0", rail3v3, V_COIL, JUMPER_0R, `${RAILS} (the relay coils, Task 8)`),
    resistor("r_link_led", "0", rail3v3, V_LED, JUMPER_0R, `${RAILS} (the LEDs, Task 9)`),
    resistor("r_link_midi", "0", rail3v3, V_MIDI, JUMPER_0R, `${RAILS} (the MIDI OUT loop, Task 9)`),
    resistor("r_link_pu", "0", rail3v3, V_PU, JUMPER_0R, `${RAILS}; controller ruling C (3V3_PU, the six button pull-ups, Task 9)`),

    part("u_va", "ic", { "1": VIN_9V, "2": GND, "3": VA }, REGULATOR_VA,
      `${VAR}; CR-SEED-SUPPLIES (the clamp under 16 V); ${SNVS769J} p. 3 (TO-220 NDE: 1 IN, 2 GND, 3 OUT)`),
    capacitor("c_va_out", "100u", VA, GND, VA_OUTPUT_CAPACITOR,
      `${VAR}; ${SNVS769J} p. 15 section 8.1 (COUT >= 22 uF, ESR 100 mOhm to 1 ohm), p. 16 Fig. 27`),
    resistor("r_va_load", "2.2k", VA, GND, metalFilmResistor("2K2"),
      `${VAR}; ${SNVS769J} p. 7 section 6.7 (the output row is stated for 5 mA <= IOUT)`),

    resistor("r_vmid_top", "100k", VA, vmidDivider, metalFilmResistor("100K"),
      `${VAR}; schematic-checklist.md:130 (PWR-09, 2 x 100 kOhm); 1 % (CR-SEED-PASSIVES)`),
    resistor("r_vmid_bottom", "100k", vmidDivider, GND, metalFilmResistor("100K"),
      `${VAR}; schematic-checklist.md:130 (PWR-09, 2 x 100 kOhm); 1 % (CR-SEED-PASSIVES)`),
    capacitor("c_vmid", "10u", vmidDivider, GND, BULK_10U, `${PASSIVES}; analog.md:148 (10 uF at the node)`),
    resistor("r_vmid_in", "10k", vmidDivider, vmidBufferIn, metalFilmResistor("10K"),
      `${VAR}; schematic-checklist.md:131 (PWR-10, 10.0 kOhm 1 %); analog.md:149`),
    dualOpamp("u_vmid",
      { "in+": vmidBufferIn, "in-": VMID, out: VMID },
      { "in+": vmidBufferIn, "in-": vmidSpare, out: vmidSpare },
      { "v+": VA, "v-": GND }, OPAMP_DUAL,
      `${VAR}; CR-SEED-OPAMP; CR-SEED-SUPPLIES (VMID_PROTO buffered by one TLC2272 unit); schematic-checklist.md:131 (PWR-10, unity follower, no output capacitor); unit B a follower on the same node, driving nothing`),
    capacitor("c_vmid_hf", "100n", VA, GND, CERAMIC_100N, `${PASSIVES}; schematic-checklist.md:132 (PWR-11, 100 nF + 10 uF)`),
    capacitor("c_vmid_bulk", "10u", VA, GND, BULK_10U, `${PASSIVES}; schematic-checklist.md:132 (PWR-11, 100 nF + 10 uF)`),
  ], [VIN_9V, VIN_MOD, V_COIL, V_LED, V_MIDI, V_PU, VA, VMID, GND])
}
