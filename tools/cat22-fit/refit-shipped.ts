// The real shipped-form evaluator for the margin-pass rule: each condition at its Cat. 35 drive
// level through measureCat35At, with the rounded values, the fitted FET (CAT22_FITTED_FET) and
// the committed fitted DC record (CAT35_FITTED_DC), as the gate tests measure.
import { CAT35_P57 } from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Condition } from "../../circuits/cat22/fit/cat35.ts"
import { CAT35_FITTED_DC, measureCat35At } from "../../circuits/cat22/fit/cat35-harness.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"
import { CAT22_FITTED_FET } from "../../circuits/cat22/fitted-values.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"

const CONDITIONS: readonly Cat35Condition[] = ["gain", "law1", "law2"]

export async function shippedMeasures(band: BandNumber, values: Readonly<Record<string, number>>): Promise<readonly Cat35Measure[]> {
  const aot = Object.fromEntries(Object.entries(values).map(([d, v]) => [d, String(v)]))
  const out: Cat35Measure[] = []
  for (const condition of CONDITIONS) {
    out.push(await measureCat35At(band, condition, CAT35_P57[condition].inputRms, { aot, fet: CAT22_FITTED_FET }, CAT35_FITTED_DC))
  }
  return out
}
