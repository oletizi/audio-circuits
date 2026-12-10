// The run that produces CAT35_PIN_DC, CAT35_OUTPUT_DC and CAT35_SUMMING_DC
// (circuits/cat22/fit/cat35-dc.ts): the encoder composition's DC operating point, mode "none",
// at the stage-a start values (CAT35_STAGE_A_START, controller rulings R1 and R5) and the
// 2N5457 stand-in FET (STAND_IN_FET, read from SPF321.spice; not the fitted SPF321_SHUNT,
// which Task 4 re-checks). Prints the figures; cat35-dc.ts stores them as numbers.
//   bun run tools/cat22-cat35-dc-run.ts
import { resolveNetwork } from "../lib/model/control-state.ts"
import { spiceNodeName, toSpiceOperatingPointNetlist } from "../lib/sim/netlist.ts"
import { runOperatingPoint } from "../lib/sim/operating-point.ts"
import { CAT22_ENCODER_RAILS, cat22Card } from "../circuits/cat22/index.ts"
import type { BandNumber } from "../circuits/cat22/index.ts"
import { CAT35_PINS, CAT35_STAGE_A_START } from "../circuits/cat22/fit/cat35.ts"
import { encoderSupplied } from "../circuits/cat22/fit/cat35-supplied.ts"
import { STAND_IN_FET, withFetCandidate } from "../circuits/cat22/fit/fet-candidate.ts"

const BANDS: readonly BandNumber[] = [1, 2, 3, 4]
const aot = Object.assign({}, ...BANDS.map((b) => CAT35_STAGE_A_START[b]))
const network = cat22Card({ supplied: encoderSupplied(aot), bandsOff: [], composition: "encoder", mode: "none" })
const deck = withFetCandidate(toSpiceOperatingPointNetlist(resolveNetwork(network, { potPositions: {}, switchPositions: {} }), {
  source: { port: "pin_10", amplitude: 1, seriesOhms: 0 },
  load: { port: "pin_4", ohms: 1e12 },
  supplies: Object.entries(CAT22_ENCODER_RAILS).map(([port, rail]) => ({ port, volts: rail.volts })),
  groundPort: "ground",
}), STAND_IN_FET)
const nets = [...BANDS.flatMap((b) => [CAT35_PINS[b].drive, CAT35_PINS[b].output, CAT35_PINS[b].follower, CAT35_PINS[b].control]),
  "summation_common_line"]
const op = await runOperatingPoint({ netlist: deck, nodes: nets.map(spiceNodeName) })
for (const n of nets) console.log(`${n} ${op[spiceNodeName(n)]}`)
