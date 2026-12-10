// The CAT22 card's fitted values: the 20 compressor AOT resistors and the shared SPF321_SHUNT
// parameters, fitted to the Dolby 360 manual's Cat. 35 levels (src-360-manual pp. 42, 57-58,
// 61 [ed-360-manual]) in the per-band harness (circuits/cat22/fit/). The values are
// circuits/cat22/fit/cat35-fit-result.json's, rounded to 3 significant figures; the fit
// record is docs/cat22/fitting.md. They are design-centre values for the simulation, not
// readings of a card: AOT ("adjust on test") parts were set per card at the factory.
//
// Band 2's values are its best candidate and do not pass the printed ranges (operator
// decision 4): fitting.md, "Band 2".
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
      : "Band result outside the printed ranges: the best candidate found, kept as it is. ") +
    "Design-centre value for the simulation, rounded to 3 significant figures " +
    "(circuits/cat22/fit/cat35-fit-result.json; docs/cat22/fitting.md)."
}

function fitted(value: string, band: 1 | 2 | 3 | 4, passes: boolean): FittedValue {
  return { value, evidence: "Estimated", basis: basis(band, passes), informedBy: INFORMED_BY }
}

export const CAT22_FITTED_VALUES: Readonly<Record<CompressorAotDesignator, FittedValue>> = {
  R101: fitted("76.8k", 1, true), R102: fitted("122k", 1, true), R111: fitted("7.82M", 1, true),
  R112: fitted("225k", 1, true), R117: fitted("8.13k", 1, true),
  R201: fitted("130k", 2, false), R202: fitted("80.1k", 2, false), R211: fitted("171", 2, false),
  R212: fitted("2.29M", 2, false), R217: fitted("753k", 2, false),
  R301: fitted("86.7k", 3, true), R302: fitted("99.5k", 3, true), R311: fitted("290k", 3, true),
  R312: fitted("814k", 3, true), R317: fitted("7.2k", 3, true),
  R401: fitted("76.8k", 4, true), R402: fitted("116k", 4, true), R411: fitted("7.63M", 4, true),
  R412: fitted("225k", 4, true), R417: fitted("7.18k", 4, true),
}

// The fitted value of one designator, given as a string; throws for a designator that is not
// one of the 20 compressor AOT parts.
export function fittedValue(designator: string): FittedValue {
  const found = Object.entries(CAT22_FITTED_VALUES).find(([d]) => d === designator)
  if (found === undefined) throw new Error(`${designator} is not a compressor AOT designator with a fitted value`)
  return found[1]
}

// The shared SPF321_SHUNT parameters (grid point VTO -3 V, IDSS 1 mA; BETA = IDSS / VTO^2,
// rounded to 3 significant figures). lib/sim/models/SPF321_SHUNT.spice carries them.
export const CAT22_FITTED_FET: FetCandidate = { vto: -3, beta: 1.11e-4 }

// The card's supplied values: the fitted AOT values and the working values of R502, R583 and
// ?M9-1 (supplied-basis.ts). No placeholder.
export const CAT22_SUPPLIED: SuppliedValues =
  encoderSupplied(Object.fromEntries(Object.entries(CAT22_FITTED_VALUES).map(([d, v]) => [d, v.value])))
