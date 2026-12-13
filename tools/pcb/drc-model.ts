/**
 * THE MODEL CHECK'S FINDINGS AS DRC REPORT ITEMS, for `runDrc`'s model-parity mode (`./drc.ts`, plan 2 Task 9).
 *
 * In that mode KiCad runs WITHOUT `--schematic-parity`, so the report KiCad writes carries `"schematic_parity": []`,
 * which is the shape of a parity check that found nothing. It is not kept: the slot is filled with the model check's
 * findings instead (`./board-model-check.ts`), each one an item of type `model_parity` at severity `error`, so anything
 * that counts parity findings - `verdictOf`, the run's checks - counts the model's, and a board that breaks the model
 * fails through the same slot a board that breaks the schematic does.
 */
import type { ModelCheck } from "./board-model-check.ts"
import type { ReportItem } from "./drc-report.ts"

export const MODEL_PARITY_TYPE = "model_parity"

const item = (description: string): ReportItem => ({ description, severity: "error", type: MODEL_PARITY_TYPE })

/** Every finding of a model check, one report item each. */
export function modelFindingsAsItems(check: ModelCheck): readonly ReportItem[] {
  return [
    ...check.missingParts.map((ref) => item(`${ref}: in the model, not on the board`)),
    ...check.extraParts.map((ref) => item(`${ref}: on the board, not in the model`)),
    ...check.footprintMismatches.map((m) => item(`${m.ref}: footprint ${m.board} on the board, ${m.model} in the model`)),
    ...check.missingPads.map((p) => item(`${p.ref} pad ${p.pad}: in the model's footprint, not on the board's`)),
    ...check.extraPads.map((p) => item(`${p.ref} pad ${p.pad}: on the board's footprint, not in the model's`)),
    ...check.padNetMismatches.map((p) => item(`${p.ref} pad ${p.pad}: on board net "${p.board}", which is not the board net of model net "${p.model}"`)),
    ...check.ncConnected.map((p) => item(`${p.ref} pad ${p.pad}: NC in the model, on net "${p.net}" on the board`)),
    ...check.exemptPadsNetted.map((p) => item(`${p.ref} pad "${p.pad}": excused from the model's pins, yet on net "${p.net}"`)),
  ]
}
