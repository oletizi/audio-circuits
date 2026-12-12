// The margin-pass selection rule (refit plan, operator decision 5). Per band, walk the margin
// ranking (largest worst-case AC margin, ties by compareCandidates, assertInterior skips) and
// take the first candidate whose shipped form passes the gate at all three conditions. The
// shipped form is measured by an injected evaluator (refit-shipped.ts is the real one).
import { CAT35_P57 } from "../../circuits/cat22/fit/cat35.ts"
import { withinPrintedRanges } from "../../circuits/cat22/fit/objective.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { keyString } from "./log.ts"
import { BANDS } from "./refit-artifact.ts"
import type { RefitSelection, SelectionBand, TriedCandidate } from "./refit-artifact.ts"
import { acMarginMv } from "./refit-margin.ts"
import { bandFromPick, loadRefitBand, rankCandidates, selectionHeader } from "./refit.ts"
import type { RefitPick } from "./refit.ts"
import { commitAot } from "./select.ts"

// Measures the card's shipped form for one band: the rounded values at the three conditions.
export type ShippedEvaluator = (band: BandNumber, values: Readonly<Record<string, number>>) => Promise<readonly Cat35Measure[]>

export interface PassWalk { readonly pick: RefitPick; readonly tried: readonly TriedCandidate[] }

export async function selectRefitPass(
  byStart: Parameters<typeof rankCandidates>[0], band: BandNumber, evaluate: ShippedEvaluator,
): Promise<PassWalk> {
  const skipped: { start: TriedCandidate["start"]; reason: string }[] = []
  const tried: TriedCandidate[] = []
  const seen = new Map<string, number>() // rounded values -> rank of the candidate that carried them
  let rank = 0
  for (const { start, record } of rankCandidates(byStart, "margin-pass")) {
    let values: Readonly<Record<string, number>>
    try {
      values = commitAot(band, record.key.x)
    } catch (e) {
      skipped.push({ start, reason: `${keyString(record.key)}: ${e instanceof Error ? e.message : String(e)}` })
      continue
    }
    const sameAs = seen.get(JSON.stringify(values))
    if (sameAs !== undefined) {
      skipped.push({ start, reason: `${keyString(record.key)}: the same 3 s.f. values as rank ${sameAs}` })
      continue
    }
    rank += 1
    seen.set(JSON.stringify(values), rank)
    const measures = await evaluate(band, values)
    const conditions = measures.map((m) => ({
      condition: m.condition, outputAcRms: m.outputAcRms, outputDc: m.outputDc, pass: withinPrintedRanges(m, CAT35_P57[m.condition]),
    }))
    const pass = conditions.length === 3 && conditions.every((c) => c.pass)
    tried.push({ rank, start, keyString: keyString(record.key), marginMv: acMarginMv(record.measures), values, conditions, pass })
    if (pass) return { pick: { band, chosen: record, start, skipped }, tried }
  }
  throw new Error(`band ${band}: no candidate passes when rounded (${tried.length} tried, ${skipped.length} skipped)`)
}

// Each log's sha256 must equal the digest anchor's (made under the full manifest check at
// digestCommit); the artifact records previousCommit, the artifact being replaced.
export interface PassOptions { readonly anchor: RefitSelection; readonly digestCommit: string; readonly previousCommit: string; readonly dcRecordCommit: string }

export async function selectAllPass(dir: string, options: PassOptions, evaluate: ShippedEvaluator): Promise<RefitSelection> {
  const bands: Record<string, SelectionBand> = {}
  for (const band of BANDS) {
    const pool = loadRefitBand(dir, band, options.anchor)
    const walk = await selectRefitPass(pool.byStart, band, evaluate)
    bands[String(band)] = bandFromPick(pool, walk.pick, walk.tried)
  }
  const how = "rule margin-pass: the first candidate in margin order whose 3 s.f. values and fitted FET pass the gate at every condition at the fitted DC record; " +
    `shipped forms measured at the CAT35_FITTED_DC of ${options.dcRecordCommit}; log digests checked against the artifact at ${options.digestCommit}`
  return { ...selectionHeader("margin-pass", how, { previousCommit: options.previousCommit, digestCommit: options.digestCommit, dcRecordCommit: options.dcRecordCommit }), bands }
}

// Measures again, with the evaluator (under the DC record the card now ships), every candidate
// that sat ahead of each band's pick, and records the figures. The pick is not changed: a
// candidate ahead that now passes is reported (stillFailing false) for the operator.
export async function reproduceAhead(selection: RefitSelection, evaluate: ShippedEvaluator): Promise<RefitSelection> {
  const bands: Record<string, SelectionBand> = {}
  for (const [key, band] of Object.entries(selection.bands)) {
    const tried = band.tried
    if (tried === undefined) throw new Error(`band ${key}: the selection has no tried list (rule margin-pass)`)
    const ahead: TriedCandidate[] = []
    for (const t of tried.filter((c) => !c.pass)) {
      const bandNumber = BANDS.find((b) => String(b) === key)
      if (bandNumber === undefined) throw new Error(`selection: band ${key} is not 1-4`)
      const conditions = (await evaluate(bandNumber, t.values)).map((m) => ({
        condition: m.condition, outputAcRms: m.outputAcRms, outputDc: m.outputDc, pass: withinPrintedRanges(m, CAT35_P57[m.condition]),
      }))
      ahead.push({ ...t, conditions, pass: conditions.length === 3 && conditions.every((c) => c.pass) })
    }
    bands[key] = { ...band, reproducedAtRegeneratedRecord: { ahead, stillFailing: ahead.every((t) => !t.pass) } }
  }
  return { ...selection, bands }
}
