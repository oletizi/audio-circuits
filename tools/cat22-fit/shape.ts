// The qualitative shape check (task 3 brief, "Shape check (G1, G3, qualitative)"): G1-G3 are
// shape guides only, not digitizable, so they enter as this check and not as residuals.
// - G1 (compression): the output rises across Gain, Law 1 and Law 2, and the incremental
//   gain (change in output over change in input) falls with level.
// - G3 (the control line): the control DC rises with level.
// G2 is the decoder sketch and does not apply to an encoder fit.
import type { Cat35Condition } from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"

export interface ShapeCheck {
  readonly outputRises: boolean
  readonly incrementalGainFalls: boolean
  readonly controlRises: boolean
  readonly g1: boolean
  readonly g3: boolean
  readonly passes: boolean
  readonly incrementalGains: readonly [number, number] // gain->law1, law1->law2 (V/V)
}

const ORDER: readonly Cat35Condition[] = ["gain", "law1", "law2"]

function inOrder(measures: readonly Cat35Measure[]): readonly [Cat35Measure, Cat35Measure, Cat35Measure] {
  const pick = (c: Cat35Condition): Cat35Measure => {
    const found = measures.filter((m) => m.condition === c)
    const only = found[0]
    if (found.length !== 1 || only === undefined) throw new Error(`shape check: expected one ${c} measure, found ${found.length}`)
    return only
  }
  const [g, l1, l2] = ORDER.map(pick)
  if (g === undefined || l1 === undefined || l2 === undefined) throw new Error("shape check: missing condition")
  return [g, l1, l2]
}

export function shapeCheck(measures: readonly Cat35Measure[]): ShapeCheck {
  const [g, l1, l2] = inOrder(measures)
  const outputRises = g.outputAcRms < l1.outputAcRms && l1.outputAcRms < l2.outputAcRms
  const lower = (l1.outputAcRms - g.outputAcRms) / (l1.inputRms - g.inputRms)
  const upper = (l2.outputAcRms - l1.outputAcRms) / (l2.inputRms - l1.inputRms)
  const incrementalGainFalls = upper < lower
  const controlRises = g.controlDc < l1.controlDc && l1.controlDc < l2.controlDc
  const g1 = outputRises && incrementalGainFalls
  return { outputRises, incrementalGainFalls, controlRises, g1, g3: controlRises, passes: g1 && controlRises, incrementalGains: [lower, upper] }
}
