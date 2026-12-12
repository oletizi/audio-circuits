// The fitted CAT22 card in the encoder composition, test-only environments, for
// tests/circuits/cat22-encoder-fitted.test.ts (fitting plan, Task 4).
//
// Modelling choices, each stated:
// - Network: cat22Card({ supplied: CAT22_SUPPLIED, composition: "encoder", mode, bandsOff: [] }):
//   the 20 fitted compressor AOT values and the working values of R502, R583 and ?M9-1, with
//   the model additions (U33). The Cat. 35 gate uses mode "none", as Task 2's encoder
//   composition does (cat35-encoder.ts); the routing check uses both modes; the diagnostics
//   use mode "record", as encoder-bias-diagnostic.md's first table does.
// - FET: SPF321_SHUNT.spice carries the fitted FET. The Cat. 35 decks also pass
//   CAT22_FITTED_FET through withFetCandidate (a Cat35Fixture names its FET); the AC and
//   operating-point decks read the model file, and the test asserts that the two agree.
// - Pin 10 is held by an ideal source at 0 V.
//   - In the Cat. 35 transient: a DC supply of 0 V on pin_10 (series 0 ohm), beside the rails.
//   - In the AC and operating-point decks: the environment's source (series 0 ohm, DC 0, AC 1 V).
// - Cat. 35 drive: Task 2's (controller ruling R2; cat35-measure.ts measureSettled): an ideal
//   source at the band's drive pin, sine at 850 Hz, amplitude inputRms x sqrt(2), the band's
//   output pin read at 1e12 ohm, settled by CAT35_RUN. The offset is the fitted card's own pin
//   DC (CAT35_FITTED_DC.pin, cat35-dc-fitted.ts); it differs from the R5 record's
//   CAT35_PIN_DC by at most 0.1 mV.
// - Rails: ideal DC sources at CAT22_ENCODER_RAILS.
import { CAT22_FITTED_FET, CAT22_SUPPLIED } from "../../circuits/cat22/fitted-values.ts"
import { CAT22_ENCODER_RAILS, cat22Card } from "../../circuits/cat22/index.ts"
import type { BandNumber, Cat22Mode } from "../../circuits/cat22/index.ts"
import { CAT35_PINS } from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Condition } from "../../circuits/cat22/fit/cat35.ts"
import { CAT35_FITTED_DC } from "../../circuits/cat22/fit/cat35-dc-fitted.ts"
import { CAT35_RUN, measureSettled, OUTPUT_LOAD_OHMS } from "../../circuits/cat22/fit/cat35-measure.ts"
import type { Cat35Fixture, Cat35Settled } from "../../circuits/cat22/fit/cat35-measure.ts"
import type { Network } from "../../lib/model/types.ts"
import type { OperatingPointEnvironment, SupplyModel } from "../../lib/sim/netlist.ts"

export const ENCODER_INPUT = "pin_10"
export const ENCODER_OUTPUT = "pin_4"

export function fittedEncoder(mode: Cat22Mode | "none"): Network {
  return cat22Card({ supplied: CAT22_SUPPLIED, composition: "encoder", mode, bandsOff: [] })
}

const RAILS: readonly SupplyModel[] =
  Object.entries(CAT22_ENCODER_RAILS).map(([port, rail]) => ({ port, volts: rail.volts }))

// Pin 10 held at 0 V while another pin carries the drive.
export const PIN_10_HELD: SupplyModel = { port: ENCODER_INPUT, volts: 0 }

// AC and operating point: the source on pin 10 (DC 0, AC 1 V), pin 4 read at 1e12 ohm.
export const FITTED_ENV: OperatingPointEnvironment = {
  source: { port: ENCODER_INPUT, amplitude: 1, seriesOhms: 0 },
  load: { port: ENCODER_OUTPUT, ohms: OUTPUT_LOAD_OHMS },
  supplies: RAILS,
  groundPort: "ground",
}

// The Cat. 35 measurement of `band` in the fitted encoder, mode "none", pin 10 held at 0 V.
export function fittedCat35Fixture(band: BandNumber): Cat35Fixture {
  const pins = CAT35_PINS[band]
  const network = fittedEncoder("none")
  for (const port of [pins.drive, pins.output, ENCODER_INPUT]) {
    if (network.ports[port] === undefined) throw new Error(`fitted encoder has no port ${port} (band ${band})`)
  }
  return {
    band, network, drivePort: pins.drive, driveDc: CAT35_FITTED_DC.pin[band], outputPort: pins.output,
    controlNet: pins.control, supplies: [...RAILS, PIN_10_HELD], fet: CAT22_FITTED_FET,
  }
}

export function measureFittedEncoder(band: BandNumber, condition: Cat35Condition, inputRms: number): Promise<Cat35Settled> {
  return measureSettled(fittedCat35Fixture(band), condition, inputRms, CAT35_RUN)
}
