// The CAT22 card's fitted values: the 20 compressor AOT resistors and the shared SPF321_SHUNT
// parameters, fitted to the Dolby 360 manual's Cat. 35 levels (src-360-manual pp. 42, 57-58,
// 61 [ed-360-manual]) in the per-band harness (circuits/cat22/fit/). The values are
// circuits/cat22/fit/cat35-fit-result.json's, rounded to 3 significant figures; the fit
// record is docs/cat22/fitting.md. They are design-centre values for the simulation, not
// readings of a card: AOT ("adjust on test") parts were set per card at the factory.
//
// The unrounded values of every band are feasible (cat35-fit-result.json), but at the values
// rounded to 3 significant figures each band has one condition just outside its printed AC
// range (band 1 law2, band 2 law2, band 3 law1, band 4 law2: tests/circuits/cat22-fitted.test.ts,
// gate). Every band's `basis` therefore says it is outside the printed ranges.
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
  1: { "Rn01‖Rn02": "54.8k", "Rn11‖Rn12": "8.39k" },
  2: { "Rn01‖Rn02": "51.4k", "Rn11‖Rn12": "1.55k" },
  3: { "Rn01‖Rn02": "52.3k", "Rn11‖Rn12": "50.8k" },
  4: { "Rn01‖Rn02": "52.9k", "Rn11‖Rn12": "30.3k" },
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
  R101: paired("112k", 1, false, B), R102: paired("107k", 1, false, B), R111: paired("17.0k", 1, false, G),
  R112: paired("16.6k", 1, false, G), R117: fitted("6.95k", 1, false),
  R201: paired("133k", 2, false, B), R202: paired("83.8k", 2, false, B), R211: paired("1.55k", 2, false, G),
  R212: paired("9.86M", 2, false, G), R217: fitted("10.1k", 2, false),
  R301: paired("96.3k", 3, false, B), R302: paired("115k", 3, false, B), R311: paired("82.2k", 3, false, G),
  R312: paired("133k", 3, false, G), R317: fitted("6.31k", 3, false),
  R401: paired("82.0k", 4, false, B), R402: paired("149k", 4, false, B), R411: paired("55.2k", 4, false, G),
  R412: paired("67.2k", 4, false, G), R417: fitted("6.49k", 4, false),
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
