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
import { G381_RATED_BASIS, V3_MAX_V, VREF_MAX_V, sig, stackBomConditions } from "./conditions.ts"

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
