/**
 * The h7 Seed stack io board's parts-list conditions (`boards/h7-seed-stack-io/perfboard.json` `"bomConditions"`): the
 * shared rails (`./conditions.ts`) and a bound for each resistor below the 1270 ohm the 12.6 V rail covers.
 *
 * Every figure is read from the io block (circuits/h7-seed-bench/blocks/io.ts) and the platform's analysis it cites.
 * Two judgements the model does not settle are stated where they are used and taken at their worst: the external
 * voltages a jack can see (taken from the platform's stated DC limits, docs/h7-platform/analog.md), and what drives the
 * MIDI IN loop (a MIDI transmitter, with the least series resistance CA-033 gives, at up to 5 V + 5 %).
 *
 * Not refused, so rated over the whole 12.6 V rail: io_r_ref 3.30 kOhm, io_r_tip 22.0 kOhm, io_r_tip_pd 10 MOhm,
 * io_r_expin 2.2 MOhm, io_r_det_pd 100 kOhm, io_r_hwrev_top 2.49 kOhm, io_r_hwrev_bottom 20.0 kOhm, io_r_txpu
 * 18.0 kOhm, io_r_cc1/2 5.1 kOhm, io_r_shld 1 MOhm, io_r_vbus_top 12.0 kOhm, io_r_vbus_bot 20.0 kOhm.
 */
import { MIDI_VALUES } from "../../h7-seed-bench/blocks/io.ts"
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import { V3_MAX_V, VREF_MAX_V, sig, stackBomConditions } from "./conditions.ts"

/** docs/h7-platform/analog.md:331: "Ring external DC limit +/-5 V". */
const RING_DC_LIMIT_V = 5

/** MIDI OUT ring shorted to tip: V_MIDI through RA (4 x 130 ohm in parallel) and RC 10 ohm, Q_MIDI's on-resistance 0. */
const RA_GROUP_OHMS = MIDI_VALUES.raEachOhms / MIDI_VALUES.raCount
const RC_A = V3_MAX_V / (RA_GROUP_OHMS + MIDI_VALUES.rcOhms)

/**
 * MIDI IN: the remote transmitter's supply at 5 V + 5 %, through the least series resistance a CA-033 transmitter has
 * (its 3.3 V values, which this board's own MIDI OUT fits: RA 4 x 130 ohm in parallel and RC 10 ohm, blocks/io.ts),
 * and RB 220 ohm; the opto LED's drop credited as 0.
 */
const REMOTE_TX_V = 5.25
const RB_A = REMOTE_TX_V / (RA_GROUP_OHMS + MIDI_VALUES.rcOhms + MIDI_VALUES.rbOhms)

const V3 = `${sig(V3_MAX_V)} V (V_MIDI, rail3v3MaxV)`
const VREF = `${sig(VREF_MAX_V)} V (VREF_A and the Seed's 3.3 V logic at the module maximum, RAIL_MAX_V)`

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
      volts: VREF_MAX_V,
      basis:
        `between MIDI_UART_TX (a Seed output, 0 V to ${VREF}) and io_MIDI_TX_BUF (the HC125's OE input, pulled to ` +
        `V_MIDI ${sig(V3_MAX_V)} V by 18.0 kOhm and clamped to V_MIDI): the larger of TX high with V_MIDI unpowered ` +
        `and the input at 0 V (${sig(VREF_MAX_V)} V, the case blocks/io.ts names for this resistor) and TX low with ` +
        `the input at V_MIDI (${sig(V3_MAX_V)} V)`,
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
        `from io_MIDI_OUT_TIP to GND, carrying the MIDI OUT loop current: at most the ring shorted to the tip, ${V3} ` +
        `/ (RA 4 x 130 ohm in parallel = ${sig(RA_GROUP_OHMS)} ohm + RC 10 ohm) = ${sig(RC_A)} A, Q_MIDI's on-resistance ` +
        "taken as 0. (The ring shorted to GND bypasses RC; a receiver in the loop adds its own resistance.)",
    },
    io_r_rb: {
      amps: RB_A,
      basis:
        "from io_MIDI_IN_TIP to the H11L1M's LED cathode, carrying the MIDI IN loop current from the remote " +
        "transmitter. Judgement, the model does not settle it: the remote is a MIDI transmitter, taken at 5 V + 5 % " +
        `= ${REMOTE_TX_V} V with the least series resistance CA-033 gives any transmitter (its 3.3 V values, which this ` +
        `board's own MIDI OUT fits: ${sig(RA_GROUP_OHMS)} ohm + 10 ohm) and the opto LED's drop as 0: ${REMOTE_TX_V} V / ` +
        `(${sig(RA_GROUP_OHMS)} + 10 + 220) ohm = ${sig(RB_A)} A`,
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
