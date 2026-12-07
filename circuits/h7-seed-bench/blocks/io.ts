/**
 * The h7 Seed bench board's I/O (h7 Seed prototype plan, Task 9): the expression input, the HW_REV strap, MIDI OUT and MIDI IN
 * on two 3.5 mm TRS Type A jacks, the panel USB-C with its data-link header, and the spare-pin header. Rulings CR-SEED-IO,
 * CR-SEED-MIDI, CR-SEED-USB, CR-SEED-HW-REV and CR-SEED-IO-PARTS in docs/h7-seed-prototype/decisions.md.
 *
 * - Expression: the full design's `expr_ref` (circuits/h7-platform/pedal/expr-ref.ts; analog.md sections 10-11) with
 *   CR-SEED-EXPRESSION's substitutes: U_EXP an MCP6002 (unit A the follower, unit B a follower of GND driving nothing),
 *   D_RCLAMP and U_REFBLK each a BAT43. With a plain diode for the LM66100, Q_REFEN, R_ENG and R_CE have nothing to
 *   drive and are not carried (CR-SEED-IO). No jack ESD part: CR-SEED-OPEN-ESD (OWN-03) is open and applies to J_EXP.
 * - HW_REV: revision 8's divider of analog.md section 11, from VREF_A, 100 nF at the pin (CR-SEED-HW-REV).
 * - MIDI OUT: the full design's (power.md:460, R-26) with CR-SEED-MIDI-OUT's substitutes: one SN74HC125N gate, A on
 *   GND and OE from MIDI_UART_TX through R_TXS 1.00 kOhm (R_TXPU on the buffer side), pulls Q_MIDI's (LP0701N3-G) gate low; R_MGP is this board's own, 1.00 kOhm
 *   (CR-SEED-MIDI). RA four 130 ohm to the ring (DIN pin 4), RC 10 ohm from the tip (DIN pin 5) to GND, the sleeve
 *   (DIN pin 2) on GND (CA-033 p. 3, pin 2 tied to ground on the transmitter; RP-054 p. 1 Type A).
 * - MIDI IN: CA-033 p. 3 Figure 2 with the H11L1M (CR-SEED-MIDI-IN): the ring (pin 4) to the opto's anode, the tip
 *   (pin 5) through RB 220 ohm to its cathode, the 1N4148-TAP across the LED for reverse protection, the sleeve with no
 *   connection (CA-033: no DC path to the receiver's ground); RD 270 ohm, H11L3M/D's RL, from MIDI_UART_RX to V_MIDI.
 * - Every MIDI part's supply and pull-up is on V_MIDI, Task 5's branch, not Seed pin 38 (CR-SEED-MIDI).
 * - USB: the full design's `usb` (pedal/usb.ts) without U_USBSW (leadless, R-14) and without U_ESD (no through-hole
 *   USBLC6; CR-SEED-OPEN-ESD) and its VBUS bypass; the data-link header `usb_links` in series on both lines between
 *   Seed pins 36/37 and the receptacle (spec "What the prototype does instead"; CR-SEED-USB). See `USB_NOTES`.
 * - Spare header: SPARE1-5 and the two I2C pins, bare (spec "Per function"; CR-SEED-IO).
 */
import { NC } from "../../../lib/model/index.ts"
import type { Network } from "../../../lib/model/index.ts"
import { block, capacitor, diode, dualOpamp, part, resistor, switchingPart } from "../../h7-platform/pedal/build.ts"
import { contractNet } from "../../h7-platform/pedal/nets.ts"
import {
  AUDIO_JACK_KEPT, C0G_1N, CERAMIC_100N, DIODE_SIGNAL, MIDI_IN_OPTO, MIDI_JACK, MIDI_OUT_BUFFER, OPAMP_EXPRESSION,
  PFET_LOGIC, RESISTOR_10M, SCHOTTKY_SIGNAL, SHIELD_CAP_2KV, SPARE_HEADER, USB_C_THT, USB_LINK_HEADER, metalFilmResistor,
} from "../parts.ts"

const GND = contractNet("GND")
const VREF_A = contractNet("VREF_A")
const EXPR_TIP = contractNet("EXPR_TIP")
const EXPR_DETECT = contractNet("EXPR_DETECT")
const HW_REV = contractNet("HW_REV")
const TX = contractNet("MIDI_UART_TX")
const RX = contractNet("MIDI_UART_RX")
const USB_DM = contractNet("USB_DM")
const USB_DP = contractNet("USB_DP")
const SENSE = contractNet("USB_VBUS_SENSE")
const V_MIDI = "V_MIDI"
const SPARES = ["SPARE1", "SPARE2", "SPARE3", "SPARE4", "SPARE5", "EXP_I2C_SCL", "EXP_I2C_SDA"].map(contractNet)

export const IO_PORTS: readonly string[] = [
  VREF_A, V_MIDI, EXPR_TIP, EXPR_DETECT, HW_REV, TX, RX, USB_DM, USB_DP, SENSE, ...SPARES, GND,
]

/** RP-054 p. 1 (MMA/AMEI, last revised 05/17/2018): a female TRS jack's tip is DIN pin 5, ring pin 4, sleeve pin 2. */
export const MIDI_TRS_TYPE_A = { T: "5", R: "4", S: "2" } as const

/** The MIDI values this board fits (CR-SEED-MIDI). RA, RC: power.md:460 and CA-033 p. 5; RB: CA-033 p. 3; RD: H11L3M/D p. 3's RL. */
export const MIDI_VALUES = {
  raEachOhms: 130,
  raCount: 4,
  rcOhms: 10,
  rMgpOhms: 1000,
  rbOhms: 220,
  rdOhms: 270,
  txPullUpOhms: 18e3,
  txSeriesOhms: 1000,
} as const

/** HW_REV: analog.md section 11, revision 8 (R_top 2.49 kOhm, R_bot 20.0 kOhm, nominal 0.8893). CR-SEED-HW-REV. */
export const HW_REV_PROTOTYPE = { revision: 8, topOhm: 2490, bottomOhm: 20e3 } as const

/**
 * The USB data links (spec "What the prototype does instead"): `usb_links`, a 2 x 2 header, each pair one shunt position
 * along a row of PinHeader_2x02 (pads 1-2 at y 0, 3-4 at y 2.54, read on disk); the first pin of each pair is the Seed
 * side, the second the receptacle side. Task 10's population setting joins these pairs when the links are fitted.
 */
export const USB_LINKS = { id: "usb_links", dm: ["1", "2"], dp: ["3", "4"] } as const

/** What the USB page and the bring-up notes must carry (spec "USB"; CR-SEED-USB). */
export const USB_NOTES: readonly string[] = [
  "Contract pin 11 USB_EN_N drives nothing on this board: the TS3USB221 isolation switch it enables in the full design (R-14) is leadless and not carried; its Seed socket pad is the only thing on the net.",
  "The USB data links are off by default. Fit the two shunts only once the owner's application firmware is running and has set pins 36/37 up as the USB device; open them, or unplug the panel USB cable, before any reset or bootloader entry and while the ROM or Daisy bootloader runs (AN2606 Rev 70 Table 135: PB14 is USART1_TX in the ROM bootloader).",
  "Each shunt goes along a row of the 2 x 2 header (pads 1-2 and 3-4). A shunt across the rows (1-3 or 2-4) would join D- to D+.",
  "No USB ESD part is fitted: the full design's USBLC6-2SC6 has no through-hole form, and CR-SEED-OPEN-ESD (OWN-03) is open for this board's jacks.",
]

const ER = "analog.md section 10 (the expression input)"
const READINGS = "CR-PEDAL-DIGITAL-READINGS"
const TIP = "schematic-checklist.md:196 (CTL-08)"
const NO_ESD = "no jack ESD part: CR-SEED-OPEN-ESD is open (OWN-03)"
const R26 = "power.md:460 (MIDI OUT; R-26, R-53)"
const CA033 = "MMA/AMEI CA-033 (2014)"
const CHK = "schematic-checklist.md"

function expression() {
  return [
    switchingPart("j_exp", { T: "EXP_TIP_J", R: "EXP_RING", S: GND, RN: "EXP_RN", TN: NC, SN: NC }, { "no plug": [["R", "RN"]], "plug in": [] }, AUDIO_JACK_KEPT,
      `${CHK}:197 (CTL-09, ring = reference, tip = wiper, sleeve = GND); analog.md:340 (ring-normal); pins and contacts: ${READINGS}; CR-SEED-KEPT; ${NO_ESD}`),
    diode("d_refblk", VREF_A, "REF_OUT", SCHOTTKY_SIGNAL,
      `analog.md:307 (U_REFBLK from VREF_A to the ring reference, blocking back-feed; R-17, R-19); CR-SEED-EXPRESSION (BAT43 for the LM66100); CR-SEED-IO`),
    diode("d_rclamp", GND, "REF_OUT", SCHOTTKY_SIGNAL, "analog.md:310 (D_RCLAMP cathode at the VOUT node, anode GND); CR-SEED-EXPRESSION (BAT43)"),
    resistor("r_ref", "3.30k", "REF_OUT", "EXP_RING", metalFilmResistor("3K3"), "analog.md:307 (R_REF 3.30 kOhm to the ring); CR-SEED-PASSIVES"),
    capacitor("c_ring", "100n", "EXP_RING", GND, CERAMIC_100N, "analog.md:331 (100 nF X7R at the ring to GND)"),
    resistor("r_tip", "22.0k", "EXP_TIP_J", "EXP_TIP_RC", metalFilmResistor("22K"), `${TIP}: R_TIP 22.0 kOhm in series; analog.md:311`),
    capacitor("c_tip", "1n", "EXP_TIP_RC", GND, C0G_1N, `${TIP}: 1 nF C0G and 10 MOhm to GND; analog.md:335; CR-SEED-IO-PARTS`),
    resistor("r_tip_pd", "10M", "EXP_TIP_RC", GND, RESISTOR_10M, `${TIP}: 1 nF C0G and 10 MOhm to GND; analog.md:335; CR-SEED-IO-PARTS`),
    resistor("r_expin", "2.2M", "EXP_TIP_RC", "EXP_IN", metalFilmResistor("2M2"), "analog.md:311 (R_EXPIN 2.2 MOhm to U_EXP IN+); analog.md:322"),
    dualOpamp("u_exp",
      { "in+": "EXP_IN", "in-": "EXP_BUF", out: "EXP_BUF" },
      { "in+": GND, "in-": "EXP_SPARE", out: "EXP_SPARE" },
      { "v+": VREF_A, "v-": GND }, OPAMP_EXPRESSION,
      `${TIP}: U_EXP a follower on VREF_A; analog.md:335; CR-SEED-EXPRESSION (MCP6002, one unit used); unit B a follower of GND, inside its VSS - 0.3 V input range (Microchip DS20001733L p. 3), driving nothing (${ER}; CR-SEED-IO)`),
    capacitor("c_exp", "100n", VREF_A, GND, CERAMIC_100N, `${TIP}: 100 nF at its VDD pin; to GND: ${READINGS}`),
    resistor("r_exp_out", "1.00k", "EXP_BUF", EXPR_TIP, metalFilmResistor("1K"), `analog.md:339 (1.00 kOhm and 100 nF X7R to EXPR_TIP); order: ${READINGS}`),
    capacitor("c_exp_out", "100n", EXPR_TIP, GND, CERAMIC_100N, `analog.md:339 (1.00 kOhm and 100 nF X7R to EXPR_TIP); order: ${READINGS}`),
    resistor("r_det", "1k", "EXP_RN", EXPR_DETECT, metalFilmResistor("1K"), "analog.md:340 (ring-normal, 1 kOhm, EXPR_DETECT)"),
    resistor("r_det_pd", "100k", EXPR_DETECT, GND, metalFilmResistor("100K"), `analog.md:340 (with 100 kOhm to GND); at the pin: ${READINGS}`),
  ]
}

function hwRev() {
  return [
    resistor("r_hwrev_top", "2.49k", VREF_A, HW_REV, metalFilmResistor("2K49"), "analog.md:347 (HW_REV divider from VREF_A to GND); analog.md section 11 revision 8 (R_top 2.49 kOhm); CR-SEED-HW-REV"),
    resistor("r_hwrev_bottom", "20.0k", HW_REV, GND, metalFilmResistor("20K"), "analog.md section 11 revision 8 (R_bot 20.0 kOhm); CR-SEED-HW-REV"),
    capacitor("c_hwrev", "100n", HW_REV, GND, CERAMIC_100N, "analog.md:347 (100 nF at the pin, contract pin 29); CR-SEED-HW-REV"),
  ]
}

function midiOut() {
  return [
    part("u_mididrv", "ic", {
      "1": "MIDI_TX_BUF", "2": GND, "3": "MIDI_GATE", "4": V_MIDI, "5": GND, "6": NC, "7": GND,
      "8": NC, "9": GND, "10": V_MIDI, "11": NC, "12": GND, "13": V_MIDI, "14": V_MIDI,
    }, MIDI_OUT_BUFFER,
    `${R26}: U_MIDIDRV pulls Q_MIDI's gate low; CR-SEED-MIDI-OUT (SN74HC125N gate 1, OE from TX, A on GND; TI SCLS104F p. 3 Pin Functions, p. 11 Table 8-1); ` +
      "unused gates 2-4: OE to VCC, A to GND, Y open (SCLS104F p. 12 section 9.1); VCC on V_MIDI (CR-SEED-MIDI)"),
    capacitor("c_mididrv", "100n", V_MIDI, GND, CERAMIC_100N, "TI SCLS104F p. 14 section 10 (a 0.1 uF bypass at VCC); CR-SEED-MIDI"),
    resistor("r_txs", "1.00k", TX, "MIDI_TX_BUF", metalFilmResistor("1K"),
      "CR-SEED-MIDI (fix round 1): limits the HC125's input-clamp current into an unpowered V_MIDI while the Seed drives TX high (SCLS104F p. 4 section 6.1, IIK +/-20 mA); `midiTxSeries`"),
    resistor("r_txpu", "18.0k", "MIDI_TX_BUF", V_MIDI, metalFilmResistor("18K"), "R-28 (R_TXPU 18.0 kOhm at the buffer's input); to V_MIDI, the buffer's supply, on the buffer side of R_TXS (CR-SEED-MIDI)"),
    part("q_midi", "ic", { "1": V_MIDI, "2": "MIDI_GATE", "3": "MIDI_DRAIN" }, PFET_LOGIC,
      `${R26}: Q_MIDI, high-side P-MOSFET, source on the MIDI rail; CR-SEED-MIDI-OUT (LP0701N3-G; DS20005447A p. 6 Table 3-1: 1 source, 2 gate, 3 drain)`),
    resistor("r_mgp", "1.00k", "MIDI_GATE", V_MIDI, metalFilmResistor("1K"), `${R26}: R_MGP, the gate pull-up; 1.00 kOhm for the LP0701 (CR-SEED-MIDI)`),
    ...[1, 2, 3, 4].map((k) => resistor(`r_ra${k}`, "130", "MIDI_DRAIN", "MIDI_OUT_RING", metalFilmResistor("130R"),
      `${R26}: RA, four 130 ohm in parallel, to MIDI pin 4; ${CA033} p. 5 (four 130 ohm in parallel for 0.5 W); RP-054 (pin 4 on the ring)`)),
    resistor("r_rc", "10", "MIDI_OUT_TIP", GND, metalFilmResistor("10R"), `${R26}: pin 5 through RC 10 ohm to GND; ${CA033} p. 2 Figure 1 (RC 10 ohm at 3.3 V); RP-054 (pin 5 on the tip)`),
    part("j_midi_out", "connector", { T: "MIDI_OUT_TIP", R: "MIDI_OUT_RING", S: GND }, MIDI_JACK,
      `spec Decisions (MIDI on 3.5 mm TRS, Type A); RP-054 p. 1 (tip pin 5, ring pin 4, sleeve pin 2); ${CA033} p. 2 (pin 2 tied to ground on the transmitter); CR-SEED-MIDI-JACK (pads T, R, S on disk); ${NO_ESD}`),
  ]
}

function midiIn() {
  return [
    part("j_midi_in", "connector", { T: "MIDI_IN_TIP", R: "MIDI_IN_RING", S: NC }, MIDI_JACK,
      `spec Decisions (TRS Type A); RP-054 p. 1; ${CA033} p. 3 (pin 2 and the shield: no DC path to the receiver's ground; the optional 0.1 uF not fitted); CR-SEED-MIDI-JACK; ${NO_ESD}`),
    resistor("r_rb", "220", "MIDI_IN_TIP", "MIDI_IN_K", metalFilmResistor("220R"), `${CA033} p. 3 Figure 2 (RB 220 ohm in the pin 5 line); CR-SEED-MIDI`),
    part("u_midiin", "ic", { "1": "MIDI_IN_RING", "2": "MIDI_IN_K", "3": NC, "4": RX, "5": GND, "6": V_MIDI }, MIDI_IN_OPTO,
      `${CA033} p. 3 Figure 2 (pin 4 to the opto's anode); CR-SEED-MIDI-IN (H11L1M; onsemi H11L3M/D Rev. 4 p. 1: 1 anode, 2 cathode, 4 VO, 5 GND, 6 VCC; pin 3 not drawn there)`),
    diode("d_midiin", "MIDI_IN_K", "MIDI_IN_RING", DIODE_SIGNAL, `${CA033} p. 3 Figure 2 (D1 1N914 across the opto's LED, reverse voltage protection); CR-SEED-RELAY-DRIVER (1N4148-TAP)`),
    resistor("r_rd", "270", RX, V_MIDI, metalFilmResistor("270R"), "onsemi H11L3M/D Rev. 4 p. 3 (RL 270 ohm, the load every DC and switching row is stated at); CA-033 p. 3 (RD depends on the opto and VRX); CR-SEED-MIDI"),
    capacitor("c_midiin", "100n", V_MIDI, GND, CERAMIC_100N, "onsemi H11L3M/D Rev. 4 p. 5 (test circuit: 0.1 uF at VCC); CR-SEED-MIDI"),
  ]
}

function usb() {
  const usbc = `${CHK}:207 (USB-01); ${CHK}:208 (USB-02, VBUS on no rail); ${CHK}:214 (USB-05, the shell); CR-SEED-USB-C (pads on disk: A1-A12, B1-B12, SH)`
  return [
    part("j_usb", "connector", {
      A1: GND, A4: "VBUS", A5: "USB_CC1", A6: "USB_C_DP", A7: "USB_C_DM", A8: NC, A9: "VBUS", A12: GND,
      B1: GND, B4: "VBUS", B5: "USB_CC2", B6: "USB_C_DP", B7: "USB_C_DM", B8: NC, B9: "VBUS", B12: GND, SH: "USB_SHIELD",
    }, USB_C_THT, `${usbc}; spec Decisions (rear wall); ${NO_ESD}`),
    resistor("r_cc1", "5.1k", "USB_CC1", GND, metalFilmResistor("5K1"), `${CHK}:207 (USB-01, CC1 5.1 kOhm 1 % to GND)`),
    resistor("r_cc2", "5.1k", "USB_CC2", GND, metalFilmResistor("5K1"), `${CHK}:207 (USB-01, CC2 5.1 kOhm 1 % to GND)`),
    resistor("r_shld", "1M", "USB_SHIELD", GND, metalFilmResistor("1M"), `${CHK}:214 (USB-05, R_SHLD 1 MOhm)`),
    capacitor("c_shld", "4.7n", "USB_SHIELD", GND, SHIELD_CAP_2KV, `${CHK}:214 (USB-05, C_SHLD 4.7 nF 2 kV); CR-SEED-IO-PARTS`),
    part(USB_LINKS.id, "connector", {
      [USB_LINKS.dm[0]]: USB_DM, [USB_LINKS.dm[1]]: "USB_C_DM", [USB_LINKS.dp[0]]: USB_DP, [USB_LINKS.dp[1]]: "USB_C_DP",
    }, USB_LINK_HEADER, "spec \"What the prototype does instead\" (a 2 x 2 header, USB data links, between pins 36/37 and the USB-C, off by default); CR-SEED-HEADERS; CR-SEED-USB"),
    resistor("r_vbus_top", "12.0k", "VBUS", SENSE, metalFilmResistor("12K"), "architecture.md:257 (12.0 kOhm over 20.0 kOhm, 1 %); contract pin 31 notes"),
    resistor("r_vbus_bot", "20.0k", SENSE, GND, metalFilmResistor("20K"), "architecture.md:257 (12.0 kOhm over 20.0 kOhm, 1 %); contract pin 31 notes"),
    capacitor("c_vbus_sense", "100n", SENSE, GND, CERAMIC_100N, "CR-PEDAL-VBUS-SENSE-CAP (R-57's option fitted, parts.md:177, 100 nF X7R); open-items.md:78 (VBUS-HOTPLUG stays open)"),
  ]
}

function spares() {
  return [
    part("j_spare", "connector", Object.fromEntries(SPARES.map((net, i) => [String(i + 1), net])), SPARE_HEADER,
      "spec \"Per function\" (SPARE1-5 and the two I2C pins to a 0.1 in header; controller ruling, the owner may override); CR-SEED-HEADERS; no I2C pull-ups (the expansion bus is a non-goal; CR-SEED-IO)"),
  ]
}

export function ioBlock(): Network {
  return block([...expression(), ...hwRev(), ...midiOut(), ...midiIn(), ...usb(), ...spares()], IO_PORTS)
}
