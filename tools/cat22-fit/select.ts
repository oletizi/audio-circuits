// Stage b's shared-FET grid and its feasibility-first selection (task 3 brief, "Fit stages";
// controller ruling R6), the best-candidate rule every stage uses, and the commit step's
// rounding and interior check.
import { BAND_AOT, CAT35_P57 } from "../../circuits/cat22/fit/cat35.ts"
import type { FetCandidate } from "../../circuits/cat22/fit/fet-candidate.ts"
import { acResidual, assertInterior, compareCandidates, dcResidual } from "../../circuits/cat22/fit/objective.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import type { LogRecord } from "./log.ts"

export const AOT_LOW_OHMS = 100
export const AOT_HIGH_OHMS = 1e7

export interface GridPoint { readonly vto: number; readonly idss: number; readonly beta: number }

// VTO -1..-6 V x IDSS 1, 3, 5 mA, BETA = IDSS / VTO^2: the bounds of the stand-in's basis,
// 2N5457 (VGS(off) -0.5 to -6 V, IDSS 1-5 mA; onsemi 2N5457/D, cited in SPF321_SHUNT.spice).
export const FET_GRID: readonly GridPoint[] = [-1, -2, -3, -4, -5, -6].flatMap((vto) =>
  [0.001, 0.003, 0.005].map((idss) => ({ vto, idss, beta: idss / (vto * vto) })))

export const sameFet = (a: FetCandidate, b: FetCandidate): boolean => a.vto === b.vto && a.beta === b.beta

// The best record by compareCandidates (feasible first, then violation, then cost); the
// first logged wins a tie. Undefined for no records.
export function bestRecord(records: readonly LogRecord[]): LogRecord | undefined {
  let best: LogRecord | undefined
  for (const r of records) if (best === undefined || compareCandidates(r, best) < 0) best = r
  return best
}

export interface BandAtPoint { readonly feasible: boolean; readonly violation: number; readonly cost: number; readonly x: readonly number[] }

export interface GridRow {
  readonly point: GridPoint
  readonly bands: Readonly<Record<BandNumber, BandAtPoint>>
  readonly feasibleBands: number
  readonly infeasibleViolation: number // summed over the infeasible bands
  readonly summedCost: number // over all four bands
}

const BANDS: readonly BandNumber[] = [1, 2, 3, 4]

function bandAt(band: BandNumber, records: readonly LogRecord[], point: GridPoint): BandAtPoint {
  const fet = { vto: point.vto, beta: point.beta }
  const best = bestRecord(records.filter((r) => r.key.stage === "b" && r.key.band === band && sameFet(r.key.fet, fet)))
  if (best === undefined) throw new Error(`band ${band}: no stage-b record at VTO ${point.vto} V, IDSS ${point.idss} A`)
  return { feasible: best.feasible, violation: best.violation, cost: best.cost, x: best.key.x }
}

// Every grid point with each band's best there (over every evaluation logged at that point),
// ranked: more feasible bands first, then lower summed violation of the infeasible bands,
// then lower summed cost. Ties keep grid order. The first row is the chosen point.
export function rankGrid(byBand: Readonly<Record<BandNumber, readonly LogRecord[]>>, grid: readonly GridPoint[]): readonly GridRow[] {
  const rows = grid.map((point): GridRow => {
    const bands: Record<BandNumber, BandAtPoint> = {
      1: bandAt(1, byBand[1], point), 2: bandAt(2, byBand[2], point), 3: bandAt(3, byBand[3], point), 4: bandAt(4, byBand[4], point),
    }
    const all = BANDS.map((b) => bands[b])
    return {
      point, bands,
      feasibleBands: all.filter((b) => b.feasible).length,
      infeasibleViolation: all.filter((b) => !b.feasible).reduce((s, b) => s + b.violation, 0),
      summedCost: all.reduce((s, b) => s + b.cost, 0),
    }
  })
  return [...rows].sort((a, b) => {
    if (a.feasibleBands !== b.feasibleBands) return b.feasibleBands - a.feasibleBands
    if (a.infeasibleViolation !== b.infeasibleViolation) return a.infeasibleViolation < b.infeasibleViolation ? -1 : 1
    if (a.summedCost !== b.summedCost) return a.summedCost < b.summedCost ? -1 : 1
    return 0
  })
}

const threeFigures = (v: number): number => Number(v.toPrecision(3))

// A band's ln-ohm result as the values that ship: ohms rounded to 3 significant figures,
// keyed by designator (BAND_AOT order). Throws, naming the designator, when a rounded value
// is on or within 1% of a bound (assertInterior).
export function commitAot(band: BandNumber, x: readonly number[]): Readonly<Record<string, number>> {
  const designators = BAND_AOT[band]
  if (x.length !== designators.length) throw new Error(`band ${band}: ${x.length} values for ${designators.length} designators`)
  const values = Object.fromEntries(designators.map((d, i) => [d, threeFigures(Math.exp(x[i]))]))
  assertInterior(values, AOT_LOW_OHMS, AOT_HIGH_OHMS)
  return values
}

// A record's per-condition residuals against CAT35_P57 (the result file's "residuals").
export function residuals(r: { readonly measures: LogRecord["measures"] }): readonly object[] {
  return r.measures.map((m) => {
    const t = CAT35_P57[m.condition]
    return {
      condition: m.condition, inputRms: m.inputRms,
      outputAcRms: m.outputAcRms, outputAcRange: t.outputAcRms, acResidual: acResidual(m.outputAcRms, t.outputAcRms),
      outputDc: m.outputDc, outputDcRange: t.outputDc, dcResidual: dcResidual(m.outputDc, t.outputDc),
      controlDc: m.controlDc, controlDcTarget: t.controlDc, controlDcError: m.controlDc - t.controlDc,
    }
  })
}
