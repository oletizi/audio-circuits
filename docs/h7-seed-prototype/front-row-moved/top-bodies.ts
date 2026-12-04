/**
 * Top-face part bodies a turned or moved pot's metal could meet, for ./turns.ts. Each body is its footprint's F.Fab
 * bounds (the library file on disk, `readFootprintGeometry`) placed at the board's own pose (`poseOf`, read from the
 * committed board), with its height above the top face from heights.ts `heightOf`. A part whose height is OPEN there is
 * kept with height undefined and judged as reaching every pot part, since no figure for it exists.
 * Only parts placed inside the box and on the top face are read; the pots themselves are not bodies here.
 */
import { defaultFootprintDir, defaultKicadCli } from "../../../lib/kicad/install.ts"
import { footprintFilePath } from "../../../lib/kicad/footprint-pads.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../../circuits/h7-seed-prototype/footprint-library.ts"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { readFootprintGeometry } from "../../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { heightOf } from "../../../circuits/h7-seed-prototype/layout/heights.ts"
import { placeRect, type Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { poseOf } from "../pot-legs-at-seed/parts-data.ts"
import { MAIN_PADS, MOVED_REFS } from "./measure.ts"

export interface TopBody { readonly ref: string; readonly fpid: string; readonly rect: Rect; readonly height: number | undefined; readonly open: string }
const FP_DIR = defaultFootprintDir(defaultKicadCli())
const inBox = (x: number, y: number): boolean => x >= 0 && x <= BOX.insideX.value && y >= 0 && y <= BOX.insideY.value
/**
 * Footprints with no F.Fab drawing: the panel's mouse-bite tabs (a board feature, nothing above the board) and the
 * hung boards' mounting holes, whose screw head sits on the Ø7.0 washer pad; that pad's copper is in the copper checks.
 */
const NOT_BODIES = /:(MouseBite_|MountingHole_)/
const refs = [...new Set(MAIN_PADS.filter((p) => p.side === "top" && !p.ref.startsWith("RV") && !NOT_BODIES.test(p.fpid) && inBox(p.at.x, p.at.y)).map((p) => p.ref))]
function heightOrOpen(fpid: string): { readonly height: number | undefined; readonly open: string } {
  try {
    return { height: heightOf(fpid).above, open: "" }
  } catch (e) {
    return { height: undefined, open: e instanceof Error ? e.message : String(e) }
  }
}
/** Every placed top-face body. Front-row buttons move with the row; ./turns.ts shifts them. */
export const TOP_BODIES: readonly TopBody[] = refs.map((ref) => {
  const pad = MAIN_PADS.find((p) => p.ref === ref)
  if (pad === undefined) throw new Error(`top-bodies.ts: ${ref} has no pad`)
  const geo = readFootprintGeometry(footprintFilePath(pad.fpid, FP_DIR, PROJECT_FOOTPRINT_LIBRARIES))
  return { ref, fpid: pad.fpid, rect: placeRect(poseOf(ref), geo.fabBounds), ...heightOrOpen(pad.fpid) }
})
export const movesWithFront = (ref: string): boolean => MOVED_REFS.has(ref)
