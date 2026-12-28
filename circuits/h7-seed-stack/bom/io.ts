/**
 * The h7 Seed stack io board's parts-list conditions (`boards/h7-seed-stack-io/perfboard.json` `"bomConditions"`): the
 * shared rails (`./conditions.ts`) and a bound for each resistor below the 1270 ohm the 12.6 V rail covers.
 *
 * Every figure is read from the io block (circuits/h7-seed-bench/blocks/io.ts) and the platform's analysis it cites.
 * Two judgements the model does not settle are stated where they are used and taken at their worst: the external
 * voltages a jack can see (taken from the platform's stated DC limits, docs/h7-platform/analog.md), and what a remote
 * MIDI transmitter can put on either MIDI jack (one transmitter for both loops: a CA-033 one, with its own fixed series
 * resistance and an ideal buffer). Taken at its worst, a 3.3 V MIDI OUT patched into this board's MIDI OUT puts
 * 0.300 W into io_r_rc, 0.600 W doubled, over a 1/4 W part: the owner ruled it is bought as a resistor rated for it
 * (docs/known-gaps.md G381).
 *
 * Not refused, so rated over the whole 12.6 V rail: io_r_ref 3.30 kOhm, io_r_tip 22.0 kOhm, io_r_tip_pd 10 MOhm,
 * io_r_expin 2.2 MOhm, io_r_det_pd 100 kOhm, io_r_hwrev_top 2.49 kOhm, io_r_hwrev_bottom 20.0 kOhm, io_r_txpu
 * 18.0 kOhm, io_r_cc1/2 5.1 kOhm, io_r_shld 1 MOhm, io_r_vbus_top 12.0 kOhm, io_r_vbus_bot 20.0 kOhm.
 */
import { MIDI_VALUES } from "../../h7-seed-bench/blocks/io.ts"
import { SEED_GPIO } from "../../h7-seed-bench/panel-io-figures.ts"
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import type { BoardRequirements, BoardRequirementsExport } from "../../../tools/bom/requirements.ts"
import {
  BLOCKS, G381_RATED_BASIS, V3_MAX_V, VREF_MAX_V, busPositions, constrained, diode1n4148, envelope, footprintOnly, role,
  sig, stackBomConditions, boundedStackRequirements,
} from "./conditions.ts"

/** docs/h7-platform/analog.md:331: "Ring external DC limit +/-5 V". */
const RING_DC_LIMIT_V = 5

const RA_GROUP_OHMS = MIDI_VALUES.raEachOhms / MIDI_VALUES.raCount

/**
 * THE REMOTE TRANSMITTER, one judgement for both MIDI loop resistors (review I1: the two bounds must agree on it). A
 * CA-033 3.3 V transmitter drives its pin 5 from its UART buffer through its own RC 10 ohm (CA-033 p. 2 Figure 1, the
 * value blocks/io.ts cites for this board's RC) and idles HIGH; its supply is taken at 3.3 V + 5 %. CA-033 fixes the
 * series resistor but not the buffer's output resistance, so the buffer is taken as ideal (0 ohm).
 */
const REMOTE_3V3_TX_V = 3.3 * 1.05
const REMOTE_RC_OHMS = 10

/**
 * io_r_rc, the worst case: this board's MIDI OUT patched into another 3.3 V MIDI OUT. Tip meets tip (pin 5 to pin 5),
 * so the remote's idle-high pin 5 drives through its RC 10 ohm into this board's tip and RC 10 ohm to GND:
 * 3.465 V / 20 ohm = 0.1733 A, 0.300 W in RC, which the tool doubles to 0.600 W. That is over a 1/4 W part, and the
 * owner ruled RC is bought rated for it rather than the mis-patch ruled out (docs/known-gaps.md G381; the part is in
 * boards/h7-seed-stack-io/bom.json). The board's own faults are smaller: ring shorted to tip,
 * V_MIDI / (RA 32.5 + RC 10 ohm) = 80 mA.
 */
const RC_OWN_SHORT_A = V3_MAX_V / (RA_GROUP_OHMS + MIDI_VALUES.rcOhms)
const RC_A = REMOTE_3V3_TX_V / (REMOTE_RC_OHMS + MIDI_VALUES.rcOhms)
/**
 * R127's own rating (G381): 1 W, not the 0.6 W the owner named, because the doubled figure is 0.6003 W - a hair over
 * 0.6 W, which tools/bom/fit.ts's `>=` would refuse - and "at least 0.6 W" is what he ruled. The 1 W part fitted is in
 * boards/h7-seed-stack-io/bom.json.
 */
const RC_RATED_W = 1

/**
 * io_r_rb: the remote transmitter's supply at 5 V + 5 %, through the least series resistance a CA-033 transmitter has
 * (its 3.3 V values, which this board's own MIDI OUT fits: RA 4 x 130 ohm in parallel and RC 10 ohm, blocks/io.ts),
 * and RB 220 ohm; the opto LED's drop credited as 0. The same 3.3 V transmitter as io_r_rc's, at 3.465 V through
 * 32.5 + 10 + 220 ohm, gives 13.2 mA, inside it, and docs/h7-seed-prototype/decisions.md:1199 puts a CA-033 3.3 V
 * sender's forward current at 6.12 to 10.5 mA.
 */
const REMOTE_TX_V = 5.25
const RB_A = REMOTE_TX_V / (RA_GROUP_OHMS + MIDI_VALUES.rcOhms + MIDI_VALUES.rbOhms)
const RB_3V3_A = REMOTE_3V3_TX_V / (RA_GROUP_OHMS + MIDI_VALUES.rcOhms + MIDI_VALUES.rbOhms)

const V3 = `${sig(V3_MAX_V)} V (V_MIDI, rail3v3MaxV)`
const VREF = `${sig(VREF_MAX_V)} V (VREF_A at the module maximum, RAIL_MAX_V)`

export const bomConditions: BomConditionsExport = (): BomConditions =>
  stackBomConditions("io", {
    io_r_exp_out: {
      volts: VREF_MAX_V,
      basis:
        `between io_EXP_BUF (the MCP6002 follower's output, supplied from VREF_A, so 0 V to VREF_A) and EXPR_TIP (the ` +
        `Seed ADC pin with 100 nF to GND, 0 V to VREF_A): at most ${VREF} across it, the output high while the ` +
        "100 nF is at 0 V (analog.md:268's charging case)",
    },
    io_r_det: {
      volts: RING_DC_LIMIT_V + VREF_MAX_V,
      basis:
        `between io_EXP_RN (the expression jack's ring-normal contact, which meets the ring; the ring's external DC ` +
        `limit is +/-${RING_DC_LIMIT_V} V, analog.md:331) and EXPR_DETECT (a Seed input with 100 kOhm to GND, 0 V to ` +
        `VREF_A): at most ${RING_DC_LIMIT_V} V + ${sig(VREF_MAX_V)} V = ${sig(RING_DC_LIMIT_V + VREF_MAX_V)} V across ` +
        "it, -5 V on the ring with the pin at VREF_A",
    },
    io_r_txs: {
      volts: SEED_GPIO.vddMaxV,
      basis:
        `between MIDI_UART_TX (a Seed GPIO, high at most VDD's ${SEED_GPIO.vddMaxV} V maximum, SEED_GPIO.vddMaxV in ` +
        "circuits/h7-seed-bench/panel-io-figures.ts) and io_MIDI_TX_BUF (the HC125's OE input, pulled to " +
        `V_MIDI ${sig(V3_MAX_V)} V by 18.0 kOhm and clamped to V_MIDI): the larger of TX high with V_MIDI unpowered ` +
        `and the input at 0 V (${SEED_GPIO.vddMaxV} V, the case blocks/io.ts and midiTxSeries name for this resistor) ` +
        `and TX low with the input at V_MIDI (${sig(V3_MAX_V)} V)`,
    },
    io_r_mgp: {
      volts: V3_MAX_V,
      basis:
        `between io_MIDI_GATE and V_MIDI: Q_MIDI's gate pull-up, at most the whole of ${V3} across it while the ` +
        "HC125 pulls the gate to GND",
    },
    io_r_ra1: raBound(1),
    io_r_ra2: raBound(2),
    io_r_ra3: raBound(3),
    io_r_ra4: raBound(4),
    io_r_rc: {
      amps: RC_A,
      basis:
        "from io_MIDI_OUT_TIP to GND. Worst case: this MIDI OUT patched into another CA-033 3.3 V MIDI OUT, tip to " +
        "tip; the remote's pin 5 idles high from its UART buffer through its own RC 10 ohm (CA-033 p. 2 Figure 1). " +
        `Judgement, the model does not settle it: its supply at 3.3 V + 5 % = ${sig(REMOTE_3V3_TX_V)} V and its buffer ` +
        "ideal (CA-033 fixes the series resistor, not the buffer's output resistance): " +
        `${sig(REMOTE_3V3_TX_V)} V / (10 + 10) ohm = ${sig(RC_A)} A, ${sig(RC_A ** 2 * MIDI_VALUES.rcOhms)} W, over a ` +
        "1/4 W part after doubling: bought rated for it, the owner's ruling (docs/known-gaps.md G381). The board's own worst fault is " +
        `smaller: ring shorted to tip, ${V3} / (${sig(RA_GROUP_OHMS)} + 10) ohm = ${sig(RC_OWN_SHORT_A)} A`,
      rated: {
        watts: RC_RATED_W,
        basis: `${G381_RATED_BASIS}; R127 at ${RC_RATED_W} W because its doubled figure, ` +
          `${sig(2 * RC_A ** 2 * MIDI_VALUES.rcOhms)} W, is over 0.6 W`,
      },
    },
    io_r_rb: {
      amps: RB_A,
      basis:
        "from io_MIDI_IN_TIP to the H11L1M's LED cathode, carrying the MIDI IN loop current from the remote " +
        "transmitter. Judgement, the model does not settle it: the remote is a MIDI transmitter, taken at 5 V + 5 % " +
        `= ${REMOTE_TX_V} V with the least series resistance CA-033 gives any transmitter (its 3.3 V values, which this ` +
        `board's own MIDI OUT fits: ${sig(RA_GROUP_OHMS)} ohm + 10 ohm) and the opto LED's drop as 0: ${REMOTE_TX_V} V / ` +
        `(${sig(RA_GROUP_OHMS)} + 10 + 220) ohm = ${sig(RB_A)} A. The same 3.3 V transmitter io_r_rc's bound takes ` +
        `(${sig(REMOTE_3V3_TX_V)} V, buffer ideal) gives ${sig(RB_3V3_A)} A, inside it; decisions.md:1199 puts a CA-033 ` +
        "3.3 V sender at 6.12 to 10.5 mA",
    },
    io_r_rd: {
      volts: V3_MAX_V,
      basis:
        `between MIDI_UART_RX (the H11L1M's open-collector output) and V_MIDI: at most the whole of ${V3} across it ` +
        "while the output is low",
    },
  })

function raBound(k: number): { readonly volts: number; readonly basis: string } {
  return {
    volts: V3_MAX_V,
    basis:
      `RA${k}, one of four 130 ohm in parallel between io_MIDI_DRAIN (Q_MIDI's drain, at most V_MIDI) and ` +
      `io_MIDI_OUT_RING: at most the whole of ${V3} across it, the ring shorted to GND with Q_MIDI fully on ` +
      "(on-resistance 0)",
  }
}

// ---- Parts-selection requirements (plan Task 9; spec sections 2, 2b) ------------------------------------------------

const B = `${BLOCKS}/io.ts`
const PIF = "circuits/h7-seed-bench/panel-io-figures.ts"
const P21 = "circuits/h7-seed-bench/pin21.ts"
const SUP = "circuits/h7-seed-bench/supplies.ts"

export const bomRequirements: BoardRequirementsExport = (): BoardRequirements =>
  boundedStackRequirements({
    // The expression input (analog.md sections 9.6, 10): slow, ratiometric, calibrated by firmware (analog.md:331).
    io_d_refblk: envelope("BAT43", `${B}:98-99: U_REFBLK's stand-in, blocking back-feed from the ring into VREF_A (analog.md:307)`, false),
    io_d_rclamp: envelope("BAT43", `${B}:100: D_RCLAMP, the ring reference's clamp to GND (analog.md:310, :323)`, false),
    io_r_ref: constrained("control", `${B}:101: R_REF 3.30 kOhm to the ring; the reading is ratiometric and calibrated (analog.md:331)`, [{ kind: "tolerance", maxPercent: 1, source: `${P21}:66 RESISTOR_LOW and :143: the ring current on VREF_A taken at R_REF -1 %, budgeted against the contract's 10 mA (pin21.ts:55-61); ${PIF}:196-200 detectHighRatio takes it at +1 %` }]),
    io_c_ring: role("control", `${B}:102: 100 nF at the ring to GND (analog.md:331), a slow reference's filter`),
    io_r_tip: role("control", `${B}:103: R_TIP 22.0 kOhm in series from the tip (analog.md:335)`),
    io_c_tip: role("control",
      `${B}:104: C_TIP 1 nF to GND, the tip's 7.2 kHz filter on a slow pedal signal (analog.md:335). analog.md names ` +
        "C0G and gives no reason for it; off the audio path a voltage coefficient only moves a corner far above any " +
        "pedal sweep, so no dielectric is constrained (spec 'First use': C81 in the control role)"),
    io_r_tip_pd: role("control", `${B}:105: 10 MOhm to GND, defining the input with no plug (analog.md:335)`),
    io_r_expin: role("control", `${B}:106: R_EXPIN 2.2 MOhm, limiting a 12 V tip into U_EXP's clamp (analog.md:322)`),
    io_u_exp: envelope("MCP6002",
      `${B}:107-111: U_EXP, the expression follower on VREF_A (CR-SEED-EXPRESSION; Microchip DS20001733L)`, false),
    io_c_exp: role("supply", `${B}:112: U_EXP's VDD 100 nF`),
    io_r_exp_out: constrained("control", `${B}:113: 1.00 kOhm to EXPR_TIP, the ADC pin's filter (analog.md:339, 1.6 kHz)`, [{ kind: "tolerance", maxPercent: 1, source: `${P21}:66 RESISTOR_LOW and :158: VREF_A's peak charging term (analog.md:268) taken at the resistor's -1 %` }]),
    io_c_exp_out: role("control", `${B}:114: 100 nF at EXPR_TIP, the ADC's sample charge (analog.md:339)`),
    io_r_det: constrained("control", `${B}:115: plug detect, ring-normal to EXPR_DETECT (analog.md:340)`, [{ kind: "tolerance", maxPercent: 1, source: `${PIF}:196-200 detectHighRatio: the no-plug reading against VIH 0.7 VDD (analog.md:340), R_DET at +1 %` }]),
    io_r_det_pd: constrained("control", `${B}:116: EXPR_DETECT's 100 kOhm to GND (analog.md:340)`, [{ kind: "tolerance", maxPercent: 1, source: `${PIF}:196-200 detectHighRatio: the 100 kOhm at -1 %, against VIH 0.7 VDD (analog.md:340)` }]),
    // HW_REV (analog.md section 11).
    io_r_hwrev_top: role("precision-reference",
      `${B}:122: HW_REV's divider top, R_top 2.49 kOhm; the revision bands are formed from resistors +/-1 % ` +
        "(analog.md:347), so a looser part could read as another revision"),
    io_r_hwrev_bottom: role("precision-reference", `${B}:123: HW_REV's divider bottom, R_bot 20.0 kOhm; as r_hwrev_top (analog.md:347)`),
    io_c_hwrev: role("control", `${B}:124: 100 nF at the HW_REV pin (analog.md:347)`),
    // MIDI OUT and MIDI IN.
    io_u_mididrv: envelope("74HC125",
      `${B}:130-135: U_MIDIDRV, one gate of a quad 3-state buffer pulling Q_MIDI's gate low (TI SCLS104F); the ` +
        "spec's own tier 1 example (SN74HC125N or CD74HC125E)", false),
    io_c_mididrv: role("supply", `${B}:136: the HC125's VCC 100 nF (SCLS104F p. 14 section 10)`),
    io_r_txs: constrained("control", `${B}:137-138: R_TXS 1.00 kOhm, limiting the HC125's input-clamp current (IIK 20 mA)`, [{ kind: "tolerance", maxPercent: 1, source: `${PIF}:99-127 midiTxSeries: R_TXS at -1 % for the clamp current and +1 % for the 1OE node against VIL/VIH` }]),
    io_r_txpu: constrained("control", `${B}:139: R_TXPU 18.0 kOhm, the buffer input's pull-up`, [{ kind: "tolerance", maxPercent: 1, source: `${PIF}:104 midiTxSeries takes R_TXPU at -1 %, and ${SUP}:154 the 3.3 V budget at 18 kOhm x 0.99` }]),
    io_q_midi: envelope("LP0701",
      `${B}:140-141: Q_MIDI, the MIDI OUT high-side P-MOSFET; LP0701N3-G, VGS(th) -0.5 to -1 V, RDS(on) 2 ohm at -3 V ` +
        "(circuits/h7-seed-bench/parts.ts:75-76)", false),
    io_r_mgp: constrained("control", `${B}:142: R_MGP 1.00 kOhm, Q_MIDI's gate pull-up`, [{ kind: "tolerance", maxPercent: 1, source: `${PIF}:135-136 midiGateCurrentMax at -1 % and :155-158 midiGateTurnOffS at +1 %, against CA-033's 2 us` }]),
    io_r_ra1: constrained("control", `${B}:143-144: RA, one of four 130 ohm in parallel to MIDI pin 4, which set the MIDI OUT loop current`, [{ kind: "tolerance", maxPercent: 1, source: `${PIF}:39-50 midiLoopCurrentMax/Min take RA at its 1 % limits (the minimum held against CA-033's 4.472 mA), and :130-132 midiShortCurrentMax at -1 % (panel-io-figures.ts:14, TOL 0.01)` }]),
    io_r_ra2: constrained("control", `${B}:143-144: RA, one of four 130 ohm in parallel to MIDI pin 4, which set the MIDI OUT loop current`, [{ kind: "tolerance", maxPercent: 1, source: `${PIF}:39-50 midiLoopCurrentMax/Min take RA at its 1 % limits (the minimum held against CA-033's 4.472 mA), and :130-132 midiShortCurrentMax at -1 % (panel-io-figures.ts:14, TOL 0.01)` }]),
    io_r_ra3: constrained("control", `${B}:143-144: RA, one of four 130 ohm in parallel to MIDI pin 4, which set the MIDI OUT loop current`, [{ kind: "tolerance", maxPercent: 1, source: `${PIF}:39-50 midiLoopCurrentMax/Min take RA at its 1 % limits (the minimum held against CA-033's 4.472 mA), and :130-132 midiShortCurrentMax at -1 % (panel-io-figures.ts:14, TOL 0.01)` }]),
    io_r_ra4: constrained("control", `${B}:143-144: RA, one of four 130 ohm in parallel to MIDI pin 4, which set the MIDI OUT loop current`, [{ kind: "tolerance", maxPercent: 1, source: `${PIF}:39-50 midiLoopCurrentMax/Min take RA at its 1 % limits (the minimum held against CA-033's 4.472 mA), and :130-132 midiShortCurrentMax at -1 % (panel-io-figures.ts:14, TOL 0.01)` }]),
    io_r_rc: role("control",
      `${B}:145: RC 10 ohm from pin 5 to GND. The MIDI loop figures take it at 1 % (${PIF}:39-50), but the owner ` +
        "chose a 5 % 1 W part for R127 (docs/known-gaps.md G382: \"switch to the 5% resistor\"), and his decision binds"),
    io_r_rb: constrained("control", `${B}:151: RB 220 ohm in the MIDI IN pin 5 line (CA-033 p. 3 Figure 2)`, [{ kind: "tolerance", maxPercent: 1, source: `${PIF}:181-188 midiInForwardCurrent takes RB at its 1 % limits, against the opto's IF(on) and IF maximum` }]),
    io_u_midiin: envelope("H11L1",
      `${B}:152-153: U_MIDIIN, the MIDI IN Schmitt-output optocoupler (onsemi H11L3M/D); the spec's own tier 1 example ` +
        "(H11L1M or H11L1 from another maker)", false),
    io_d_midiin: diode1n4148(`${B}:154: the reverse diode across the opto's LED (CA-033 p. 3 Figure 2, D1 1N914)`),
    io_r_rd: constrained("control", `${B}:155: RD 270 ohm, the opto output's load to V_MIDI (H11L3M/D p. 3 RL)`, [{ kind: "tolerance", maxPercent: 1, source: `${SUP}:157 the 3.3 V budget takes RD at 270 ohm x 0.99; so does the V_MIDI link bound (circuits/h7-seed-stack/bom/power.ts RESISTOR_LOW)` }]),
    io_c_midiin: role("supply", `${B}:156: the opto's VCC 100 nF (H11L3M/D p. 5)`),
    // USB: the receptacle is not on this board; its CC, shield and VBUS-sense parts are.
    io_r_cc1: role("control",
      `${B}:167: CC1 5.1 kOhm to GND, the USB-C sink's Rd; schematic-checklist.md:207 writes 1 % with no figure ` +
        "computed from it"),
    io_r_cc2: role("control", `${B}:168: CC2 5.1 kOhm to GND; as r_cc1`),
    io_r_shld: role("control", `${B}:169: R_SHLD 1 MOhm, the USB shield's bleed to GND (schematic-checklist.md:214)`),
    io_c_shld: constrained("supply", `${B}:170: C_SHLD 4.7 nF, the USB shield's RF path to GND`, [
      { kind: "volts", min: 2000, source: `${B}:170 and schematic-checklist.md:214 (USB-05, C_SHLD 4.7 nF 2 kV)` },
    ]),
    io_usb_links: footprintOnly(
      `${B}:171-173: the USB data links, a 2 x 2 header taking two 2.54 mm shunts; pins, rows and pitch are all it needs`),
    io_r_vbus_top: role("precision-reference",
      `${B}:174: the VBUS-sense divider's top, 12.0 kOhm; its highest pin voltage, 3.498 V under the 3.6 V unpowered ` +
        "limit, is computed at the resistors' 1 % limits (docs/h7-platform/architecture.md:257)"),
    io_r_vbus_bot: role("precision-reference", `${B}:175: the VBUS-sense divider's bottom, 20.0 kOhm; as r_vbus_top (architecture.md:257)`),
    io_c_vbus_sense: role("control", `${B}:176: 100 nF at the VBUS-sense pin (CR-PEDAL-VBUS-SENSE-CAP)`),
    io_j_spare: footprintOnly(`${B}:182-183: the spare-pin header, 1 x 7, 2.54 mm; pins, rows and pitch are all it needs`),
    ...busPositions("io"),
  }, [])
