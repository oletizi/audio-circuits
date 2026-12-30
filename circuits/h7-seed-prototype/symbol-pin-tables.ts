/**
 * Data sheet pin tables for the Seed prototype's non-generic parts (plan Task 10b, CR-SEED-SYMBOLS in
 * docs/h7-seed-prototype/decisions.md): each pin's number and name as the part's own data sheet gives them, the
 * model pin that must land on that number, and where the installed KiCad symbol puts it.
 *
 * `integration/circuits/h7-seed-prototype-symbols.test.ts` holds every board part of each MPN here to its table three
 * ways: the model pin's KiCad number (`pinNumberFor`, through `part.symbolPins` for a multi-unit package) is the
 * data sheet's number; the installed symbol has that number in the stated unit; and where the symbol names the pin
 * (`symbolName`), the name is the one stated. Every model pin of the part must be in the table, so a pin the table
 * does not cover is refused rather than passed.
 *
 * `unit` is the KiCad unit of the installed symbol, read off the `.kicad_sym` file (`installedSymbolUnitPins`), not
 * a data sheet fact; it is what makes a dual op-amp's section B land on the symbol's second unit and not its first.
 */

export interface TablePin {
  /** The data sheet's pin name. */
  readonly name: string
  /** The model pin key that carries this number: `<unit>/<pin>` on a multi-unit package (`pinKey`), else the pin. */
  readonly model: string
  /** The installed symbol's unit holding this pin number. */
  readonly unit: number
  /** The installed symbol's own name for the pin, where it draws one (most stock symbols here draw none). */
  readonly symbolName?: string
}

export interface PinTable {
  /** The data sheet: document, revision, page and table. */
  readonly source: string
  /** The KiCad symbol the parts carry. */
  readonly symbol: string
  /** KiCad pin number -> the pin. It is the data sheet's number, except for the SJ1-3523N, whose symbol and footprint use letters. */
  readonly pins: Readonly<Record<string, TablePin>>
}

const pin = (name: string, model: string, unit: number, symbolName?: string): TablePin =>
  symbolName === undefined ? { name, model, unit } : { name, model, unit, symbolName }

/** A standard dual op-amp's eight pins, A in symbol unit 1, B in unit 2, the supply in unit 3. */
function dualOpampPins(names: readonly [string, string, string, string, string, string, string, string]): Readonly<Record<string, TablePin>> {
  const [o1, n1, p1, neg, p2, n2, o2, pos] = names
  return {
    "1": pin(o1, "A/out", 1), "2": pin(n1, "A/in-", 1, "-"), "3": pin(p1, "A/in+", 1, "+"), "4": pin(neg, "v-", 3, "V-"),
    "5": pin(p2, "B/in+", 2, "+"), "6": pin(n2, "B/in-", 2, "-"), "7": pin(o2, "B/out", 2), "8": pin(pos, "v+", 3, "V+"),
  }
}

/** One gate of the HC125 in symbol unit `unit`: OE, A, Y at the data sheet's numbers. */
function gate(unit: number, oe: string, a: string, y: string): Readonly<Record<string, TablePin>> {
  return { [oe]: pin(`${unit}OE`, oe, unit), [a]: pin(`${unit}A`, a, unit), [y]: pin(`${unit}Y`, y, unit) }
}

export const SEED_PIN_TABLES: Readonly<Record<string, PinTable>> = {
  "TLC2272ACP": {
    source: "TI SLOS190H (Feb 1997, rev. Mar 2016) p. 3 section 5 Pin Configuration (P package, top view) and p. 4 Pin Functions (D, JG, P or PW column)",
    symbol: "Amplifier_Operational:TLC272",
    pins: dualOpampPins(["1OUT", "1IN-", "1IN+", "VDD-/GND", "2IN+", "2IN-", "2OUT", "VDD+"]),
  },
  "MCP6002-I/P": {
    source: "Microchip DS20001733L p. 11 Table 3-1 Pin Function Table (MCP6002 8-lead PDIP column)",
    symbol: "Amplifier_Operational:MCP6002-xP",
    pins: dualOpampPins(["VOUTA", "VINA-", "VINA+", "VSS", "VINB+", "VINB-", "VOUTB", "VDD"]),
  },
  SN74HC125N: {
    source: "TI SCLS104F (Aug 1984, rev. Apr 2021) p. 3 Pin Functions (D, DB, N, NS, PW or J column)",
    symbol: "74xx:74LS125",
    pins: {
      ...gate(1, "1", "2", "3"), ...gate(2, "4", "5", "6"), ...gate(3, "10", "9", "8"), ...gate(4, "13", "12", "11"),
      "7": pin("GND", "7", 5, "GND"), "14": pin("VCC", "14", 5, "VCC"),
    },
  },
  H11L1M: {
    source: "onsemi H11L3M/D Rev. 4 (Sep 2024) p. 1 package drawing (PDIP6): 1 ANODE, 2 CATHODE, 3 unnamed, 4 VO, 5 GND, 6 VCC",
    symbol: "Isolator:H11L1",
    pins: {
      "1": pin("ANODE", "1", 1), "2": pin("CATHODE", "2", 1), "3": pin("(none)", "3", 1),
      "4": pin("VO", "4", 1), "5": pin("GND", "5", 1), "6": pin("VCC", "6", 1),
    },
  },
  "LM2940CT-12/NOPB": {
    source: "TI SNVS769J (Mar 2000, rev. Dec 2014) p. 3 Pin Functions (NDE column): 1 IN, 2 GND, 3 OUT; 4 GND is the tab, the same node as pin 2, and has no lead",
    symbol: "Regulator_Linear:L7812",
    pins: { "1": pin("IN", "1", 1, "IN"), "2": pin("GND", "2", 1, "GND"), "3": pin("OUT", "3", 1, "OUT") },
  },
  "R-78E3.3-0.5": {
    source: "RECOM R-78E-0.5 REV. 9/2025 p. I-3 Pin Connections: 1 +Vin, 2 GND, 3 +Vout",
    symbol: "Converter_DCDC:R-78E3.3-0.5",
    pins: { "1": pin("+Vin", "1", 1, "IN"), "2": pin("GND", "2", 1, "GND"), "3": pin("+Vout", "3", 1, "OUT") },
  },
  "TN0702N3-G": {
    source: "Supertex DSFP-TN0702 C080813 p. 1 pin configuration (TO-92: source, gate, drain) and p. 5 DSPD-3TO92N3 lead numbers 1-3 (CR-SEED-RELAY-DRIVER-PINS)",
    symbol: "Transistor_FET:Q_NMOS_SGD",
    pins: { "1": pin("source", "1", 1, "S"), "2": pin("gate", "2", 1, "G"), "3": pin("drain", "3", 1, "D") },
  },
  "LP0701N3-G": {
    source: "Microchip DS20005447A p. 6 Table 3-1 (TO-92: 1 source, 2 gate, 3 drain)",
    symbol: "Transistor_FET:Q_PMOS_SGD",
    pins: { "1": pin("source", "1", 1, "S"), "2": pin("gate", "2", 1, "G"), "3": pin("drain", "3", 1, "D") },
  },
  "G6K-2P-Y-DC3": {
    source: "Omron K106-E1-11 PDF p. 6, G6K-2P-Y Terminal Arrangement/Internal Connections (bottom view): terminals 1-8, no names; roles per bypass-relay.md:97 (1 coil +, 8 coil -, 3 and 6 COM, 2 and 7 NC, 4 and 5 NO)",
    symbol: "h7-platform:G6K-2",
    pins: {
      "1": pin("coil +", "1", 1), "2": pin("NC A", "2", 1), "3": pin("COM A", "3", 1), "4": pin("NO A", "4", 1),
      "5": pin("NO B", "5", 1), "6": pin("COM B", "6", 1), "7": pin("NC B", "7", 1), "8": pin("coil -", "8", 1),
    },
  },
  "PJ-057AH": {
    source: "Same Sky PJ-057AH (09/12/2024, rev 1.06) p. 2 schematic: 1 centre pin, 2 sleeve, 3 switch (CR-SEED-DC-JACK)",
    symbol: "Connector:Barrel_Jack_Switch",
    pins: { "1": pin("centre pin", "1", 1), "2": pin("sleeve", "2", 1), "3": pin("switch", "3", 1) },
  },
  "SJ1-3523N": {
    source: "Same Sky SJ1-352XN (09/12/2024) p. 2 terminal table, SJ1-3523N: 1 sleeve, 2 tip, 3 ring. The symbol and the footprint " +
      "(Connector_Audio:Jack_3.5mm_CUI_SJ1-3523N_Horizontal, pads T, R, S) both number by letter, so the model's T, R, S carry the letters",
    symbol: "Connector_Audio:AudioJack3",
    pins: { T: pin("tip (terminal 2)", "T", 1), R: pin("ring (terminal 3)", "R", 1), S: pin("sleeve (terminal 1)", "S", 1) },
  },
}
