// Part-by-part reading of the line output amplifier and the power supply stabilizer of the
// Dolby Cat. 22 card drawing: src-loc-cat22-schematic, "Drawing no AOC441/3 - Cat. 22 Noise
// Reduction Module Circuit, Test Point Locations", issue log ending at Issue 4
// (cat22-aoc441-3-i4), LoC C-G 5-12. The authority is that scan, read at its native 300 dpi
// and in 1.6x-12x zooms. Grid squares are the inventory's (inventory.ts). Reading notes:
// docs/cat22/transcription.md, "Line amplifier and power supply".
//
// The power supply is carried: the sheet draws the stabilizer as part of the module circuit,
// fed from the rough +24 V on pin 15, and the 360 manual tests it as "the module voltage
// regulator" on pin 13 (src-360-manual p. 57) [ed-360-manual]. Its outputs are the rails every
// other block uses: rail_18v (pin 13, "18v to other circuits"), rail_10v (tp15), rail_9v1
// (tp84), rail_3v8 (tp18) and rail_3v2 (tp37), named as the other modules name them.
import { bjt, cap, capMicro, diode, elec, gridOf, jfet, noted, res } from "./parts.ts"
import type { SheetBlock, SheetPart } from "./types.ts"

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

// An independent amplifier (pin 11 in, pins 12 and N out, supply on pin 14, strapped to pin 13
// off the card). Q700 and Q702 are the voltage amplifier with Q701 between them; Q707 with
// R709/R710 is the bias multiplier; Q703/Q704 the complementary output; Q705/Q706 current
// limiters. Feedback R706/R705: gain 1 + R706/R705. Pins 12 and N are drawn on one output
// line, named pin_12 (exclusions.ts, PIN_ALIASES).
export const LINE_AMPLIFIER: SheetBlock = {
  block: "line_amplifier",
  ports: ["pin_11", "pin_12", "pin_14", "gnd"],
  testPoints: ["tp16"],
  parts: [
    capMicro("C700", "line_amplifier_input_c", "0.1", gridOf("C700"), "pin_11", "line_amplifier_input_base"),
    R("R701", "line_amplifier_input_shunt_r", "330K", "pin_11", "gnd"),
    cap("C702", "line_amplifier_input_shunt_c", "27pF", gridOf("C702"), "line_amplifier_input_base", "gnd"),
    R("R703", "line_amplifier_input_bias_feed_r", "270K", "line_amplifier_input_base", "line_amplifier_input_bias"),
    E("C701", "line_amplifier_input_bias_c", "33/6.4", "line_amplifier_input_bias", "gnd"),
    R("R700", "line_amplifier_input_bias_upper_r", "39.2K", "pin_14", "line_amplifier_input_bias", "1%"),
    D("D700", "line_amplifier_input_bias_diode", "1N914", "line_amplifier_input_bias", "line_amplifier_input_bias_lower"),
    R("R702", "line_amplifier_input_bias_lower_r", "3.24K", "line_amplifier_input_bias_lower", "gnd", "1%"),
    noted(Q("Q700", "line_amplifier_input_q", "BC382",
      { base: "line_amplifier_input_base", collector: "line_amplifier_stage1_collector", emitter: "tp16" }),
    "The emitter arrow is blurred at 12x; the emitter is the lead to test point 16, as the " +
      "type (NPN) and the manual's 'Q700 e' at test point 16 (src-360-manual p. 60) " +
      "[ed-360-manual] agree."),
    R("R705", "line_amplifier_feedback_shunt_r", "1.21K", "tp16", "gnd", "1%"),
    noted(R("R706", "line_amplifier_feedback_r", "6.81K", "pin_12", "tp16", "1%"),
      'Printed "R706·" with a stray mark after the designator.'),
    R("R704", "line_amplifier_bootstrap_r", "22K", "line_amplifier_buffer_out", "line_amplifier_stage1_collector"),
    Q("Q701", "line_amplifier_buffer_q", "BC212",
      { base: "line_amplifier_stage1_collector", collector: "line_amplifier_buffer_collector",
        emitter: "line_amplifier_buffer_out" }),
    R("R707", "line_amplifier_buffer_collector_r", "2.2K", "line_amplifier_buffer_collector", "gnd"),
    R("R708", "line_amplifier_buffer_load_r", "2.2K", "pin_14", "line_amplifier_buffer_out"),
    Q("Q702", "line_amplifier_driver_q", "BC212",
      { base: "line_amplifier_buffer_out", collector: "line_amplifier_driver_out", emitter: "pin_14" }),
    cap("C703", "line_amplifier_compensation_c", "10pF", gridOf("C703"), "line_amplifier_driver_out",
      "line_amplifier_stage1_collector", "2%"),
    E("C704", "line_amplifier_supply_c", "1/50", "pin_14", "gnd"),
    R("R711", "line_amplifier_upper_bias_r", "560", "line_amplifier_driver_out", "line_amplifier_upper_diode"),
    D("D701", "line_amplifier_upper_bias_diode", "1N4148", "line_amplifier_upper_diode", "line_amplifier_upper_base"),
    Q("Q707", "line_amplifier_vbe_multiplier_q", "BC184",
      { base: "line_amplifier_vbe_base", collector: "line_amplifier_driver_out", emitter: "line_amplifier_lower_drive" }),
    R("R709", "line_amplifier_vbe_multiplier_upper_r", "6.81K", "line_amplifier_driver_out", "line_amplifier_vbe_base", "1%"),
    noted(R("R710", "line_amplifier_vbe_multiplier_lower_r", "2.74K", "line_amplifier_vbe_base",
      "line_amplifier_lower_drive", "1%"), "A speck after the designator is not a tolerance mark."),
    jfet("Q708", "line_amplifier_current_source_fet", "SPF321", gridOf("Q708"),
      { drain: "line_amplifier_lower_drive", gate: "gnd", source: "gnd" },
      "N-channel symbol (gate arrow inward), drawn symmetric: the terminal to Q707's emitter is " +
      "named drain by the circuit's sense. Gate and source both run to the ground line: a " +
      "zero-bias current-source load."),
    D("D702", "line_amplifier_lower_bias_diode", "1N4148", "line_amplifier_lower_base", "line_amplifier_lower_drive"),
    Q("Q704", "line_amplifier_output_upper_q", "BFR40",
      { base: "line_amplifier_upper_base", collector: "pin_14", emitter: "line_amplifier_upper_emitter" }),
    R("R712", "line_amplifier_upper_emitter_r", "6.8", "line_amplifier_upper_emitter", "pin_12", "2%"),
    Q("Q705", "line_amplifier_upper_limit_q", "BC184",
      { base: "line_amplifier_upper_emitter", collector: "line_amplifier_upper_base", emitter: "pin_12" }),
    Q("Q703", "line_amplifier_output_lower_q", "BFR80",
      { base: "line_amplifier_lower_base", collector: "gnd", emitter: "line_amplifier_lower_emitter" }),
    R("R713", "line_amplifier_lower_emitter_r", "6.8", "pin_12", "line_amplifier_lower_emitter", "2%"),
    Q("Q706", "line_amplifier_lower_limit_q", "BC212",
      { base: "line_amplifier_lower_emitter", collector: "line_amplifier_lower_base", emitter: "pin_12" }),
  ],
}

// Series-pass stabilizer: Q600 (pass), Q601 (driver), Q602 (error amplifier, base on tp17
// from the R605 / R606 + D603 divider, emitter referred through R607 to ZD600 below the 18 V
// line), R600 with D600-D601 limiting the drive. Then the derived rails.
export const POWER_SUPPLY: SheetBlock = {
  block: "power_supply",
  ports: ["pin_15", "rail_18v", "rail_10v", "rail_9v1", "rail_3v8", "rail_3v2", "gnd", "power_supply_chassis"],
  // tp17 is its own net; tp15, tp84, tp18 and tp37 sit on rail_10v, rail_9v1, rail_3v8 and
  // rail_3v2 (src-360-manual p. 60 lists them as the +10, +9.1, +3.8 and +3.2 V lines).
  testPoints: ["tp17", "rail_10v", "rail_9v1", "rail_3v8", "rail_3v2"],
  parts: [
    R("R600", "power_supply_current_sense_r", "1.8", "pin_15", "power_supply_pass_collector"),
    { ...R("R601", "power_supply_bypass_r", "1.8K", "pin_15", "rail_18v"), rating: "1/2W",
      note: 'printed "1·8K 1/2W": from the +24 V input (before R600) to the 18 V output.' },
    noted(D("D600", "power_supply_limit_diode_1", "IS920", "pin_15", "power_supply_limit_diode_mid"),
      'Type printed "IS920" (recorded as printed; read at 3.5x).'),
    noted(D("D601", "power_supply_limit_diode_2", "IS920", "power_supply_limit_diode_mid", "power_supply_driver_base"),
      'Type printed "IS920" (recorded as printed).'),
    noted(Q("Q600", "power_supply_pass_q", "TIP31",
      { base: "power_supply_pass_base", collector: "power_supply_pass_collector", emitter: "rail_18v" }),
    "Drawn with the base downward; emitter (arrow outward) on the 18 V output side."),
    D("D602", "power_supply_reverse_diode", "1N4148", "rail_18v", "power_supply_pass_collector"),
    Q("Q601", "power_supply_driver_q", "2N3702",
      { base: "power_supply_driver_base", collector: "power_supply_pass_base", emitter: "power_supply_pass_collector" }),
    R("R602", "power_supply_driver_bias_r", "2.7K", "power_supply_pass_collector", "power_supply_driver_base"),
    R("R603", "power_supply_error_load_r", "1K", "power_supply_driver_base", "power_supply_error_collector"),
    Q("Q602", "power_supply_error_q", "BC167",
      { base: "tp17", collector: "power_supply_error_collector", emitter: "power_supply_error_emitter" }),
    noted(R("R605", "power_supply_sense_upper_r", "5.49K", "rail_18v", "tp17"),
      "No tolerance mark is printed beside it (re-read at 4x)."),
    noted(R("R606", "power_supply_sense_lower_r", "10.0K", "tp17", "power_supply_sense_diode"),
      'Printed "10·0K" with no tolerance mark.'),
    E("C600", "power_supply_sense_c", "10/25", "tp17", "power_supply_sense_diode"),
    D("D603", "power_supply_sense_diode", "1N4148", "power_supply_sense_diode", "gnd"),
    R("R607", "power_supply_reference_series_r", "100", "power_supply_error_emitter", "power_supply_reference"),
    E("C601", "power_supply_reference_c", "10/25", "rail_18v", "power_supply_error_emitter"),
    { ...D("ZD600", "power_supply_reference_zener", "BZY88 C6V8", "power_supply_reference", "rail_18v"),
      tolerance: "1%", note: 'Type printed "BZY88 C6V8" with one diamond below it, the sheet key\'s 1% mark.' },
    R("R608", "power_supply_reference_load_r", "4.7K", "power_supply_reference", "gnd"),
    E("C602", "power_supply_output_c", "10/35", "rail_18v", "gnd"),
    noted(R("R609", "power_supply_10v_feed_r", "18K", "rail_18v", "rail_10v"),
      "The 10 V line (test point 15) has only R609 and C603: its level is set by its loads. " +
      "The 10 V line crosses R610's lead without a junction dot (re-read at 4x)."),
    E("C603", "power_supply_10v_c", "10/25", "rail_10v", "gnd"),
    R("R610", "power_supply_9v1_feed_r", "1K", "rail_18v", "rail_9v1"),
    D("ZD601", "power_supply_9v1_zener", "BZY88 C9V1", "gnd", "rail_9v1"),
    R("R611", "power_supply_3v2_upper_r", "3.3K", "rail_9v1", "rail_3v2"),
    R("R613", "power_supply_3v2_lower_r", "1.8K", "rail_3v2", "gnd"),
    { ...R("R612", "power_supply_3v8_feed_r", "15K", "rail_9v1", "rail_3v8"), evidence: "Estimated",
      note: 'Printed "15" and a third character that a diagonal stroke runs through into the ' +
        "resistor body, with a dashed line from R611; the same marks are on src-361-manual-" +
        'jl11201 p. 91. Read as "15K" at 10x; the K is inferred from what is visible, not ' +
        "read clearly." },
    Q("Q603", "power_supply_3v8_q", "2N4058", { base: "rail_3v2", collector: "gnd", emitter: "rail_3v8" }),
    noted(R("R614", "power_supply_chassis_r", "470", "gnd", "power_supply_chassis"),
      "From the earth line (pins T and 16, the 0 V line) to a chassis-earth symbol."),
  ],
}
