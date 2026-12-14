// Part-by-part reading of the noise reduction signals addition stage (summation and clipper),
// the Dolby Tone switch on it, the Output 2 amplifier and the meter amplifier of the Dolby
// Cat. 22 card drawing: src-loc-cat22-schematic, "Drawing no AOC441/3 - Cat. 22 Noise
// Reduction Module Circuit, Test Point Locations", issue log ending at Issue 4
// (cat22-aoc441-3-i4), LoC H-M 5-12. The authority is that scan, read at its native 300 dpi
// and in 2x-12x zooms. Grid squares are the inventory's (inventory.ts). Reading notes and
// what was hard to read: docs/cat22/transcription.md, "Summation, outputs and meter amplifier".
//
// Net names follow io-and-filters.ts: tp<n>, pin_<id>, rail_<v>, gnd, otherwise
// <block>_<description>. `summation_common_line` is the line the four compressor mixing
// resistors Rn09 share (compressors.ts). tp33 is the filter driver output, the manual's
// "reference point" (Output 1 before C522).
import { aot, bjt, cap, diode, elec, gridOf, LOC, noted, res } from "./parts.ts"
import type { R583Check, SheetBlock, SheetPart } from "./types.ts"

function R(designator: string, role: string, value: string, a: string, b: string, tolerance?: string): SheetPart {
  return res(designator, role, value, gridOf(designator), a, b, tolerance)
}

function E(designator: string, role: string, print: string, plus: string, minus: string): SheetPart {
  return elec(designator, role, print, gridOf(designator), plus, minus)
}

function Q(designator: string, role: string, type: string,
  pins: { readonly base: string; readonly collector: string; readonly emitter: string }): SheetPart {
  return bjt(designator, role, type, gridOf(designator), pins)
}

function D(designator: string, role: string, type: string, anode: string, cathode: string): SheetPart {
  return diode(designator, role, type, gridOf(designator), anode, cathode)
}

// The addition stage: Q530 follows the common line; Q531 inverts its output (gain about
// -R532/R531) and returns it to the lower end of the clipping diodes, which with R537 couple
// back to the common line through C531-C532. The NR signal leaves through C533 and R535 on
// pin 8, which the external switch S1 routes to pin 7 (record) or pin 9 (playback).
export const SUMMATION: SheetBlock = {
  block: "summation",
  ports: ["summation_common_line", "tp58", "pin_8", "rail_18v", "gnd"],
  testPoints: ["tp58", "tp59", "tp60"],
  parts: [
    cap("C530", "summation_common_line_c", "1500pF", gridOf("C530"), "summation_common_line", "gnd", "2%"),
    Q("Q530", "summation_follower_q", "BC168",
      { base: "summation_common_line", collector: "rail_18v", emitter: "tp59" }),
    E("C532", "summation_clipper_coupling_c2", "10/16", "summation_common_line", "summation_clipper_coupling_mid"),
    E("C531", "summation_clipper_coupling_c1", "10/16", "summation_clipper_coupling_mid", "tp58"),
    D("D531", "summation_clipper_diode_1", "1N914", "tp58", "tp60"),
    D("D532", "summation_clipper_diode_2", "1N914", "tp60", "tp58"),
    noted(R("R537", "summation_clipper_feedback_r", "47K", "tp58", "tp60"),
      "Far end traced (U11): the lower line of D531, D532 and R537 runs right to the vertical " +
      "from R530 through test point 60 to Q531's collector, joining it at a junction dot (re-read " +
      "at 4x); it crosses R531's lead without a dot."),
    R("R530", "summation_inverter_load_r", "3.3K", "rail_18v", "tp60"),
    R("R531", "summation_inverter_input_r", "10K", "tp59", "summation_inverter_base"),
    R("R532", "summation_inverter_feedback_r", "15K", "summation_inverter_base", "tp60"),
    R("R533", "summation_inverter_base_r", "909", "summation_inverter_base", "gnd"),
    Q("Q531", "summation_inverter_q", "BC168",
      { base: "summation_inverter_base", collector: "tp60", emitter: "gnd" }),
    E("C533", "summation_output_coupling_c", "33/16", "tp59", "summation_output"),
    R("R534", "summation_output_shunt_r", "47K", "summation_output", "gnd"),
    noted(R("R535", "summation_output_series_r", "100", "summation_output", "pin_8"),
      "A speck above the designator is not a tolerance mark. The lower end runs left out of " +
      "the block to pin 8 (Noise reduction signal)."),
  ],
}

// D530 shorts the NR signal at the clipper node when the Dolby Tone line (pin 3) is earthed;
// with the tone off, pin 3 is held up by R830 and D530 is reverse-biased. R830 is drawn in the
// oscillator block but is the control line's only pull-up, so it is carried here; the
// oscillator's other loads on pin 3 are not carried (exclusions.ts).
export const TONE_SWITCH: SheetBlock = {
  block: "tone_switch",
  ports: ["tp58", "pin_d", "pin_3", "rail_18v", "gnd"],
  testPoints: [],
  parts: [
    noted(D("D530", "tone_switch_override_diode", "1N914", "tp58", "pin_d"),
      "Anode on the line from test point 58; cathode on the node of C534 and R536 that runs to " +
      "pin D (Noise reduction override), drawn again at the oscillator input (C2)."),
    E("C534", "tone_switch_control_c", "10/25", "pin_d", "gnd"),
    noted(R("R536", "tone_switch_control_r", "4.7K", "pin_d", "pin_3"),
      "The lower end runs down out of the block, past the Output 2 amplifier, into the " +
      "oscillator block, where it joins the pin 3 line (Dolby tone on-off) at R830's lower end."),
    noted(R("R830", "tone_switch_control_pullup_r", "10K", "rail_18v", "pin_3"),
      "Drawn in the Dolby tone oscillator block (J4), from its 18 V line to the pin 3 line; " +
      "carried as the tone switch's pull-up. Not carried on that line: R829 and the oscillator " +
      "enable line, so a model of this block puts pin 3 higher than the manual's +15 V " +
      "(src-360-manual p. 47) [ed-360-manual]; D530 is reverse-biased either way."),
  ],
}

// The record-mode addition: the main path (tp33) through R541 and the NR signal from pin 7
// through Q540's collector meet at Q541's base, the summing node; Q541-Q542 is a feedback
// pair, gain 1 + R548/R547. The summing node also runs to the oscillator's switch Q808
// (not carried) as `output2_amplifier_sum`.
export const OUTPUT2_AMPLIFIER: SheetBlock = {
  block: "output2_amplifier",
  ports: ["tp33", "pin_7", "pin_4", "output2_amplifier_sum", "rail_18v", "rail_10v", "gnd"],
  testPoints: ["tp61", "tp62"],
  parts: [
    R("R541", "output2_amplifier_main_input_r", "10K", "tp33", "output2_amplifier_sum", "1%"),
    R("R544", "output2_amplifier_record_input_shunt_r", "47K", "pin_7", "gnd"),
    noted(E("C540", "output2_amplifier_record_input_c", "10/16", "output2_amplifier_record_coupled", "pin_7"),
      "The - plate is on the line from pin 7 (Record mode input), which comes down from the " +
      "switch area, crossing the R541 and Q541-base lines without junction dots (re-read at 5x)."),
    R("R542", "output2_amplifier_record_emitter_r", "6.81K", "tp61", "output2_amplifier_record_coupled", "1%"),
    R("R543", "output2_amplifier_record_emitter_load_r", "12K", "tp61", "gnd"),
    R("R540", "output2_amplifier_record_bias_upper_r", "47K", "rail_10v", "output2_amplifier_record_base"),
    R("R545", "output2_amplifier_record_bias_lower_r", "10K", "output2_amplifier_record_base", "gnd"),
    Q("Q540", "output2_amplifier_record_q", "BC169C",
      { base: "output2_amplifier_record_base", collector: "output2_amplifier_sum", emitter: "tp61" }),
    Q("Q541", "output2_amplifier_input_q", "BC169",
      { base: "output2_amplifier_sum", collector: "output2_amplifier_drive", emitter: "output2_amplifier_feedback" }),
    R("R546", "output2_amplifier_drive_load_r", "6.8K", "rail_18v", "output2_amplifier_drive"),
    Q("Q542", "output2_amplifier_output_q", "2N4058",
      { base: "output2_amplifier_drive", collector: "tp62", emitter: "rail_18v" }),
    R("R548", "output2_amplifier_feedback_r", "2.21K", "tp62", "output2_amplifier_feedback", "1%"),
    R("R547", "output2_amplifier_feedback_shunt_r", "3.24K", "output2_amplifier_feedback", "gnd", "1%"),
    E("C541", "output2_amplifier_output_c", "10/25", "tp62", "pin_4"),
    R("R549", "output2_amplifier_output_shunt_r", "47K", "pin_4", "gnd"),
  ],
}

const Q581_NOTE = "No designator and no type are printed beside this transistor (inventory " +
  "?M9-1). PNP by its symbol (emitter arrow pointing in, re-read at 6x): emitter on the 18 V " +
  "line, base on Q580's collector, collector on test point 63. The 360 manual names the " +
  "meter amplifier's transistors Q580 and Q581 (src-360-manual p. 41) and lists test point 63 " +
  "as 'Q581 c' (p. 60) [ed-360-manual]. The sheet's notes make every PNP except Q703 " +
  "equivalent to BC416LC; that is an equivalence note, not a type print, so the type is " +
  "unprinted and must be supplied."

// Q580 (common emitter) and Q581 (PNP) form a series-feedback pair: closed-loop gain about
// 1 + R585 / (R586 || R583), so R583 sets the gain (U7). The meter itself, with its rectifier,
// is off the card; pin 2 is AC-coupled through C581.
export const METER_AMPLIFIER: SheetBlock = {
  block: "meter_amplifier",
  ports: ["tp33", "pin_2", "rail_18v", "rail_10v", "gnd"],
  testPoints: ["tp63", "tp64"],
  parts: [
    E("C580", "meter_amplifier_input_c", "10/25", "tp33", "meter_amplifier_bias"),
    R("R580", "meter_amplifier_bias_upper_r", "68K", "rail_10v", "meter_amplifier_bias"),
    R("R582", "meter_amplifier_bias_lower_r", "22K", "meter_amplifier_bias", "gnd"),
    R("R581", "meter_amplifier_base_r", "4.7K", "meter_amplifier_bias", "meter_amplifier_base"),
    Q("Q580", "meter_amplifier_input_q", "BC168",
      { base: "meter_amplifier_base", collector: "meter_amplifier_drive", emitter: "tp64" }),
    R("R584", "meter_amplifier_load_r", "6.8K", "rail_18v", "meter_amplifier_drive"),
    {
      designator: "?M9-1", role: "meter_amplifier_output_q", kind: "bjt", value: { unprinted: true },
      polarity: "pnp",
      pins: { base: "meter_amplifier_drive", collector: "tp63", emitter: "rail_18v" },
      grid: gridOf("?M9-1"), evidence: "Documented", source: LOC, note: Q581_NOTE,
    },
    cap("C582", "meter_amplifier_compensation_c", "27pF", gridOf("C582"), "meter_amplifier_drive", "tp63", "2%"),
    R("R585", "meter_amplifier_feedback_r", "825", "tp63", "tp64", "1%"),
    R("R586", "meter_amplifier_feedback_shunt_r", "287", "tp64", "gnd", "1%"),
    noted(aot("R583", "meter_amplifier_gain_trim_r", gridOf("R583"), "tp64", "gnd"),
      "In parallel with R586 from Q580's emitter (test point 64) to ground; selected at " +
      "manufacture to set the meter amplifier's gain (src-360-manual p. 41) [ed-360-manual]."),
    E("C581", "meter_amplifier_output_c", "22/16", "tp63", "pin_2"),
    R("R587", "meter_amplifier_output_shunt_r", "100K", "pin_2", "gnd"),
  ],
}

// The R583 target as the 360 manual states and tests it (docs/cat22/transcription.md,
// "R583 (U7)"). The meter amplifier is linear and carries no rectifier: the meter's rectifier
// is in the host unit, so the target is a ratio of two AC readings of one sine, and a
// small-signal AC analysis at 850 Hz checks it.
export const R583_CHECK: R583Check = {
  stimulus: "850 Hz sine from the module oscillator (pin A, 290-310 mV a.c.) fed into the " +
    "module input (pin 10) by the Cat. 35 test set; it reads 290-310 mV a.c. at the reference " +
    "point, the filter driver output (tp33; Output 1, pin 6). Target: 300 mV there for " +
    "Dolby Level. src-360-manual pp. 41, 57, 60, 68 [ed-360-manual].",
  measured: "pin 2 (meter signal), AC voltage read by the Cat. 35 test set in its METER AMP " +
    "position: 1.8-1.9 V a.c., 0 V d.c. (pp. 57, 68; p. 60 gives 1.8-1.9 V at tp63, Q581 " +
    "collector). Target 1.85 V for 300 mV (p. 41). The test set's input impedance and its " +
    "meter's detector law are not stated; the card loads pin 2 with R587 100K.",
  quantity: "unknown",
  stages: [
    "meter_amplifier_input_c", "meter_amplifier_bias_upper_r", "meter_amplifier_bias_lower_r",
    "meter_amplifier_base_r", "meter_amplifier_input_q", "meter_amplifier_load_r",
    "meter_amplifier_output_q", "meter_amplifier_compensation_c", "meter_amplifier_feedback_r",
    "meter_amplifier_feedback_shunt_r", "meter_amplifier_gain_trim_r", "meter_amplifier_output_c",
    "meter_amplifier_output_shunt_r",
  ],
  analysis: "ac",
}
