// refit.ts --publish: writes the refit result file from the selection artifact and the previous
// result. It recomputes nothing from the logs: the values, residuals and shape check come from
// the selection's chosen records.
import { readFileSync, writeFileSync } from "node:fs"
import { BAND_AOT } from "../../circuits/cat22/fit/cat35.ts"
import { CAT35_FIT_FIXTURE, CAT35_RUN } from "../../circuits/cat22/fit/cat35-harness.ts"
import { refineFet } from "./evidence.ts"
import { BANDS, isObj, member, readSelection, REFIT_IDSS_MA } from "./refit-artifact.ts"
import type { RefitSelection } from "./refit-artifact.ts"
import { commitAot, residuals } from "./select.ts"
import { shapeCheck } from "./shape.ts"

const BASIS = "docs/cat22/band2-evidence.md; docs/superpowers/plans/2026-12-10-cat22-refit.md"
const threeFigures = (v: number): number => Number(v.toPrecision(3))
const ORIGINAL_FIELDS = ["fet", "bands", "stages", "grid", "convergence"] as const

// The selection must cover bands 1-4 and name the FET the refit is at.
function checkComplete(selection: RefitSelection, path: string): void {
  const missing = BANDS.filter((b) => selection.bands[String(b)] === undefined)
  if (missing.length > 0) throw new Error(`${path}: the selection lacks band ${missing.join(", ")}`)
  const extra = Object.keys(selection.bands).filter((k) => !BANDS.some((b) => String(b) === k))
  if (extra.length > 0) throw new Error(`${path}: the selection has unknown band ${extra.join(", ")}`)
  const fet = refineFet(REFIT_IDSS_MA)
  const f = selection.fet
  if (f.vto !== fet.vto || f.beta !== fet.beta || f.idss !== REFIT_IDSS_MA / 1000) {
    throw new Error(`${path}: the selection's FET is not VTO ${fet.vto} V, IDSS ${REFIT_IDSS_MA} mA`)
  }
}

function readPrevious(path: string): Readonly<Record<string, unknown>> {
  const raw: unknown = JSON.parse(readFileSync(path, "utf-8"))
  if (!isObj(raw)) throw new Error(`${path}: not an object`)
  if ("refit" in raw) throw new Error(`${path}: the previous result already carries a refit field; publishing over it would lose the original fit`)
  for (const name of ORIGINAL_FIELDS) member(raw, name, path)
  return raw
}

export function publishRefit(selectionPath: string, previousPath: string, outPath: string): void {
  const selection = readSelection(selectionPath)
  checkComplete(selection, selectionPath)
  const previous = readPrevious(previousPath)
  const bands: Record<string, object> = {}
  const refit: Record<string, object> = {}
  for (const band of BANDS) {
    const s = selection.bands[String(band)]
    if (s === undefined) throw new Error(`${selectionPath}: the selection lacks band ${band}`)
    const x = s.chosen.x
    bands[band] = {
      designators: BAND_AOT[band], x, ohms: x.map(Math.exp), values: commitAot(band, x),
      cost: s.chosen.cost, violation: s.chosen.violation, feasible: s.chosen.feasible,
      ...(s.chosen.marginMv === undefined ? {} : { acMarginMv: s.chosen.marginMv }),
      evaluations: s.starts[s.chosen.start].evaluations, residuals: residuals(s.chosen),
      shape: shapeCheck(s.chosen.measures), shapeInfluence: false,
    }
    refit[band] = {
      chosenStart: s.chosen.start, chosenKey: s.chosen.keyString, skipped: s.skipped,
      ...(s.tried === undefined ? {} : { tried: s.tried }),
      ...(s.reproducedAtRegeneratedRecord === undefined ? {} : { reproducedAtRegeneratedRecord: s.reproducedAtRegeneratedRecord }),
      starts: Object.fromEntries(Object.entries(s.starts).map(([start, m]) => [start, { converged: m.converged, evaluations: m.evaluations, bestViolation: m.bestViolation }])),
    }
  }
  const result = {
    note: `Simulated: the Cat. 35 fit refit at VTO -3 V, IDSS 1.5 mA (docs/cat22/band2-evidence.md); selection rule ${selection.rule ?? "cost"}. Optimizer doubles; values are rounded to 3 significant figures.`,
    fixture: CAT35_FIT_FIXTURE, run: CAT35_RUN,
    fet: { chosen: selection.fet, rounded: { vto: threeFigures(selection.fet.vto), beta: threeFigures(selection.fet.beta) } },
    bands,
    refit: {
      basis: BASIS, ...(selection.rule === undefined ? {} : { rule: selection.rule }),
      ...(selection.previousCommit === undefined ? {} : { previousCommit: selection.previousCommit }),
      ...(selection.dcRecordCommit === undefined ? {} : { dcRecordCommit: selection.dcRecordCommit }),
      ...(selection.digestCommit === undefined ? {} : { digestCommit: selection.digestCommit }), bands: refit,
    },
    originalFit: Object.fromEntries(ORIGINAL_FIELDS.map((name) => [name, previous[name]])),
  }
  writeFileSync(outPath, JSON.stringify(result, null, 2) + "\n")
}
