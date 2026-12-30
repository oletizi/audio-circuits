/**
 * What `make bom` adds to its refusal of a bom.json select has not yet written (final review M8):
 * the refusal says "run make select", and when select would itself refuse - a line with no
 * qualifying candidate at any site - sending the reader there alone sends them the wrong way. So the
 * same offline selection select starts from is built here, and each line it would refuse is named
 * with its reason. Nothing is written and no supplier is asked; no board is named here.
 */
import { parseBoardBomForSelect } from "./board-bom.ts"
import type { BoardInputs } from "./board-inputs.ts"
import { buildSelection, type BoardSelectionInput } from "./selection.ts"

/** Lines select would refuse for want of a candidate, as refusal text; empty when there are none. */
export function selectWouldRefuse(raw: unknown, inputs: BoardInputs, bomFile: string): readonly string[] {
  const draft = parseBoardBomForSelect(raw, bomFile)
  const input: BoardSelectionInput = {
    board: inputs.name, lines: inputs.lines, requirements: inputs.requirements,
    excluded: new Set(draft.excluded.map((exclusion) => exclusion.line)), allowances: draft.allowances,
    pins: draft.pins, extras: draft.extras, where: bomFile,
  }
  const { empty } = buildSelection([input], inputs.catalog, new Set(), inputs.exists)
  if (empty.length === 0) return []
  return [
    `make select will refuse this board too, until each of these ${empty.length} line(s) has a qualifying part - add one ` +
      "to parts/ (the part researcher), or settle any open question behind the line's requirement first:",
    ...empty.map((line) => `  - ${line.lineId}: ${line.why}`),
  ]
}
