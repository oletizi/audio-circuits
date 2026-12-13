/**
 * The h7 bring-up carrier, composed of `include()`d blocks (h7 carrier loopback plan, Task 3), each
 * drawn as its own page (design change C3), as `pedal-board.ts` composes the pedal.
 * Model-authoritative: a drawing is derived from this file (TOOLING.md step 0).
 *
 * THE BLOCKS are controller ruling CR-CARRIER-BLOCKS (`carrier-rulings.ts`, `CARRIER_BLOCKS`), in its
 * page order: `carrier`, cut one moved unchanged by Task 3 (`carrier/cut-one.ts`); `codec_5v`, the
 * codec's 5 V LDO and the PF_TRIP pull-down (`carrier/codec-5v.ts`); the pedal's own `codec_sup`,
 * `codec` and `sai_iso`, `include()`d from `pedal/` and never copied (CR-CARRIER-LOOPBACK-FORM); and
 * `loopback`, the attenuators and the unused DAC legs' pads (`carrier/loopback.ts`). Every block port
 * is named by the root net it binds to, so each binding below is the identity; `codec_sup`'s PF_TRIP
 * binds to `CARRIER_PF_TRIP_NET.net` (CR-CARRIER-PF-TRIP, as amended), which is the net PF_TRIP.
 *
 * NOT CARRIED from the pedal (CR-CARRIER-LOOPBACK-FORM): its input front ends (`in_fe`), ADC drivers
 * (`adc_drv`) and output stages (`out`), and everything else outside the three codec blocks. Its
 * power-fail supervisor (`pf`) is not carried either; only R_PFTPD, read from it, holds PF_TRIP low.
 *
 * AUTHORITIES. Each block's own file names its sources; every component carries its source in
 * `provenance`.
 */
import { circuit, isPrefixedBy, prefixedName } from "../../lib/model/index.ts"
import type { Network } from "../../lib/model/index.ts"
import { CARRIER_BLOCKS, CARRIER_DESIGNATORS, CARRIER_PF_TRIP_NET } from "./carrier-rulings.ts"
import { CUT_ONE_PREFIX, cutOneBlock } from "./carrier/cut-one.ts"
import { CODEC_5V_PREFIX, codec5vBlock } from "./carrier/codec-5v.ts"
import { DESIGNATORS as PEDAL_DESIGNATORS, PAGE_GROUPS as PEDAL_PAGE_GROUPS } from "./pedal-board.ts"
import { PEDAL_PIN_NUMBERS } from "./pedal/build.ts"
import { codecBlock } from "./pedal/codec.ts"
import { codecSupBlock } from "./pedal/codec-sup.ts"
import { saiIsoBlock } from "./pedal/sai-iso.ts"
import type { PopulationNets } from "./pedal/population.ts"
import { LOOPBACK_PREFIX, loopbackBlock } from "./carrier/loopback.ts"

export { RAIL_LOADS } from "./rail-budget.ts"
// The project symbol library this circuit draws from (spec C4); `make draw` reads this export
// (tools/draught/draw-intent.ts projectSymbolLibrariesFor) and names it in the draft's sym-lib-table.
export { PROJECT_SYMBOL_LIBRARY } from "./parts.ts"
// A cycle with carrier-board.drawing.ts, which imports h7Carrier, DESIGNATORS, PIN_NUMBERS and
// PAGE_GROUPS from here. It is safe for the reason circuits/transistor-preamp/staged-board.ts gives:
// a re-export is only evaluated when drawingPages() is called.
export { drawingPages } from "./carrier-board.drawing.ts"

/** The pedal's pin numbers for one kind, refused where the pedal gives none. */
function pedalPinNumbers(kind: string): Readonly<Record<string, string>> {
  const table = PEDAL_PIN_NUMBERS[kind]
  if (table === undefined) {
    throw new Error(
      `circuits/h7-platform/pedal/build.ts PEDAL_PIN_NUMBERS has no "${kind}" entry; the carrier numbers the included ` +
        "pedal blocks' parts as the pedal does. Not defaulted, because a guessed pin number draws a part wrong.",
    )
  }
  return table
}

/** The pedal's page caption for an included block, refused where the pedal gives none. */
function pedalCaption(prefix: string): string {
  const caption = PEDAL_PAGE_GROUPS[prefix]
  if (caption === undefined) {
    throw new Error(`circuits/h7-platform/pedal-board.ts PAGE_GROUPS has no caption for "${prefix}"; the carrier draws an included pedal block under the pedal's caption`)
  }
  return caption
}

/** The pedal's designators for the blocks CR-CARRIER-DESIGNATORS keeps, by prefixed id. */
function keptPedalDesignators(): Record<string, string> {
  const kept = Object.entries(PEDAL_DESIGNATORS)
    .filter(([id]) => CARRIER_DESIGNATORS.keepPedalDesignators.some((block) => isPrefixedBy(block, id)))
  if (kept.length === 0) {
    throw new Error("circuits/h7-platform/pedal-board.ts DESIGNATORS holds none of the blocks CR-CARRIER-DESIGNATORS keeps; the carrier takes their designators from it")
  }
  return Object.fromEntries(kept)
}

/**
 * Pin numbers by kind, for `intentFromNetwork`. Every `ic`, connector and switch pin in this model
 * is already named by its symbol's pin number, so only the two-terminal passives and the USB-C
 * receptacle's lettered pins need an entry; one table serves every part of a kind without two
 * parts needing different numbers for one name.
 */
export const PIN_NUMBERS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  resistor: { a: "1", b: "2" },
  // codec_sup's D_CVCL: the pedal's numbering, read from its table (CR-PEDAL-KINDS).
  diode: pedalPinNumbers("diode"),
  capacitor: { a: "1", b: "2" },
  connector: Object.fromEntries(
    ["A1", "A4", "A5", "A6", "A7", "A8", "A9", "A12", "B1", "B4", "B5", "B6", "B7", "B8", "B9", "B12", "SH"]
      .map((pin) => [pin, pin]),
  ),
}

/** Block prefix -> its builder and the caption copperhead draws around its page, in CR-CARRIER-BLOCKS' order. */
const BLOCKS: readonly (readonly [string, () => Network, string])[] = [
  [CUT_ONE_PREFIX, cutOneBlock, "H7 bring-up carrier, cut one"],
  [CODEC_5V_PREFIX, codec5vBlock, "Codec 5 V and PF_TRIP hold-off"],
  ["codec_sup", codecSupBlock, pedalCaption("codec_sup")],
  ["codec", codecBlock, pedalCaption("codec")],
  ["sai_iso", saiIsoBlock, pedalCaption("sai_iso")],
  [LOOPBACK_PREFIX, loopbackBlock, "Codec analog loopback"],
]

/** The root net a block's port binds to: its own name, except PF_TRIP, which CR-CARRIER-PF-TRIP names. */
function parentNet(port: string): string {
  return port === CARRIER_PF_TRIP_NET.port ? CARRIER_PF_TRIP_NET.net : port
}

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

/**
 * The nets the pedal's default-population check inspects by name, as `h7Carrier()` names them (the
 * loopback plan's controller ruling 13): the expansion I2C bus and VREF_A are cut one's private nets
 * since its ruling 12, so `include()` prefixes them.
 */
export const CARRIER_POPULATION_NETS: PopulationNets = {
  i2cBus: [prefixedName(CUT_ONE_PREFIX, "EXP_I2C_SCL"), prefixedName(CUT_ONE_PREFIX, "EXP_I2C_SDA")],
  forbiddenPullUpRails: [prefixedName(CUT_ONE_PREFIX, "VREF_A")],
}

/** The carrier: every block included, each port bound to `parentNet(port)`. */
export function h7Carrier(): Network {
  const builder = circuit()
  for (const [prefix, build] of BLOCKS) {
    const net = build()
    builder.include(prefix, net, Object.fromEntries(Object.keys(net.ports).map((port) => [port, parentNet(port)])))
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
  // codec_5v: new parts, from CR-CARRIER-DESIGNATORS' next free numbers (U12, R41, C44, TP9), in the block's order.
  codec_5v_u_ldo: "U12", codec_5v_r_ldot: "R41", codec_5v_r_ldob: "R42",
  codec_5v_c_lin: "C44", codec_5v_c_lout: "C45", codec_5v_c_nr: "C46", codec_5v_c_ff: "C47",
  codec_5v_tp_5v_a_codec: "TP9", codec_5v_r_pftpd: "R43", codec_5v_tp_pf_trip: "TP10",
  // codec_sup, codec, sai_iso: the pedal's own designators, read from its map (CR-CARRIER-DESIGNATORS).
  ...keptPedalDesignators(),
  // loopback: new parts, continuing CR-CARRIER-DESIGNATORS' runs (R44, C48, TP11), L then R, then the two leg pads.
  loopback_r_series_l: "R44", loopback_r_shunt_l: "R45", loopback_r_vbias_top_l: "R46", loopback_r_vbias_bot_l: "R47", loopback_c_vbias_l: "C48",
  loopback_r_series_r: "R48", loopback_r_shunt_r: "R49", loopback_r_vbias_top_r: "R50", loopback_r_vbias_bot_r: "R51", loopback_c_vbias_r: "C49",
  loopback_tp_voutl_n: "TP11", loopback_tp_voutr_n: "TP12",
}
