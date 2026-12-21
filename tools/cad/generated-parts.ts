/** The datasheet-built models and their cited dimensions. See generated.ts for what each field means. */
import type { GeneratedModel } from "./generated.ts"

// The copy re-read for the tab (fit round 2): Rapid Electronics' 571098_v1, 6 pages, sha256
// 95660142b0fb10d5d190b0e540d419283a8f2eff7625f375046ef9422425323c; its p.3 and p.6 carry every
// figure cited below under the same page numbers.
const ALPHA_A = "Taiwan Alpha 16mm Rotary Type, Metal Shaft Series datasheet (alpha-pcb-mount-pot-RV16AF.pdf; copy read at https://static.rapidonline.com/pdf/571098_v1.pdf)"
const ALPHA_B = "Taiwan Alpha RV16AF-10-15R1 outline drawing SLH-202-079 (as hosted by Mouser)"
const DW = "Dailywell 1M Series Miniature Toggle Switches datasheet (Dailywell_10082019_1M Series.pdf)"
const SULLINS = "Sullins Female Headers .100 in contact centers datasheet (Female_Headers.100_DS.pdf)"
const SEED3 = "Electrosmith Daisy Seed3 datasheet (Daisy_Seed3_datasheet.pdf)"
const KB5 = "Kingbright WP7113ID datasheet, Package Dimensions p.1 (5 mm red diffused)"
const KB3 = "Kingbright WP710A10ID datasheet, Package Dimensions p.1 (3 mm red diffused)"
const KNOB = "docs/soundsketch/bom/hand-built-parts.csv line for Tayda A-7156 (\"19mm base dia, 14.6mm tall, 6.35mm bore with set screw\")"

const LED_OMITTED = [
  "Tayda's own dimensioned drawing: taydaelectronics.com refuses automated requests, so the outline is a same-class Kingbright datasheet's and no dimension is claimed for Tayda's part",
  "cathode flat on the flange, 0.7 mm stand-off ribs under the flange, lead kink, die and reflector cup",
  "the flat top: Tayda lists A-7956 as flat top, which is shorter than this dome",
]

export const GENERATED: readonly GeneratedModel[] = [
  {
    name: "alpha-rv16af41-15r1",
    standIn: null,
    file: "cad/models/generated/alpha-rv16af41-15r1.step",
    generator: "tools/cad/py/gen/alpha_rv16af41_15r1.py",
    args: [],
    exact: [
      `${ALPHA_A} p.3 (RV16AF-41): seating plane to mounting face 10.7; axis to terminal row 16; lead tail 5; lead 0.5 thick; pitch 5; can Ø16.5 and 9.1 deep; M7x0.75 bushing 6.5 long; tab 7.8 from the axis, 1.2 x 2.8`,
      `${ALPHA_A} p.6 (R1 shaft, 15R1): shaft Ø6.35, 15 from the mounting face`,
    ],
    approximate: ["lug width 2.0 and pin width 0.8", "height at which the lugs leave the can (3.1 behind the face, scaled off p.3)", "tab protrusion 1.2", "Ø17 frame plate, 1.0 thick (thickness not stated)"],
    omitted: ["thread, shaft chamfer, knurl", "nut and washer (datums only; their drawing is of the -10 type)", "can rear embossing"],
    checks: [
      { axis: "z", end: "max", mm: 25.7, cite: `${ALPHA_A} p.3 10.7 to the mounting face plus p.6 shaft length 15` },
      { axis: "z", end: "min", mm: -5, cite: `${ALPHA_A} p.3: 5 mm lead tail beyond the seating plane` },
      { axis: "x", end: "size", mm: 17, cite: `${ALPHA_A} p.3 front view: Ø17 frame` },
      { axis: "y", end: "max", mm: 16.25, cite: `${ALPHA_A} p.3: terminal row 16 from the axis plus half the 0.5 lead thickness (footprint Y: the row is on +Y)` },
    ],
    datums: [
      { name: "mounting_face_height", mm: 10.7, cite: `${ALPHA_A} p.3 RV16AF-41: seating plane to bushing mounting face` },
      { name: "bushing_dia", mm: 7, cite: `${ALPHA_A} p.3: M7x0.75` },
      { name: "thread_len", mm: 6.5, cite: `${ALPHA_A} p.3: bushing 6.5 long` },
      { name: "shaft_dia", mm: 6.35, cite: `${ALPHA_A} p.6 R1 type: Ø6.35` },
      { name: "shaft_len", mm: 15, cite: `${ALPHA_A} p.6 R1 type, order code 15R1: L = 15 from the mounting face` },
      { name: "nut_thk", mm: 1.8, cite: `${ALPHA_B} p.2: nut 1.8 thick (M7x0.75, 10 across flats); drawn for RV16AF-10, same bushing` },
      { name: "washer_thk", mm: 0.4, cite: `${ALPHA_B} p.2: washer t=0.4, Ø12 x Ø7.1` },
      { name: "lead_len", mm: 5, cite: `${ALPHA_A} p.3: 5 mm tail beyond the seating plane` },
      { name: "body_dia", mm: 16.5, cite: `${ALPHA_A} p.3: Ø16.5` },
      { name: "body_depth", mm: 9.1, cite: `${ALPHA_A} p.3: 9.1 behind the mounting face` },
      { name: "axis_to_terminal_row", mm: 16, cite: `${ALPHA_A} p.3: 16 (side view and PCB hole detail)` },
      { name: "tab_radius", mm: 7.8, cite: `${ALPHA_A} p.3 RV16AF-41 front view: anti-rotation tab 7.8 from the axis, on the axis's centre line at 90 degrees to the terminal row (the angle is stated by the drawing; the model puts it there)` },
      { name: "tab_width", mm: 1.2, cite: `${ALPHA_A} p.3 RV16AF-41 front view: tab 1.2 radially` },
      { name: "tab_height", mm: 2.8, cite: `${ALPHA_A} p.3 RV16AF-41 front view: tab 2.8 across` },
      { name: "tab_hole_dia", mm: 3, cite: `${ALPHA_A} p.3 RV16AF-41 mounting hole detail: Ø3 +0.2/-0 at 7.8 from the Ø7.5 +0.2/-0 bushing hole, on the tab's side` },
      { name: "tab_protrusion", mm: 1.2, cite: `MODELLED, not stated: ${ALPHA_A} p.3 draws the tab proud of the mounting face but does not dimension how far; 1.2 is tools/cad/py/gen/alpha_rv16af41_15r1.py TAB_PROUD, listed there as approximate` },
    ],
  },
  {
    name: "dailywell-1ms3t2b1m1",
    standIn: null,
    file: "cad/models/generated/dailywell-1ms3t2b1m1.step",
    generator: "tools/cad/py/gen/dailywell_1ms3t2b1m1.py",
    args: [],
    exact: [`${DW} p.3 SPDT outline: body 12.70 x 6.86, 8.89 deep; bushing 8.89 high, 1/4-40; epoxy 0.76; lug pitch 4.70, lug width 2.03, lug length 3.96`, `${DW} p.1 and p.5: T2 lever 5.08 high, Ø2.67`],
    approximate: ["lug thickness 0.5 (not stated)", "lever straight up (drawn swung)", "epoxy seal as a full-face slab"],
    omitted: ["bushing keyway flat, thread", "nut and lockwasher (datums only)", "lug solder holes, body notches"],
    checks: [
      { axis: "x", end: "size", mm: 12.7, cite: `${DW} p.3: .500 in body length` },
      { axis: "y", end: "size", mm: 6.86, cite: `${DW} p.3: .270 in body width` },
      { axis: "z", end: "min", mm: -3.96, cite: `${DW} p.3: lugs project 3.96 beyond the epoxy seal` },
      { axis: "z", end: "max", mm: 23.62, cite: `${DW} p.3: 0.76 epoxy + 8.89 body + 8.89 bushing, plus p.1 T2 lever 5.08` },
    ],
    datums: [
      { name: "bushing_dia", mm: 6.35, cite: `${DW} p.3: 1/4-40 UNS-2A (0.25 in major diameter)` },
      { name: "bushing_major_max", mm: 6.32714, cite: `${DW} p.3 states 1/4-40 UNS-2A; its class 2A major diameter is 0.2491 in max (0.2440 in min), converted exactly (x 25.4, not rounded: rounding a maximum down would credit play the hole does not have): NBS Handbook H28 (1969) Part I, Table 3.1 "Selected combinations, Unified special screw threads, UNS", row .250-40 2A (https://nvlpubs.nist.gov/nistpubs/Legacy/hb/nbshandbook28-1969p1.pdf, PDF page 95); H28 is the US government's publication of the Unified system that ASME B1.1 now carries` },
      { name: "bushing_major_min", mm: 6.1976, cite: `${DW} p.3 1/4-40 UNS-2A: 0.2440 in min major diameter, converted exactly (x 25.4, not rounded), NBS Handbook H28 (1969) Part I, Table 3.1, row .250-40 2A (PDF page 95)` },
      { name: "thread_len", mm: 8.89, cite: `${DW} p.1 B1: 8.89 high, and p.3` },
      { name: "nut_thk", mm: 1.57, cite: `${DW} p.10 hardware: 1/4 nut MNU-1M01A, .062 in` },
      { name: "nut_across_flats", mm: 7.92, cite: `${DW} p.10 hardware: 1/4 nut, .312 in` },
      { name: "washer_thk", mm: 0.46, cite: `${DW} p.10 hardware: lockwasher MNU-1M03, .018 in, supplied standard with B1` },
      { name: "lug_len", mm: 3.96, cite: `${DW} p.3: .156 in` },
      { name: "lug_pitch", mm: 4.7, cite: `${DW} p.3: .185 in` },
      { name: "body_height", mm: 8.89, cite: `${DW} p.3: .350 in, epoxy seal excluded` },
      { name: "epoxy_thk", mm: 0.76, cite: `${DW} p.3: .030 in` },
      { name: "lever_height", mm: 5.08, cite: `${DW} p.1 T2: 5.08 high above the bushing top` },
    ],
  },
  ledEntry("led-5mm-kingbright-wp7113id-standin", "5", "Tayda A-7956 (5 mm red diffused, flat top)", KB5, [
    { axis: "z", end: "max", mm: 8.6, cite: `${KB5}: 8.6 flange underside to the tip` },
    { axis: "x", end: "size", mm: 5.9, cite: `${KB5}: flange Ø5.9` },
    { axis: "z", end: "min", mm: -27, cite: `${KB5}: leads 27 min` },
  ], [
    { name: "body_dia", mm: 5, cite: `${KB5}: Ø5` },
    { name: "flange_dia", mm: 5.9, cite: `${KB5}: Ø5.9` },
    { name: "body_len", mm: 8.6, cite: `${KB5}: 8.6 from the flange underside to the dome tip (a dome; a flat-top LED is shorter)` },
    { name: "lead_len", mm: 27, cite: `${KB5}: 27 min` },
  ]),
  ledEntry("led-3mm-kingbright-wp710a10id-standin", "3", "Tayda A-261 (3 mm red diffused)", KB3, [
    { axis: "z", end: "max", mm: 5.4, cite: `${KB3}: 5.4 flange underside to the tip` },
    { axis: "x", end: "size", mm: 3.2, cite: `${KB3}: flange Ø3.2` },
    { axis: "z", end: "min", mm: -27, cite: `${KB3}: leads 27 min` },
  ], [
    { name: "body_dia", mm: 2.9, cite: `${KB3}: Ø2.9` },
    { name: "flange_dia", mm: 3.2, cite: `${KB3}: Ø3.2` },
    { name: "body_len", mm: 5.4, cite: `${KB3}: 5.4 from the flange underside to the tip` },
    { name: "lead_len", mm: 27, cite: `${KB3}: 27 min` },
  ]),
  {
    name: "sullins-pptc201lfbn",
    standIn: null,
    file: "cad/models/generated/sullins-pptc201lfbn.step",
    generator: "tools/cad/py/gen/sullins_pptc201lfbn.py",
    args: [],
    exact: [`${SULLINS} p.1: height 0.335 in, tail 0.126 in, row width 2.54, 20-position length 2.020 in, contact span 1.900 in, insertion depth 0.236 in`],
    approximate: ["tail section 0.75 x 0.40 (as labelled, orientation assumed)", "insulator as a plain box"],
    omitted: ["contact receptacles and entry chamfers", "stand-off ribs and moulded relief", "contact depth inside the body (not stated; only insertion depth)"],
    checks: [
      { axis: "x", end: "size", mm: 51.3, cite: `${SULLINS} p.1 table, 20 positions: B 2.020 in` },
      { axis: "y", end: "size", mm: 2.54, cite: `${SULLINS} p.1: single-row width 2.54` },
      { axis: "z", end: "max", mm: 8.509, cite: `${SULLINS} p.1: 0.335 in (the table prints 8.50)` },
      { axis: "z", end: "min", mm: -3.2, cite: `${SULLINS} p.1: tail 0.126 in` },
    ],
    datums: [
      { name: "insulator_height", mm: 8.509, cite: `${SULLINS} p.1: 0.335 in (printed 8.50 in the table; the BOM says 8.51)` },
      { name: "tail_len", mm: 3.2, cite: `${SULLINS} p.1: 0.126 in` },
      { name: "insulator_width", mm: 2.54, cite: `${SULLINS} p.1: single row` },
      { name: "insulator_len", mm: 51.3, cite: `${SULLINS} p.1 table, 20 positions: 2.020 in` },
      { name: "insertion_depth", mm: 6, cite: `${SULLINS} p.1: 0.236 in` },
    ],
  },
  {
    name: "tayda-a7156-knob",
    standIn: "Stands in for the Tayda A-7156 knob's real profile with a plain Ø19 x 14.6 envelope, from the figures in docs/soundsketch/bom/hand-built-parts.csv (the Tayda page itself could not be read).",
    file: "cad/models/generated/tayda-a7156-knob.step",
    generator: "tools/cad/py/gen/tayda_a7156_knob.py",
    args: [],
    exact: [`${KNOB}: base diameter 19, height 14.6, bore 6.35`],
    approximate: ["plain Ø19 cylinder as an envelope", "bore runs the full height (depth not stated): a shaft tip past the closed top is not detected"],
    omitted: ["skirt and upper-body profile, flutes, pointer", "set screw and its height above the underside (not stated)"],
    checks: [
      { axis: "x", end: "size", mm: 19, cite: `${KNOB}: 19 mm base diameter` },
      { axis: "z", end: "max", mm: 14.6, cite: `${KNOB}: 14.6 mm tall` },
    ],
    datums: [
      { name: "bore_dia", mm: 6.35, cite: `${KNOB}: 6.35 mm bore` },
      { name: "skirt_dia", mm: 19, cite: `${KNOB}: 19 mm base diameter` },
      { name: "height", mm: 14.6, cite: `${KNOB}: 14.6 mm tall` },
    ],
  },
  {
    name: "daisy-seed3",
    standIn: null,
    file: "cad/models/generated/daisy-seed3.step",
    generator: "tools/cad/py/gen/daisy_seed3.py",
    args: [],
    exact: [`${SEED3} p.8: board 51 x 18 x 1.6; 3.25 to the top of the tallest part; USB-C overhang 1.55, width 8.34; pins 8.4 below the board`, `${SEED3} p.9: rows 15.24 apart, 20 per row at 2.54, 48.26 first to last`],
    approximate: ["board centred on the pin rows", "USB-C shell as a box 6.25 inside the edge (scaled off p.8)", "pins 0.64 square (standard post size, not stated)"],
    omitted: ["black header strip under the board (thickness not stated)", "every SMD part but the USB-C shell, buttons, pad holes"],
    checks: [
      { axis: "x", end: "size", mm: 18, cite: `${SEED3} p.8: 18 mm board width` },
      { axis: "y", end: "size", mm: 52.55, cite: `${SEED3} p.8: 51 mm board plus 1.55 mm USB overhang` },
      { axis: "z", end: "min", mm: -8.4, cite: `${SEED3} p.8: 8.4 mm below the board underside (Z = 0)` },
      { axis: "z", end: "max", mm: 4.85, cite: `${SEED3} p.8: 1.6 mm board plus 3.25 mm` },
    ],
    datums: [
      { name: "board_len", mm: 51, cite: `${SEED3} p.8` },
      { name: "board_width", mm: 18, cite: `${SEED3} p.8` },
      { name: "board_thk", mm: 1.6, cite: `${SEED3} p.8` },
      { name: "component_height", mm: 3.25, cite: `${SEED3} p.8: above the board's top face` },
      { name: "usb_overhang", mm: 1.55, cite: `${SEED3} p.8` },
      { name: "usb_width", mm: 8.34, cite: `${SEED3} p.8` },
      { name: "pin_len_below", mm: 8.4, cite: `${SEED3} p.8: below the board underside` },
      { name: "header_row_spacing", mm: 15.24, cite: `${SEED3} p.9` },
      { name: "header_pitch", mm: 2.54, cite: `${SEED3} p.9` },
      { name: "header_span", mm: 48.26, cite: `${SEED3} p.9: first to last hole` },
    ],
  },
]

function ledEntry(
  name: string,
  size: "5" | "3",
  stands: string,
  src: string,
  checks: GeneratedModel["checks"],
  datums: GeneratedModel["datums"],
): GeneratedModel {
  return {
    name,
    standIn: `Stands in for ${stands}: the outline and every datum are from the ${src.split(",")[0]}, not Tayda's drawing, which could not be read.`,
    file: `cad/models/generated/${name}.step`,
    generator: "tools/cad/py/gen/led.py",
    args: ["--size", size],
    exact: [`${src}: lens and flange diameters, flange thickness, flange-to-tip height, lead section, pitch 2.54, lead length 27 min`],
    approximate: ["dome as hemisphere on a cylinder", "cathode lead 1.5 shorter"],
    omitted: LED_OMITTED,
    checks,
    datums,
  }
}
