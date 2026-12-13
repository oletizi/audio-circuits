/**
 * The bench board's junction groups (plan Task 3; CR-BENCH-JUNCTION-IDS and CR-BENCH-PIN-NAMES in
 * docs/h7-seed-bench/decisions.md; spec rulings 2 and 3).
 *
 * Each wired item (a control position, a footswitch, a jack, the DC input) leaves the board; in its place the block that
 * owned it holds a junction `jn_<item>`: a labelled row of pads a lab wire is soldered to, one pad per contact the fork puts
 * on a net. A pad is on the net the fork's part had on that contact, so the circuit is the fork's with the part wired to the
 * pads (`./rig.ts`, checked by `./equivalence.ts`). Contacts the fork leaves NC carry no pad: the MIDI IN sleeve, the DC
 * jack's switch pad 3, and each audio jack's R, RN, SN and, but on the right input, TN.
 *
 * The nets are each block's own (before `include()` prefixes them), named from the same constants the fork's parts used.
 * Pins are in pad order; `Object.keys(g.pins)` is the junction's pin list, keying `JUNCTION_FOOTPRINTS` and
 * `JUNCTION_SYMBOLS`.
 */
import type { Component } from "../../lib/model/index.ts"
import { CONTROL_POSITION, FOOTSWITCH_CONNECTION, controlPositionNets } from "../h7-platform/pedal-rulings.ts"
import { part } from "../h7-platform/pedal/build.ts"
import { contractNet } from "../h7-platform/pedal/nets.ts"
import { JUNCTION_FOOTPRINTS } from "./junction-footprints.ts"
import { JUNCTION_SYMBOLS } from "./junction-symbols.ts"

export interface JunctionGroup {
  /** The component id inside its block: `jn_<item>`, lower case, a space as `_`. */
  readonly id: string
  /** The block (page) that owned the wired item, and owns the junction. */
  readonly block: string
  /** The silkscreen name (the footprint's Value): `POS1`, `IN L`, ..., `9V`. */
  readonly item: string
  /** Pin name to the block's net, in pad order. */
  readonly pins: Readonly<Record<string, string>>
}

const GND = contractNet("GND")
const VREF_A = contractNet("VREF_A")

function group(block: string, item: string, pins: Readonly<Record<string, string>>): JunctionGroup {
  return { id: `jn_${item.toLowerCase().replace(" ", "_")}`, block, item, pins }
}

/** A control position's four pads (spec ruling 3): GND, the node, VREF_A, the button return above R_BTN. */
function position(n: number): JunctionGroup {
  const nets = controlPositionNets(n)
  if (nets.pot.ccw !== "GND" || nets.pot.cw !== "VREF_A" || nets.pot.wiper !== nets.button["1"]) {
    throw new Error(
      `controlPositionNets(${n}) (circuits/h7-platform/pedal-rulings.ts) no longer puts the pot's ccw on GND, cw on VREF_A and the ` +
        "wiper on the button's pin 1 node; the four-pad junction of spec ruling 3 is drawn on that, so re-rule it before changing the pads",
    )
  }
  return group("panel", `POS${n}`, { GND, NODE: nets.pot.wiper, VREF: VREF_A, BTN: nets.button["2"] })
}

function footswitch(f: 1 | 2): JunctionGroup {
  return group("panel", `FSW${f}`, { SW: FOOTSWITCH_CONNECTION.pins(f)["1"], GND: FOOTSWITCH_CONNECTION.pins(f)["2"] })
}

/**
 * Sixteen groups, in page order (power, bypass, panel, io; `./board.ts`) and, within a page, in the order their designators
 * run (J22 upward, `./designators.ts`).
 */
export const JUNCTIONS: readonly JunctionGroup[] = [
  group("power", "9V", { "+9V": "VIN_JACK", GND }),
  group("bypass", "IN L", { T: "IN_TIP_L", S: GND }),
  group("bypass", "IN R", { T: "IN_TIP_R", S: GND, TN: "IN_TIP_L" }),
  group("bypass", "OUT L", { T: "OUT_JACK_L", S: GND }),
  group("bypass", "OUT R", { T: "OUT_JACK_R", S: GND }),
  ...Array.from({ length: CONTROL_POSITION.positions }, (_, k) => position(k + 1)),
  footswitch(1),
  footswitch(2),
  group("io", "EXP", { T: "EXP_TIP_J", R: "EXP_RING", S: GND, RN: "EXP_RN" }),
  group("io", "MIDI OUT", { T: "MIDI_OUT_TIP", R: "MIDI_OUT_RING", S: GND }),
  group("io", "MIDI IN", { T: "MIDI_IN_TIP", R: "MIDI_IN_RING" }),
]

/** The junction's id on the board: its block's prefix, as `include()` gives it. */
export function junctionBoardId(g: JunctionGroup): string {
  return `${g.block}_${g.id}`
}

/** The junction as a model part: a connector, its Value the item name, the Task 2 footprint and its symbol. No MPN: it is holes. */
export function junctionPart(g: JunctionGroup): Component {
  const key = Object.keys(g.pins).join("-")
  const footprint = JUNCTION_FOOTPRINTS[key]
  const symbol = JUNCTION_SYMBOLS[key]
  if (footprint === undefined || symbol === undefined) {
    throw new Error(
      `junction ${g.id} has pins ${key}, which circuits/h7-seed-bench/junction-footprints.ts JUNCTION_SPECS does not list; add the ` +
        "pin list there (CR-BENCH-PIN-NAMES) and regenerate the footprint and symbol libraries. Not defaulted: a pad numbered unlike its pin is a mis-wired board",
    )
  }
  return part(g.id, "connector", g.pins, { value: g.item, footprint, symbol },
    `spec rulings 2 and 3 (a junction for the wired ${g.item}); CR-BENCH-JUNCTION-IDS; pins: CR-BENCH-PIN-NAMES`)
}

/** The junction parts a block holds, in `JUNCTIONS` order. Refuses a block with none: every caller owns at least one. */
export function junctionsOf(block: string): Component[] {
  const parts = JUNCTIONS.filter((g) => g.block === block).map(junctionPart)
  if (parts.length === 0) throw new Error(`no junction belongs to block "${block}"; JUNCTIONS names power, bypass, panel and io`)
  return parts
}
