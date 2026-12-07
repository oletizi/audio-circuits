/**
 * The h7 Seed bench board's audio jacks and bypass relays (h7 Seed prototype plan, Task 8), the full design's `jacks_byp`
 * (circuits/h7-platform/pedal/jacks-byp.ts) in through-hole parts. Rulings CR-SEED-BYPASS and CR-SEED-RELAY-DRIVER-PINS
 * in docs/h7-seed-prototype/decisions.md, on Task 4's CR-SEED-RELAY, CR-SEED-NFET and CR-SEED-RELAY-DRIVER.
 *
 * - Four NMJ6HCD2 jacks used as TS (CR-SEED-KEPT; schematic-checklist.md:151, :168), tips on IN_TIP_x and OUT_JACK_x
 *   (bypass-relay.md:90, :94), sleeves on GND; the right input's tip-normal on the left tip net, so a mono source in the
 *   left input reaches both channels (bypass-relay.md:125). **No jack ESD part**: CR-SEED-OPEN-ESD leaves that choice
 *   open, and it is not stood in for here.
 * - K_BYP_IN and K_BYP_OUT, G6K-2P-Y-DC3 (CR-SEED-RELAY), pins as bypass-relay.md:97-101 give the G6K-2F-Y: 1 coil +,
 *   8 coil -, 3 and 6 COM, 2 and 7 NC, 4 and 5 NO. The through-hole part has the same numbering and internal connections
 *   (Omron K106-E1-11 PDF p. 6, G6K-2P-Y "Terminal Arrangement/Internal Connections (BOTTOM VIEW)"). Coils from V_COIL
 *   (CR-SEED-3V3-RAILS), never Seed pin 38 (contract S-2). Coils off: each input jack joins its output jack through two
 *   NC contacts (analog.md section 8).
 * - Q_BYP, TN0702N3-G (CR-SEED-NFET), drain RELAY_DRV, source GND; its gate RELAY_GATE from RELAY_EN (contract pin 8)
 *   through R_RELAY_EN 3.9 kOhm with R_BPD 15.0 kOhm to GND, the full design's values (bypass-relay.md:113-114, R-13).
 *   The full design's Q_PFG (the power-fail override on the gate) is not carried: the prototype has no power-fail
 *   circuit to drive PF_TRIP (spec Non-goals), so nothing would switch it.
 * - Per coil, a 1N4148-TAP, anode on RELAY_DRV, cathode to a 1N5242B's cathode, the Zener's anode on V_COIL
 *   (bypass-relay.md:102; CR-SEED-RELAY-DRIVER).
 */
import { NC } from "../../../lib/model/index.ts"
import type { Network } from "../../../lib/model/index.ts"
import { block, diode, part, resistor, switchingPart } from "../../h7-platform/pedal/build.ts"
import { contractNet } from "../../h7-platform/pedal/nets.ts"
import { AUDIO_JACK_KEPT, DIODE_SIGNAL, NFET_LOGIC, RELAY_DPDT, ZENER_12V, metalFilmResistor } from "../parts.ts"

const GND = contractNet("GND")
const RELAY_EN = contractNet("RELAY_EN")
const V_COIL = "V_COIL"
const DRV = "RELAY_DRV"
const GATE = "RELAY_GATE"
const RULING = "CR-SEED-BYPASS"
const PINS = "CR-SEED-RELAY-DRIVER-PINS"

export const BYPASS_PORTS: readonly string[] = ["FX_IN_L", "FX_IN_R", "FX_OUT_L", "FX_OUT_R", RELAY_EN, V_COIL, GND]

export type RelayState = "coils off" | "coils on"

/**
 * The G6K-2P-Y's contact pairs in each state: COM 3 to NC 2 and COM 6 to NC 7 with the coil off, COM 3 to NO 4 and
 * COM 6 to NO 5 with it on (Omron K106-E1-11 PDF p. 6, G6K-2P-Y internal connections; bypass-relay.md:97).
 */
export const RELAY_CONTACTS: Readonly<Record<RelayState, ReadonlyArray<readonly [string, string]>>> = {
  "coils off": [["3", "2"], ["6", "7"]],
  "coils on": [["3", "4"], ["6", "5"]],
}

/**
 * TN0702N3-G leads on Package_TO_SOT_THT:TO-92_Inline's pads (CR-SEED-RELAY-DRIVER-PINS). The footprint numbers its pads
 * 1 to 3 left to right seen from above with the flat face toward the viewer (its silkscreen flat edge); the Supertex
 * outline DSPD-3TO92N3 (DSFP-TN0702 C080813 p. 5) numbers the leads 1 to 3 the same way in its front view, and the
 * p. 1 pin-configuration drawing labels them source, gate, drain in that order.
 */
export const NFET_PADS = { source: "1", gate: "2", drain: "3" } as const

const JACK_IN = "schematic-checklist.md:151 (AIO-01, input jacks used as TS, R, RN and SN open); CR-SEED-KEPT"
const JACK_OUT = "schematic-checklist.md:168 (AIO-18, output jacks used as TS, TN, R, RN and SN open); CR-SEED-KEPT"
const NO_ESD = "no jack ESD part: CR-SEED-OPEN-ESD is open (OWN-03's PESD12VL1BA has no through-hole form)"
const RELAY = "bypass-relay.md:97 (1 = coil +, 8 = coil -; 3 and 6 = COM; 2 and 7 = NC; 4 and 5 = NO); Omron K106-E1-11 PDF p. 6 (G6K-2P-Y, the same terminals); CR-SEED-RELAY"
const SUPPRESSOR = "bypass-relay.md:102 (diode anode on RELAY_DRV, its cathode to the Zener's cathode, the Zener's anode on the coil supply); CR-SEED-RELAY-DRIVER"

/** A TS jack: tip on `tip`, sleeve on GND, `tn` on the tip-normal; the no-plug contact only where TN carries a net. */
function tsJack(id: string, tip: string, tn: string | null, source: string) {
  const normal: ReadonlyArray<readonly [string, string]> = tn === null ? [] : [["T", "TN"]]
  return switchingPart(id, { T: tip, R: NC, S: GND, TN: tn ?? NC, RN: NC, SN: NC }, { "no plug": normal, "plug in": [] }, AUDIO_JACK_KEPT, source)
}

export function bypassBlock(): Network {
  return block([
    tsJack("j_in_l", "IN_TIP_L", null, `${JACK_IN}; bypass-relay.md:90 (IN_TIP_x); ${NO_ESD}`),
    tsJack("j_in_r", "IN_TIP_R", "IN_TIP_L", `${JACK_IN}; bypass-relay.md:125 (the right input's tip-normal joins the left tip); ${NO_ESD}`),
    tsJack("j_out_l", "OUT_JACK_L", null, `${JACK_OUT}; bypass-relay.md:94 (OUT_JACK_x); ${NO_ESD}`),
    tsJack("j_out_r", "OUT_JACK_R", null, `${JACK_OUT}; bypass-relay.md:94 (OUT_JACK_x); ${NO_ESD}`),
    part("k_byp_in", "ic", {
      "1": V_COIL, "2": "BYP_L", "3": "IN_TIP_L", "4": "FX_IN_L", "5": "FX_IN_R", "6": "IN_TIP_R", "7": "BYP_R", "8": DRV,
    }, RELAY_DPDT, `${RELAY}; bypass-relay.md:99 (K_BYP_IN, pole A = L, pole B = R); coil + on V_COIL (${RULING})`),
    part("k_byp_out", "ic", {
      "1": V_COIL, "2": "BYP_L", "3": "OUT_JACK_L", "4": "FX_OUT_L", "5": "FX_OUT_R", "6": "OUT_JACK_R", "7": "BYP_R", "8": DRV,
    }, RELAY_DPDT, `${RELAY}; bypass-relay.md:100 (K_BYP_OUT, pole A = L, pole B = R); coil + on V_COIL (${RULING})`),
    part("q_byp", "ic", { [NFET_PADS.source]: GND, [NFET_PADS.gate]: GATE, [NFET_PADS.drain]: DRV }, NFET_LOGIC,
      `bypass-relay.md:112 (Q_BYP drain RELAY_DRV, source GND); CR-SEED-NFET; pads: ${PINS}`),
    resistor("r_relay_en", "3.9k", RELAY_EN, GATE, metalFilmResistor("3K9"),
      `bypass-relay.md:113 (gate <- R_RELAY_EN 3.9k <- RELAY_EN, pin 8); bypass-relay.md:242 (3.9 kOhm 1 %, R-13); ${RULING}`),
    resistor("r_bpd", "15.0k", GATE, GND, metalFilmResistor("15K"), `bypass-relay.md:114 (gate - R_BPD 15.0k - GND); bypass-relay.md:243 (15.0 kOhm 1 %, R-13); ${RULING}`),
    diode("d_bf_in", DRV, "SUP_IN", DIODE_SIGNAL, `${SUPPRESSOR}; bypass-relay.md:244 (D_BF_IN)`),
    diode("d_bz_in", V_COIL, "SUP_IN", ZENER_12V, `${SUPPRESSOR}; bypass-relay.md:245 (D_BZ_IN)`),
    diode("d_bf_out", DRV, "SUP_OUT", DIODE_SIGNAL, `${SUPPRESSOR}; bypass-relay.md:244 (D_BF_OUT)`),
    diode("d_bz_out", V_COIL, "SUP_OUT", ZENER_12V, `${SUPPRESSOR}; bypass-relay.md:245 (D_BZ_OUT)`),
  ], BYPASS_PORTS)
}

export { coilDrive, flybackPeak } from "../bypass-drive.ts"
export type { CoilDrive, FlybackPeak } from "../bypass-drive.ts"
