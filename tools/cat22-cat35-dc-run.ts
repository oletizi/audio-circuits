// The runs that produce the Cat. 35 DC records: the encoder composition's DC operating point,
// mode "none", pin 10 at DC 0, pin 4 at 1e12 ohm, rails at CAT22_ENCODER_RAILS.
//   bun run tools/cat22-cat35-dc-run.ts
//     CAT35_PIN_DC, CAT35_OUTPUT_DC, CAT35_SUMMING_DC (circuits/cat22/fit/cat35-dc.ts): at the
//     stage-a start values (CAT35_STAGE_A_START, controller rulings R1 and R5) and the 2N5457
//     stand-in FET (STAND_IN_FET, read from SPF321.spice).
//   bun run tools/cat22-cat35-dc-run.ts --fitted
//     CAT35_FITTED_DC (circuits/cat22/fit/cat35-dc-fitted.ts): at the fitted values
//     (CAT22_FITTED_VALUES) and the fitted FET (CAT22_FITTED_FET), the fitting plan's Task 4.
// Prints the figures; the record files store them as numbers. Any other argument throws.
import { resolveNetwork } from "../lib/model/control-state.ts"
import { spiceNodeName, toSpiceOperatingPointNetlist } from "../lib/sim/netlist.ts"
import { runOperatingPoint } from "../lib/sim/operating-point.ts"
import { CAT22_ENCODER_RAILS, cat22Card } from "../circuits/cat22/index.ts"
import type { BandNumber } from "../circuits/cat22/index.ts"
import { CAT35_PINS, CAT35_STAGE_A_START } from "../circuits/cat22/fit/cat35.ts"
import { encoderSupplied } from "../circuits/cat22/fit/cat35-supplied.ts"
import { STAND_IN_FET, withFetCandidate } from "../circuits/cat22/fit/fet-candidate.ts"
import type { FetCandidate } from "../circuits/cat22/fit/fet-candidate.ts"
import { CAT22_FITTED_FET, CAT22_FITTED_VALUES } from "../circuits/cat22/fitted-values.ts"

const args = process.argv.slice(2)
if (args.length > 1 || (args.length === 1 && args[0] !== "--fitted")) {
  throw new Error(`cat22-cat35-dc-run: expected no argument or --fitted, got ${args.join(" ")}`)
}
const fitted = args[0] === "--fitted"

const BANDS: readonly BandNumber[] = [1, 2, 3, 4]
const aot: Readonly<Record<string, string>> = fitted
  ? Object.fromEntries(Object.entries(CAT22_FITTED_VALUES).map(([d, v]) => [d, v.value]))
  : Object.assign({}, ...BANDS.map((b) => CAT35_STAGE_A_START[b]))
const fet: FetCandidate = fitted ? CAT22_FITTED_FET : STAND_IN_FET
const network = cat22Card({ supplied: encoderSupplied(aot), bandsOff: [], composition: "encoder", mode: "none" })
const deck = withFetCandidate(toSpiceOperatingPointNetlist(resolveNetwork(network, { potPositions: {}, switchPositions: {} }), {
  source: { port: "pin_10", amplitude: 1, seriesOhms: 0 },
  load: { port: "pin_4", ohms: 1e12 },
  supplies: Object.entries(CAT22_ENCODER_RAILS).map(([port, rail]) => ({ port, volts: rail.volts })),
  groundPort: "ground",
}), fet)
const nets = [...BANDS.flatMap((b) => [CAT35_PINS[b].drive, CAT35_PINS[b].output, CAT35_PINS[b].follower, CAT35_PINS[b].control]),
  "summation_common_line"]
const op = await runOperatingPoint({ netlist: deck, nodes: nets.map(spiceNodeName) })
console.log(`values: ${fitted ? "fitted (CAT22_FITTED_VALUES, CAT22_FITTED_FET)" : "stage-a start, stand-in FET"}`)
for (const n of nets) console.log(`${n} ${op[spiceNodeName(n)]}`)
