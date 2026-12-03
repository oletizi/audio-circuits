/**
 * WRITE A BOARD'S FIXED GEOMETRY ONTO IT, in place (`./pcb-geometry-cli.ts` is the command; this is the work):
 * 1. footprint Edge.Cuts graphics stripped, anchors placed and locked, every other footprint parked off the board,
 *    unlocked (`./place-anchors.ts` `footprintGeometry`, one pcbnew pass, checked off the written file);
 * 2. the outline polygon as the board's only top-level Edge.Cuts shape besides the holes (`./board-outline.ts`);
 * 3. the keep-outs as rule areas and the holes as Edge.Cuts circles (`./place-keepouts.ts`).
 * The anchors are re-checked after the text edits of 2 and 3 before the board is written. Running it again on its own
 * output writes the same bytes, and a changed anchor moves only that footprint
 * (`tests/circuits/h7-seed-prototype-geometry.test.ts` holds both on the h7 Seed prototype's main board).
 *
 * THE PARKED BLOCK IS NOT A PLACEMENT. It puts the footprints nobody has placed yet where a person can pick them
 * from: 10 mm right of the outline, level with its top, in rows 150 mm wide, 2 mm apart. Those figures are
 * presentation, not criteria; nothing grades a parked part.
 */
import fs from "node:fs"
import { withOutlinePolygon } from "./board-outline.ts"
import { derivedUuid, type BoardGeometry } from "./board-geometry.ts"
import { anchorMismatches, footprintGeometry } from "./place-anchors.ts"
import { withKeepouts } from "./place-keepouts.ts"

export const PARK = { margin: 10, width: 150, gap: 2 } as const

export interface GeometryWritten {
  readonly stripped: readonly { readonly ref: string; readonly count: number }[]
  readonly parked: readonly string[]
  readonly outlineReplaced: number
  readonly ruleAreas: number
  readonly holes: number
}

export function writeBoardGeometry(board: string, basename: string, geometry: BoardGeometry): GeometryWritten {
  const xs = geometry.outline.map((p) => p.x)
  const ys = geometry.outline.map((p) => p.y)
  const footprints = footprintGeometry(board, geometry.anchors, {
    parkFirst: geometry.parkFirst, outlineRight: Math.max(...xs), outlineTop: Math.min(...ys), ...PARK,
  })
  const outline = withOutlinePolygon(fs.readFileSync(board, "utf8"), board, geometry.outline, derivedUuid(`outline:${basename}`))
  const keepouts = withKeepouts(outline.text, board, geometry.keepouts, geometry.holes)
  const problems = anchorMismatches(keepouts.text, board, geometry.anchors)
  if (problems.length > 0) throw new Error(`${board}: the outline and keep-out edits disturbed an anchor; the text edits were not written.\n  ${problems.join("\n  ")}`)
  fs.writeFileSync(board, keepouts.text)
  return { stripped: footprints.stripped, parked: footprints.parked, outlineReplaced: outline.replaced, ruleAreas: keepouts.ruleAreas, holes: keepouts.holes }
}
