// Part-by-part reading of the four band compressors of the Dolby Cat. 22 card drawing:
// src-loc-cat22-schematic, "Drawing no AOC441/3 - Cat. 22 Noise Reduction Module Circuit,
// Test Point Locations", issue log ending at Issue 4 (cat22-aoc441-3-i4), LoC N-W. The
// authority is that scan, read at its native 300 dpi and in 2x-8x zooms. Reading notes and
// what was hard to read: docs/cat22/transcription.md, "Compressors".
//
// The sheet draws the four compressors with the same parts in the same places (band n uses
// designators n00-n40), except that band 1 has no C103. They are therefore built from one
// reading (`compressor`) and a per-band record of what differs: values, test-point numbers,
// the input and output nets. Every value that differs between bands was read in each band.
//
// Each role names the part's vocabulary block (patents.md): `gain_element` (the FET
// attenuator, its bias and gate networks, the make-up amplifier and output follower that
// carry the attenuated signal, and the FET compensation stage), `detector` (pick-off,
// amplifier and phase splitter), `rectifier` (full-wave rectifier, pre-integrator and the
// non-linear integrator that makes the control voltage), `limiter` (the in-band clipping
// diodes) and `summation` (the mixing resistor Rn09 into the common line to Q530).
//
// Net names follow io-and-filters.ts: tp<n>, pin_<id>, rail_<v> (rail_9v1 is the 9.1 V
// rail), gnd, otherwise compressor_band<n>_<description>. The compressor output node carries
// both a test point (57, 56, 54, 55) and the edge pin (B, H, L, R); it is named by the pin.
// `summation_common_line` is the line all four Rn09 share; the summation block starts there.
// Grid squares are the inventory's skew-corrected squares (inventory.ts), looked up by
// designator.
import { aot, bjt, cap, capMicro, diode, elec, jfet, res } from "./parts.ts"
import { SHEET_INVENTORY } from "./inventory.ts"
import type { SheetBlock, SheetPart } from "./types.ts"

type Band = 1 | 2 | 3 | 4

interface TestPoints {
  readonly biasBase: number // Qn00 base
  readonly biasEmitter: number // Qn00 emitter, the FETs' source reference
  readonly attenuatorOut: number // Qn02 drain, Qn03 gate
  readonly gateDivider: number // Rn10-Rn13 junction
  readonly gainSet: number // Rn16/Rn17/Rn18 junction
  readonly limiter: number // Dn00/Dn01
  readonly compensation: number // Qn06 emitter
  readonly splitterCollector: number // Qn08 collector
  readonly splitterEmitter: number // Qn08 emitter
  readonly rectifierOut: number // Dn02/Dn03 cathodes
  readonly preintegrator: number // Qn09 base
  readonly integrator: number // Qn09 emitter
  readonly control: number // the control line to the FET gates
}

interface BandSpec {
  readonly band: Band
  readonly input: string // the band filter output that feeds the compressor
  readonly output: string // the compressor output node, named by its edge pin
  readonly outputTestPoint: number
  readonly tp: TestPoints
  readonly r08: string
  readonly r09: string
  readonly r35: string
  readonly r36: string
  readonly r37: string
  readonly c02: string
  readonly c06: string
  readonly c07: string
  readonly q09: string
  readonly hasC03: boolean
}

const GRID = new Map(SHEET_INVENTORY.map((e) => [e.designator, e.grid]))

function gridOf(designator: string): string {
  const grid = GRID.get(designator)
  if (grid === undefined) throw new Error(`no inventory grid square for ${designator}`)
  return grid
}

const FET_NOTE = "N-channel symbol (gate arrow inward), drawn symmetric: drain and source are named " +
  "by the circuit's sense"

function compressor(spec: BandSpec): SheetBlock {
  const n = spec.band
  const d = (prefix: string, number: string): string => `${prefix}${n}${number}`
  const role = (rest: string): string => `compressor_band${n}_${rest}`
  const net = (rest: string): string => `compressor_band${n}_${rest}`
  const tp = (k: keyof TestPoints): string => `tp${spec.tp[k]}`
  const g = (prefix: string, number: string): string => gridOf(d(prefix, number))
  const { input, output } = spec

  const R = (num: string, r: string, value: string, a: string, b: string, tolerance?: string): SheetPart =>
    res(d("R", num), role(r), value, g("R", num), a, b, tolerance)
  const E = (num: string, r: string, print: string, plus: string, minus: string): SheetPart =>
    elec(d("C", num), role(r), print, g("C", num), plus, minus)
  const D = (num: string, r: string, type: string, anode: string, cathode: string): SheetPart =>
    diode(d("D", num), role(r), type, g("D", num), anode, cathode)
  const A = (num: string, r: string, a: string, b: string): SheetPart => aot(d("R", num), role(r), g("R", num), a, b)

  const inputMid = net("input_coupling_mid")
  const attIn = net("attenuator_input")
  const attMid = net("attenuator_mid")
  const fet1Drain = net("fet1_drain")
  const fet1Gate = net("fet1_gate")
  const fet2Gate = net("fet2_gate")
  const ampDrive = net("amp_drive")
  const ampSource = net("amp_source")
  const ampOut = net("amp_out")
  const outBase = net("output_base")
  const outCollector = net("output_collector")
  const compBase = net("compensation_base")
  const limMid = net("limiter_coupling_mid")
  const detSum = net("detector_sum")
  const detBase = net("detector_amp_base")
  const detOut = net("detector_amp_out")
  const anode1 = net("rectifier_anode_1")
  const anode2 = net("rectifier_anode_2")
  const preMid = net("preintegrator_diode_mid")
  const preCap = net("preintegrator_cap")
  const intMid = net("integrator_diode_mid")

  const parts: SheetPart[] = [
    // gain element: input coupling and the attenuator reference (Qn00 follower)
    E("00", "gain_element_input_c1", "10/16", input, inputMid),
    {
      ...E("01", "gain_element_input_c2", "10/16", inputMid, attIn),
      note: 'printed "10/16"; pin a is the + plate as drawn. The Cn00-Cn01 link is crossed by ' +
        "Rn00's line to Qn00's base with no junction dot (all four bands, re-read at 6x): " +
        "Cn00 and Cn01 are in series and Qn00's base is not on the link.",
    },
    R("00", "gain_element_bias_feed_r", "15K", "rail_9v1", tp("biasBase")),
    A("01", "gain_element_bias_trim_r1", tp("biasBase"), "gnd"),
    A("02", "gain_element_bias_trim_r2", tp("biasBase"), "gnd"),
    bjt(d("Q", "00"), role("gain_element_bias_follower_q"), "BC168", g("Q", "00"),
      { base: tp("biasBase"), collector: "rail_18v", emitter: tp("biasEmitter") }),
    R("03", "gain_element_bias_follower_load_r", "5.6K", tp("biasEmitter"), "gnd"),
    R("05", "gain_element_input_return_r", "33K", attIn, tp("biasEmitter")),
    // gain element: the two shunt-FET attenuator sections
    R("06", "gain_element_series_r1", "10K", attIn, attMid),
    R("07", "gain_element_fet1_drain_r", "3.3K", attMid, fet1Drain),
    jfet(d("Q", "01"), role("gain_element_shunt_fet1"), "SPF321", g("Q", "01"),
      { drain: fet1Drain, gate: fet1Gate, source: tp("biasEmitter") },
      `${FET_NOTE} (source on the Qn00 emitter line).`),
    R("04", "gain_element_fet1_gate_r", "330K", fet1Gate, tp("control")),
    R("08", "gain_element_series_r2", spec.r08, attMid, tp("attenuatorOut")),
    jfet(d("Q", "02"), role("gain_element_shunt_fet2"), "SPF321", g("Q", "02"),
      { drain: tp("attenuatorOut"), gate: fet2Gate, source: tp("biasEmitter") },
      `${FET_NOTE} (source on the Qn00 emitter line).`),
    R("13", "gain_element_fet2_gate_r", "330K", fet2Gate, tp("gateDivider")),
    R("10", "gain_element_fet2_divider_ground_r", "2.7M", tp("gateDivider"), "gnd"),
    A("11", "gain_element_fet2_divider_control_r1", tp("gateDivider"), tp("control")),
    A("12", "gain_element_fet2_divider_control_r2", tp("gateDivider"), tp("control")),
    // gain element: make-up amplifier (Qn03, Qn04) and output follower (Qn05)
    jfet(d("Q", "03"), role("gain_element_amp_input_fet"), "SPF321", g("Q", "03"),
      { drain: ampDrive, gate: tp("attenuatorOut"), source: ampSource },
      `${FET_NOTE} (drain to Rn14 and Qn04's base).`),
    R("14", "gain_element_amp_drain_r", "15K", "rail_18v", ampDrive),
    bjt(d("Q", "04"), role("gain_element_amp_output_q"), "2N4058", g("Q", "04"),
      { base: ampDrive, collector: ampOut, emitter: "rail_18v" }),
    R("15", "gain_element_amp_feedback_r", "18.2K", ampSource, ampOut, "1%"),
    ...(spec.hasC03
      ? [cap(d("C", "03"), role("gain_element_amp_feedback_c"), "330pF", g("C", "03"), ampSource, ampOut, "2%")]
      : []),
    E("02", "gain_element_amp_source_c", spec.c02, ampSource, tp("gainSet")),
    R("16", "gain_element_amp_gain_upper_r", "10K", ampOut, tp("gainSet"), "1%"),
    A("17", "gain_element_amp_gain_trim_r", tp("gainSet"), "gnd"),
    R("18", "gain_element_amp_gain_lower_r", "681", tp("gainSet"), "gnd", "1%"),
    R("20", "gain_element_output_base_r", "10K", ampOut, outBase, "1%"),
    { ...bjt(d("Q", "05"), role("gain_element_output_follower_q"), "BC168", g("Q", "05"),
      { base: outBase, collector: outCollector, emitter: output }),
    note: `Emitter is the compressor output: test point ${spec.outputTestPoint} and edge pin ` +
      `${output.replace("pin_", "").toUpperCase()} on one node, with Rn09, Rn22, Rn24 and Rn25.` },
    R("21", "gain_element_output_collector_r", "470", "rail_18v", outCollector),
    // gain element: FET compensation (Qn06)
    R("22", "gain_element_compensation_bias_upper_r", "39K", output, compBase),
    R("23", "gain_element_compensation_bias_lower_r", "2.2K", compBase, "gnd"),
    R("24", "gain_element_compensation_emitter_r", "5.6K", output, tp("compensation")),
    bjt(d("Q", "06"), role("gain_element_compensation_q"), "2N4058", g("Q", "06"),
      { base: compBase, collector: "gnd", emitter: tp("compensation") }),
    // limiter: in-band clipping diodes on the output follower's base
    E("05", "limiter_coupling_c1", "10/16", outBase, limMid),
    E("04", "limiter_coupling_c2", "10/16", limMid, tp("limiter")),
    R("19", "limiter_return_r", "47.5K", tp("limiter"), "gnd", "1%"),
    D("00", "limiter_diode_negative", "1N914", "gnd", tp("limiter")),
    D("01", "limiter_diode_positive", "1N914", tp("limiter"), "gnd"),
    // summation: the mixing resistor into the common line (pin a is the line, as drawn)
    R("09", "summation_mix_r", spec.r09, "summation_common_line", output, "1%"),
    // detector: pick-off, amplifier (Qn07), phase splitter (Qn08)
    R("25", "detector_output_pickoff_r", "4.3K", output, detSum),
    {
      ...R("26", "detector_input_pickoff_r", "10K", detSum, input),
      note: "Lower end runs along the lowest line of the block back to the compressor input " +
        "(the band filter output), joining it at the dotted junction beside Cn00; traced at 2x-4x.",
    },
    E("07", "detector_coupling_c", spec.c07, detSum, detBase),
    R("27", "detector_amp_base_r", "6.8K", detBase, "gnd"),
    R("28", "detector_amp_feedback_r", "39K", detBase, detOut),
    R("29", "detector_amp_load_r", "10K", "rail_18v", detOut),
    bjt(d("Q", "07"), role("detector_amp_q"), "BC169", g("Q", "07"),
      { base: detBase, collector: detOut, emitter: "gnd" }),
    R("30", "detector_splitter_base_r", "18K", detOut, "gnd"),
    bjt(d("Q", "08"), role("detector_splitter_q"), "BC168", g("Q", "08"),
      { base: detOut, collector: tp("splitterCollector"), emitter: tp("splitterEmitter") }),
    R("32", "detector_splitter_collector_r", "1K", "rail_18v", tp("splitterCollector")),
    R("31", "detector_splitter_emitter_r", "1K", tp("splitterEmitter"), "gnd"),
    // rectifier: full-wave rectifier, pre-integrator, follower (Qn09), non-linear integrator
    E("08", "rectifier_coupling_c1", "10/25", tp("splitterCollector"), anode1),
    E("09", "rectifier_coupling_c2", "10/16", anode2, tp("splitterEmitter")),
    R("33", "rectifier_bias_r1", "6.8K", anode1, "rail_3v8"),
    R("34", "rectifier_bias_r2", "6.8K", "rail_3v8", anode2),
    D("02", "rectifier_diode_1", "1N914", anode1, tp("rectifierOut")),
    D("03", "rectifier_diode_2", "1N914", anode2, tp("rectifierOut")),
    R("35", "rectifier_output_bias_r", spec.r35, "rail_3v2", tp("rectifierOut")),
    R("36", "rectifier_preintegrator_r", spec.r36, tp("rectifierOut"), tp("preintegrator")),
    D("04", "rectifier_preintegrator_diode_1", "1N914", tp("rectifierOut"), preMid),
    D("05", "rectifier_preintegrator_diode_2", "1N914", preMid, tp("preintegrator")),
    R("37", "rectifier_preintegrator_shunt_r", spec.r37, tp("preintegrator"), preCap),
    capMicro(d("C", "10"), role("rectifier_preintegrator_c"), "0.1", g("C", "10"), preCap, "gnd", "10%"),
    bjt(d("Q", "09"), role("rectifier_follower_q"), spec.q09, g("Q", "09"),
      { base: tp("preintegrator"), collector: "rail_18v", emitter: tp("integrator") }),
    R("38", "rectifier_follower_load_r", "47K", tp("integrator"), "gnd"),
    R("39", "rectifier_follower_bias_r", "150K", "rail_9v1", tp("integrator")),
    R("40", "rectifier_integrator_r", "47K", tp("integrator"), tp("control")),
    D("06", "rectifier_integrator_diode_1", "1N914", tp("integrator"), intMid),
    { ...D("07", "rectifier_integrator_diode_2", "SFD108", intMid, tp("control")),
      note: 'Type printed "SFD108", the only compressor diode not printed 1N914; recorded as printed.' },
    D("08", "rectifier_integrator_release_diode", "1N914", tp("control"), tp("integrator")),
    {
      ...E("06", "rectifier_integrator_c", spec.c06, tp("control"), tp("compensation")),
      note: `printed "${spec.c06}"; pin a is the + plate as drawn (on the control line). The ` +
        "integrator capacitor of the control line, returned to Qn06's emitter (FET compensation) " +
        "rather than to ground.",
    },
  ]

  const tpNets = Object.values(spec.tp).map((point) => `tp${point}`)
  return {
    block: `compressor_band${n}`,
    parts,
    ports: [input, output, "summation_common_line", "rail_18v", "rail_9v1", "rail_3v8", "rail_3v2", "gnd"],
    // The output net is named by its edge pin and also carries test point spec.outputTestPoint.
    testPoints: [...tpNets, output],
  }
}

function withNote(block: SheetBlock, designator: string, note: string): SheetBlock {
  const parts = block.parts.map((p) => {
    if (p.designator !== designator) return p
    return { ...p, note: p.note === undefined ? note : `${p.note} ${note}` }
  })
  if (!parts.some((p) => p.designator === designator)) throw new Error(`no part ${designator} in ${block.block}`)
  return { ...block, parts }
}

const BAND1 = compressor({
  band: 1, input: "tp78", output: "pin_b", outputTestPoint: 57,
  tp: { biasBase: 77, biasEmitter: 76, attenuatorOut: 73, gateDivider: 74, gainSet: 72, limiter: 71,
    compensation: 70, splitterCollector: 69, splitterEmitter: 68, rectifierOut: 67, preintegrator: 66,
    integrator: 65, control: 75 },
  r08: "47K", r09: "11.0K", r35: "560K", r36: "20K", r37: "20K",
  c02: "22/16", c06: "2.2/16", c07: "22/16", q09: "BC169C", hasC03: false,
})

const BAND2 = compressor({
  band: 2, input: "tp51", output: "pin_h", outputTestPoint: 56,
  tp: { biasBase: 50, biasEmitter: 49, attenuatorOut: 46, gateDivider: 47, gainSet: 45, limiter: 44,
    compensation: 43, splitterCollector: 42, splitterEmitter: 41, rectifierOut: 40, preintegrator: 39,
    integrator: 38, control: 48 },
  r08: "10K", r09: "11.3K", r35: "560K", r36: "20K", r37: "20K",
  c02: "22/16", c06: "2.2/16", c07: "22/16", q09: "BC169", hasC03: true,
})

const BAND3 = compressor({
  band: 3, input: "tp32", output: "pin_l", outputTestPoint: 54,
  tp: { biasBase: 31, biasEmitter: 30, attenuatorOut: 27, gateDivider: 28, gainSet: 26, limiter: 25,
    compensation: 24, splitterCollector: 23, splitterEmitter: 22, rectifierOut: 21, preintegrator: 20,
    integrator: 19, control: 29 },
  r08: "47K", r09: "8.87K", r35: "270K", r36: "10K", r37: "10K",
  c02: "10/25", c06: "1.0/16", c07: "10/25", q09: "BC169", hasC03: true,
})

const BAND4 = compressor({
  band: 4, input: "tp14", output: "pin_r", outputTestPoint: 55,
  tp: { biasBase: 13, biasEmitter: 12, attenuatorOut: 9, gateDivider: 10, gainSet: 8, limiter: 7,
    compensation: 6, splitterCollector: 5, splitterEmitter: 4, rectifierOut: 3, preintegrator: 1,
    integrator: 2, control: 11 },
  r08: "47K", r09: "9.53K", r35: "270K", r36: "10K", r37: "10K",
  c02: "10/25", c06: "1.0/16", c07: "10/25", q09: "BC169", hasC03: true,
})

export const COMPRESSOR_BAND1: SheetBlock = BAND1
export const COMPRESSOR_BAND2: SheetBlock = BAND2
export const COMPRESSOR_BAND3: SheetBlock = withNote(BAND3, "D300",
  'Type printed "\'N914": the leading "1" is broken, only its top stroke printed (re-read at 8x).')
export const COMPRESSOR_BAND4: SheetBlock = withNote(BAND4, "Q400",
  'A stray "6" is printed over the emitter junction dot (re-read at 8x); no test-point circle is ' +
  "drawn there, so it is not recorded as a test point.")

export const COMPRESSORS: readonly [SheetBlock, SheetBlock, SheetBlock, SheetBlock] = [
  COMPRESSOR_BAND1, COMPRESSOR_BAND2, COMPRESSOR_BAND3, COMPRESSOR_BAND4,
]

// Every AOT designator carried in a sheet block, in designator order: the 20 compressor parts
// and R583 (meter amplifier, summation-and-outputs.ts). R816 (oscillator, printed AOT) is
// not carried.
export const AOT_DESIGNATORS = [
  "R101", "R102", "R111", "R112", "R117",
  "R201", "R202", "R211", "R212", "R217",
  "R301", "R302", "R311", "R312", "R317",
  "R401", "R402", "R411", "R412", "R417",
  "R583",
] as const

export type AotDesignator = typeof AOT_DESIGNATORS[number]
