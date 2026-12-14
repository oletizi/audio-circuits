// The CAT22 card's fitted values: the 20 compressor AOT resistors and the shared SPF321_SHUNT
// parameters, fitted to the Dolby 360 manual's Cat. 35 levels (src-360-manual pp. 42, 57-58,
// 61 [ed-360-manual]) in the per-band harness (circuits/cat22/fit/). The values are
// circuits/cat22/fit/cat35-fit-result.json's, rounded to 3 significant figures; the fit
// record is docs/cat22/fitting.md. They are design-centre values for the simulation, not
// readings of a card: AOT ("adjust on test") parts were set per card at the factory.
//
// Selection rule (refit plan, operator decision 5, rule margin-pass): per band, walk the
// refinement logs' feasible candidates by worst-case AC margin (the minimum over Gain, Law 1
// and Law 2 of the distance from the logged AC output to the nearer end of its printed range;
// ties by compareCandidates; candidates whose rounded values are not interior skipped), and
// take the first whose shipped form passes the gate at every condition: values rounded to 3
// significant figures, the rounded fitted FET, CAT35_FITTED_DC. Bands 1, 2 and 3 take their
// rank 1; band 4 takes its rank 3 (ranks 1 and 2 each had one condition outside the printed
// AC range when rounded). At the shipped values every band is inside every printed range, in
// the harness and in the whole encoder (tests/circuits/cat22-fitted.test.ts and
// cat22-encoder-fitted.test.ts).
import type { FetCandidate } from "./fit/fet-candidate.ts"
import { encoderSupplied } from "./fit/cat35-supplied.ts"
import type { SuppliedValues } from "./build.ts"
import type { AotDesignator } from "./sheet/compressors.ts"

export interface FittedValue {
  readonly value: string
  readonly evidence: "Estimated"
  readonly basis: string
  readonly informedBy: readonly string[]
}

export type CompressorAotDesignator = Exclude<AotDesignator, "R583">

const INFORMED_BY: readonly string[] = ["src-360-manual pp. 42, 57-58, 61 (Cat. 35, p. 57 procedure)"]

function basis(band: 1 | 2 | 3 | 4, passes: boolean): string {
  return `Fitted to the Cat. 35 levels (p. 57 procedure) jointly with the shared SPF321_SHUNT ` +
    `parameters, band ${band}, in the per-band harness, through models that include Estimated ` +
    `devices (SPF321_SHUNT fitted, SFD108 Estimated, the U33 additions Estimated). ` +
    (passes
      ? "Band result inside every printed range at the rounded values. "
      : "Band result outside the printed ranges at the rounded values: kept as it is. ") +
    "Design-centre value for the simulation, rounded to 3 significant figures " +
    "(circuits/cat22/fit/cat35-fit-result.json; docs/cat22/fitting.md)."
}

function fitted(value: string, band: 1 | 2 | 3 | 4, passes: boolean): FittedValue {
  return { value, evidence: "Estimated", basis: basis(band, passes), informedBy: INFORMED_BY }
}

// Rn01 and Rn02 are in parallel (bias base to ground), and so are Rn11 and Rn12 (gate divider
// to the control line): circuits/cat22/sheet/compressors.ts. Cat. 35 determines only each
// pair's parallel equivalent (from the unrounded fit, cat35-fit-result.json; fitting.md,
// "Result and the values that ship"); the split within a pair is undetermined.
type Pair = "Rn01‖Rn02" | "Rn11‖Rn12"
const PAIR_EQUIVALENT: Readonly<Record<1 | 2 | 3 | 4, Readonly<Record<Pair, string>>>> = {
  1: { "Rn01‖Rn02": "55.2k", "Rn11‖Rn12": "1.49k" },
  2: { "Rn01‖Rn02": "51.4k", "Rn11‖Rn12": "1.27k" },
  3: { "Rn01‖Rn02": "53.8k", "Rn11‖Rn12": "7.62k" },
  4: { "Rn01‖Rn02": "53.7k", "Rn11‖Rn12": "10.7k" },
}

function paired(value: string, band: 1 | 2 | 3 | 4, passes: boolean, pair: Pair): FittedValue {
  const f = fitted(value, band, passes)
  return {
    ...f,
    basis: f.basis + ` Pair member: Cat. 35 determines only ${pair} (band ${band}: ` +
      `${PAIR_EQUIVALENT[band][pair]}); the split between the two is undetermined, and this ` +
      "value is one arbitrary split, not a finding about this part alone.",
  }
}

const B: Pair = "Rn01‖Rn02"
const G: Pair = "Rn11‖Rn12"

export const CAT22_FITTED_VALUES: Readonly<Record<CompressorAotDesignator, FittedValue>> = {
  R101: paired("83.3k", 1, true, B), R102: paired("163k", 1, true, B), R111: paired("1.91k", 1, true, G),
  R112: paired("6.72k", 1, true, G), R117: fitted("6.30k", 1, true),
  R201: paired("134k", 2, true, B), R202: paired("83.6k", 2, true, B), R211: paired("1.27k", 2, true, G),
  R212: paired("8.16M", 2, true, G), R217: fitted("14.9k", 2, true),
  R301: paired("108k", 3, true, B), R302: paired("107k", 3, true, B), R311: paired("13.4k", 3, true, G),
  R312: paired("17.7k", 3, true, G), R317: fitted("6.42k", 3, true),
  R401: paired("84.7k", 4, true, B), R402: paired("147k", 4, true, B), R411: paired("31.3k", 4, true, G),
  R412: paired("16.2k", 4, true, G), R417: fitted("6.58k", 4, true),
}

// The fitted value of one designator, given as a string; throws for a designator that is not
// one of the 20 compressor AOT parts.
export function fittedValue(designator: string): FittedValue {
  const found = Object.entries(CAT22_FITTED_VALUES).find(([d]) => d === designator)
  if (found === undefined) throw new Error(`${designator} is not a compressor AOT designator with a fitted value`)
  return found[1]
}

// The shared SPF321_SHUNT parameters (VTO -3 V, IDSS 1.5 mA; BETA = IDSS / VTO^2 = 0.0015 / 9,
// rounded to 3 significant figures). lib/sim/models/SPF321_SHUNT.spice carries them.
export const CAT22_FITTED_FET: FetCandidate = { vto: -3, beta: 1.67e-4 }

// The card's supplied values: the fitted AOT values and the working values of R502, R583 and
// ?M9-1 (supplied-basis.ts). No placeholder.
export const CAT22_SUPPLIED: SuppliedValues =
  encoderSupplied(Object.fromEntries(Object.entries(CAT22_FITTED_VALUES).map(([d, v]) => [d, v.value])))
