/**
 * Part choices for the through-hole Daisy Seed prototype (h7 Seed prototype plan, Task 4). Every
 * part the Seed default fits is through-hole (spec goal 3, anti-goal 3), and each is named against
 * the full-design part it replaces, as the spec's "What is left to the builder" asks.
 *
 * Each entry is a controller ruling recorded in docs/h7-seed-prototype/decisions.md under the heading
 * its `ruling` names, with the data sheet (number, revision, page, URL), the footprint as found on
 * disk and one orderable source. Footprints were checked on disk under the installed KiCad library,
 * and tests/circuits/h7-seed-prototype-parts.test.ts reads each file and asserts it is through-hole.
 * Two parts KiCad does not ship a footprint for (the PTV09A-6 control pot and the PJ-057AH DC jack) use
 * the project library `h7_seed_prototype` (`./footprint-library.ts`, plan Task 4b), each drawn from its
 * manufacturer's drawing; pass `PROJECT_FOOTPRINT_LIBRARIES` when reading their pads.
 *
 * Symbols (plan Task 10b, CR-SEED-SYMBOLS): every part carries a stock KiCad symbol, verified on disk. A part
 * with its own stock symbol takes it; otherwise a stock symbol of the same pinout stands in, named in the ruling
 * (TLC2272 -> TLC272, SN74HC125 -> 74LS125, LM2940CT-12 -> L7812, the TO-92 MOSFETs -> Q_NMOS_SGD / Q_PMOS_SGD,
 * 1N5242B -> Device:D_Zener); passives and headers take the generic Device and Connector_Generic symbols. The
 * non-generic parts' pin numbers are held to their data sheets by `./symbol-pin-tables.ts`
 * (integration/circuits/h7-seed-prototype-symbols.test.ts). Parts kept from the full design spread the full design's
 * spec, symbol included, and add the footprint.
 *
 * Choices this task could not close are in `OPEN_PART_CHOICES`, never stood in for.
 */
import type { ComponentKind, PartSpec } from "../../lib/model/index.ts"
import { HEADER_2, MODULE_SOCKET, USB_C_RECEPTACLE } from "../h7-platform/parts.ts"
import { NMJ6HCD2, TC_6610, WP7113ID } from "../h7-platform/pedal-parts.ts"

export { CODEC_PATH_BLOCK_FOOTPRINTS, CODEC_PATH_FOOTPRINTS, CODEC_PATH_PACKAGES } from "./codec-footprints.ts"

/** One through-hole part: its spec, the model kind, the full-design part it replaces, and its ruling. */
export interface ThtPart {
  readonly part: PartSpec
  readonly kind: ComponentKind
  readonly replaces: string
  /** Heading in docs/h7-seed-prototype/decisions.md. */
  readonly ruling: string
}

const DIP8 = "Package_DIP:DIP-8_W7.62mm"
const TO92 = "Package_TO_SOT_THT:TO-92_Inline"
const DO35 = "Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal"

// ---- op-amps ---------------------------------------------------------------------------------

/**
 * The duals' model pins on the symbol (`part.symbolPins`, lib/kicad/unit-pins.ts): section A on pins 1-3, B on 5-7,
 * the supply on 4 and 8. TI SLOS190H p. 4 Pin Functions (P package: 1OUT 1, 1IN- 2, 1IN+ 3, VDD-/GND 4, 2IN+ 5,
 * 2IN- 6, 2OUT 7, VDD+ 8) and Microchip DS20001733L p. 11 Table 3-1 (MCP6002 PDIP: VOUTA 1, VINA- 2, VINA+ 3, VSS 4,
 * VINB+ 5, VINB- 6, VOUTB 7, VDD 8) agree; the stock TLC272 and MCP6002-xP put 1-3 in unit 1, 5-7 in unit 2 and
 * 4, 8 in unit 3 (read off Amplifier_Operational.kicad_sym). Checked by `./symbol-pin-tables.ts`.
 */
const DUAL_OPAMP_PINS: NonNullable<PartSpec["symbolPins"]> = {
  A: { out: "1", "in-": "2", "in+": "3" },
  B: { "in+": "5", "in-": "6", out: "7" },
  package: { "v-": "4", "v+": "8" },
}

/**
 * Audio and VMID stages. TI SLOS190H p. 31 addendum PDIP (P) 8; rail-to-rail output, 4.4-16 V. The 16 V is the
 * absolute maximum as well as the recommended maximum (p. 5, 6.1 and 6.3): Task 5 must hold VA_PROTO under it.
 */
export const OPAMP_DUAL: PartSpec = { mpn: "TLC2272ACP", footprint: DIP8, symbol: "Amplifier_Operational:TLC272", symbolPins: DUAL_OPAMP_PINS }
/** Expression follower. Microchip DS20001733L p. 1, MCP6002 in 8-lead PDIP; 1.8-6.0 V, rail-to-rail in and out. */
export const OPAMP_EXPRESSION: PartSpec = { mpn: "MCP6002-I/P", footprint: DIP8, symbol: "Amplifier_Operational:MCP6002-xP", symbolPins: DUAL_OPAMP_PINS }

// ---- relays and switching ------------------------------------------------------------------------

/**
 * Bypass relays. Omron K106-E1-11 PDF p. 3 coil table (3 VDC: 33.0 mA, 91 ohm), p. 6 G6K-2P-Y. Symbol and footprint are
 * KiCad 10.0.5's `Relay:G6K-2` and `Relay_THT:Relay_DPDT_Omron_G6K-2P-Y`, held in the h7-platform libraries because
 * later KiCad libraries renamed the one and renumbered the other's pads (G351; circuits/h7-platform/footprint-library.ts).
 */
export const RELAY_DPDT: PartSpec = { mpn: "G6K-2P-Y-DC3", footprint: "h7_platform:Relay_DPDT_Omron_G6K-2P-Y", symbol: "h7-platform:G6K-2" }
/** N-MOSFET: relay driver, LED switches, Q_REFEN. Supertex DSFP-TN0702 C080813 p. 2: VGS(th) 0.5-1.0 V, RDS(on) 2.5 ohm at 3 V. */
export const NFET_LOGIC: PartSpec = { mpn: "TN0702N3-G", footprint: TO92, symbol: "Transistor_FET:Q_NMOS_SGD" }
/** P-MOSFET, the MIDI OUT high-side switch. Microchip DS20005447A p. 2: VGS(th) -0.5 to -1 V, RDS(on) 2 ohm at -3 V. */
export const PFET_LOGIC: PartSpec = { mpn: "LP0701N3-G", footprint: TO92, symbol: "Transistor_FET:Q_PMOS_SGD" }
/** MIDI OUT open-drain driver: one gate of a quad 3-state buffer, A on GND, OE from TX. TI SCLS104F p. 11 Table 8-1. */
export const MIDI_OUT_BUFFER: PartSpec = { mpn: "SN74HC125N", footprint: "Package_DIP:DIP-14_W7.62mm", symbol: "74xx:74LS125" }
/** MIDI IN receiver. onsemi H11L3M/D Rev. 4 p. 1 (PDIP6), p. 3 (VCC 3-15 V, IF(on) 1.6 mA max). */
export const MIDI_IN_OPTO: PartSpec = { mpn: "H11L1M", footprint: "Package_DIP:DIP-6_W7.62mm", symbol: "Isolator:H11L1" }

// ---- diodes -------------------------------------------------------------------------------------

/** Coil flyback diodes and the MIDI IN reverse diode. Vishay 81857 Rev. 1.6 p. 1, DO-35. */
export const DIODE_SIGNAL: PartSpec = { mpn: "1N4148-TAP", footprint: DO35, symbol: "Diode:1N4148" }
/** Coil suppressor Zeners, 12 V. onsemi 1N5221B/D Rev. 5 p. 2 (VZ 12.0 V nominal), case 017AG (DO-204AH). */
export const ZENER_12V: PartSpec = { mpn: "1N5242B", footprint: DO35, symbol: "Device:D_Zener" }
/** Reverse-polarity diode on the DC input. onsemi 1N5817/D Rev. 11 p. 2 (40 V, 1.0 A), case 59-10 (JEDEC DO-41). */
export const SCHOTTKY_POWER: PartSpec = { mpn: "1N5819RLG", footprint: "Diode_THT:D_DO-41_SOD81_P10.16mm_Horizontal", symbol: "Diode:1N5819" }
/** Expression ring clamp and back-feed blocker. Vishay 85660 Rev. 2.2 p. 1 (DO-35, 30 V), p. 2 (VF <= 330 mV at 2 mA). */
export const SCHOTTKY_SIGNAL: PartSpec = { mpn: "BAT43-TAP", footprint: DO35, symbol: "Diode:BAT43" }

// ---- panel, connectors, supply --------------------------------------------------------------------

/** Footswitch tact switch on each hung board. Omron A070-E1-08 p. 1 (B3F-1000, 4.3 mm, 0.98 N), p. 4. */
export const FOOTSWITCH_TACT: PartSpec = { mpn: "B3F-1000", footprint: "Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x", symbol: "Switch:SW_Push" }
/** MIDI IN and MIDI OUT, 3.5 mm TRS. Same Sky SJ1-352XN (09/12/2024) p. 1-2, SJ1-3523N, no switch. */
export const MIDI_JACK: PartSpec = { mpn: "SJ1-3523N", footprint: "Connector_Audio:Jack_3.5mm_CUI_SJ1-3523N_Horizontal", symbol: "Connector_Audio:AudioJack3" }
/**
 * The MIDI jacks' pin numbers, for the board's `PIN_NUMBERS.connector`: `Connector_Audio:AudioJack3` numbers its pins
 * T, R and S (read off Connector_Audio.kicad_sym), as the footprint names its pads, so each model pin is its own
 * letter. The data sheet's terminal numbers (SJ1-352XN p. 2: 1 sleeve, 2 tip, 3 ring) are carried by neither.
 */
export const MIDI_JACK_PIN_NUMBERS: Readonly<Record<string, string>> = { T: "T", R: "R", S: "S" }
/** Panel USB-C, USB 2.0, through-hole. GCT USB4085 product specification Rev B (05/04/23) p. 1. */
export const USB_C_THT: PartSpec = { ...USB_C_RECEPTACLE, mpn: "USB4085-GF-A", footprint: "Connector_USB:USB_C_Receptacle_GCT_USB4085" }
/** Seed sockets, 2 x (1 x 20) female, 2.54 mm: the full design's MODULE_SOCKET (R-61). */
export const SEED_SOCKET: PartSpec = { ...MODULE_SOCKET, footprint: "Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical" }
/** Audio selector headers, 1 x 3, 2.54 mm (parts/pin-header-3position-2.54mm.json). */
export const SELECTOR_HEADER: PartSpec = { mpn: "TSW-103-07-G-S", footprint: "Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical", symbol: "Connector_Generic:Conn_01x03", electricallyInert: true }
/** USB data links, 2 x 2, 2.54 mm. */
export const USB_LINK_HEADER: PartSpec = { mpn: "TSW-102-07-G-D", footprint: "Connector_PinHeader_2.54mm:PinHeader_2x02_P2.54mm_Vertical", symbol: "Connector_Generic:Conn_02x02_Odd_Even", electricallyInert: true }
/** Spare header, 1 x 7, 2.54 mm: SPARE1-5 and the two I2C pins. */
export const SPARE_HEADER: PartSpec = { mpn: "TSW-107-07-G-S", footprint: "Connector_PinHeader_2.54mm:PinHeader_1x07_P2.54mm_Vertical", symbol: "Connector_Generic:Conn_01x07", electricallyInert: true }
/** 3.3 V for V_COIL, V_LED, V_MIDI and 3V3_PU. RECOM R-78E-0.5 REV. 9/2025 p. I-1: 6-28 V in, 3.3 V, 0.5 A. */
export const REGULATOR_3V3: PartSpec = { mpn: "R-78E3.3-0.5", footprint: "Converter_DCDC:Converter_DCDC_RECOM_R-78E-0.5_THT", symbol: "Converter_DCDC:R-78E3.3-0.5" }
/**
 * VA_PROTO's clamp (plan Task 5). TI SNVS769J (Mar 2000, rev. Dec 2014) p. 7 section 6.7: 12 V output 11.40-12.6 V
 * for 5 mA <= IOUT <= 1 A over temperature; p. 4 section 6.3 input 6-26 V; p. 3 TO-220 (NDE) pins 1 IN, 2 GND, 3 OUT.
 */
export const REGULATOR_VA: PartSpec = { mpn: "LM2940CT-12/NOPB", footprint: "Package_TO_SOT_THT:TO-220-3_Vertical", symbol: "Regulator_Linear:L7812" }
/**
 * The LM2940's COUT. Nichicon CAT.8100M (UPJ) PDF p. 6: 100 uF 35 V, 8 x 11.5 mm, impedance at most 0.26 ohm
 * (20 C, 100 kHz) and 0.65 ohm (-10 C, 100 kHz); Mouser lists 3.5 mm lead spacing. CR-SEED-VA-PROTO.
 */
export const VA_OUTPUT_CAPACITOR: PartSpec = { mpn: "UPJ1V101MPD", footprint: "Capacitor_THT:CP_Radial_D8.0mm_P3.50mm", symbol: "Device:C_Polarized" }
/** 10 uF 35 V aluminium, the supplies' bulk (parts/electrolytic-10uf-35v-radial-5x11mm.json, 5 x 11 mm, 2.0 mm leads). */
export const BULK_10U: PartSpec = { mpn: "ECA-1VM100", footprint: "Capacitor_THT:CP_Radial_D5.0mm_P2.00mm", symbol: "Device:C_Polarized" }
/** 0 ohm link, the 3.3 V branches. Yageo ZOR series data sheet V.2 (1 Apr 2024) p. 3: ZOR-25 6.3 x 2.3 mm, <= 10 mOhm, 10 A. */
export const JUMPER_0R: PartSpec = { mpn: "ZOR-25-R-52-0R", footprint: "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal", symbol: "Device:R" }
/** 100 nF 50 V X7R radial MLCC (parts/ceramic-100nf-50v-x7r-radial-2.5mm.json), CR-SEED-PASSIVES' ceramic family. */
export const CERAMIC_100N: PartSpec = { mpn: "K104K15X7RF53L2", footprint: "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm", symbol: "Device:C" }

/**
 * A Yageo MFR-25FBF52 1/4 W 1 % metal-film resistor (CR-SEED-PASSIVES), by its RKM value code (`100K`, `2K2`).
 * Each code a block uses is confirmed with `bun run parts lookup MFR-25FBF52-<code> --supplier mouser`
 * (docs/parts/sourcing-notes.md, 2026-09-30) and recorded in that block's ruling.
 */
export function metalFilmResistor(code: string): PartSpec {
  if (!/^[0-9]+[RKM][0-9]*$/.test(code)) {
    throw new Error(
      `metalFilmResistor: "${code}" is not an RKM value code such as 100K or 2K2 (docs/parts/sourcing-notes.md, 2026-09-30); ` +
        "fix the code at the call site. Not defaulted, because a misspelt code is a part number that does not exist.",
    )
  }
  return { mpn: `MFR-25FBF52-${code}`, footprint: "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal", symbol: "Device:R" }
}

/** C_DC, 22 uF aluminium (parts/electrolytic-22uf-35v-radial-5x11mm.json, 5 x 11 mm, 2.0 mm leads). */
export const DC_BLOCK_CAPACITOR: PartSpec = { mpn: "UPJ1V220MDD", footprint: "Capacitor_THT:CP_Radial_D5.0mm_P2.00mm", symbol: "Device:C_Polarized" }

// ---- kept from the full design, with footprints ------------------------------------------------------

/** WP7113ID is a 5 mm (T-1 3/4) lamp with 2.54 mm leads: Kingbright DSAF0012 V.14A p. 1. */
export const LED_KEPT: PartSpec = { ...WP7113ID, footprint: "LED_THT:LED_D5.0mm" }
/** NMJ6HCD2, its own installed footprint. */
export const AUDIO_JACK_KEPT: PartSpec = { ...NMJ6HCD2, footprint: "Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal" }
/** TC-6610-17-100G: HCTL drawing rev A, PCB layout 6.5 x 4.5 mm, 4 x 1.0 mm holes; through-hole. */
export const BUTTON_KEPT: PartSpec = { ...TC_6610, footprint: "Button_Switch_THT:SW_PUSH_6mm" }
/**
 * Bourns PTV09A-6 B10K, the control-position pot, by the owner's decisions docs/known-gaps.md G329-G331 (the full
 * design's RV16AF-41 is too big for this prototype). Project footprint from Bourns PTV09 Series REV. 01/25 p. 1,
 * RECOMMENDED PCB LAYOUT (HORIZONTAL/REAR MOUNT): 3 x 1.0 pins at 2.5 pitch, 7.0 from the shaft, and two plated lug
 * slots. "PTV09A-6 B10K" names the series, mount and track (10 kOhm linear) as the full design named the RV16AF-41;
 * the full Bourns order code (shaft length, detent) is not chosen, and a schematic or a hand-built board does not need
 * it (docs/known-gaps.md G245). CR-SEED-POT-PTV09.
 */
export const CONTROL_POT: PartSpec = { mpn: "PTV09A-6 B10K", footprint: "h7_seed_prototype:Potentiometer_Bourns_PTV09A-6_Single_Vertical", symbol: "Device:R_Potentiometer" }
/**
 * PJ-057AH, the DC jack, kept. Project footprint from Same Sky's PJ-057AH data sheet (09/12/2024, rev 1.06)
 * p. 2, Recommended PCB Layout: pads 1 centre pin, 2 sleeve, 3 switch, as its SCHEMATIC numbers them. CR-SEED-DC-JACK.
 */
export const DC_JACK: PartSpec = { mpn: "PJ-057AH", footprint: "h7_seed_prototype:BarrelJack_CUI_PJ-057AH_Horizontal", symbol: "Connector:Barrel_Jack_Switch" }

// ---- the audio input (plan Task 7, CR-SEED-AUDIO-IN-PARTS) --------------------------------------------

const DISC_2_5 = "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm"
/** C_RF, 100 pF C0G 2 % 100 V, 2.54 mm leads (KEMET Goldmax C315, Mouser 80-C315C101G1G). */
export const C0G_100P: PartSpec = { mpn: "C315C101G1G5TA", footprint: DISC_2_5, symbol: "Device:C" }
/** C1 across R1, 110 pF C0G 1 % 25 V, 2.54 mm leads (KEMET Goldmax C320, Mouser 80-C320C111F3G5TA, in stock). */
export const C0G_110P: PartSpec = { mpn: "C320C111F3G5TA", footprint: DISC_2_5, symbol: "Device:C" }
/** C_T, 160 pF C0G 1 % 250 V, 2.54 mm leads (KEMET Goldmax C326, Mouser 80-C326C161FAG5TA). */
export const C0G_160P: PartSpec = { mpn: "C326C161FAG5TA", footprint: DISC_2_5, symbol: "Device:C" }
/** C_IN, 47 nF C0G 5 % 50 V, 2.5 mm leads (TDK FG16, Mouser 810-FG16C0G1H473JNT0). */
export const C0G_47N: PartSpec = { mpn: "FG16C0G1H473JNT00", footprint: DISC_2_5, symbol: "Device:C" }
/**
 * R_PD, 22 MOhm 5 %, Vishay VR25 (document 28907, rev. 03-Jun-2025, https://www.vishay.com/docs/28907/vr25vr37vr68.pdf, p. 2: VR25 100 kOhm to 22 MOhm at +/-5 %, E24;
 * p. 8 dimensions: body diameter 2.5 max, L1 6.5 max, L2 7.5 max, leads 0.58 mm). The MFR-25 series has no 22 MOhm.
 */
export const RESISTOR_22M: PartSpec = { mpn: "VR25000002205JA100", footprint: "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal", symbol: "Device:R" }
/**
 * C_SEED, 10 uF 50 V bipolar aluminium, Nichicon UES (CAT.8100N, https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-ues.pdf:
 * p. 2 UES1H100MPM, 10 uF 50 V, 8 x 11.5 mm; p. 1 lead spacing 3.5 mm and lead 0.6 mm at 8 mm diameter). Bipolar so the Seed side's unpublished Rev7 bias cannot reverse it (CR-SEED-SEED-COUPLING).
 */
export const SEED_COUPLING_10U: PartSpec = { mpn: "UES1H100MPM", footprint: "Capacitor_THT:C_Radial_D8.0mm_H11.5mm_P3.50mm", symbol: "Device:C" }
/** The Seed level trimmers, 10 kOhm linear +/-20 % (Piher PT6 data sheet p. 1), RM-065 pattern (Mouser 531-PT6KV-10K). */
export const TRIMMER_10K: PartSpec = { mpn: "PT6KV-103A2020", footprint: "Potentiometer_THT:Potentiometer_Runtron_RM-065_Vertical", symbol: "Device:R_Potentiometer_Trim" }

// ---- the audio output (plan Task 8, CR-SEED-AUDIO-OUT-PARTS) -------------------------------------------

/**
 * C_O, 220 pF C0G 5 % 100 V, Vishay K series (document 45171, rev. 05-Sep-2025, https://www.vishay.com/docs/45171/kseries.pdf,
 * p. 2 ordering code: K 221 = 220 pF, J = +/-5 %, 15 size, C0G, H = 100 VDC, 5 = 0.50 mm leads, T tape, L2 straight 2.5 mm),
 * CR-SEED-PASSIVES' ceramic family. Mouser 594-K221J15C0GH5TL2.
 */
export const C0G_220P: PartSpec = { mpn: "K221J15C0GH5TL2", footprint: DISC_2_5, symbol: "Device:C" }
/** The Seed output level trimmers, 20 kOhm linear +/-20 % (Piher PT6 data sheet p. 1), RM-065 pattern (Mouser 531-PT6KV-20K). */
export const TRIMMER_20K: PartSpec = { mpn: "PT6KV-203A2020", footprint: "Potentiometer_THT:Potentiometer_Runtron_RM-065_Vertical", symbol: "Device:R_Potentiometer_Trim" }

// ---- the panel and I/O (plan Task 9, CR-SEED-PANEL and CR-SEED-IO-PARTS) ---------------------------------

/**
 * The footswitch connection's main-board end, a 1 x 2 header (J12, J14; CR-PEDAL-FOOTSWITCH's 2-pad connection,
 * `FOOTSWITCH_CONNECTION`, whose symbol it keeps). Samtec TSW-102-07-G-S, the TSW family of CR-SEED-HEADERS (Samtec
 * TSW/HTSW catalog page p. 1, 2.54 mm pitch); Mouser 200-TSW10207GS. CR-SEED-PANEL.
 */
export const FOOTSWITCH_HEADER: PartSpec = {
  ...HEADER_2, mpn: "TSW-102-07-G-S", footprint: "Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical",
}
/**
 * The footswitch connection's hung-board end (J13, J15): the two-wire lead is soldered straight into two pads, so
 * NO PART IS FITTED and there is no MPN. KiCad's `Connector_Wire:SolderWire-0.25sqmm_1x02_P4.2mm_D0.65mm_OD1.7mm`
 * (read on disk: pads 1.85, drill 0.85, pitch 4.2, attribute exclude_from_bom), sized for a 0.25 mm² stranded wire,
 * Stäubli FLEXI-E 0,25 (catalog 11014119-en p. 9: conductor 0.65, outer 1.7). The header on the hung board did not fit
 * the 6.5 gap of build B (heights.ts, 8.38 tall). CR-SEED-FSW-WIRE-PADS (controller rulings R14 and R15).
 */
export const FOOTSWITCH_WIRE_PADS: PartSpec = {
  ...HEADER_2, value: "solder wire 0.25 mm²", footprint: "Connector_Wire:SolderWire-0.25sqmm_1x02_P4.2mm_D0.65mm_OD1.7mm",
}
/**
 * C_TIP, the expression tip's 1 nF C0G (analog.md:335). Vishay K series, document 45171 (rev. 05-Sep-2025, p. 2
 * ordering code): K 102 = 1 nF, J +/-5 %, size 15, C0G, F53L2 the suffix of the catalog's K104K15X7RF53L2
 * (parts/ceramic-100nf-50v-x7r-radial-2.5mm.json: 50 V, 0.5 mm leads, bulk, straight 2.5 mm). Mouser
 * 594-K102J15C0GF53L2. CR-SEED-IO-PARTS.
 */
export const C0G_1N: PartSpec = { mpn: "K102J15C0GF53L2", footprint: DISC_2_5, symbol: "Device:C" }
/**
 * The expression tip's 10 MOhm (analog.md:335), Vishay VR25 (document 28907, rev. 03-Jun-2025, p. 2: VR25 100 kOhm
 * to 22 MOhm at +/-5 %, E24), as RESISTOR_22M; the MFR-25 lookup for 10M gave no stock figure. Mouser 594-5043DM10M00J.
 */
export const RESISTOR_10M: PartSpec = { mpn: "VR25000001005JA100", footprint: "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal", symbol: "Device:R" }
/**
 * C_SHLD, 4.7 nF 2 kV (schematic-checklist.md:214, USB-05). Vishay S series, document 28515 (rev. 08-Sep-2025):
 * p. 4, Z5U 2000 VDC, 4700 pF is S472#47Z5UP6###R, diameter 12.0 mm max, thickness 4.5 mm max; p. 2 ordering code,
 * M = +/-20 %, 6 = 0.60 mm leads, 3 = bulk, K lead style, 7 = 7.5 mm lead spacing. Footprint
 * `C_Disc_D12.5mm_W5.0mm_P7.50mm` (on disk: pitch 7.5 mm, 1.0 mm drills, body 12.5 x 5.0 mm, covering 12.0 x 4.5).
 * Digi-Key S472M47Z5UP63K7R-ND (Mouser 594-S472M47Z5UP63K7R showed 0 in stock). CR-SEED-IO-PARTS, fix round 1.
 */
export const SHIELD_CAP_2KV: PartSpec = { mpn: "S472M47Z5UP63K7R", footprint: "Capacitor_THT:C_Disc_D12.5mm_W5.0mm_P7.50mm", symbol: "Device:C" }

/** Footprints for passive families whose part number follows the value, chosen by the block that sets it. */
export const THT_PASSIVE_FOOTPRINTS = {
  /** Yageo MFR-25FBF52-<value>, 1/4 W 1 % 0207 (docs/parts/sourcing-notes.md, Lessons 2026-09-30). */
  resistor: "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal",
  /** Vishay K series radial MLCC, size 15, 2.5 mm (parts/ceramic-100nf-50v-x7r-radial-2.5mm.json). */
  ceramic: "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm",
  /** Level trimmers, RM-065 pattern (parts/trimmer-*-rm065.json). */
  trimmer: "Potentiometer_THT:Potentiometer_Runtron_RM-065_Vertical",
} as const

export const THT_PARTS: Readonly<Record<string, ThtPart>> = {
  OPAMP_DUAL: { part: OPAMP_DUAL, kind: "opamp", replaces: "OPA1688IDR (U_VMID, U_IN, U_OUT, U_ADC)", ruling: "CR-SEED-OPAMP" },
  OPAMP_EXPRESSION: { part: OPAMP_EXPRESSION, kind: "opamp", replaces: "MCP6001T-I/OT (U_EXP)", ruling: "CR-SEED-EXPRESSION" },
  RELAY_DPDT: { part: RELAY_DPDT, kind: "ic", replaces: "G6K-2F-Y DC3 (K_BYP_IN, K_BYP_OUT)", ruling: "CR-SEED-RELAY" },
  NFET_LOGIC: { part: NFET_LOGIC, kind: "ic", replaces: "AO3400A (Q_BYP, the LED switches) and 2N7002,215 (Q_REFEN)", ruling: "CR-SEED-NFET" },
  PFET_LOGIC: { part: PFET_LOGIC, kind: "ic", replaces: "AO3401A (Q_MIDI)", ruling: "CR-SEED-MIDI-OUT" },
  MIDI_OUT_BUFFER: { part: MIDI_OUT_BUFFER, kind: "ic", replaces: "SN74LVC1G07DBVR (U_MIDIDRV)", ruling: "CR-SEED-MIDI-OUT" },
  MIDI_IN_OPTO: { part: MIDI_IN_OPTO, kind: "ic", replaces: "none ruled (open row MIDI-IN-RECEIVER-STOCK)", ruling: "CR-SEED-MIDI-IN" },
  DIODE_SIGNAL: { part: DIODE_SIGNAL, kind: "diode", replaces: "1N4148W-7-F (D_BF_IN, D_BF_OUT)", ruling: "CR-SEED-RELAY-DRIVER" },
  ZENER_12V: { part: ZENER_12V, kind: "diode", replaces: "BZT52C12-7-F (D_BZ_IN, D_BZ_OUT)", ruling: "CR-SEED-RELAY-DRIVER" },
  SCHOTTKY_POWER: { part: SCHOTTKY_POWER, kind: "diode", replaces: "none (the series reverse-polarity diode the spec leaves to the builder)", ruling: "CR-SEED-REVERSE-DIODE" },
  SCHOTTKY_SIGNAL: { part: SCHOTTKY_SIGNAL, kind: "diode", replaces: "PMEG4005AEA,115 (D_RCLAMP) and LM66100DCKR (U_REFBLK)", ruling: "CR-SEED-EXPRESSION" },
  FOOTSWITCH_TACT: { part: FOOTSWITCH_TACT, kind: "switch", replaces: "Schurter LSH 1301.9314.24 (build B, 4.30 mm)", ruling: "CR-SEED-FOOTSWITCH" },
  MIDI_JACK: { part: MIDI_JACK, kind: "connector", replaces: "none (the full design's MIDI is an unfitted 1 x 4 header)", ruling: "CR-SEED-MIDI-JACK" },
  USB_C_THT: { part: USB_C_THT, kind: "connector", replaces: "USB_C_RECEPTACLE (no MPN)", ruling: "CR-SEED-USB-C" },
  SEED_SOCKET: { part: SEED_SOCKET, kind: "connector", replaces: "MODULE_SOCKET, the same part, given its footprint", ruling: "CR-SEED-HEADERS" },
  SELECTOR_HEADER: { part: SELECTOR_HEADER, kind: "connector", replaces: "none (new: the audio selectors)", ruling: "CR-SEED-HEADERS" },
  USB_LINK_HEADER: { part: USB_LINK_HEADER, kind: "connector", replaces: "TS3USB221RSER (U_USBSW), by the spec's USB data links", ruling: "CR-SEED-HEADERS" },
  SPARE_HEADER: { part: SPARE_HEADER, kind: "connector", replaces: "none (new: the spare-pin header)", ruling: "CR-SEED-HEADERS" },
  REGULATOR_3V3: { part: REGULATOR_3V3, kind: "ic", replaces: "TPS62933FDRLR (U_PRAIL, 3V3_P)", ruling: "CR-SEED-SUPPLIES" },
  DC_BLOCK_CAPACITOR: { part: DC_BLOCK_CAPACITOR, kind: "capacitor", replaces: "EEE-FT1E220AR (C_DC)", ruling: "CR-SEED-DC-BLOCK" },
  REGULATOR_VA: { part: REGULATOR_VA, kind: "ic", replaces: "none: the full design runs its op-amps from VIN_A unregulated (analog.md:142); this is CR-SEED-SUPPLIES' clamp", ruling: "CR-SEED-VA-PROTO" },
  VA_OUTPUT_CAPACITOR: { part: VA_OUTPUT_CAPACITOR, kind: "capacitor", replaces: "none (the LM2940's COUT)", ruling: "CR-SEED-VA-PROTO" },
  BULK_10U: { part: BULK_10U, kind: "capacitor", replaces: "CL31B106KBHNNNE (10 uF 50 V X7R: the VMID node and op-amp bulk, analog.md:148, parts.md:57)", ruling: "CR-SEED-SUPPLY-PASSIVES" },
  JUMPER_0R: { part: JUMPER_0R, kind: "resistor", replaces: "none (new: the 3.3 V branch links)", ruling: "CR-SEED-3V3-RAILS" },
  CERAMIC_100N: { part: CERAMIC_100N, kind: "capacitor", replaces: "CL21B104KBCNNNC (100 nF 0805 decoupling, parts.md:82)", ruling: "CR-SEED-SUPPLY-PASSIVES" },
  LED_KEPT: { part: LED_KEPT, kind: "diode", replaces: "WP7113ID, kept", ruling: "CR-SEED-KEPT" },
  AUDIO_JACK_KEPT: { part: AUDIO_JACK_KEPT, kind: "switch", replaces: "NMJ6HCD2, kept", ruling: "CR-SEED-KEPT" },
  BUTTON_KEPT: { part: BUTTON_KEPT, kind: "switch", replaces: "TC-6610-17-100G, kept", ruling: "CR-SEED-KEPT" },
  CONTROL_POT: { part: CONTROL_POT, kind: "potentiometer", replaces: "RV16AF-41 B10K (RV_POSn), replaced by the owner's G329-G331", ruling: "CR-SEED-POT-PTV09" },
  DC_JACK: { part: DC_JACK, kind: "connector", replaces: "PJ-057AH (J_DC), kept", ruling: "CR-SEED-DC-JACK" },
  C0G_100P: { part: C0G_100P, kind: "capacitor", replaces: "C_RF 100 pF C0G (analog.md section 6.3)", ruling: "CR-SEED-AUDIO-IN-PARTS" },
  C0G_110P: { part: C0G_110P, kind: "capacitor", replaces: "C1 110 pF C0G +/-2 % (analog.md section 6.4)", ruling: "CR-SEED-AUDIO-IN-PARTS" },
  C0G_160P: { part: C0G_160P, kind: "capacitor", replaces: "C_T 160 pF C0G +/-2 % (analog.md section 6.4)", ruling: "CR-SEED-AUDIO-IN-PARTS" },
  C0G_47N: { part: C0G_47N, kind: "capacitor", replaces: "C_IN 47 nF C0G 50 V 1206 (analog.md section 6.3)", ruling: "CR-SEED-AUDIO-IN-PARTS" },
  RESISTOR_22M: { part: RESISTOR_22M, kind: "resistor", replaces: "R_PD 22 MOhm (analog.md section 6.2)", ruling: "CR-SEED-AUDIO-IN-PARTS" },
  SEED_COUPLING_10U: { part: SEED_COUPLING_10U, kind: "capacitor", replaces: "none (new: the Seed input coupling capacitors)", ruling: "CR-SEED-SEED-COUPLING" },
  TRIMMER_10K: { part: TRIMMER_10K, kind: "potentiometer", replaces: "none (new: the Seed input level trimmers)", ruling: "CR-SEED-AUDIO-IN-PARTS" },
  C0G_220P: { part: C0G_220P, kind: "capacitor", replaces: "C_O 220 pF C0G (analog.md section 7.4)", ruling: "CR-SEED-AUDIO-OUT-PARTS" },
  TRIMMER_20K: { part: TRIMMER_20K, kind: "potentiometer", replaces: "none (new: the Seed output level trimmers)", ruling: "CR-SEED-AUDIO-OUT-PARTS" },
  FOOTSWITCH_HEADER: { part: FOOTSWITCH_HEADER, kind: "connector", replaces: "HEADER_2 (J_FSWn, no MPN; CR-PEDAL-FOOTSWITCH), on the main board's end of each connection", ruling: "CR-SEED-PANEL" },
  FOOTSWITCH_WIRE_PADS: { part: FOOTSWITCH_WIRE_PADS, kind: "connector", replaces: "HEADER_2 (J_FSWn, no MPN; CR-PEDAL-FOOTSWITCH), on the hung board's end: the lead soldered in, no part fitted", ruling: "CR-SEED-FSW-WIRE-PADS" },
  C0G_1N: { part: C0G_1N, kind: "capacitor", replaces: "C_TIP 1 nF C0G (analog.md:335)", ruling: "CR-SEED-IO-PARTS" },
  RESISTOR_10M: { part: RESISTOR_10M, kind: "resistor", replaces: "the tip's 10 MOhm (analog.md:335)", ruling: "CR-SEED-IO-PARTS" },
  SHIELD_CAP_2KV: { part: SHIELD_CAP_2KV, kind: "capacitor", replaces: "C_SHLD 4.7 nF 2 kV X7R 1206 (schematic-checklist.md:214, USB-05)", ruling: "CR-SEED-IO-PARTS" },
}

/** A part whose choice or footprint this task could not close from fetchable evidence. */
export interface OpenPartChoice {
  readonly key: string
  readonly replaces: string
  readonly why: string
  readonly ruling: string
}

export const OPEN_PART_CHOICES: ReadonlyArray<OpenPartChoice> = [
  {
    key: "JACK_ESD",
    replaces: "PESD12VL1BA,115 (jack ESD on the audio tips and the expression tip and ring)",
    why: "no through-hole bidirectional TVS with a stated capacitance near the PESD12VL1BA's was found; the choice between one, rail clamps, or none is open",
    ruling: "CR-SEED-OPEN-ESD",
  },
  {
    key: "OSCILLATOR_12M288_THT",
    replaces: "none: a through-hole alternative beside X1G0041710019 (SG-210STF), which stays the board's only oscillator",
    why: "the one found, CTS MXO45HSLV-3C-12M288000, is legacy (CTS 008-0278-0 Rev. L p. 1) and showed 0 in stock with a 1,000-piece first price break at Mouser and Digi-Key on 2026-12-01: found, not orderable, not placed",
    ruling: "CR-SEED-OSCILLATOR",
  },
]
