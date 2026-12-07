/**
 * The parts that leave the bench board (plan Task 3; CR-BENCH-OFF-BOARD-PARTS and CR-BENCH-NOT-CARRIED in
 * docs/h7-seed-bench/decisions.md; spec rulings 2 and 3).
 *
 * Each `OffBoardItem` is the fork's part, built by the fork's own call under its fork id (the board id, its block's prefix
 * included), with its kind, value, MPN, symbol and switching contacts and NO footprint: it is wired to its junction, not
 * soldered to the board. `wiring` maps each of its pins to a pin of the junction (`./junctions.ts`); a pin it does not name
 * is on no net. The nets the part is built with are the fork's block-local ones and are not read: `./rig.ts` puts each wired
 * pin on its junction pad's net, which is what the equivalence check compares.
 *
 * A control position's item has two fits, `pot` and `button`, one fitted per position (`ControlFits`); every other item
 * has one, `always`. The control wiring is spec ruling 3's: the pot's ccw to GND, wiper to NODE, cw to VREF; the button's
 * pin 1 to NODE and pin 2 to BTN, above R_BTN on the board, never to the GND pad (Review Focus 1).
 *
 * Not carried (CR-BENCH-NOT-CARRIED, `NOT_CARRIED` in `./equivalence.ts`): the footswitch's main-board header and hung-board
 * pads, J12-J15. They were the two ends of a two-wire lead; the bench wires the tact switch straight to its junction.
 */
import { NC } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { FOOTSWITCH_CONNECTION } from "../h7-platform/pedal-rulings.ts"
import { part, potentiometer, pushButton, switchingPart } from "../h7-platform/pedal/build.ts"
import { contractNet } from "../h7-platform/pedal/nets.ts"
import { positionIds } from "./blocks/panel.ts"
import { AUDIO_JACK_KEPT, BUTTON_KEPT, CONTROL_POT, DC_JACK, FOOTSWITCH_TACT, MIDI_JACK } from "./parts.ts"

export interface OffBoardFit {
  readonly component: Component
  /** The part's pin to the junction's pin name. */
  readonly wiring: Readonly<Record<string, string>>
}

export interface OffBoardItem {
  /** The junction's board id (`junctionBoardId`). */
  readonly junction: string
  /** `pot` and `button` for a control position, `always` otherwise. */
  readonly fits: Readonly<Record<string, OffBoardFit>>
}

const GND = contractNet("GND")
const VREF_A = contractNet("VREF_A")
const PANEL = "CR-SEED-PANEL"
const NODE = "CR-PEDAL-CONTROL-NODE"
const OFF = "off the bench board, wired to its junction (CR-BENCH-OFF-BOARD-PARTS)"

/** The fork's part under its board id. */
const onPage = (block: string, c: Component): Component => ({ ...c, id: `${block}_${c.id}` })

const always = (junction: string, component: Component, wiring: Readonly<Record<string, string>>): OffBoardItem =>
  ({ junction, fits: { always: { component, wiring } } })

// ---- power: the DC jack (the fork's blocks/power.ts:58) ----------------------------------------------------------------

function dcJack(): OffBoardItem {
  const jack = part("j_dc", "connector", { "1": GND, "2": "VIN_JACK", "3": NC }, DC_JACK,
    `CR-SEED-POWER-ENTRY; CR-SEED-DC-JACK (pads 1 centre, 2 sleeve, 3 switch); schematic-checklist.md:117 (PWR-01, centre pin GND, sleeve +V); ${OFF}`)
  return always("power_jn_9v", onPage("power", jack), { "1": "GND", "2": "+9V" })
}

// ---- bypass: the four audio jacks (the fork's blocks/bypass.ts:71-74) --------------------------------------------------

const JACK_IN = "schematic-checklist.md:151 (AIO-01, input jacks used as TS, R, RN and SN open); CR-SEED-KEPT"
const JACK_OUT = "schematic-checklist.md:168 (AIO-18, output jacks used as TS, TN, R, RN and SN open); CR-SEED-KEPT"
const NO_ESD = "no jack ESD part: CR-SEED-OPEN-ESD is open (OWN-03's PESD12VL1BA has no through-hole form)"

/** A TS jack: tip on `tip`, sleeve on GND, `tn` on the tip-normal; the no-plug contact only where TN carries a net. */
function tsJack(id: string, tip: string, tn: string | null, source: string): Component {
  const normal: ReadonlyArray<readonly [string, string]> = tn === null ? [] : [["T", "TN"]]
  return switchingPart(id, { T: tip, R: NC, S: GND, TN: tn ?? NC, RN: NC, SN: NC }, { "no plug": normal, "plug in": [] }, AUDIO_JACK_KEPT, `${source}; ${OFF}`)
}

function audioJacks(): OffBoardItem[] {
  const ts = { T: "T", S: "S" }
  return [
    always("bypass_jn_in_l", onPage("bypass", tsJack("j_in_l", "IN_TIP_L", null, `${JACK_IN}; bypass-relay.md:90 (IN_TIP_x); ${NO_ESD}`)), ts),
    always("bypass_jn_in_r", onPage("bypass", tsJack("j_in_r", "IN_TIP_R", "IN_TIP_L",
      `${JACK_IN}; bypass-relay.md:125 (the right input's tip-normal joins the left tip); ${NO_ESD}`)), { ...ts, TN: "TN" }),
    always("bypass_jn_out_l", onPage("bypass", tsJack("j_out_l", "OUT_JACK_L", null, `${JACK_OUT}; bypass-relay.md:94 (OUT_JACK_x); ${NO_ESD}`)), ts),
    always("bypass_jn_out_r", onPage("bypass", tsJack("j_out_r", "OUT_JACK_R", null, `${JACK_OUT}; bypass-relay.md:94 (OUT_JACK_x); ${NO_ESD}`)), ts),
  ]
}

// ---- panel: the control positions and footswitches (the fork's blocks/panel.ts:104-122, :132-148) ---------------------

function position(n: number): OffBoardItem {
  const id = positionIds(n)
  const node = `POS${n}_NODE`
  const pot = potentiometer(id.pot, "10k", { ccw: GND, wiper: node, cw: VREF_A }, CONTROL_POT,
    `analog.md:364 (10 kOhm linear pot from VREF_A to GND, wiper to R_POS); ${NODE} (ccw GND, cw VREF_A); CR-SEED-POT; ${PANEL} (pot option of pos${n}_fit); ${OFF}`)
  const button = pushButton(id.button, node, `POS${n}_BTN`, BUTTON_KEPT,
    `parts.md:132 (button fit, TC-6610-17-100G); ${NODE}; CR-SEED-KEPT; ${PANEL} (button option of pos${n}_fit); ${OFF}`)
  return {
    junction: `panel_jn_pos${n}`,
    fits: {
      pot: { component: onPage("panel", pot), wiring: { ccw: "GND", wiper: "NODE", cw: "VREF" } },
      button: { component: onPage("panel", button), wiring: { "1": "NODE", "2": "BTN" } },
    },
  }
}

function footswitch(f: 1 | 2): OffBoardItem {
  const pins = FOOTSWITCH_CONNECTION.pins(f)
  const tact = pushButton(`sw_fsw${f}`, pins["1"], pins["2"], FOOTSWITCH_TACT,
    `spec Decisions (soft footswitch: a through-hole 6 x 6 tact switch); CR-SEED-FOOTSWITCH; wired straight to its junction, the lead's two connectors not carried (CR-BENCH-NOT-CARRIED); ${OFF}`)
  return always(`panel_jn_fsw${f}`, onPage("panel", tact), { "1": "SW", "2": "GND" })
}

// ---- io: the expression and MIDI jacks (the fork's blocks/io.ts:93, :143, :150) ----------------------------------------

const READINGS = "CR-PEDAL-DIGITAL-READINGS"
const CA033 = "MMA/AMEI CA-033 (2014)"
const IO_ESD = "no jack ESD part: CR-SEED-OPEN-ESD is open (OWN-03)"

function ioJacks(): OffBoardItem[] {
  const exp = switchingPart("j_exp", { T: "EXP_TIP_J", R: "EXP_RING", S: GND, RN: "EXP_RN", TN: NC, SN: NC }, { "no plug": [["R", "RN"]], "plug in": [] }, AUDIO_JACK_KEPT,
    `schematic-checklist.md:197 (CTL-09, ring = reference, tip = wiper, sleeve = GND); analog.md:340 (ring-normal); pins and contacts: ${READINGS}; CR-SEED-KEPT; ${IO_ESD}; ${OFF}`)
  const midiOut = part("j_midi_out", "connector", { T: "MIDI_OUT_TIP", R: "MIDI_OUT_RING", S: GND }, MIDI_JACK,
    `spec Decisions (MIDI on 3.5 mm TRS, Type A); RP-054 p. 1 (tip pin 5, ring pin 4, sleeve pin 2); ${CA033} p. 2 (pin 2 tied to ground on the transmitter); CR-SEED-MIDI-JACK; ${IO_ESD}; ${OFF}`)
  const midiIn = part("j_midi_in", "connector", { T: "MIDI_IN_TIP", R: "MIDI_IN_RING", S: NC }, MIDI_JACK,
    `spec Decisions (TRS Type A); RP-054 p. 1; ${CA033} p. 3 (pin 2 and the shield: no DC path to the receiver's ground); CR-SEED-MIDI-JACK; ${IO_ESD}; ${OFF}`)
  return [
    always("io_jn_exp", onPage("io", exp), { T: "T", R: "R", S: "S", RN: "RN" }),
    always("io_jn_midi_out", onPage("io", midiOut), { T: "T", R: "R", S: "S" }),
    always("io_jn_midi_in", onPage("io", midiIn), { T: "T", R: "R" }),
  ]
}

/** Every off-board item, one per junction, in `JUNCTIONS` order. */
export const OFF_BOARD: readonly OffBoardItem[] = [
  dcJack(),
  ...audioJacks(),
  ...[1, 2, 3, 4, 5, 6].map(position),
  footswitch(1),
  footswitch(2),
  ...ioJacks(),
]

/** The item wired to a junction (board id), or undefined when `id` is no junction. */
export function offBoardItem(id: string): OffBoardItem | undefined {
  return OFF_BOARD.find((i) => i.junction === id)
}

/**
 * Refuses `network` when it holds junction `id` but none of the parts wired to it. A check that reads loads or roles off
 * the parts (a pot's current on VREF_A, a button's pull-up) would otherwise see the bare pad and count nothing: a skipped
 * check that looks like a pass. Such a check runs on the rig (`./rig.ts`), where each wired part is in the network.
 */
export function requireWiredPart(network: Network, id: string, check: string): void {
  const item = offBoardItem(id)
  if (item === undefined) throw new Error(`${check}: "${id}" is not a junction; requireWiredPart takes a junction's board id`)
  const wired = Object.values(item.fits).map((f) => f.component.id)
  if (!network.components.some((c) => wired.includes(c.id))) {
    throw new Error(
      `${check}: junction "${id}" is in the network but none of the parts wired to it (${wired.join(", ")}) is; run the check on the rig ` +
        "(circuits/h7-seed-bench/rig.ts), where each wired part is counted. Not counted as nothing: a pad's load is what is wired to it",
    )
  }
}
