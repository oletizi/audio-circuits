// Cat. 35 targets for the CAT22 fit: the Dolby 360 manual's printed test levels (p. 57),
// the p. 68 check, the pins each band is driven and read at, and the AOT designators each
// band's fit sets. Values, nets and citations only.
import type { BandNumber } from "../index.ts"

export type Cat35Condition = "gain" | "law1" | "law2"
export interface Cat35Range { readonly low: number; readonly high: number } // volts

export interface Cat35Test {
  readonly condition: Cat35Condition
  readonly inputRms: number // volts at the drive pin
  readonly outputAcRms: Cat35Range
  readonly outputDc: Cat35Range
  readonly controlDc: number // volts, no printed tolerance
  readonly source: string
}

export const CAT35_FREQUENCY_HZ = 850 // src-360-manual p. 42, section 10.8 [ed-360-manual]

const SOURCE = "src-360-manual pp. 57-58, 61 [ed-360-manual]"
const OUTPUT_DC: Cat35Range = { low: 6, high: 8 }

export const CAT35_P57: Readonly<Record<Cat35Condition, Cat35Test>> = {
  gain: { condition: "gain", inputRms: 0.002, outputAcRms: { low: 0.016, high: 0.018 }, outputDc: OUTPUT_DC, controlDc: 3.1, source: SOURCE },
  law1: { condition: "law1", inputRms: 0.010, outputAcRms: { low: 0.055, high: 0.065 }, outputDc: OUTPUT_DC, controlDc: 3.5, source: SOURCE },
  law2: { condition: "law2", inputRms: 0.050, outputAcRms: { low: 0.067, high: 0.077 }, outputDc: OUTPUT_DC, controlDc: 3.7, source: SOURCE },
}

// src-360-manual p. 68 [ed-360-manual]: a check run on the fitted card, not a fit target.
export const CAT35_P68_CHECK: { readonly law2InputRms: number; readonly law1OutputAcRms: Cat35Range } = {
  law2InputRms: 0.040,
  law1OutputAcRms: { low: 0.055, high: 0.063 },
}

export interface Cat35Pins {
  readonly drive: string
  readonly follower: string
  readonly output: string
  readonly control: string
}

export const CAT35_PINS: Readonly<Record<BandNumber, Cat35Pins>> = {
  1: { drive: "pin_f", follower: "tp78", output: "pin_b", control: "tp75" },
  2: { drive: "pin_j", follower: "tp51", output: "pin_h", control: "tp48" },
  3: { drive: "pin_m", follower: "tp32", output: "pin_l", control: "tp29" },
  4: { drive: "pin_s", follower: "tp14", output: "pin_r", control: "tp11" },
}

export const CAT35_MEASUREMENT_ASSUMPTION =
  "The Cat. 35 mV figures are the RMS of an 850 Hz sine, at the drive pin and at the output pin. " +
  "Neither RMS nor source impedance is stated (U4). With an ideal source at the pin, the pin's " +
  "voltage is the figure, so the source impedance does not enter. Class: Estimated."

// The five compressor AOT designators each band's fit sets: Rn01, Rn02, Rn11, Rn12, Rn17.
export const BAND_AOT: Readonly<Record<BandNumber, readonly [string, string, string, string, string]>> = {
  1: ["R101", "R102", "R111", "R112", "R117"],
  2: ["R201", "R202", "R211", "R212", "R217"],
  3: ["R301", "R302", "R311", "R312", "R317"],
  4: ["R401", "R402", "R411", "R412", "R417"],
}

// The stage-a start values (controller ruling R1): Rn01 = Rn02 = 100k, Rn11 = Rn12 = Rn17 =
// 10k, keyed by each band's designators. A starting point for the fit, not a value of the
// card: Task 2's termination check and pin DC run use it, Task 3 uses it as x0.
function stageAStart(band: BandNumber): Readonly<Record<string, string>> {
  const [r01, r02, r11, r12, r17] = BAND_AOT[band]
  return { [r01]: "100k", [r02]: "100k", [r11]: "10k", [r12]: "10k", [r17]: "10k" }
}

export const CAT35_STAGE_A_START: Readonly<Record<BandNumber, Readonly<Record<string, string>>>> = {
  1: stageAStart(1), 2: stageAStart(2), 3: stageAStart(3), 4: stageAStart(4),
}
