/**
 * The h7 Seed stack's bus: the one source file for the pass-through header every board carries (plan 1 Task 5; spec "The
 * bus", approach A: a pass-through header stack on standoffs, any board order). The model, every board and the rig read
 * it; no board restates it. CR-STACK-BUS in docs/h7-seed-stack/decisions.md records the choices made here.
 *
 * SPLIT BY FUNCTION (owner, G360): the header is two sockets, an AUDIO socket carrying only the audio nets, their grounds
 * and the audio supplies, and a DIGITAL socket carrying everything else. Until G360 it was one 2 x 39 field cut at
 * column 20 only because Samtec's ESQ stops at 36 per row, which put USB, CC, VBUS, the shield and the expression nets
 * on the audio socket. The pinout below is a DRAFT for the owner's verdict; G349's approval and G350 do not hold for it.
 *
 * - `BUS_HEADER_PARTS`, `BUS_HEADER`: the two sockets, the end of each that faces the other, the per-pin current and the
 *   data sheet that states it.
 * - `BUS_PINS`: pin to net, numbered across the parts (part 1's pins first), odd pins one row and even pins the other
 *   within each part; null is a reserved spare.
 * - `NET_CLASSES`: each bus net's class, a hand-written table chosen by judgement; the non-obvious calls are reasoned in
 *   CR-STACK-BUS.
 * - `AUDIO_SUPPLIES`: the supply and reference nets the audio socket may carry besides audio nets and ground.
 * - `SWITCHED_CURRENT_SUPPLIES`: supply nets that carry switched current, ordered with the switching nets.
 * - `RAIL_AMPS`: each supply and ground net's current, from the bench's own figures (`../h7-seed-bench/supplies.ts`,
 *   and for VREF_A `../h7-seed-bench/pin21.ts`), each calculation stated beside it.
 *
 * `tests/circuits/h7-seed-stack-bus.test.ts` holds it to `busRuleViolations` (`tools/stack/bus-rules.ts`) for every
 * control fit, and holds each part's column count at the least the rules allow, with four spares on the digital part.
 * CR-STACK-BUS records each call made here, with its cost if wrong.
 */
import type { AudioDirection, BusHeader, BusHeaderPart, BusLineClass, BusPin } from "../../tools/stack/bus-rules.ts"
import { pinPlace } from "../../tools/stack/bus-rules.ts"
import { VREF_A_LIMITS } from "../h7-seed-bench/pin21.ts"
import { ADAPTER, SCHOTTKY, rail3v3Loads, railVaBudget, vin9vCurrent } from "../h7-seed-bench/supplies.ts"

const SAMTEC_F212 =
  "Samtec ESW, ESQ SERIES ELEVATED SOCKET sheet F-212 (Farnell copy https://www.farnell.com/datasheets/1596098.pdf, " +
  "one page, created 2012-04-18): (2,54mm) .100\" pitch; ROW OPTION -D = Double Row; NO. PINS PER ROW 01 thru 36; " +
  "LEAD STYLE -14 is the one listed under \"PC/104 J1/P1 'Stackthrough' Connectors\" (ESQ-132-14-G-D); CURRENT RATING " +
  "table, 6 POSITIONS (2x3) POWERED: 6.9A at 20C, 6.0A at 40C, 5.3A at 60C, 3.5A at 95C ambient, the 95C row taken"

/** The owner's words the facing ends read, verbatim (G360's addendum). */
export const OWNER_ORDERING_WORDS =
  "put the switching pins and the audio pins to the end of their respective rows. that will allow maximum separation"

/**
 * The facing ends. The owner, G360 (docs/known-gaps.md, the paragraph added after the entry), verbatim, in
 * `OWNER_ORDERING_WORDS`. Reading used, for the owner to correct at the verdict: the audio part's LAST column faces the
 * digital part, and the digital part's column 1 faces the audio part. Read left to right the field runs: on J38 the
 * audio inputs, a ground column, the audio outputs (each signal with its own ground across the row), then VMID_PROTO
 * and VA_PROTO; on J39 VREF_A, the slow nets,
 * the steady supplies, the switched-current supplies (V_LED, V_MIDI, V_COIL), the switching nets, the reserved spares,
 * then the two USB data pairs, each with ground on both sides. The sockets' poses are not fixed yet (plan 4 Task 5 waits on this pinout); a layout orients each socket
 * with its facing end toward the other.
 */
const FACING_SOURCE =
  `owner, G360 addendum: "${OWNER_ORDERING_WORDS}"; reading: the audio part's last column and the digital part's column 1 face each other`

/**
 * The header's two parts, in bus-pin order. Part 1 (J38) is the audio socket, part 2 (J39) the digital socket. Each is
 * sized to its contents (the bus test computes the least column count each allows) and within F-212's 36 per row. The
 * footprints are KiCad's 2-row 2.54 mm vertical sockets of the same column count, stand-ins for the ESQ pad field only
 * (CR-STACK-BUS, header footprints), each checked on disk in `/usr/share/kicad/footprints/Connector_PinSocket_2.54mm.pretty`.
 */
export const BUS_HEADER_PARTS = [
  {
    mpn: "ESQ-115-14-G-D",
    columns: 15,
    footprint: "Connector_PinSocket_2.54mm:PinSocket_2x15_P2.54mm_Vertical",
    role: "audio",
    facingEnd: "last-column",
    facingSource: FACING_SOURCE,
  },
  {
    mpn: "ESQ-131-14-G-D",
    columns: 31,
    footprint: "Connector_PinSocket_2.54mm:PinSocket_2x31_P2.54mm_Vertical",
    role: "digital",
    facingEnd: "first-column",
    facingSource: FACING_SOURCE,
  },
] as const

const RULE_PARTS: readonly BusHeaderPart[] = BUS_HEADER_PARTS.map((p) => ({
  columns: p.columns,
  facingEnd: p.facingEnd,
  audio: p.role === "audio",
}))

export const BUS_HEADER: BusHeader = {
  rows: 2,
  parts: RULE_PARTS,
  mpn: BUS_HEADER_PARTS.map((p) => p.mpn).join(" + "),
  amps_per_pin: 3.5,
  source: SAMTEC_F212,
}

/**
 * The audio socket's supply and reference nets (G360's "the audio supplies"): VA_PROTO, the op-amps' supply, and
 * VMID_PROTO, the bias the audio rides on (audio by class, a supply by placement). VREF_A is not one: its loads are the
 * pot tops, the expression op-amp, EXPR_DETECT and the HW_REV divider, all on the digital socket (CR-STACK-BUS).
 */
export const AUDIO_SUPPLIES: ReadonlySet<string> = new Set(["VA_PROTO", "VMID_PROTO"])

/**
 * Each audio-class net's direction, for the rule that no input sits beside an output (G360 option A). The stage map,
 * in signal order: input jack -> bypass relay -> input buffer -> Seed -> output stage -> bypass relay -> output jack.
 * An INPUT is a net on the way into the Seed (bypass_IN_TIP_*, the jack into the relay; FX_IN_*, the relay into the
 * input buffer; SEED_AUDIO_IN_*, the buffer into the Seed); an OUTPUT is a net on the way out (SEED_AUDIO_OUT_*, the
 * Seed into the output stage; FX_OUT_*, the stage into the relay; bypass_OUT_JACK_*, the relay into the output jack).
 * The coupling the rule guards against is an output fed back into an input, a loop around the whole pedal. Two nets on
 * the same side of the Seed are a forward path, so they may sit together. VMID_PROTO is the bias every stage rides on:
 * neither.
 */
export const AUDIO_DIRECTION: Readonly<Record<string, AudioDirection>> = {
  bypass_IN_TIP_L: "input", bypass_IN_TIP_R: "input", FX_IN_L: "input", FX_IN_R: "input",
  SEED_AUDIO_IN_L: "input", SEED_AUDIO_IN_R: "input",
  SEED_AUDIO_OUT_L: "output", SEED_AUDIO_OUT_R: "output", FX_OUT_L: "output", FX_OUT_R: "output",
  bypass_OUT_JACK_L: "output", bypass_OUT_JACK_R: "output",
  VMID_PROTO: "bias",
}

/**
 * The audio socket, columns in order, each [odd pin, even pin]; column 1 is the far end, column 15 faces the digital
 * socket. The owner's option A (G360): every audio-class pin has its own ground across the row.
 *
 * - Signals on the odd row, grounds on the even. In pin order (a ribbon's conductor order) the socket then reads
 *   signal, ground, signal, ground ... VMID_PROTO, ground, VA_PROTO, VA_PROTO, so every audio wire has ground on both
 *   sides but pin 1, which is the ribbon's edge conductor with ground on its only side. Signals on the even row would
 *   put VMID_PROTO (the last audio pin) beside VA_PROTO on the ribbon.
 * - Along the odd row each signal sits beside the other channel of its own node (L beside R), and the nodes run in
 *   signal order, so where two nodes meet they are one stage's input and output on the same side of the Seed:
 *   bypass_IN_TIP_R / FX_IN_L across the relay, FX_IN_R / SEED_AUDIO_IN_L across the input buffer, SEED_AUDIO_OUT_R /
 *   FX_OUT_L across the output stage, FX_OUT_R / bypass_OUT_JACK_L across the relay.
 * - Column 7 is ground on both rows, between the inputs (columns 1-6) and the outputs (8-13): twelve signals in
 *   one row cannot run inputs then outputs without an input meeting an output, and VMID_PROTO cannot stand between them
 *   because the facing-end ordering keeps it at the supply end. That column is the one pin pair option A costs over the
 *   2 x 14 it was offered at.
 * - Column 14 is VMID_PROTO with its ground; column 15, the facing end, is VA_PROTO.
 */
const AUDIO_COLUMNS: ReadonlyArray<readonly [string | null, string | null]> = [
  ["bypass_IN_TIP_L", "GND"],
  ["bypass_IN_TIP_R", "GND"],
  ["FX_IN_L", "GND"],
  ["FX_IN_R", "GND"],
  ["SEED_AUDIO_IN_L", "GND"],
  ["SEED_AUDIO_IN_R", "GND"],
  ["GND", "GND"],
  ["SEED_AUDIO_OUT_L", "GND"],
  ["SEED_AUDIO_OUT_R", "GND"],
  ["FX_OUT_L", "GND"],
  ["FX_OUT_R", "GND"],
  ["bypass_OUT_JACK_L", "GND"],
  ["bypass_OUT_JACK_R", "GND"],
  ["VMID_PROTO", "GND"],
  ["VA_PROTO", "VA_PROTO"],
]

/**
 * The digital socket, columns in order; column 1 faces the audio socket. VREF_A first, beside the slow nets it feeds,
 * then the slow nets, then the steady supplies, then V_LED, V_MIDI and V_COIL (switched current, ordered with the
 * switching nets), then the switching nets, the four reserved spares, and the USB block at the far end.
 *
 * The USB block (the owner, G360, at the split pinout's verdict: a ground on both sides of each USB pair) is GND/GND,
 * io_USB_C_DP/io_USB_C_DM, GND/GND, USB_DP/USB_DM: each pair across one column, a full ground column on each side, and
 * the Seed's pair in the part's last column, where it has no outer neighbour. That is four grounds for the two pairs,
 * the least the rule allows; any other place for the pairs needs a ground column on both sides of each. The ground
 * left over beside USB_VBUS_SENSE pads the slow nets to whole columns.
 */
const DIGITAL_COLUMNS: ReadonlyArray<readonly [string | null, string | null]> = [
  ["VREF_A", "VREF_A"],
  ["POS1", "POS2"],
  ["POS3", "POS4"],
  ["POS5", "POS6"],
  ["FSW1", "FSW2"],
  ["EXPR_TIP", "EXPR_DETECT"],
  ["io_EXP_TIP_J", "io_EXP_RING"],
  ["io_EXP_RN", "HW_REV"],
  ["USB_VBUS_SENSE", "GND"],
  ["VIN_MOD", "VIN_MOD"],
  ["power_VIN_JACK", "power_VIN_JACK"],
  ["3V3_PU", "3V3_PU"],
  ["V_LED", "V_LED"],
  ["V_MIDI", "V_MIDI"],
  ["V_COIL", "V_COIL"],
  ["io_USB_CC1", "io_USB_CC2"],
  ["io_VBUS", "io_USB_SHIELD"],
  ["EXP_I2C_SCL", "EXP_I2C_SDA"],
  ["MIDI_UART_TX", "MIDI_UART_RX"],
  ["io_MIDI_OUT_TIP", "io_MIDI_OUT_RING"],
  ["io_MIDI_IN_TIP", "io_MIDI_IN_RING"],
  ["LED1", "LED2"],
  ["RELAY_EN", "SPARE1"],
  ["SPARE2", "SPARE3"],
  ["SPARE4", "SPARE5"],
  [null, null],
  [null, null],
  ["GND", "GND"],
  ["io_USB_C_DP", "io_USB_C_DM"],
  ["GND", "GND"],
  ["USB_DP", "USB_DM"],
]

const PART_COLUMNS = [AUDIO_COLUMNS, DIGITAL_COLUMNS] as const
BUS_HEADER_PARTS.forEach((part, i) => {
  if (PART_COLUMNS[i].length !== part.columns) {
    throw new Error(
      `bus.ts: part ${i + 1} (${part.mpn}) has ${part.columns} columns and its pinout ${PART_COLUMNS[i].length}; ` +
        "make AUDIO_COLUMNS / DIGITAL_COLUMNS and BUS_HEADER_PARTS in circuits/h7-seed-stack/bus.ts agree",
    )
  }
})

export const BUS_PINS: readonly BusPin[] = PART_COLUMNS.flat().flatMap(([odd, even], i) => [
  { pin: 2 * i + 1, net: odd },
  { pin: 2 * i + 2, net: even },
])

/**
 * Where a bus pin physically is: which header part (1-based, in `BUS_HEADER_PARTS` order) and that part's own pin number.
 * The one mapping; every board's and the extender's connector components read it. Part 1 holds bus pins 1 to 2 x its
 * columns, part 2 the pins after, each renumbered from 1 as its own part numbers them.
 */
export function busPinPlacement(pin: number): { readonly part: number; readonly pin: number } {
  const at = pinPlace(pin, BUS_HEADER)
  if (at === null) {
    throw new Error(`busPinPlacement: bus pin ${pin} is outside the header's 1 to ${BUS_PINS.length}; use a pin number from BUS_PINS (circuits/h7-seed-stack/bus.ts)`)
  }
  return { part: at.part, pin: at.pin }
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
 * the MIDI buffer and receiver. They are not reclassified because the pinout drawing colours each pin by its class.
 * The bus rules keep them off the audio part (no supply outside `AUDIO_SUPPLIES` may be there) and order them with the
 * switching nets, at the digital part's far end (`switchedSupplies`, `tools/stack/bus-rules.ts`).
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
