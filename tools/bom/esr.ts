/**
 * Which stated ESR figure can show which bound is met (final review I4). A capacitor's datasheet ESR
 * is a stated MAXIMUM (`specs.esrMaxOhms`): the part stays below it. So a maximum can show an upper
 * bound is met (`esrMaxOhms <= bound`), and it cannot show a lower bound is met - the part's actual
 * ESR may sit anywhere under it. A lower bound needs a stated minimum or typical (`esrMinOhms`,
 * `esrTypOhms`, each with evidence). None of the three is derived from another: a part with only a
 * maximum fails a lower bound, saying why, rather than being assumed to pass.
 *
 * Used by a position's `esr` constraint (tools/bom/requirement-fit.ts) and by a regulator/capacitor
 * coupling's ESR window (tools/bom/coupling.ts).
 */
import type { Specs } from "./catalog.ts"

export interface EsrFigure {
  readonly field: "esrMinOhms" | "esrTypOhms"
  readonly ohms: number
}

/** The figure a lower bound is compared with: the stated minimum when there is one (it is the lower
 * of the two), else the stated typical; undefined when neither is stated. */
export function esrLowerFigure(specs: Specs): EsrFigure | undefined {
  if (specs.esrMinOhms !== undefined) return { field: "esrMinOhms", ohms: specs.esrMinOhms }
  if (specs.esrTypOhms !== undefined) return { field: "esrTypOhms", ohms: specs.esrTypOhms }
  return undefined
}

/** Why a lower bound cannot be checked on these specs: only a maximum is stated, or nothing is. */
export function noLowerFigure(specs: Specs): string {
  return specs.esrMaxOhms === undefined
    ? "no ESR is stated"
    : `only a maximum ESR is stated (esrMaxOhms ${specs.esrMaxOhms}), and a maximum cannot show the minimum is met`
}
