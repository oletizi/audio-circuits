/**
 * The h7 Seed bench board's panel (h7 Seed prototype plan, Task 9; bench plan Task 3): the six control positions, the two
 * footswitch inputs and the two LEDs. The full design's `controls_a`, `controls_b` and `fsw_led`
 * (circuits/h7-platform/pedal/controls.ts, fsw-led.ts) in Task 4's through-hole parts. Rulings CR-SEED-PANEL and
 * CR-SEED-PULL-UPS in docs/h7-seed-prototype/decisions.md; CR-BENCH-JUNCTION-IDS, CR-BENCH-OFF-BOARD-PARTS and
 * CR-BENCH-NOT-CARRIED in docs/h7-seed-bench/decisions.md.
 *
 * ON THE BENCH THE CONTROLS AND FOOTSWITCHES ARE OFF THE BOARD. The pot or button of each position, and each footswitch's
 * tact switch, are wired to a junction group (`../junctions.ts`): `jn_pos<n>` (GND, NODE, VREF, BTN; spec ruling 3) and
 * `jn_fsw<f>` (SW, GND). The parts themselves, with the fork's ids, are in `../off-board.ts`; the footswitch lead's two
 * connectors are not carried.
 *
 * Per control position n (CR-PEDAL-CONTROL-NODE, `controlPositionNets`, `CONTROL_POSITION`; the ids are
 * `VARIANT_POSITIONS'`, `positionIds`):
 * - the pot fit, rv_pos<n>, off the board: ccw to the GND pad, wiper to NODE, cw to VREF (analog.md:364);
 * - the button fit, sw_btn<n>, off the board between NODE and BTN, and its pull-up r_pu<n> 10.0 kOhm, on the board, from
 *   **3V3_PU** to the node. The full design pulls up to 3V3_D (power.md:417); here 3V3_D is Seed pin 38, which has no
 *   published rating (contract S-2), so the pull-up is on Task 5's 3V3_PU branch (CR-SEED-3V3-RAILS, CR-SEED-PULL-UPS);
 * - always fitted: r_btn<n> 1.00 kOhm POS<n>_BTN to GND, r_pos<n> 10.0 kOhm node to the contract pin, c_pos<n>
 *   100 nF X7R at the pin (mechanical-and-controls.md:300). A button returns through r_btn<n>, which the BTN pad is
 *   above; the GND pad is the pot's.
 * Each position is one population `Alternative`, `pos<n>_fit`, options `pot` (no board part) and `button` (r_pu<n>)
 * (`CONTROL_FITS`). The pull-up belongs to the button option, so it is never fitted beside a pot, where it would pull the
 * wiper towards the digital supply. The fit is per effect with no default (pedal-population.ts:13); one fit per position.
 *
 * Per footswitch f (R-22, power.md:415, CTL-04 schematic-checklist.md:183; S-5's series resistance): the junction
 * `jn_fsw<f>` (SW on FSW<f>_SW, GND); r_fsw_pu<f> 10.0 kOhm from 3V3_PU (CR-SEED-PULL-UPS), c_fsw<f> 100 nF to GND, r_fsw<f>
 * 1.20 kOhm from the node to the contract pin FSW<f>. The tact switch sw_fsw<f> is wired to the junction.
 *
 * Per LED l (CTL-05 schematic-checklist.md:187; R-27 power.md:458): led<l> WP7113ID (CR-SEED-KEPT), anode from
 * V_LED through r_led<l> 100 ohm, cathode to q_led<l>'s drain; q_led<l> the TN0702N3-G (CR-SEED-NFET) for the
 * AO3400A, pads as Task 8 rules them (`NFET_PADS`, CR-SEED-RELAY-DRIVER-PINS), source GND; gate through 100 ohm
 * from the contract pin LED<l>, with 10.0 kOhm to GND (`LED_SWITCH`). V_LED is Task 5's branch, never pin 38.
 */
import type { Component, Network } from "../../../lib/model/index.ts"
import { VARIANT_POSITIONS } from "../../h7-platform/pedal-population.ts"
import { CONTROL_POSITION, FOOTSWITCH_CONNECTION, LED_SWITCH, controlPositionNets } from "../../h7-platform/pedal-rulings.ts"
import { block, capacitor, diode, part, resistor } from "../../h7-platform/pedal/build.ts"
import { contractNet } from "../../h7-platform/pedal/nets.ts"
import { junctionsOf } from "../junctions.ts"
import type { Alternative } from "../population.ts"
import { CERAMIC_100N, LED_KEPT, NFET_LOGIC, metalFilmResistor } from "../parts.ts"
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

export interface PositionIds {
  readonly pot: string
  readonly button: string
  readonly pullUp: string
  readonly btnRes: string
  readonly series: string
  readonly pinCap: string
}

/**
 * Position n's ids from `VARIANT_POSITIONS`, refused if that list changed shape (as controls.ts does). The pot and button
 * ids name the off-board parts (`../off-board.ts`), the rest board parts.
 */
export function positionIds(n: number): PositionIds {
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
  const id = positionIds(n)
  const pin = contractNet(nets.series.b)
  return [
    resistor(id.pullUp, "10.0k", V_PU, nets.pullUp.b, metalFilmResistor(rkm(CONTROL_POSITION.pullUpOhm)),
      `power.md:417 (R_PUn 10.0 kOhm, with a button; mechanical-and-controls.md:300); on 3V3_PU, not 3V3_D (${PULL_UPS}; contract S-2); ${PANEL} (button option)`),
    resistor(id.btnRes, "1.00k", nets.buttonResistor.a, GND, metalFilmResistor(rkm(CONTROL_POSITION.buttonOhm)),
      `power.md:417 (R_BTNn 1.00 kOhm to GND); mechanical-and-controls.md:300 (always fitted); ${NODE}`),
    resistor(id.series, "10.0k", nets.series.a, pin, metalFilmResistor(rkm(CONTROL_POSITION.seriesOhm)),
      `analog.md:364 (R_POS 10.0 kOhm to the pin); mechanical-and-controls.md:300 (always fitted); ${NODE}`),
    capacitor(id.pinCap, "100n", pin, GND, CERAMIC_100N,
      `analog.md:364 (C_POS 100 nF X7R at the pin); mechanical-and-controls.md:300 (always fitted); ${NODE}; CR-SEED-SUPPLY-PASSIVES`),
  ]
}

/**
 * Each control position's fit, one population Alternative per position (plan Task 2's type), for Task 10's manifest. On
 * the bench the pot and the button are off the board (`../off-board.ts`), so the pot option fits no board part and the
 * button option fits the pull-up alone.
 */
export const CONTROL_FITS: readonly Alternative[] = [1, 2, 3, 4, 5, 6].map((n) => {
  const id = positionIds(n)
  return { id: `pos${n}_fit`, options: { pot: [], button: [id.pullUp] } }
})

function footswitch(f: 1 | 2): Component[] {
  const node = FOOTSWITCH_CONNECTION.pins(f)["1"]
  return [
    resistor(`r_fsw_pu${f}`, "10.0k", V_PU, node, metalFilmResistor("10K"),
      `power.md:415 (10.0 kOhm pull-up at the switch node; R-22); schematic-checklist.md:183 (CTL-04); on 3V3_PU, not 3V3_D (${PULL_UPS})`),
    capacitor(`c_fsw${f}`, "100n", node, GND, CERAMIC_100N, "power.md:415 (100 nF at the node); schematic-checklist.md:183 (100 nF from the node to GND)"),
    resistor(`r_fsw${f}`, "1.20k", node, contractNet(`FSW${f}`), metalFilmResistor("1K2"),
      "power.md:415 (1.20 kOhm 1 % from the node to the pin; R-22); contract S-5 (switch inputs carry series resistance)"),
  ]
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
    ...junctionsOf("panel"),
  ], PANEL_PORTS)
}
