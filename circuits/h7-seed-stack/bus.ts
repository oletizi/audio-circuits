/**
 * The h7 Seed stack's bus: the one source file for the pass-through header every board carries (plan 1 Task 5; spec "The
 * bus", approach A: a pass-through header stack on standoffs, any board order). The model, every board and the rig read
 * it; no board restates it. CR-STACK-BUS in docs/h7-seed-stack/decisions.md records the choices made here.
 *
 * - `BUS_HEADER`: the header, its per-pin current and the data sheet that states it.
 * - `BUS_PINS`: pin to net, numbered as the header numbers them (odd pins one row, even pins the other); null is a
 *   reserved spare.
 * - `NET_CLASSES`: each bus net's class, a hand-written table chosen by judgement; the non-obvious calls are reasoned in
 *   CR-STACK-BUS.
 * - `RAIL_AMPS`: each supply and ground net's current, from the bench's own figures (`../h7-seed-bench/supplies.ts`,
 *   and for VREF_A `../h7-seed-bench/pin21.ts`), each calculation stated beside it.
 *
 * `tests/circuits/h7-seed-stack-bus.test.ts` holds it to `busRuleViolations` (`tools/stack/bus-rules.ts`) for every
 * control fit, and holds the column count at the least the rules allow with four spares.
 */
import type { BusHeader, BusLineClass, BusPin } from "../../tools/stack/bus-rules.ts"
import { VREF_A_LIMITS } from "../h7-seed-bench/pin21.ts"
import { ADAPTER, SCHOTTKY, rail3v3Loads, railVaBudget, vin9vCurrent } from "../h7-seed-bench/supplies.ts"

const SAMTEC_F212 =
  "Samtec ESW, ESQ SERIES ELEVATED SOCKET sheet F-212 (Farnell copy https://www.farnell.com/datasheets/1596098.pdf, " +
  "one page, created 2012-04-18): (2,54mm) .100\" pitch; ROW OPTION -D = Double Row; NO. PINS PER ROW 01 thru 36; " +
  "LEAD STYLE -14 is the one listed under \"PC/104 J1/P1 'Stackthrough' Connectors\" (ESQ-132-14-G-D); CURRENT RATING " +
  "table, 6 POSITIONS (2x3) POWERED: 6.9A at 20C, 6.0A at 40C, 5.3A at 60C, 3.5A at 95C ambient, the 95C row taken"

/**
 * The parts making up the header, in column order. F-212 offers at most 36 positions per row, fewer than the bus needs,
 * so it is two ESQ double-row stackthrough sockets end to end; the rules number their pins as one header, and the bus
 * test holds every audio and USB data pin's ground to its own part, so no pin relies on a neighbour across the gap.
 */
export const BUS_HEADER_PARTS = [
  { mpn: "ESQ-120-14-G-D", columns: 20, footprint: "Connector_PinSocket_2.54mm:PinSocket_2x20_P2.54mm_Vertical" },
  { mpn: "ESQ-119-14-G-D", columns: 19, footprint: "Connector_PinSocket_2.54mm:PinSocket_2x19_P2.54mm_Vertical" },
] as const

export const BUS_HEADER: BusHeader = {
  rows: 2,
  columns: BUS_HEADER_PARTS.reduce((s, p) => s + p.columns, 0),
  mpn: BUS_HEADER_PARTS.map((p) => p.mpn).join(" + "),
  amps_per_pin: 3.5,
  source: SAMTEC_F212,
}

/**
 * Columns in order, each [odd pin, even pin]. Columns 1-12 are four audio blocks: odd row audio, ground, audio; even row
 * a quiet net, audio under the ground, a quiet net. Columns 13-16 hold VMID_PROTO and the two USB data pairs, each data
 * pin beside one of two grounds. The rest carry no audio, so their order is free: controls and slow lines, switching
 * lines, the spare Seed GPIO, the supplies, then the reserved spares.
 */
const COLUMNS: ReadonlyArray<readonly [string | null, string | null]> = [
  ["bypass_IN_TIP_L", "VA_PROTO"],
  ["GND", "FX_IN_L"],
  ["bypass_IN_TIP_R", "VA_PROTO"],
  ["FX_IN_R", "VREF_A"],
  ["GND", "SEED_AUDIO_IN_R"],
  ["SEED_AUDIO_IN_L", "VREF_A"],
  ["SEED_AUDIO_OUT_L", "POS1"],
  ["GND", "FX_OUT_L"],
  ["SEED_AUDIO_OUT_R", "POS2"],
  ["FX_OUT_R", "POS3"],
  ["GND", "bypass_OUT_JACK_R"],
  ["bypass_OUT_JACK_L", "POS4"],
  ["VMID_PROTO", "POS5"],
  ["GND", "USB_DP"],
  ["io_USB_C_DP", "USB_DM"],
  ["io_USB_C_DM", "GND"],
  ["io_USB_CC1", "io_USB_CC2"],
  ["io_VBUS", "io_USB_SHIELD"],
  ["USB_VBUS_SENSE", "POS6"],
  ["EXPR_TIP", "EXPR_DETECT"],
  ["io_EXP_TIP_J", "io_EXP_RING"],
  ["io_EXP_RN", "HW_REV"],
  ["FSW1", "FSW2"],
  ["EXP_I2C_SCL", "EXP_I2C_SDA"],
  ["MIDI_UART_TX", "MIDI_UART_RX"],
  ["io_MIDI_OUT_TIP", "io_MIDI_OUT_RING"],
  ["io_MIDI_IN_TIP", "io_MIDI_IN_RING"],
  ["LED1", "LED2"],
  ["RELAY_EN", "SPARE1"],
  ["SPARE2", "SPARE3"],
  ["SPARE4", "SPARE5"],
  ["V_LED", "V_LED"],
  ["V_MIDI", "V_MIDI"],
  ["3V3_PU", "3V3_PU"],
  ["V_COIL", "V_COIL"],
  ["VIN_MOD", "VIN_MOD"],
  ["power_VIN_JACK", "power_VIN_JACK"],
  [null, null],
  [null, null],
]

if (COLUMNS.length !== BUS_HEADER.columns) {
  throw new Error(
    `bus.ts: the pinout has ${COLUMNS.length} columns and the header ${BUS_HEADER.columns}; ` +
      "make COLUMNS and BUS_HEADER_PARTS in circuits/h7-seed-stack/bus.ts agree",
  )
}

export const BUS_PINS: readonly BusPin[] = COLUMNS.flatMap(([odd, even], i) => [
  { pin: 2 * i + 1, net: odd },
  { pin: 2 * i + 2, net: even },
])

/**
 * Where a bus pin physically is: which header part (1-based, in `BUS_HEADER_PARTS` order) and that part's own pin number.
 * The one mapping; every board's and the extender's connector components read it. Part 1 holds bus pins 1 to 2 x its
 * columns, part 2 the pins after, each renumbered from 1 as its own part numbers them.
 */
export function busPinPlacement(pin: number): { readonly part: number; readonly pin: number } {
  let first = 1
  for (let i = 0; i < BUS_HEADER_PARTS.length; i++) {
    const count = BUS_HEADER.rows * BUS_HEADER_PARTS[i].columns
    if (pin >= first && pin < first + count) return { part: i + 1, pin: pin - first + 1 }
    first += count
  }
  throw new Error(`busPinPlacement: bus pin ${pin} is outside the header's 1 to ${first - 1}; use a pin number from BUS_PINS (circuits/h7-seed-stack/bus.ts)`)
}

const classesOf = (cls: BusLineClass, nets: readonly string[]): Record<string, BusLineClass> =>
  Object.fromEntries(nets.map((n) => [n, cls]))

/**
 * Each bus net's class. The ones that are not obvious are in CR-STACK-BUS: VMID_PROTO (audio), VREF_A (supply), the USB
 * receptacle's VBUS, CC and shield (switching), USB_VBUS_SENSE (slow), the footswitches (slow), the expansion I2C and
 * the spare Seed GPIO (switching).
 */
export const NET_CLASSES: Readonly<Record<string, BusLineClass>> = {
  ...classesOf("ground", ["GND"]),
  ...classesOf("supply", ["VA_PROTO", "VREF_A", "VIN_MOD", "power_VIN_JACK", "V_COIL", "V_LED", "V_MIDI", "3V3_PU"]),
  ...classesOf("audio", [
    "bypass_IN_TIP_L", "bypass_IN_TIP_R", "FX_IN_L", "FX_IN_R", "SEED_AUDIO_IN_L", "SEED_AUDIO_IN_R",
    "SEED_AUDIO_OUT_L", "SEED_AUDIO_OUT_R", "FX_OUT_L", "FX_OUT_R", "bypass_OUT_JACK_L", "bypass_OUT_JACK_R", "VMID_PROTO",
  ]),
  ...classesOf("switching", [
    "USB_DP", "USB_DM", "io_USB_C_DP", "io_USB_C_DM", "io_USB_CC1", "io_USB_CC2", "io_VBUS", "io_USB_SHIELD",
    "EXP_I2C_SCL", "EXP_I2C_SDA", "MIDI_UART_TX", "MIDI_UART_RX", "io_MIDI_OUT_TIP", "io_MIDI_OUT_RING",
    "io_MIDI_IN_TIP", "io_MIDI_IN_RING", "LED1", "LED2", "RELAY_EN", "SPARE1", "SPARE2", "SPARE3", "SPARE4", "SPARE5",
  ]),
  ...classesOf("slow", [
    "POS1", "POS2", "POS3", "POS4", "POS5", "POS6", "EXPR_TIP", "EXPR_DETECT", "io_EXP_TIP_J", "io_EXP_RING",
    "io_EXP_RN", "HW_REV", "FSW1", "FSW2", "USB_VBUS_SENSE",
  ]),
}

/**
 * Supply nets that carry switched current although `NET_CLASSES` draws them as supply: V_COIL feeds the relay coils (and
 * returns each coil's flyback clamp), V_LED feeds the LEDs the MOSFETs switch, V_MIDI feeds the MIDI output driver and
 * the MIDI buffer and receiver. They are not reclassified because the pinout drawing colours each pin by its class; the
 * bus test holds none of them header-adjacent to an audio pin (`netsBesideAudio`, `tools/stack/bus-rules.ts`).
 */
export const SWITCHED_CURRENT_SUPPLIES: ReadonlySet<string> = new Set(["V_COIL", "V_LED", "V_MIDI"])

/**
 * Which 0 ohm link branch of the 3.3 V rail (`circuits/h7-seed-bench/blocks/power.ts`, r_link_coil, r_link_led,
 * r_link_midi, r_link_pu) each of `rail3v3Loads()` sits on, by load name. A load not named here refuses: a 3.3 V load
 * on no branch would leave a bus rail sized short.
 */
const BRANCH_OF_3V3_LOAD: Readonly<Record<string, string>> = {
  "relay coils, two": "V_COIL",
  "LEDs, two": "V_LED",
  "MIDI OUT loop": "V_MIDI",
  "Q_MIDI gate pull-up": "V_MIDI",
  "MIDI OUT buffer and TX pull-up": "V_MIDI",
  "MIDI IN receiver": "V_MIDI",
  "button pull-ups, six": "3V3_PU",
  "footswitch pull-ups, two": "3V3_PU",
}

/** Each 3.3 V branch's current: the sum of its loads' faulted figures (a shorted MIDI cable included), the worst case. */
function branchAmps(): Record<string, number> {
  const out: Record<string, number> = {}
  for (const load of rail3v3Loads()) {
    const branch = BRANCH_OF_3V3_LOAD[load.name]
    if (branch === undefined) {
      throw new Error(
        `bus.ts: the 3.3 V load "${load.name}" (circuits/h7-seed-bench/supplies.ts rail3v3Loads) is on no branch in ` +
          "BRANCH_OF_3V3_LOAD (circuits/h7-seed-stack/bus.ts); add it to the branch its 0 ohm link feeds. Not defaulted: " +
          "a load left out sizes its bus rail short",
      )
    }
    out[branch] = (out[branch] ?? 0) + load.faultedA
  }
  return out
}

/**
 * VIN_MOD is the Seed's supply through power_d_mod, a 1N5819 (SCHOTTKY in supplies.ts). No Seed current is stated in
 * supplies.ts, so the bound is that diode's 1.0 A rating: the branch is overloaded above it (`schottkyVf` refuses there).
 */
const VIN_MOD_A = SCHOTTKY.ratedA.value

/**
 * power_VIN_JACK feeds both series diodes: VIN_MOD's bound plus `vin9vCurrent` at the lowest S-1 adapter voltage (9 V
 * taken 5 % low, ADAPTER), where the 3.3 V converter draws most.
 */
const VIN_JACK_A = VIN_MOD_A + vin9vCurrent(ADAPTER.minV.value * (1 - ADAPTER.tolerance.value))

export const RAIL_AMPS: Readonly<Record<string, number>> = {
  ...branchAmps(),
  /** `railVaBudget().totalA`: the op-amps, signal, dividers and r_va_load at VA_PROTO's highest voltage. */
  VA_PROTO: railVaBudget().totalA,
  VIN_MOD: VIN_MOD_A,
  power_VIN_JACK: VIN_JACK_A,
  /**
   * Not in supplies.ts. The contract's VREF_A transient limit (module-interface.json via pin21.ts `VREF_A_LIMITS`), the
   * most the bench's own budget test lets the loads on pin 21 draw; CR-STACK-BUS records the deviation.
   */
  VREF_A: VREF_A_LIMITS.maxTransientA,
  /** Every supplied current returns on GND, and all of it enters at the DC jack: power_VIN_JACK's figure. */
  GND: VIN_JACK_A,
}
