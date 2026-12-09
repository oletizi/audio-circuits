// Part-by-part reading of the input amplifier and low-pass filter, the filter driver and the
// four band filters of the Dolby Cat. 22 card drawing: src-loc-cat22-schematic, "Drawing no
// AOC441/3 - Cat. 22 Noise Reduction Module Circuit, Test Point Locations", issue log ending at
// Issue 4 (cat22-aoc441-3-i4). The authority is that scan, read at its native 300 dpi and in
// 2x-5x zooms. Grid squares are the skew-corrected squares of inventory.ts.
//
// Values are recorded as printed, with the decimal point for the sheet's raised point
// ("4·75K" -> "4.75K"). Capacitor values printed bare ("0.047", "0.01") are microfarads on
// this sheet and carry the explicit unit ("0.047µF"), the print in `note`; electrolytics
// printed "<µF>/<V>" carry the capacitance in `value` and the voltage in `rating`.
// Tolerances come from the sheet's key (one diamond 1%, two diamonds 2%, open diamond 10%);
// a part with no mark carries no `tolerance`, meaning the key's default (resistors ±5%,
// capacitors ±20%), not an exact value. Transistor pins are named from the
// symbol (emitter by its arrow). Reading notes, hard-to-read prints and what was not
// traced: docs/cat22/transcription.md, "Input stages and band filters".
//
// Net names: tp<n> test point, pin_<id> edge-connector pin, rail_<v> supply, gnd, otherwise
// <block>_<description>. The filter-driver output, test point 33, feeds all four filters.
import type { SheetBlock, SheetPart } from "./types.ts"

const LOC = "src-loc-cat22-schematic cat22-aoc441-3-i4"

type Pins = Readonly<Record<string, string>>

// A part read off the LoC sheet as printed (Documented).
function res(designator: string, role: string, value: string, grid: string, a: string, b: string,
  tolerance?: string): SheetPart {
  return { designator, role, kind: "resistor", value: { printed: value }, pins: { a, b }, grid,
    evidence: "Documented", source: LOC, ...(tolerance === undefined ? {} : { tolerance }) }
}

function cap(designator: string, role: string, value: string, grid: string, a: string, b: string,
  tolerance?: string): SheetPart {
  return { designator, role, kind: "capacitor", value: { printed: value }, pins: { a, b }, grid,
    evidence: "Documented", source: LOC, ...(tolerance === undefined ? {} : { tolerance }) }
}

// A capacitor printed as a bare number. On this sheet picofarad values print "pF" and
// microfarad values print bare (e.g. C802 "0.01", C807 "0.1"), so a bare print is µF; the
// value carries the explicit unit and the note the print.
function capMicro(designator: string, role: string, print: string, grid: string, a: string,
  b: string, tolerance?: string): SheetPart {
  if (!/^\d*\.?\d+$/.test(print)) throw new Error(`bare capacitor print expected: ${designator} ${print}`)
  return { ...cap(designator, role, `${print}µF`, grid, a, b, tolerance),
    note: `printed "${print}" (bare print = µF on this sheet; pF values print "pF")` }
}

// Electrolytic: pin a is the + plate as drawn.
function elec(designator: string, role: string, print: string, grid: string, plus: string,
  minus: string): SheetPart {
  const match = /^(?<uf>\d+)\/(?<volts>\d+)$/.exec(print)
  if (match?.groups === undefined) throw new Error(`electrolytic print not "<µF>/<V>": ${designator} ${print}`)
  const { uf, volts } = match.groups
  return { designator, role, kind: "capacitor", value: { printed: `${uf}µF` }, rating: `${volts}V`,
    pins: { a: plus, b: minus }, grid, evidence: "Documented", source: LOC,
    note: `printed "${print}"; pin a is the + plate as drawn` }
}

function bjt(designator: string, role: string, type: string, grid: string, pins: Pins): SheetPart {
  return { designator, role, kind: "bjt", value: { printed: type }, type, pins, grid,
    evidence: "Documented", source: LOC }
}

export const INPUT_STAGES: SheetBlock = {
  block: "input_stages",
  ports: ["pin_10", "tp34", "rail_18v", "rail_10v", "gnd"],
  testPoints: ["tp34", "tp35", "tp36"],
  parts: [
    res("R500", "input_stages_input_shunt_r", "2.2M", "C13", "pin_10", "gnd"),
    capMicro("C500", "input_stages_input_coupling_c", "0.047", "D14", "pin_10", "input_stages_coupled"),
    res("R501", "input_stages_bias_r", "1M", "D14", "rail_10v", "input_stages_coupled"),
    {
      designator: "R502", role: "input_stages_base_series_r", kind: "resistor",
      value: { unprinted: true }, pins: { a: "input_stages_coupled", b: "input_stages_amp_base" },
      grid: "D14", evidence: "Documented", source: LOC,
      note: "No value is printed for R502 on any copy of AOC441/3 (LoC sheet D14; " +
        "src-361-manual-jl11201 p. 91; src-360-manual p. 64). A different drawing, ADC 441 " +
        "(serial 15000 upwards), prints 22K (src-361-manual-jl11201 p. 75; src-360-manual " +
        "p. 49); that is not evidence for AOC441/3, and is only the basis for an Estimated " +
        "value supplied later. ADC 441 differs from AOC441/3 in this same block (R506 2.74K " +
        "against 1K, R507 12.1K against 6.65K). docs/cat22/transcription.md, \"R502 (U6)\".",
    },
    cap("C501", "input_stages_base_shunt_c", "27pF", "D13", "input_stages_amp_base", "gnd"),
    bjt("Q500", "input_stages_amp_input_q", "BC169C", "D14",
      { base: "input_stages_amp_base", collector: "input_stages_amp_drive", emitter: "tp36" }),
    res("R503", "input_stages_amp_load_r", "22K", "E17", "rail_18v", "input_stages_amp_drive"),
    bjt("Q501", "input_stages_amp_output_q", "2N4058", "E16",
      { base: "input_stages_amp_drive", collector: "tp35", emitter: "rail_18v" }),
    cap("C502", "input_stages_amp_compensation_c", "27pF", "E16", "input_stages_amp_drive", "tp35",
      "10%"),
    res("R504", "input_stages_amp_feedback_r", "82", "E14", "tp35", "tp36"),
    res("R505", "input_stages_amp_feedback_shunt_r", "3.3K", "E13", "tp36", "gnd"),
    res("R506", "input_stages_lowpass1_r", "1K", "E16", "tp35", "input_stages_lowpass1", "1%"),
    cap("C503", "input_stages_lowpass1_c", "1500pF", "E14", "input_stages_lowpass1", "gnd", "1%"),
    res("R507", "input_stages_lowpass2_r", "6.65K", "F16", "input_stages_lowpass1",
      "input_stages_lowpass2", "1%"),
    cap("C504", "input_stages_lowpass2_c", "220pF", "F14", "input_stages_lowpass2", "gnd", "1%"),
    res("R508", "input_stages_follower_base_r", "100", "F16", "input_stages_lowpass2",
      "input_stages_follower_base"),
    bjt("Q502", "input_stages_follower_q", "BC214", "F16",
      { base: "input_stages_follower_base", collector: "gnd", emitter: "input_stages_follower_out" }),
    res("R509", "input_stages_follower_load_r", "6.8K", "G17", "rail_18v", "input_stages_follower_out"),
    res("R510", "input_stages_active_lowpass_r1", "4.75K", "G16", "input_stages_follower_out",
      "input_stages_active_lowpass_mid", "1%"),
    res("R511", "input_stages_active_lowpass_r2", "4.22K", "G16", "input_stages_active_lowpass_mid",
      "input_stages_active_lowpass_in", "1%"),
    cap("C505", "input_stages_active_lowpass_feedback_c", "2700pF", "G14",
      "input_stages_active_lowpass_mid", "tp34", "1%"),
    cap("C506", "input_stages_active_lowpass_shunt_c", "390pF", "H13", "input_stages_active_lowpass_in",
      "gnd", "1%"),
    res("R512", "input_stages_output_base_r", "100", "H16", "input_stages_active_lowpass_in",
      "input_stages_output_base"),
    bjt("Q503", "input_stages_output_q", "BC169C", "H16",
      { base: "input_stages_output_base", collector: "rail_18v", emitter: "tp34" }),
    res("R513", "input_stages_output_load_r", "5.6K", "H13", "tp34", "gnd"),
  ],
}

export const FILTER_DRIVER: SheetBlock = {
  block: "filter_driver",
  ports: ["tp34", "tp33", "pin_6", "pin_9", "rail_18v", "rail_10v", "gnd"],
  testPoints: ["tp33"],
  parts: [
    res("R520", "filter_driver_input_r", "4.75K", "I14", "tp34", "filter_driver_pair_base", "1%"),
    bjt("Q520", "filter_driver_current_sink_q", "BC169C", "J14",
      { base: "filter_driver_sink_base", collector: "filter_driver_pair_base",
        emitter: "filter_driver_sink_emitter" }),
    res("R521", "filter_driver_sink_bias_upper_r", "68K", "I14", "rail_10v", "filter_driver_sink_base"),
    res("R522", "filter_driver_sink_bias_lower_r", "10K", "I13", "filter_driver_sink_base", "gnd"),
    {
      ...elec("C520", "filter_driver_sink_bias_c", "10/16", "I13", "filter_driver_sink_base", "pin_9"),
      note: 'printed "10/16"; pin a is the + plate as drawn. The - plate runs, with R524, to ' +
        "pin 9 (Playback mode input), crossing the ground line without a junction dot.",
    },
    res("R523", "filter_driver_sink_emitter_r", "3.40K", "J13", "filter_driver_sink_emitter", "gnd",
      "1%"),
    res("R524", "filter_driver_mode_return_r", "47K", "J13", "gnd", "pin_9"),
    bjt("Q521", "filter_driver_pair_input_q", "BC169", "J14",
      { base: "filter_driver_pair_base", collector: "filter_driver_pair_drive", emitter: "tp33" }),
    res("R525", "filter_driver_pair_load_r", "6.8K", "J17", "rail_18v", "filter_driver_pair_drive"),
    bjt("Q522", "filter_driver_pair_output_q", "2N4058", "J16",
      { base: "filter_driver_pair_drive", collector: "tp33", emitter: "rail_18v" }),
    cap("C521", "filter_driver_pair_compensation_c", "27pF", "J16", "filter_driver_pair_drive", "tp33",
      "10%"),
    res("R526", "filter_driver_output_load_r", "1K", "J13", "tp33", "gnd"),
    elec("C522", "filter_driver_output_coupling_c", "10/25", "J14", "tp33", "pin_6"),
    res("R527", "filter_driver_output_shunt_r", "47K", "K13", "pin_6", "gnd"),
  ],
}

export const BAND4_FILTER: SheetBlock = {
  block: "band4_filter",
  ports: ["tp33", "pin_s", "tp14", "rail_18v", "rail_10v", "gnd"],
  testPoints: ["tp14"],
  parts: [
    cap("C480", "band4_filter_series_c_input", "2200pF", "K16", "tp33", "band4_filter_cap_junction",
      "1%"),
    cap("C481", "band4_filter_series_c_output", "2200pF", "L16", "band4_filter_cap_junction",
      "band4_filter_shunt_node", "1%"),
    res("R480", "band4_filter_shunt_r", "12K", "L16", "rail_10v", "band4_filter_shunt_node", "1%"),
    res("R481", "band4_filter_base_r", "1K", "L16", "band4_filter_shunt_node", "band4_filter_follower_base"),
    bjt("Q480", "band4_filter_follower_q", "BC169", "L16",
      { base: "band4_filter_follower_base", collector: "rail_18v", emitter: "band4_filter_out" }),
    {
      designator: "R482", role: "band4_filter_feedback_r", kind: "resistor", value: { printed: "4.75K" },
      tolerance: "1%", pins: { a: "band4_filter_cap_junction", b: "band4_filter_out" }, grid: "L14",
      evidence: "Estimated", source: LOC,
      note: 'Printed "4 75K" with a fold crease through the gap and no visible point (re-read ' +
        "at 5x); 4.75K is an inference, not a reading: the gap sits where the point would be, " +
        "and 4.75K puts the corner near the documented 9 kHz (docs/cat22/manuals.md, Band filters).",
    },
    res("R484", "band4_filter_follower_load_r", "6.8K", "M13", "band4_filter_out", "gnd"),
    res("R483", "band4_filter_buffer_base_r", "2.2K", "M14", "band4_filter_out", "pin_s"),
    bjt("Q481", "band4_filter_buffer_q", "2N4058", "M14",
      { base: "pin_s", collector: "gnd", emitter: "tp14" }),
    res("R485", "band4_filter_buffer_load_r", "6.8K", "M16", "rail_18v", "tp14"),
  ],
}

export const BAND3_FILTER: SheetBlock = {
  block: "band3_filter",
  ports: ["tp33", "pin_m", "tp32", "rail_18v", "rail_10v", "gnd"],
  testPoints: ["tp32"],
  parts: [
    cap("C380", "band3_filter_series_c_input", "6800pF", "L12", "tp33", "band3_filter_cap_junction",
      "1%"),
    cap("C381", "band3_filter_series_c_output", "6800pF", "L12", "band3_filter_cap_junction",
      "band3_filter_shunt_node", "1%"),
    res("R380", "band3_filter_shunt_r", "11K", "L12", "rail_10v", "band3_filter_shunt_node", "1%"),
    res("R381", "band3_filter_base_r", "1K", "L12", "band3_filter_shunt_node", "band3_filter_follower_base"),
    bjt("Q380", "band3_filter_follower_q", "BC169", "L12",
      { base: "band3_filter_follower_base", collector: "rail_18v", emitter: "band3_filter_out" }),
    res("R382", "band3_filter_feedback_r", "5.62K", "L11", "band3_filter_cap_junction", "band3_filter_out",
      "1%"),
    res("R384", "band3_filter_follower_load_r", "6.8K", "M11", "band3_filter_out", "gnd"),
    res("R383", "band3_filter_buffer_base_r", "2.2K", "M11", "band3_filter_out", "pin_m"),
    bjt("Q381", "band3_filter_buffer_q", "2N4058", "M11",
      { base: "pin_m", collector: "gnd", emitter: "tp32" }),
    res("R385", "band3_filter_buffer_load_r", "6.8K", "M12", "rail_18v", "tp32"),
  ],
}

export const BAND2_DERIVATION: SheetBlock = {
  block: "band2_derivation",
  ports: ["tp33", "tp78", "tp32", "pin_j", "tp51", "rail_18v", "gnd"],
  testPoints: ["tp51", "tp52", "tp53"],
  parts: [
    res("R280", "band2_derivation_input_r", "2.21K", "K6", "tp33", "pin_j", "1%"),
    bjt("Q280", "band2_derivation_current_source_q", "2N4058", "L6",
      { base: "band2_derivation_source_bias", collector: "pin_j", emitter: "band2_derivation_source_emitter" }),
    res("R281", "band2_derivation_source_emitter_r", "1K", "L6", "rail_18v", "band2_derivation_source_emitter"),
    elec("C280", "band2_derivation_source_bias_c", "10/16", "L6", "rail_18v", "band2_derivation_source_bias"),
    res("R283", "band2_derivation_bias_upper_r", "82K", "L6", "rail_18v", "band2_derivation_source_bias"),
    res("R284", "band2_derivation_bias_middle_r", "330K", "L6", "band2_derivation_source_bias",
      "band2_derivation_subtractor_base"),
    res("R285", "band2_derivation_bias_lower_r", "82K", "L5", "band2_derivation_subtractor_base", "gnd"),
    bjt("Q281", "band2_derivation_subtractor_q", "BC168", "K5",
      { base: "band2_derivation_subtractor_base", collector: "pin_j", emitter: "tp52" }),
    res("R282", "band2_derivation_subtractor_emitter_r", "1.07K", "K5", "tp52", "gnd", "1%"),
    res("R287", "band2_derivation_band3_sum_r", "10K", "M6", "tp32", "band2_derivation_sum", "1%"),
    res("R288", "band2_derivation_band1_sum_r", "10K", "M5", "tp78", "band2_derivation_sum", "1%"),
    bjt("Q282", "band2_derivation_sum_follower_q", "BC168", "M5",
      { base: "band2_derivation_sum", collector: "rail_18v", emitter: "tp53" }),
    res("R286", "band2_derivation_sum_follower_load_r", "22K", "M5", "tp53", "gnd"),
    elec("C281", "band2_derivation_sum_coupling_c", "10/25", "L5", "tp53", "band2_derivation_subtractor_base"),
    bjt("Q283", "band2_derivation_output_q", "BC168", "M6",
      { base: "pin_j", collector: "rail_18v", emitter: "tp51" }),
    {
      ...res("R289", "band2_derivation_output_load_r", "6.8K", "M5", "tp51", "gnd"),
      note: "A small speck beside the value at 4x is not a tolerance diamond; no tolerance recorded.",
    },
  ],
}

export const BAND1_FILTER: SheetBlock = {
  block: "band1_filter",
  ports: ["tp33", "pin_f", "tp78", "rail_18v", "gnd"],
  testPoints: ["tp78"],
  parts: [
    res("R180", "band1_filter_series_r_input", "301K", "K3", "tp33", "band1_filter_r_junction", "1%"),
    res("R181", "band1_filter_series_r_output", "274K", "K3", "band1_filter_r_junction",
      "band1_filter_shunt_node", "1%"),
    capMicro("C180", "band1_filter_feedback_c", "0.01", "L2", "band1_filter_r_junction", "band1_filter_out",
      "2%"),
    cap("C181", "band1_filter_shunt_c", "4700pF", "L2", "band1_filter_shunt_node", "gnd", "2%"),
    res("R182", "band1_filter_gate_r", "1K", "L3", "band1_filter_shunt_node", "band1_filter_follower_gate"),
    {
      designator: "Q180", role: "band1_filter_follower_fet", kind: "jfet", value: { printed: "SPF321" },
      type: "SPF321", grid: "L3", evidence: "Documented", source: LOC,
      pins: { gate: "band1_filter_follower_gate", drain: "band1_filter_follower_drain",
        source: "band1_filter_out" },
      note: "N-channel symbol (gate arrow inward), drawn symmetric: drain is the terminal to " +
        "R183 and Q181's base, source the terminal to the output node, by the circuit's sense.",
    },
    res("R183", "band1_filter_drain_r", "6.8K", "L3", "rail_18v", "band1_filter_follower_drain"),
    bjt("Q181", "band1_filter_follower_pnp_q", "2N4058", "M3",
      { base: "band1_filter_follower_drain", collector: "band1_filter_out", emitter: "rail_18v" }),
    res("R184", "band1_filter_follower_load_r", "10K", "M2", "band1_filter_out", "gnd"),
    res("R185", "band1_filter_buffer_base_r", "2.2K", "M3", "band1_filter_out", "pin_f"),
    bjt("Q182", "band1_filter_buffer_q", "BC168", "M2",
      { base: "pin_f", collector: "rail_18v", emitter: "tp78" }),
    res("R186", "band1_filter_buffer_load_r", "6.8K", "M2", "tp78", "gnd"),
  ],
}
