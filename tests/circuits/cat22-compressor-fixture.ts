// The isolated band 3 compressor of the CAT22 card (COMPRESSOR_BAND3,
// circuits/cat22/sheet/compressors.ts; src-loc-cat22-schematic, AOC441/3 Issue 4), test-only,
// for the model-additions sensitivity record (tests/circuits/cat22-model-additions.test.ts;
// docs/cat22/transcription-simulated.md, "Model additions: sensitivity").
//
// Modelling choices, each stated:
// - Network: band 3's COMPRESSORS block alone, built with buildNetwork, plus whichever model
//   additions the caller passes that lie in the block (additionsWithin). Nothing else of the
//   card is in it.
// - AOT values: R301, R302, R311, R312 and R317 take the test-only STRUCTURAL PLACEHOLDER,
//   10k each (tests/circuits/cat22-placeholder.ts). They are set at fitting and no value is
//   known, so every figure from this fixture records sensitivity, not behaviour.
// - Devices: printed types through TYPE_MODELS, Q301/Q302 SPF321_SHUNT by designator override
//   (model-overrides.ts), D307 SFD108 Estimated (docs/cat22/devices.md).
// - Rails: ideal DC sources at the sheet's labelled voltages: rail_18v 18 V, rail_9v1 9.1 V,
//   rail_3v8 3.8 V, rail_3v2 3.2 V. The card's own power supply is not in the network.
// - Input: the band's input net, test point 32 (the band 3 filter output), driven by an
//   ideal source (series 0 ohm) at 0 V DC. In the card that net sits at the filter's DC
//   level; here R326 (detector input pick-off) returns to 0 V through the source. C300
//   blocks DC into the gain element either way.
// - Output: pin L loaded by the block's own R309 (8.87K) into the summing node,
//   summation_common_line, held at 0 V by an ideal source (a virtual-earth stand-in for the
//   common line; Q530 and the rest of the summation are not in the network).
// - The output port (pin L) is read at 1e12 ohm, the repository's "unloaded".
// - Detector node: test point 29, the control line, which is the + plate of the integrator
//   capacitor C306 (1.0/16, returned to test point 24, Q306's emitter) and the junction of
//   R340, D307 and D308.
import { additionsWithin, applyModelAdditions } from "../../circuits/cat22/model-additions.ts"
import type { ModelAddition } from "../../circuits/cat22/model-additions.ts"
import { buildNetwork } from "../../circuits/cat22/build.ts"
import { COMPRESSOR_BAND3 } from "../../circuits/cat22/sheet/compressors.ts"
import type { Network } from "../../lib/model/types.ts"
import type { OperatingPointEnvironment } from "../../lib/sim/netlist.ts"
import type { TransientEnvironment, TransientSettings, TransientStimulus } from "../../lib/sim/transient.ts"
import { PLACEHOLDER } from "./cat22-placeholder.ts"

export const BAND3_INPUT = "tp32"
export const BAND3_OUTPUT = "pin_l"
export const BAND3_DETECTOR = "tp29" // the control line, C306's + plate
export const BAND3_INPUT_MID = "compressor_band3_input_coupling_mid"

const PORTS: Readonly<Record<string, string>> = {
  input: BAND3_INPUT,
  output: BAND3_OUTPUT,
  summing_node: "summation_common_line",
  rail_18v: "rail_18v",
  rail_9v1: "rail_9v1",
  rail_3v8: "rail_3v8",
  rail_3v2: "rail_3v2",
  ground: "gnd", // the port key resolveNetwork requires (lib/model/net-preference.ts)
}

const SUPPLIES = [
  { port: "rail_18v", volts: 18 },
  { port: "rail_9v1", volts: 9.1 },
  { port: "rail_3v8", volts: 3.8 },
  { port: "rail_3v2", volts: 3.2 },
  { port: "summing_node", volts: 0 },
]

const LOAD = { port: "output", ohms: 1e12 }

export function compressorBand3(additions: readonly ModelAddition[]): Network {
  const sheet = buildNetwork(COMPRESSOR_BAND3, PLACEHOLDER, PORTS)
  return applyModelAdditions(sheet, additionsWithin(additions, COMPRESSOR_BAND3))
}

export const BAND3_OP_ENV: OperatingPointEnvironment = {
  source: { port: "input", amplitude: 1, seriesOhms: 0 },
  load: LOAD,
  supplies: SUPPLIES,
  groundPort: "ground",
}

// The detector transient of the brief: 20 ms of silence, then a 1 kHz burst at 0.1 V peak
// for 50 ms, run to 100 ms. maxStep 20 µs is 50 points per cycle of the burst.
export const BAND3_BURST: TransientStimulus = {
  kind: "burst", amplitude: 0.1, frequencyHz: 1000, startSeconds: 0.02, stopSeconds: 0.07,
}
export const BAND3_TRAN_SETTINGS: TransientSettings = {
  stepSeconds: 1e-5, stopSeconds: 0.1, saveFromSeconds: 0, maxStepSeconds: 2e-5,
}
export const BAND3_TRAN_ENV: TransientEnvironment = {
  source: { port: "input", seriesOhms: 0, stimulus: BAND3_BURST },
  load: LOAD,
  supplies: SUPPLIES,
  groundPort: "ground",
  settings: BAND3_TRAN_SETTINGS,
}
