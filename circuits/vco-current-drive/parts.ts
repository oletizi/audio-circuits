/**
 * Parts and builders for the VCO current drive.
 *
 * Every spec is declared HERE, even where one duplicates a spec in `circuits/h7-seed-prototype/` field
 * for field (the TLC2272's does). That is deliberate: this is a bench experiment the owner may delete,
 * and it must not be wired into the platform circuits by an import.
 *
 * Pots are PANEL parts on flying leads, so they carry a symbol and no footprint. RHEOSTAT WIRING
 * follows `circuits/transistor-preamp/parts.ts`: the wiper is strapped to cw, so an open wiper leaves
 * the whole element in circuit and the leg fails to its MAXIMUM resistance, never open and never zero.
 *
 * THE MODEL HAS NO TOLERANCE OR DIELECTRIC FIELD, so neither is a model fact. A resistor's tolerance
 * is carried by WHICH SPEC it is: `PRECISION_RESISTOR` is a 1 % metal-film part by its MPN, and only
 * R9 uses it. A capacitor's dielectric binds at build time in the bench parts table.
 */
import { net } from "../../lib/model/index.ts"
import type { Component, PartSpec } from "../../lib/model/index.ts"
import { parseValue } from "../../lib/model/units.ts"

const DIP8 = "Package_DIP:DIP-8_W7.62mm"
const TO92 = "Package_TO_SOT_THT:TO-92_Inline"
const DO35 = "Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal"
const AXIAL_0207 = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal"

/**
 * U2's pins on the symbol (`part.symbolPins`): section A on pins 1-3, B on 5-7, the supply on 4 and 8.
 * TI SLOS190H p. 4 Pin Functions, P package: 1OUT 1, 1IN- 2, 1IN+ 3, VDD-/GND 4, 2IN+ 5, 2IN- 6, 2OUT 7,
 * VDD+ 8.
 */
export const OPAMP_DUAL: PartSpec = {
  mpn: "TLC2272ACP",
  footprint: DIP8,
  symbol: "Amplifier_Operational:TLC272",
  symbolPins: {
    A: { out: "1", "in-": "2", "in+": "3" },
    B: { "in+": "5", "in-": "6", out: "7" },
    package: { "v-": "4", "v+": "8" },
  },
}

/**
 * Q2. The numbers are TRANSCRIBED, not assumed: onsemi 2N7000/D Rev. 8, printed p. 1 (PDF p. 2), pin
 * assignment: 1 Source, 2 Gate, 3 Drain, which is also `Transistor_FET:2N7000`'s pin order.
 */
export const NFET_SWITCH: PartSpec = { mpn: "2N7000", footprint: TO92, symbol: "Transistor_FET:2N7000" }
export const NFET_PADS = { source: "1", gate: "2", drain: "3" } as const

/** D1 and D2. Vishay 81857 Rev. 1.6, DO-35. `Diode:1N4148` is K on pin 1, A on pin 2, as is the footprint. */
export const SIGNAL_DIODE: PartSpec = { mpn: "1N4148", footprint: DO35, symbol: "Diode:1N4148" }

/** Q1. `Transistor_BJT:2N3904` and the TO-92 footprint are both E-B-C, pins 1-2-3. */
export const SMALL_SIGNAL_NPN: PartSpec = { mpn: "2N3904", footprint: TO92, symbol: "Transistor_BJT:2N3904" }

export const PANEL_POT: PartSpec = { symbol: "Device:R_Potentiometer" }

/** The ordinary resistor: 5 % carbon film at the bench. */
export const RESISTOR: PartSpec = { footprint: AXIAL_0207, symbol: "Device:R" }

/**
 * R9 ONLY. It is tight (1 % metal film) because it is the one part enforcing the PT2399's note 5
 * resistance floor, so its tolerance is the margin that bound is held with. MFR-25FBF52 is the 1 %
 * metal-film series (`circuits/h7-seed-bench/parts.ts` `metalFilmResistor`); 1K2 is the RKM code.
 */
export const PRECISION_RESISTOR: PartSpec = { mpn: "MFR-25FBF52-1K2", footprint: AXIAL_0207, symbol: "Device:R" }

/**
 * Non-polarized, for C8, C9 and C11. C11 IS LOAD-BEARING: it sits between VCC and Q2's gate, the gate
 * side is driven BELOW GROUND on power-down and D1 is what clamps it, so a polarized part there would
 * be reverse-biased every power-down and fitted backwards half the time it is fitted by hand.
 *
 * THE DIELECTRIC IS NOT A MODEL FACT, AND THIS SPEC DOES NOT CLAIM IT IS. C11 must be film (a leaky
 * dielectric changes the hold time); `part.value` is refused on a capacitor and `PartSpec` has no
 * dielectric field, so that binds at build time and nothing in this network enforces it.
 */
export const NON_POLARIZED_CAP: PartSpec = { symbol: "Device:C" }

/** C10, the bulk. Pin `a` is the plus end, on VCC. `Capacitor_THT:CP_Radial_D5.0mm_P2.50mm` is a real footprint. */
export const ELECTROLYTIC: PartSpec = { footprint: "Capacitor_THT:CP_Radial_D5.0mm_P2.50mm", symbol: "Device:C_Polarized" }

/**
 * Canonical pin -> KiCad symbol pin number, by kind. No `opamp` or `ic` entry: U2 reaches its numbers
 * through `symbolPins` and Q2's pins are already numbers.
 */
export const PIN_NUMBERS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  resistor: { a: "1", b: "2" },
  capacitor: { a: "1", b: "2" },
  potentiometer: { ccw: "1", wiper: "2", cw: "3" },
  bjt: { emitter: "1", base: "2", collector: "3" },
  diode: { cathode: "1", anode: "2" },
}

/** A pot wired as a divider: ccw and cw across a voltage, wiper the tap. */
export function panelPotDivider(id: string, value: string, ccw: string, wiper: string, cw: string): Component {
  return {
    id, kind: "potentiometer",
    parameters: { ohms: parseValue(value), taper: { type: "linear" } },
    part: PANEL_POT,
    pins: {},
    units: [{ name: "MAIN", pins: { ccw: net(ccw), wiper: net(wiper), cw: net(cw) } }],
  }
}

/** A pot wired as a rheostat: ccw on `from`, wiper and cw strapped on `to`, so it fails to its maximum. */
export function panelPotRheostat(id: string, value: string, from: string, to: string): Component {
  return panelPotDivider(id, value, from, to, to)
}

export function diode(id: string, anode: string, cathode: string): Component {
  return {
    id, kind: "diode", parameters: {}, part: SIGNAL_DIODE, pins: {},
    units: [{ name: "MAIN", pins: { anode: net(anode), cathode: net(cathode) } }],
  }
}

export function npn2N3904(id: string, base: string, collector: string, emitter: string): Component {
  return {
    id, kind: "bjt", parameters: {}, part: SMALL_SIGNAL_NPN, pins: {},
    units: [{ name: "MAIN", pins: { base: net(base), collector: net(collector), emitter: net(emitter) } }],
  }
}

/** `kind: "ic"` with numeric pins: a named map would collide with nothing and buy nothing. */
export function nfet2N7000(id: string, gate: string, drain: string, source: string): Component {
  return {
    id, kind: "ic", parameters: {}, part: NFET_SWITCH, pins: {},
    units: [{
      name: "MAIN",
      pins: { [NFET_PADS.source]: net(source), [NFET_PADS.gate]: net(gate), [NFET_PADS.drain]: net(drain) },
    }],
  }
}
