/**
 * ISO 2768-1:1989, Table 1: permissible deviations for linear dimensions without an
 * individual tolerance, class m (medium). The published steps are 0.5-3 mm: 0.1;
 * over 3-6: 0.1; over 6-30: 0.2; over 30-120: 0.3; over 120-400: 0.5. A nominal below
 * 0.5 mm (including 0) takes the first step's 0.1, as the standard gives no smaller
 * class-m value. Beyond 400 mm the table here stops, and so does this function.
 */
export const ISO_2768_M_CITE = "ISO 2768-1:1989 Table 1, class m"

const STEPS: readonly { readonly upToMm: number; readonly tolMm: number }[] = [
  { upToMm: 6, tolMm: 0.1 },
  { upToMm: 30, tolMm: 0.2 },
  { upToMm: 120, tolMm: 0.3 },
  { upToMm: 400, tolMm: 0.5 },
]

export function iso2768m(nominalMm: number): { tolMm: number; cite: string } {
  const n = Math.abs(nominalMm)
  const step = STEPS.find((s) => n <= s.upToMm)
  if (step === undefined) {
    throw new Error(`${nominalMm} mm is beyond ISO 2768-1 Table 1's 400 mm; the tolerance for it is not defaulted - state one with its source`)
  }
  return { tolMm: step.tolMm, cite: ISO_2768_M_CITE }
}
