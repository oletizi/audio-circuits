// The working values for the parts the CAT22 sheet (src-loc-cat22-schematic, AOC441/3
// Issue 4) gives no value, each with its evidence class and basis. These are the values the
// simulated checks use; they are not readings of AOC441/3. buildBlock takes plain strings
// (SuppliedValues), so a caller turns these into values with workingValue or
// workingValues; the basis stays here, one place, for every reader.
//
// The 20 compressor AOT resistors (R101-R417) have no entry: their values come from the
// fitting plan. Asking for one throws.
import type { SuppliedValues } from "./build.ts"
import type { SuppliedDesignator } from "./sheet/exclusions.ts"
import type { EvidenceClass } from "./sheet/types.ts"

export interface SuppliedBasis {
  readonly value: string
  readonly evidence: EvidenceClass
  readonly basis: string
}

export const CAT22_WORKING_VALUES: Readonly<Partial<Record<SuppliedDesignator, SuppliedBasis>>> = {
  R502: {
    value: "22K",
    evidence: "Estimated",
    basis: "The ADC 441 drawing prints 22K (src-361-manual-jl11201 p. 75; also src-360-manual " +
      "p. 49). ADC 441 is a different drawing, so this is not evidence for AOC441/3 " +
      "(docs/cat22/transcription.md, \"R502 (U6)\"; docs/cat22/unresolved.md, U6).",
  },
  R583: {
    value: "344",
    evidence: "Derived",
    basis: "Solved from the meter amplifier as read for 1.85 V on pin 2 at 300 mV on test " +
      "point 33, 850 Hz (docs/cat22/transcription.md, \"R583 (U7)\"; the convention is R583_CHECK).",
  },
  "?M9-1": {
    value: "2N4058",
    evidence: "Estimated",
    basis: "No type is printed. The sheet key makes every PNP except Q703 equivalent to " +
      "BC416LC, and the 2N4058 model is the BC416A parameter set, the stand-in for BC416LC " +
      "(docs/cat22/devices.md, \"BC168, BC169, 2N4058\").",
  },
}

// The working value for one supplied designator; throws if none is recorded.
export function workingValue(designator: SuppliedDesignator): string {
  const entry = CAT22_WORKING_VALUES[designator]
  if (entry === undefined) {
    throw new Error(`CAT22 ${designator} has no working value in CAT22_WORKING_VALUES (supplied-basis.ts)`)
  }
  return entry.value
}

// The working values for several supplied designators, as buildBlock takes them.
export function workingValues(designators: readonly SuppliedDesignator[]): Partial<SuppliedValues> {
  return Object.fromEntries(designators.map((d) => [d, workingValue(d)]))
}
