/**
 * The h7 Seed bench board's panel (h7 Seed prototype plan, Task 9): the six control positions, the two footswitch
 * inputs with their hung boards, and the two LEDs. The full design's `controls_a`, `controls_b` and `fsw_led`
 * (circuits/h7-platform/pedal/controls.ts, fsw-led.ts) in Task 4's through-hole parts. Rulings CR-SEED-PANEL and
 * CR-SEED-PULL-UPS in docs/h7-seed-prototype/decisions.md.
 *
 * Per control position n (CR-PEDAL-CONTROL-NODE, `controlPositionNets`, `CONTROL_POSITION`; the ids are
 * `VARIANT_POSITIONS`'):
 * - the pot fit, rv_pos<n>, PTV09A-6 B10K on its project footprint (CR-SEED-POT-PTV09, the owner's G329-G331), ccw
 *   GND, cw VREF_A, wiper POS<n>_NODE (analog.md:364). Pin 1 is ccw by KiCad's PTV09A-1 numbering, which the footprint
 *   follows because the datasheet does not say (a controller ruling in CR-SEED-POT-PTV09: if wrong, the knob turns
 *   the wrong way and the two end wires are swapped at the bench);
 * - the button fit, sw_btn<n>, TC-6610-17-100G (CR-SEED-KEPT), POS<n>_NODE to POS<n>_BTN, and its pull-up
 *   r_pu<n> 10.0 kOhm from **3V3_PU** to the node. The full design pulls up to 3V3_D (power.md:417); here 3V3_D
 *   is Seed pin 38, which has no published rating (contract S-2), so the pull-up is on Task 5's 3V3_PU branch
 *   (CR-SEED-3V3-RAILS, CR-SEED-PULL-UPS);
 * - always fitted: r_btn<n> 1.00 kOhm POS<n>_BTN to GND, r_pos<n> 10.0 kOhm node to the contract pin, c_pos<n>
 *   100 nF X7R at the pin (mechanical-and-controls.md:300).
 * Both fits are on the board (EC-CONTROL-POSITIONS; spec "Per function"), and each position is one population
 * `Alternative`, `pos<n>_fit`, options `pot` and `button` (`CONTROL_FITS`). The pull-up belongs to the button
 * option, so it is never fitted beside a pot, where it would pull the wiper towards the digital supply. The fit
 * is per effect with no default (pedal-population.ts:13); one fit per position.
 *
 * Per footswitch f (R-22, power.md:415, CTL-04 schematic-checklist.md:183; S-5's series resistance):
 * - main board: j_fsw<f>, the 2-pad connection (`FOOTSWITCH_CONNECTION`: pin 1 FSW<f>_SW, pin 2 GND) as a 1 x 2
 *   through-hole header; r_fsw_pu<f> 10.0 kOhm from 3V3_PU (CR-SEED-PULL-UPS), c_fsw<f> 100 nF to GND, r_fsw<f>
 *   1.20 kOhm from the node to the contract pin FSW<f>;
 * - its hung board (spec "Outline": a separate small board): j_fsw<f>_hung, the same pins as two solder-wire pads
 *   with no part fitted (CR-SEED-FSW-WIRE-PADS), and sw_fsw<f>, the B3F-1000 tact switch (CR-SEED-FOOTSWITCH) from
 *   FSW<f>_SW to GND. A two-wire lead, which is not a board part, plugs onto the header and is soldered into the pads.
 *   `HUNG_BOARDS` names each hung board's parts.
 *
 * Per LED l (CTL-05 schematic-checklist.md:187; R-27 power.md:458): led<l> WP7113ID (CR-SEED-KEPT), anode from
 * V_LED through r_led<l> 100 ohm, cathode to q_led<l>'s drain; q_led<l> the TN0702N3-G (CR-SEED-NFET) for the
 * AO3400A, pads as Task 8 rules them (`NFET_PADS`, CR-SEED-RELAY-DRIVER-PINS), source GND; gate through 100 ohm
 * from the contract pin LED<l>, with 10.0 kOhm to GND (`LED_SWITCH`). V_LED is Task 5's branch, never pin 38.
 */
import type { Component, Network } from "../../../lib/model/index.ts"
import { VARIANT_POSITIONS } from "../../h7-platform/pedal-population.ts"
import { CONTROL_POSITION, FOOTSWITCH_CONNECTION, LED_SWITCH, controlPositionNets } from "../../h7-platform/pedal-rulings.ts"
import { block, capacitor, diode, part, potentiometer, pushButton, resistor } from "../../h7-platform/pedal/build.ts"
import { contractNet } from "../../h7-platform/pedal/nets.ts"
import type { Alternative } from "../population.ts"
import {
  BUTTON_KEPT, CERAMIC_100N, CONTROL_POT, FOOTSWITCH_HEADER, FOOTSWITCH_TACT, FOOTSWITCH_WIRE_PADS, LED_KEPT, NFET_LOGIC, metalFilmResistor,
} from "../parts.ts"
import { NFET_PADS } from "./bypass.ts"

const GND = contractNet("GND")
const VREF_A = contractNet("VREF_A")
const V_PU = "3V3_PU"
const V_LED = "V_LED"
const NODE = "CR-PEDAL-CONTROL-NODE"
const PANEL = "CR-SEED-PANEL"
const PULL_UPS = "CR-SEED-PULL-UPS"

/** The LED series resistor (power.md:458, R-27): 100 ohm, kept. `ledCurrentMax` checks it against the 20 mA allocation. */
export const LED_RESISTOR_OHMS = 100

export const PANEL_PORTS: readonly string[] = [
  VREF_A, V_PU, V_LED,
  ...[1, 2, 3, 4, 5, 6].map((n) => contractNet(`POS${n}`)),
  contractNet("FSW1"), contractNet("FSW2"), contractNet("LED1"), contractNet("LED2"), GND,
]

interface PositionIds {
  readonly pot: string
  readonly button: string
  readonly pullUp: string
  readonly btnRes: string
  readonly series: string
  readonly pinCap: string
}

/** Position n's ids from `VARIANT_POSITIONS`, refused if that list changed shape (as controls.ts does). */
function ids(n: number): PositionIds {
  const v = VARIANT_POSITIONS[n - 1]
  const [pot] = v?.potFit ?? []
  const [button, pullUp] = v?.buttonFit ?? []
  const [btnRes, series, pinCap] = v?.alwaysFitted ?? []
  if (v === undefined || v.position !== `POS${n}` || pot === undefined || button === undefined || pullUp === undefined ||
    btnRes === undefined || series === undefined || pinCap === undefined) {
    throw new Error(
      `VARIANT_POSITIONS (circuits/h7-platform/pedal-population.ts) has no complete entry for POS${n}; the prototype's panel ` +
        "takes its ids from it so the fit alternatives name exactly those parts. Not defaulted: an id typed here could drift from the list.",
    )
  }
  return { pot, button, pullUp, btnRes, series, pinCap }
}

/** A CONTROL_POSITION resistance as the RKM code `metalFilmResistor` takes; refused if it is not one of these. */
function rkm(ohms: number): string {
  const codes: Readonly<Record<number, string>> = { 1e3: "1K", 10e3: "10K" }
  const code = codes[ohms]
  if (code === undefined) {
    throw new Error(
      `CONTROL_POSITION (circuits/h7-platform/pedal-rulings.ts) gives ${ohms} ohm, which panel.ts has no MFR-25FBF52 code for; ` +
        "add the code here after a `bun run parts lookup`. Not defaulted, because a guessed code is a part number that may not exist.",
    )
  }
  return code
}

function position(n: number): Component[] {
  const nets = controlPositionNets(n)
  const id = ids(n)
  const pin = contractNet(nets.series.b)
  return [
    potentiometer(id.pot, "10k", { ccw: GND, wiper: nets.pot.wiper, cw: VREF_A }, CONTROL_POT,
      `analog.md:364 (10 kOhm linear pot from VREF_A to GND, wiper to R_POS); ${NODE} (ccw GND, cw VREF_A); CR-SEED-POT; ${PANEL} (pot option of pos${n}_fit)`),
    resistor(id.pullUp, "10.0k", V_PU, nets.pullUp.b, metalFilmResistor(rkm(CONTROL_POSITION.pullUpOhm)),
      `power.md:417 (R_PUn 10.0 kOhm, with a button; mechanical-and-controls.md:300); on 3V3_PU, not 3V3_D (${PULL_UPS}; contract S-2); ${PANEL} (button option)`),
    pushButton(id.button, nets.button["1"], nets.button["2"], BUTTON_KEPT,
      `parts.md:132 (button fit, TC-6610-17-100G); ${NODE}; CR-SEED-KEPT; ${PANEL} (button option of pos${n}_fit)`),
    resistor(id.btnRes, "1.00k", nets.buttonResistor.a, GND, metalFilmResistor(rkm(CONTROL_POSITION.buttonOhm)),
      `power.md:417 (R_BTNn 1.00 kOhm to GND); mechanical-and-controls.md:300 (always fitted); ${NODE}`),
    resistor(id.series, "10.0k", nets.series.a, pin, metalFilmResistor(rkm(CONTROL_POSITION.seriesOhm)),
      `analog.md:364 (R_POS 10.0 kOhm to the pin); mechanical-and-controls.md:300 (always fitted); ${NODE}`),
    capacitor(id.pinCap, "100n", pin, GND, CERAMIC_100N,
      `analog.md:364 (C_POS 100 nF X7R at the pin); mechanical-and-controls.md:300 (always fitted); ${NODE}; CR-SEED-SUPPLY-PASSIVES`),
  ]
}

/** Each control position's fit, one population Alternative per position (plan Task 2's type), for Task 10's manifest. */
export const CONTROL_FITS: readonly Alternative[] = [1, 2, 3, 4, 5, 6].map((n) => {
  const id = ids(n)
  return { id: `pos${n}_fit`, options: { pot: [id.pot], button: [id.button, id.pullUp] } }
})

const FSW_SOURCE = "CR-PEDAL-FOOTSWITCH (mechanical-and-controls.md:398, the 2-pin connection to the hung board)"

function footswitch(f: 1 | 2): Component[] {
  const pins = FOOTSWITCH_CONNECTION.pins(f)
  const node = pins["1"]
  const pinNets = { "1": node, "2": GND }
  return [
    part(`j_fsw${f}`, "connector", pinNets, FOOTSWITCH_HEADER, `${FSW_SOURCE}; main board side; ${PANEL}`),
    resistor(`r_fsw_pu${f}`, "10.0k", V_PU, node, metalFilmResistor("10K"),
      `power.md:415 (10.0 kOhm pull-up at the switch node; R-22); schematic-checklist.md:183 (CTL-04); on 3V3_PU, not 3V3_D (${PULL_UPS})`),
    capacitor(`c_fsw${f}`, "100n", node, GND, CERAMIC_100N, "power.md:415 (100 nF at the node); schematic-checklist.md:183 (100 nF from the node to GND)"),
    resistor(`r_fsw${f}`, "1.20k", node, contractNet(`FSW${f}`), metalFilmResistor("1K2"),
      "power.md:415 (1.20 kOhm 1 % from the node to the pin; R-22); contract S-5 (switch inputs carry series resistance)"),
    part(`j_fsw${f}_hung`, "connector", pinNets, FOOTSWITCH_WIRE_PADS,
      `${FSW_SOURCE}; hung board side (spec "Outline"); ${PANEL}; the lead soldered in, no part fitted (CR-SEED-FSW-WIRE-PADS)`),
    pushButton(`sw_fsw${f}`, node, GND, FOOTSWITCH_TACT,
      `spec Decisions (soft footswitch: a through-hole 6 x 6 tact switch on a hung board); CR-SEED-FOOTSWITCH; on the hung board (${PANEL})`),
  ]
}

/** The parts on each hung footswitch board; every other panel part is on the main board. */
export const HUNG_BOARDS: Readonly<Record<"fsw1" | "fsw2", readonly string[]>> = {
  fsw1: ["j_fsw1_hung", "sw_fsw1"],
  fsw2: ["j_fsw2_hung", "sw_fsw2"],
}

function led(l: 1 | 2): Component[] {
  const anode = `LED${l}_A`
  const cathode = `LED${l}_K`
  const gate = `LED${l}_G`
  const ctl05 = "schematic-checklist.md:187 (CTL-05)"
  return [
    diode(`led${l}`, anode, cathode, LED_KEPT, `${ctl05}: anode from the LED rail through R_LED, cathode to the drain; CR-SEED-KEPT`),
    resistor(`r_led${l}`, String(LED_RESISTOR_OHMS), V_LED, anode, metalFilmResistor("100R"),
      `power.md:458 (LED resistors 100 ohm; R-27); ${ctl05}; from V_LED (CR-SEED-3V3-RAILS), never pin 38`),
    part(`q_led${l}`, "ic", { [NFET_PADS.source]: GND, [NFET_PADS.gate]: gate, [NFET_PADS.drain]: cathode }, NFET_LOGIC,
      `${ctl05}: low-side N-MOSFET, source to GND; CR-SEED-NFET (for the AO3400A); pads: CR-SEED-RELAY-DRIVER-PINS`),
    resistor(`r_led${l}_g`, "100", contractNet(`LED${l}`), gate, metalFilmResistor("100R"),
      `${ctl05}: gate through a series resistor from LED${l}; CR-PEDAL-LED-MOSFET (${LED_SWITCH.gateSeriesOhm} ohm)`),
    resistor(`r_led${l}_pd`, "10.0k", gate, GND, metalFilmResistor("10K"),
      `${ctl05}: gate pull-down, R-13's 10.0 kOhm (CR-PEDAL-LED-MOSFET, ${LED_SWITCH.gatePullDownOhm} ohm)`),
  ]
}

export function panelBlock(): Network {
  return block([
    ...[1, 2, 3, 4, 5, 6].flatMap(position),
    ...footswitch(1), ...footswitch(2),
    ...led(1), ...led(2),
  ], PANEL_PORTS)
}
