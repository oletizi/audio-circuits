// The Cat. 35 measurement in the encoder composition of the card (cat22Card, composition
// "encoder", mode "none"; circuits/cat22/index.ts): controller ruling R2. Task 2's
// termination check compares the per-band harness against it; Task 4 reuses it.
//
// Modelling choices, each stated:
// - Network: the whole encoder composition with the model additions (U33), the 20 compressor
//   AOT values from the candidate (all 20 required: the undriven bands' values set their own
//   operating points, which reach the common line through their Rn09) and the working values
//   of R502, R583 and ?M9-1 (supplied-basis.ts).
// - Drive: an ideal source (series 0 ohm) at the band's drive pin (CAT35_PINS), sine at
//   CAT35_FREQUENCY_HZ, offset CAT35_PIN_DC[band], amplitude inputRms x sqrt(2). The card's
//   parts that drive that pin stay connected: an ideal source holds the pin whatever they
//   do, so it takes their place for the pin's voltage, and since its DC is the pin's own
//   operating-point DC, their bias is as on the card. The other drive pins are left as the
//   card drives them.
// - The card input, pin 10, carries no source: only its own R500 (2.2M to ground) and C500.
// - Rails: ideal, at CAT22_ENCODER_RAILS.
// - Output: the band's output pin, read at 1e12 ohm.
// - The FET candidate replaces SPF321_SHUNT's VTO and BETA in the emitted deck (fet-candidate.ts).
import type { Network } from "../../../lib/model/types.ts"
import { resolveNetwork } from "../../../lib/model/control-state.ts"
import type { ControlState } from "../../../lib/model/control-state.ts"
import { spiceNodeName, toSpiceOperatingPointNetlist } from "../../../lib/sim/netlist.ts"
import type { OperatingPointEnvironment, SupplyModel } from "../../../lib/sim/netlist.ts"
import { runOperatingPoint } from "../../../lib/sim/operating-point.ts"
import { CAT22_ENCODER_RAILS, cat22Card } from "../index.ts"
import type { BandNumber } from "../index.ts"
import { CAT35_PINS } from "./cat35.ts"
import type { Cat35Condition } from "./cat35.ts"
import { CAT35_PIN_DC } from "./cat35-dc.ts"
import { CAT35_RUN, measureSettled, OUTPUT_LOAD_OHMS } from "./cat35-measure.ts"
import type { Cat35Fixture, Cat35RunOptions, Cat35Settled } from "./cat35-measure.ts"
import { encoderSupplied } from "./cat35-supplied.ts"
import { withFetCandidate } from "./fet-candidate.ts"
import type { FetCandidate } from "./fet-candidate.ts"
import type { Cat35Measure } from "./objective.ts"

// The encoder candidate: all 20 compressor AOT values (designator -> value) and the FET.
export interface Cat35EncoderCandidate {
  readonly aot: Readonly<Record<string, string>>
  readonly fet: FetCandidate
}

const NO_CONTROLS: ControlState = { potPositions: {}, switchPositions: {} } // the card has no pots or switches

export const ENCODER_SUPPLIES: readonly SupplyModel[] =
  Object.entries(CAT22_ENCODER_RAILS).map(([port, rail]) => ({ port, volts: rail.volts }))

export function cat35EncoderNetwork(band: BandNumber, candidate: Cat35EncoderCandidate): Network {
  const network = cat22Card({ supplied: encoderSupplied(candidate.aot), bandsOff: [], composition: "encoder", mode: "none" })
  const pins = CAT35_PINS[band]
  for (const port of [pins.drive, pins.output]) {
    if (network.ports[port] === undefined) throw new Error(`encoder composition has no port ${port} for band ${band}`)
  }
  return network
}

export function cat35EncoderFixture(band: BandNumber, candidate: Cat35EncoderCandidate): Cat35Fixture {
  const pins = CAT35_PINS[band]
  return {
    band, network: cat35EncoderNetwork(band, candidate), drivePort: pins.drive, driveDc: CAT35_PIN_DC[band],
    outputPort: pins.output, controlNet: pins.control, supplies: ENCODER_SUPPLIES, fet: candidate.fet,
  }
}

export async function measureCat35EncoderSettled(band: BandNumber, condition: Cat35Condition, inputRms: number,
  candidate: Cat35EncoderCandidate, run: Cat35RunOptions = CAT35_RUN): Promise<Cat35Settled> {
  return measureSettled(cat35EncoderFixture(band, candidate), condition, inputRms, run)
}

// `run` is optional (ruling R2's signature): omitted, it is CAT35_RUN, the measurement's
// stated run, as measureCat35 uses.
export async function measureCat35Encoder(band: BandNumber, condition: Cat35Condition, inputRms: number,
  candidate: Cat35EncoderCandidate, run: Cat35RunOptions = CAT35_RUN): Promise<Cat35Measure> {
  return (await measureCat35EncoderSettled(band, condition, inputRms, candidate, run)).measure
}

// The encoder composition's DC operating point, undriven: the deck's source sits on pin 10
// at DC 0 (the card input, AC-coupled by C500), pin 4 is read at 1e12 ohm, and the rails are
// at CAT22_ENCODER_RAILS. Returns each requested net's voltage.
export async function cat35EncoderOperatingPoint(candidate: Cat35EncoderCandidate,
  nets: readonly string[]): Promise<Readonly<Record<string, number>>> {
  const network = cat22Card({ supplied: encoderSupplied(candidate.aot), bandsOff: [], composition: "encoder", mode: "none" })
  const env: OperatingPointEnvironment = {
    source: { port: "pin_10", amplitude: 1, seriesOhms: 0 },
    load: { port: "pin_4", ohms: OUTPUT_LOAD_OHMS },
    supplies: ENCODER_SUPPLIES,
    groundPort: "ground",
  }
  const deck = withFetCandidate(toSpiceOperatingPointNetlist(resolveNetwork(network, NO_CONTROLS), env), candidate.fet)
  const byNode = await runOperatingPoint({ netlist: deck, nodes: nets.map(spiceNodeName) })
  return Object.fromEntries(nets.map((n) => {
    const v = byNode[spiceNodeName(n)]
    if (v === undefined || !Number.isFinite(v)) throw new Error(`encoder operating point: no finite voltage for ${n}`)
    return [n, v]
  }))
}
