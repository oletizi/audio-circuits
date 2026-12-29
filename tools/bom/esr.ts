/**
 * Which stated ESR figure can show which bound is met (final review I4). A capacitor's datasheet ESR
 * is a stated MAXIMUM (`specs.esrMaxOhms`): the part stays below it. So a maximum can show an upper
 * bound is met (`esrMaxOhms <= bound`), and it cannot show a lower bound is met - the part's actual
 * ESR may sit anywhere under it. A lower bound needs a stated minimum or typical (`esrMinOhms`,
 * `esrTypOhms`, each with evidence). None of the three is derived from another: a part with only a
 * maximum fails a lower bound, saying why, rather than being assumed to pass.
 *
 * The one exception is declared, never defaulted: a position or coupling that carries
 * `minShownByStatedMax` (the owner's acceptance, with its source) takes the stated maximum as the
 * figure a lower bound is compared with when no minimum or typical is stated (G401, the h7 Seed
 * stack power board's C5). A maximum below the bound still fails, since the part's ESR is then
 * certainly under it.
 *
 * Used by a position's `esr` constraint (tools/bom/requirement-fit.ts) and by a regulator/capacitor
 * coupling's ESR window (tools/bom/coupling.ts).
 */
import type { Specs } from "./catalog.ts"

export interface EsrFigure {
  readonly field: "esrMinOhms" | "esrTypOhms" | "esrMaxOhms"
  readonly ohms: number
}

/** The figure a lower bound is compared with: the stated minimum when there is one (it is the lower
 * of the two), else the stated typical, else - only where `minShownByStatedMax` declares the owner's
 * acceptance - the stated maximum; undefined when none of those applies. */
export function esrLowerFigure(specs: Specs, minShownByStatedMax?: string): EsrFigure | undefined {
  if (specs.esrMinOhms !== undefined) return { field: "esrMinOhms", ohms: specs.esrMinOhms }
  if (specs.esrTypOhms !== undefined) return { field: "esrTypOhms", ohms: specs.esrTypOhms }
  if (minShownByStatedMax !== undefined && specs.esrMaxOhms !== undefined) {
    return { field: "esrMaxOhms", ohms: specs.esrMaxOhms }
  }
  return undefined
}

/** Why a lower bound cannot be checked on these specs: only a maximum is stated, or nothing is. */
export function noLowerFigure(specs: Specs): string {
  return specs.esrMaxOhms === undefined
    ? "no ESR is stated"
    : `only a maximum ESR is stated (esrMaxOhms ${specs.esrMaxOhms}), and a maximum cannot show the minimum is met`
}
