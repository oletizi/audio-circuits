/**
 * WRITE A BOARD'S FIXED GEOMETRY ONTO IT, in place (`./pcb-geometry-cli.ts` is the command; this is the work):
 * 0. the board-only footprints this step wrote before are removed (`./place-board-only.ts`), so pcbnew never sees,
 *    parks or re-spells them;
 * 1. footprint Edge.Cuts graphics stripped, anchors placed and locked, every other footprint parked off the board,
 *    unlocked (`./place-anchors.ts` `footprintGeometry`, one pcbnew pass, checked off the written file) - except the
 *    `ownerPlaced` footprints, which a person placed by hand: never moved, locked or parked, and checked before step 0
 *    so a board on which one has moved is refused with nothing written;
 * 2. the outline polygon as the board's only top-level Edge.Cuts shape besides the holes and cut-outs
 *    (`./board-outline.ts`);
 * 3. the keep-outs as rule areas, the routed holes as Edge.Cuts circles and the cut-outs as Edge.Cuts polygons
 *    (`./place-keepouts.ts`), and the board-only footprints, locked (`./place-board-only.ts`).
 * The anchors are re-checked after the text edits of 2 and 3 before the board is written. Running it again on its own
 * output writes the same bytes, and a changed anchor moves only that footprint
 * (`integration/circuits/h7-seed-prototype-geometry.test.ts` holds both on the h7 Seed prototype's board).
 *
 * THE PARKED BLOCK IS NOT A PLACEMENT. It puts the footprints nobody has placed yet where a person can pick them
 * from: 10 mm right of `parkOrigin`, level with it, in rows 150 mm wide, 2 mm apart. Those figures are
 * presentation, not criteria; nothing grades a parked part.
 */
import fs from "node:fs"
import { withOutlinePolygon } from "./board-outline.ts"
import { derivedUuid, type BoardGeometry } from "./board-geometry.ts"
import { anchorMismatches, footprintGeometry, ownerPlacedMismatches, requireOwnerPlaced } from "./place-anchors.ts"
import { withBoardOnly, withoutBoardOnly } from "./place-board-only.ts"
import { withKeepouts } from "./place-keepouts.ts"

export const PARK = { margin: 10, width: 150, gap: 2 } as const

export interface GeometryWritten {
  readonly stripped: readonly { readonly ref: string; readonly count: number }[]
  readonly parked: readonly string[]
  readonly outlineReplaced: number
  readonly ruleAreas: number
  readonly holes: number
  readonly cutouts: number
  readonly boardOnly: number
}

/** `libraries`: the board's `projectLibraries`, nickname to `.pretty` directory, for the board-only footprints. */
export function writeBoardGeometry(
  board: string,
  basename: string,
  geometry: BoardGeometry,
  libraries: Readonly<Record<string, string>>,
): GeometryWritten {
  const ownerPlaced = geometry.ownerPlaced ?? []
  const original = fs.readFileSync(board, "utf8")
  // Before step 0 writes anything: a board on which a hand-placed part has moved is refused untouched.
  requireOwnerPlaced(original, board, geometry.anchors, ownerPlaced)
  const bare = withoutBoardOnly(original, board, geometry.boardOnlyFootprints)
  if (bare.removed > 0) fs.writeFileSync(board, bare.text)
  const footprints = footprintGeometry(board, geometry.anchors, {
    parkFirst: geometry.parkFirst, outlineRight: geometry.parkOrigin.x, outlineTop: geometry.parkOrigin.y, ...PARK,
  }, ownerPlaced)
  const outline = withOutlinePolygon(fs.readFileSync(board, "utf8"), board, geometry.outline, derivedUuid(`outline:${basename}`))
  const keepouts = withKeepouts(outline.text, board, geometry.keepouts, geometry.holes, geometry.cutouts)
  const text = withBoardOnly(keepouts.text, board, geometry.boardOnlyFootprints, libraries)
  const problems = [...anchorMismatches(text, board, geometry.anchors), ...ownerPlacedMismatches(text, board, ownerPlaced)]
  if (problems.length > 0) throw new Error(`${board}: the outline and keep-out edits disturbed an anchor; the text edits were not written.\n  ${problems.join("\n  ")}`)
  fs.writeFileSync(board, text)
  return {
    stripped: footprints.stripped, parked: footprints.parked, outlineReplaced: outline.replaced, ruleAreas: keepouts.ruleAreas,
    holes: keepouts.holes, cutouts: keepouts.cutouts, boardOnly: geometry.boardOnlyFootprints.length,
  }
}
