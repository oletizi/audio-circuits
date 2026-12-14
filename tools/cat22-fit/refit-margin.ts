// The margin selection rule (refit plan, operator decision 4). Per band, among the feasible
// candidates whose rounded values pass assertInterior, take the largest worst-case AC margin:
// the minimum, over Gain, Law 1 and Law 2, of the distance in mV from the logged AC output to
// the nearer end of its printed range. Ties are broken by compareCandidates.
import { CAT35_P57 } from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"

// The worst-case AC margin in mV. Negative when a measure is outside its printed range.
export function acMarginMv(measures: readonly Cat35Measure[]): number {
  if (measures.length === 0) throw new Error("acMarginMv: no measures")
  let worst = Infinity
  for (const m of measures) {
    const range = CAT35_P57[m.condition].outputAcRms
    worst = Math.min(worst, m.outputAcRms - range.low, range.high - m.outputAcRms)
  }
  return worst * 1000
}
