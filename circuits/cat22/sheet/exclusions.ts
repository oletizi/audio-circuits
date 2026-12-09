// Inventory designators (circuits/cat22/sheet/inventory.ts) that are deliberately not carried
// into a SheetBlock, or whose part could not be read, and the inventory regions read.
// tests/circuits/cat22-sheet.test.ts checks that every designator in a read region appears
// exactly once across the sheet blocks, NOT_CARRIED and UNREAD. Every region is read.
import { AOT_DESIGNATORS } from "./compressors.ts"

export interface Exclusion {
  readonly designator: string
  readonly reason: string
}

const OSCILLATOR =
  "Dolby tone oscillator and logic (LoC C-J 1-4): not in the audio signal path; Dolby Tone " +
  "modelled as off. Only the tone switch's control line is carried (TONE_SWITCH: D530, C534, " +
  "R536 and the pin 3 pull-up R830)."

const MODE_SWITCHES =
  'Drawn outside the card\'s circuit, captioned "Switches mounted externally": S1 routes the ' +
  "NR signal (pin 8) to pin 7 (record) or pin 9 (playback), S2 is NR in/out. Not on the card; " +
  "the mode is set by what is connected to pins 7 and 9."

// The oscillator region less R830 (carried in TONE_SWITCH). R831 is printed twice; the second
// print, at G4, is the inventory's ?G4-1 (inventory.ts).
const OSCILLATOR_DESIGNATORS = [
  "R800", "R801", "R802", "R803", "R804", "R805", "R806", "R807", "R808", "R809", "R810",
  "R812", "R813", "R814", "R815", "R816", "R817", "R818", "R819", "R820", "R821", "R822",
  "R823", "R824", "R825", "R826", "R827", "R828", "R829", "R831", "?G4-1",
  "C800", "C801", "C802", "C803", "C804", "C805", "C807", "C808", "C809", "C810", "C811", "C812",
  "D800", "D801", "D802", "D803", "ZD800",
  "Q800", "Q801", "Q802", "Q803", "Q805", "Q806", "Q807", "Q808",
] as const

export const NOT_CARRIED: readonly Exclusion[] = [
  ...OSCILLATOR_DESIGNATORS.map((designator) => ({ designator, reason: OSCILLATOR })),
  { designator: "S1", reason: MODE_SWITCHES },
  { designator: "S2", reason: MODE_SWITCHES },
]

export const UNREAD: readonly Exclusion[] = []

export const READ_REGIONS: readonly string[] = [
  "input_stages",
  "filter_driver",
  "band1_filter",
  "band2_derivation",
  "band3_filter",
  "band4_filter",
  "compressor_band1",
  "compressor_band2",
  "compressor_band3",
  "compressor_band4",
  "summation",
  "mode_switches",
  "output2_amplifier",
  "line_amplifier",
  "meter_amplifier",
  "power_supply",
  "oscillator",
]

// Every carried designator whose value is not on the sheet and must be supplied: the AOT
// resistors (the compressors' 20 and R583), R502 (no value printed) and the meter
// amplifier's unlabelled transistor ?M9-1 (no designator or type printed).
export const SUPPLIED_DESIGNATORS = [...AOT_DESIGNATORS, "R502", "?M9-1"] as const

export type SuppliedDesignator = typeof SUPPLIED_DESIGNATORS[number]

// An edge pin drawn on a node that already carries another name.
export interface PinAlias {
  readonly pin: string // pin_<id>
  readonly net: string
  readonly reason: string
}

const EARTH = "Pins T and 16 (Earth) are drawn on the 0 V line, which carries the ground symbol."

export const PIN_ALIASES: readonly PinAlias[] = [
  { pin: "pin_n", net: "pin_12", reason: "Pins N and 12 are drawn on one line, the line amplifier output." },
  { pin: "pin_13", net: "rail_18v",
    reason: "Pin 13 (+18 V) is on the stabilizer's output line, which the sheet also runs to the other circuits." },
  { pin: "pin_t", net: "gnd", reason: EARTH },
  { pin: "pin_16", net: "gnd", reason: EARTH },
]

// An edge pin whose only connections are parts in NOT_CARRIED.
export interface UncarriedPin {
  readonly pin: string
  readonly reason: string
}

export const UNCARRIED_PINS: readonly UncarriedPin[] = [
  { pin: "pin_a", reason: "Oscillator output (to the Cat. 35 test set); the oscillator is not carried." },
  { pin: "pin_1", reason: "Record interlock (24 V in record), into the oscillator's switching logic; not carried." },
]
