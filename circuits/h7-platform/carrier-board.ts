/**
 * The h7 bring-up carrier, composed of `include()`d blocks (h7 carrier loopback plan, Task 3), each
 * drawn as its own page (design change C3), as `pedal-board.ts` composes the pedal.
 * Model-authoritative: a drawing is derived from this file (TOOLING.md step 0).
 *
 * THE BLOCKS are controller ruling CR-CARRIER-BLOCKS (`carrier-rulings.ts`, `CARRIER_BLOCKS`), in its
 * page order. Task 3 moved cut one's parts unchanged into the first, `carrier`
 * (`carrier/cut-one.ts`); the codec blocks are added beside it by the plan's next task. Every block
 * port is named by the root net it binds to, so each binding below is the identity.
 *
 * AUTHORITIES. Each block's own file names its sources; every component carries its source in
 * `provenance`.
 */
import { circuit } from "../../lib/model/index.ts"
import type { Network } from "../../lib/model/index.ts"
import { CARRIER_BLOCKS } from "./carrier-rulings.ts"
import { CUT_ONE_PREFIX, cutOneBlock } from "./carrier/cut-one.ts"

export { RAIL_LOADS } from "./rail-budget.ts"
// The project symbol library this circuit draws from (spec C4); `make draw` reads this export
// (tools/draught/draw-intent.ts projectSymbolLibrariesFor) and names it in the draft's sym-lib-table.
export { PROJECT_SYMBOL_LIBRARY } from "./parts.ts"
// A cycle with carrier-board.drawing.ts, which imports h7Carrier, DESIGNATORS, PIN_NUMBERS and
// PAGE_GROUPS from here. It is safe for the reason circuits/transistor-preamp/staged-board.ts gives:
// a re-export is only evaluated when drawingPages() is called.
export { drawingPages } from "./carrier-board.drawing.ts"

/**
 * Pin numbers by kind, for `intentFromNetwork`. Every `ic`, connector and switch pin in this model
 * is already named by its symbol's pin number, so only the two-terminal passives and the USB-C
 * receptacle's lettered pins need an entry; one table serves every part of a kind without two
 * parts needing different numbers for one name.
 */
export const PIN_NUMBERS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  resistor: { a: "1", b: "2" },
  capacitor: { a: "1", b: "2" },
  connector: Object.fromEntries(
    ["A1", "A4", "A5", "A6", "A7", "A8", "A9", "A12", "B1", "B4", "B5", "B6", "B7", "B8", "B9", "B12", "SH"]
      .map((pin) => [pin, pin]),
  ),
}

/** Block prefix -> its builder and the caption copperhead draws around its page, in CR-CARRIER-BLOCKS' order. */
const BLOCKS: readonly (readonly [string, () => Network, string])[] = [
  [CUT_ONE_PREFIX, cutOneBlock, "H7 bring-up carrier, cut one"],
]

BLOCKS.forEach(([prefix], i) => {
  const ruled = CARRIER_BLOCKS.blocks[i]
  if (prefix !== ruled) {
    throw new Error(
      `carrier block ${i + 1} is "${prefix}", but CR-CARRIER-BLOCKS (carrier-rulings.ts, CARRIER_BLOCKS) puts ` +
        `${ruled === undefined ? "no block" : `"${ruled}"`} there. The blocks are included in the ruled page order; ` +
        "a block outside it, or out of its place, has no ruling behind it.",
    )
  }
})

export const PAGE_GROUPS: Readonly<Record<string, string>> = Object.fromEntries(BLOCKS.map(([p, , caption]) => [p, caption]))

/** The carrier: every built block included, each port bound to the root net of its own name. */
export function h7Carrier(): Network {
  const builder = circuit()
  for (const [prefix, build] of BLOCKS) {
    const net = build()
    builder.include(prefix, net, Object.fromEntries(Object.keys(net.ports).map((port) => [port, port])))
  }
  return builder.done()
}

/** Prefixed component id -> reference designator, one numbering across every page. Cut one's references are unchanged by the move. */
export const DESIGNATORS: Readonly<Record<string, string>> = {
  // carrier (cut one)
  carrier_j_mod_a: "J1", carrier_j_mod_b: "J2", carrier_brk_a: "J3", carrier_brk_b: "J4",
  carrier_j_vin: "J5", carrier_j_usb: "J6", carrier_j_dummy_3v3d: "J7", carrier_j_dummy_vref_a: "J8",
  carrier_f_vin: "F1", carrier_u_usbsw: "U1", carrier_u_esd: "U2",
  carrier_r_usben: "R1", carrier_r_vbus_top: "R2", carrier_r_vbus_bot: "R3", carrier_r_cc1: "R4", carrier_r_cc2: "R5",
  carrier_r_shld: "R6", carrier_r_dummy_3v3d: "R7", carrier_r_dummy_vref_a: "R8",
  carrier_c_usbsw: "C1", carrier_c_shld: "C2", carrier_c_vbus: "C3", carrier_c_vbus_sense: "C4",
  carrier_tp_vin_mod: "TP1", carrier_tp_3v3d: "TP2", carrier_tp_vref_a: "TP3", carrier_tp_gnd: "TP4",
  carrier_tp_codec_dout: "TP5", carrier_tp_codec_din: "TP6", carrier_tp_codec_lrck: "TP7", carrier_tp_codec_bck: "TP8",
}
