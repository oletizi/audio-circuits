/**
 * Parts and builders for the CMOS chaos LFO.
 *
 * Every spec is declared HERE, even where one duplicates a spec in `circuits/h7-seed-prototype/` or
 * `circuits/h7-seed-bench/` field for field. That is deliberate: this is a bench experiment the
 * owner may delete, and it must not be wired into the platform circuits by an import. The same
 * choice is already how `NFET_LOGIC` is handled between two existing circuits.
 *
 * Pots and switches are PANEL parts on flying leads, so they carry a symbol and no footprint, the
 * way `circuits/h7-seed-bench/parts.ts` treats its off-board controls. The capacitors carry no
 * footprint either: which can fits is chosen at the bench, from what is in the drawer.
 *
 * RHEOSTAT WIRING follows `circuits/transistor-preamp/parts.ts`: the wiper is strapped to cw, so an
 * open wiper leaves the whole element in circuit and the leg fails to its MAXIMUM resistance, never
 * open and never zero.
 */
import { net } from "../../lib/model/index.ts"
import type { Component, PartSpec } from "../../lib/model/index.ts"
import type { SwitchParameters } from "../../lib/model/parameters.ts"
import { parseValue } from "../../lib/model/units.ts"

/**
 * The 40106 is one component with SEVEN units: `A`-`F` for the inverters and `POWER` for the
 * supply. It is not one `MAIN` unit of fourteen pins, because `kind: "ic"` forbids package pins
 * (the supply cannot sit on the component) and `4xxx:40106` is a seven-unit KiCad symbol.
 *
 * Unit pin numbers, read off `4xxx.kicad_sym` and TI SCHS097F p. 3's Pin Functions table, which
 * agree: each inverter is `in`/`out`, and `POWER` carries `vss` (pin 7) and `vdd` (pin 14).
 */
export const HEX_SCHMITT: PartSpec = {
  value: "CD40106B",
  footprint: "Package_DIP:DIP-14_W7.62mm",
  symbol: "4xxx:40106",
  symbolPins: {
    A: { in: "1", out: "2" },
    B: { in: "3", out: "4" },
    C: { in: "5", out: "6" },
    D: { in: "9", out: "8" },
    E: { in: "11", out: "10" },
    F: { in: "13", out: "12" },
    POWER: { vss: "7", vdd: "14" },
  },
}

export const PANEL_POT: PartSpec = { symbol: "Device:R_Potentiometer" }

export const RESISTOR: PartSpec = {
  footprint: "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal",
  symbol: "Device:R",
}

/**
 * The timing capacitors. Film, and the reason is leakage: at RATE maximum the timing node sits
 * behind a megohm-scale resistance, and an electrolytic's leakage there moves the threshold
 * crossing. The symbol is the non-polarized `Device:C`.
 */
export const FILM_CAP: PartSpec = { symbol: "Device:C" }

/** The bypass and smoothing capacitors: not timing parts, so leakage is not what chooses them. */
export const CERAMIC_CAP: PartSpec = { symbol: "Device:C" }

/** Canonical pin -> KiCad symbol pin number, by kind. No `ic` entry: U1 reaches its numbers through `symbolPins`. */
export const PIN_NUMBERS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  resistor: { a: "1", b: "2" },
  capacitor: { a: "1", b: "2" },
  potentiometer: { ccw: "1", wiper: "2", cw: "3" },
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

/**
 * A rotary or slide selector. `pins` maps the symbol's pin numbers to nets; `contacts` names, for each
 * position, the pin pairs shorted in it. `value` is the text on the part, since a switch has no
 * electrical quantity to derive one from and would otherwise fall back to the symbol's name.
 */
export function selector(
  id: string,
  value: string,
  positions: readonly string[],
  pins: Readonly<Record<string, string>>,
  contacts: SwitchParameters["contacts"],
  symbol: string,
): Component {
  const connections = Object.fromEntries(Object.entries(pins).map(([pin, name]) => [pin, net(name)]))
  return {
    id, kind: "switch",
    parameters: { positions, contacts },
    part: { symbol, value },
    pins: {},
    units: [{ name: "MAIN", pins: connections }],
  }
}
