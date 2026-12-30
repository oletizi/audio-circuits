/**
 * The "Body allowances" rows of a `BOM.md` (a board's, tools/bom/render.ts, and a set's,
 * tools/bom/render-set.ts): each line the board's bom.json gives a measured body allowance
 * (tools/bom/board-bom.ts `Allowance`), with the footprint's own body diameter beside the
 * allowed one and the measured reason, so a reader sees every widening the fit check
 * accepted and why. An allowance for a line the circuit no longer has is not a row: the
 * report names it as removed (tools/bom/report.ts).
 */
import type { BoardBom } from "./board-bom.ts"
import { footprintBodyDiameterMm } from "./fit.ts"
import { needsText } from "./needs-text.ts"
import { sortLines } from "./ordering.ts"
import type { BomLine } from "./types.ts"

export const ALLOWANCE_HEADER = ["Designators", "Needs", "Footprint D (mm)", "Allowed D (mm)", "Why"] as const

/** One row of cells per allowed line, in line order; empty when the board has none. */
export function allowanceCells(lines: readonly BomLine[], bom: BoardBom): readonly (readonly string[])[] {
  return sortLines(lines.filter((line) => bom.allowances[line.key] !== undefined)).map((line) => {
    const allowance = bom.allowances[line.key]
    const footprintMm = footprintBodyDiameterMm(line)
    if (allowance === undefined || footprintMm === undefined) {
      throw new Error(
        `allowanceCells: the allowance for "${line.key}" was not validated against its line before ` +
          "rendering. Call checkAllowances (tools/bom/report.ts) first, as tools/bom/run.ts does.",
      )
    }
    return [line.designators.join(", "), needsText(line), String(footprintMm), String(allowance.diameterMm), allowance.why]
  })
}
