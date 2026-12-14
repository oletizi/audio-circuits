// Supplied values for the Cat. 35 fixtures: a candidate's AOT values (designator -> value)
// checked against the designators a fixture needs, and completed for the encoder composition
// with the working values of the non-AOT supplied parts (R502, R583, ?M9-1;
// supplied-basis.ts). Nothing is defaulted: a missing or extra designator throws.
import type { SuppliedValues } from "../build.ts"
import { SUPPLIED_DESIGNATORS } from "../sheet/exclusions.ts"
import type { SuppliedDesignator } from "../sheet/exclusions.ts"
import { workingValue } from "../supplied-basis.ts"
import type { BandNumber } from "../index.ts"
import { BAND_AOT } from "./cat35.ts"

function isSupplied(designator: string): designator is SuppliedDesignator {
  return SUPPLIED_DESIGNATORS.some((d) => d === designator)
}

// Throws unless `aot`'s keys are exactly `expected` (order free), each with a non-empty value.
export function checkAotKeys(aot: Readonly<Record<string, string>>, expected: readonly string[], where: string): void {
  const given = Object.keys(aot).sort()
  const want = [...expected].sort()
  const missing = want.filter((d) => !given.includes(d))
  const extra = given.filter((d) => !want.includes(d))
  if (missing.length > 0 || extra.length > 0) {
    throw new Error(`${where}: AOT values must be exactly ${want.join(", ")}; missing [${missing.join(", ")}], ` +
      `extra [${extra.join(", ")}]`)
  }
  for (const d of want) {
    const v = aot[d]
    if (v === undefined || v.trim() === "") throw new Error(`${where}: AOT ${d} has no value`)
  }
}

// The candidate's AOT values as buildBlock takes them.
export function aotSupplied(aot: Readonly<Record<string, string>>): Partial<SuppliedValues> {
  const out: Partial<Record<SuppliedDesignator, string>> = {}
  for (const [d, v] of Object.entries(aot)) {
    if (!isSupplied(d)) throw new Error(`AOT designator ${d} is not a supplied designator of the card`)
    out[d] = v
  }
  return out
}

export const ALL_BAND_AOT: readonly string[] = ([1, 2, 3, 4] satisfies BandNumber[]).flatMap((b) => [...BAND_AOT[b]])

function isComplete(values: Partial<Record<SuppliedDesignator, string>>): values is SuppliedValues {
  return SUPPLIED_DESIGNATORS.every((d) => values[d] !== undefined)
}

// Every supplied value of the encoder composition: the 20 compressor AOT values from `aot`
// (all 20 required) and the working values of R502, R583 and ?M9-1.
export function encoderSupplied(aot: Readonly<Record<string, string>>): SuppliedValues {
  checkAotKeys(aot, ALL_BAND_AOT, "encoder composition")
  const values: Partial<Record<SuppliedDesignator, string>> = {
    ...aotSupplied(aot), R502: workingValue("R502"), R583: workingValue("R583"), "?M9-1": workingValue("?M9-1"),
  }
  if (!isComplete(values)) {
    const missing = SUPPLIED_DESIGNATORS.filter((d) => values[d] === undefined)
    throw new Error(`encoder composition: no supplied value for ${missing.join(", ")}`)
  }
  return values
}
