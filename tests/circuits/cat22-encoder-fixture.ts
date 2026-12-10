// The encoder composition of the CAT22 card (cat22Card, composition "encoder";
// circuits/cat22/index.ts), test-only environments, for tests/circuits/cat22-encoder.test.ts.
//
// Modelling choices, each stated:
// - Network: cat22Card({ composition: "encoder" }): the stock card without the line amplifier,
//   the power supply and the meter amplifier, with the model additions (U33).
// - Supplied values: the test-only STRUCTURAL PLACEHOLDER for the 20 compressor AOT resistors
//   (10k each, tests/circuits/cat22-placeholder.ts), and the working values of
//   CAT22_WORKING_VALUES for R502 (22K, Estimated), R583 (344, Derived; R583 is in the meter
//   amplifier, which the encoder omits) and ?M9-1 (2N4058, Estimated; also the meter
//   amplifier's). Every figure from this fixture records structure and sensitivity, not
//   behaviour: the AOT values are set at fitting.
// - Rails: ideal DC sources at CAT22_ENCODER_RAILS, the sheet's rail labels.
// - Input: pin 10, driven by an ideal source (series 0 ohm) at 0 V DC.
// - Output: pin 4 (Output 2), read at 1e12 ohm, the repository's "unloaded". Pins 7, 8 and 9
//   carry nothing but the card's own parts (S1 is off the card).
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { CAT22_ENCODER_RAILS, cat22Card } from "../../circuits/cat22/index.ts"
import type { Cat22Mode } from "../../circuits/cat22/index.ts"
import type { SuppliedValues } from "../../circuits/cat22/build.ts"
import { workingValue } from "../../circuits/cat22/supplied-basis.ts"
import type { Network } from "../../lib/model/types.ts"
import type { OperatingPointEnvironment, SupplyModel } from "../../lib/sim/netlist.ts"
import type { TransientEnvironment, TransientSettings } from "../../lib/sim/transient.ts"
import { PLACEHOLDER } from "./cat22-placeholder.ts"

export const ENCODER_INPUT = "pin_10"
export const ENCODER_OUTPUT = "pin_4"
export const REFERENCE_POINT = "tp33" // the filter driver output: the direct path

export const ENCODER_SUPPLIED: SuppliedValues = {
  ...PLACEHOLDER,
  R502: workingValue("R502"),
  R583: workingValue("R583"),
  "?M9-1": workingValue("?M9-1"),
}

export function encoder(mode: Cat22Mode | "none", bandsOff: readonly BandNumber[]): Network {
  return cat22Card({ supplied: ENCODER_SUPPLIED, bandsOff, composition: "encoder", mode })
}

export const ENCODER_SUPPLIES: readonly SupplyModel[] =
  Object.entries(CAT22_ENCODER_RAILS).map(([port, rail]) => ({ port, volts: rail.volts }))

const LOAD = { port: ENCODER_OUTPUT, ohms: 1e12 }

export const ENCODER_ENV: OperatingPointEnvironment = {
  source: { port: ENCODER_INPUT, amplitude: 1, seriesOhms: 0 },
  load: LOAD,
  supplies: ENCODER_SUPPLIES,
  groundPort: "ground",
}

// The smoke run: a 1 kHz sine at 0.1 V peak for 20 ms. maxStep 20 µs is 50 points per cycle.
export const ENCODER_TRAN_SETTINGS: TransientSettings = {
  stepSeconds: 1e-5, stopSeconds: 0.02, saveFromSeconds: 0, maxStepSeconds: 2e-5,
}
export const ENCODER_TRAN_ENV: TransientEnvironment = {
  source: {
    port: ENCODER_INPUT, seriesOhms: 0,
    stimulus: { kind: "sine", amplitude: 0.1, frequencyHz: 1000, offset: 0 },
  },
  load: LOAD,
  supplies: ENCODER_SUPPLIES,
  groundPort: "ground",
  settings: ENCODER_TRAN_SETTINGS,
}
