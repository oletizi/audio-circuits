/**
 * The h7 Seed prototype's layout data as the PCB tooling's layout runner and box view take it (plan 2 Task 8):
 * `drafted/h7-seed-prototype/h7-seed-prototype/pcb-board.json` names this module as `layoutData`, and
 * `tools/pcb/layout-data.ts` reads `LAYOUT_DATA_SOURCE` from it.
 *
 * Nothing here is a new figure: every value is an export of the module that owns it, gathered so one board key reaches
 * them all.
 * - `volumes`: the footswitch collars (`FIXED_VOLUMES`, `./clearances.ts`) and the Seed's own volumes at the owner's
 *   pose (`OWNER_SEED_VOLUMES`, `./owner-placement.ts`). NOT the USB plug's (`OWNER_USB_PLUG_OPTIONS`): since G325
 *   (docs/known-gaps.md, "you should stop worrying about the usb plug.") nothing refuses or reports a layout for the
 *   plug, so it is not a constraint and the box view does not draw it as one.
 * - `outlines`: the Seed's board plan at the owner's pose (SM:64, 18.00 x 51.15, placed with `seedToBox` as
 *   `seedVolumes` places it).
 * - `heights`: `PART_HEIGHTS`, `OPEN_HEIGHTS` and `LEAD_TRIM` (`./heights.ts`), and what plan 2 Task 9's height check
 *   (tools/pcb/height-check.ts, its fields in tools/pcb/height-rules.ts) reads beside them, each transcribed from the
 *   ruling or document its source names (`HEIGHT_CHECK_DATA`, `./height-check-data.ts`).
 * - `box`: `BOX` (`./box.ts`), its inside plan, and the boss centres and corner allowances derived from it.
 * - `population`: the population manifest (`MANIFEST`, `../manifest.ts`).
 */
import { BOX, bossCentres, cornerAllowances } from "./box.ts"
import { HEIGHT_CHECK_DATA } from "./height-check-data.ts"
import { FIXED_VOLUMES } from "./clearances.ts"
import { LEAD_TRIM, OPEN_HEIGHTS, PART_HEIGHTS } from "./heights.ts"
import { OWNER_SEED_VOLUMES, ownerSocketPose } from "./owner-placement.ts"
import { SEED, seedToBox } from "./seed.ts"
import { MANIFEST } from "../manifest.ts"
import type { LayoutData } from "../../../tools/pcb/layout-data.ts"

const seedPlan = (): LayoutData["outlines"][number] => {
  const j1 = ownerSocketPose()
  const { width, length } = SEED.board
  const corners = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: length }, { x: 0, y: length }, { x: 0, y: 0 }]
  return {
    name: "Daisy Seed",
    polygon: corners.map((c) => {
      const p = seedToBox(j1, { ...c, z: 0 })
      return { x: Math.round(p.x * 1e4) / 1e4, y: Math.round(p.y * 1e4) / 1e4 }
    }),
    source: `SM:64 (the Seed's board, ${width} x ${length}) at the owner's J1 pose (${j1.x}, ${j1.y}, ${j1.rotation}, ${j1.side}), owner-placement.ts`,
  }
}

export const LAYOUT_DATA_SOURCE: Readonly<Record<"panel", LayoutData>> = {
  panel: {
    volumes: [...FIXED_VOLUMES, ...OWNER_SEED_VOLUMES],
    outlines: [seedPlan()],
    box: {
      inside: { xMin: 0, xMax: BOX.insideX.value, yMin: 0, yMax: BOX.insideY.value },
      bosses: bossCentres(),
      cornerAllowances: cornerAllowances(),
      data: BOX,
    },
    heights: { partHeights: PART_HEIGHTS, openHeights: OPEN_HEIGHTS, leadTrim: LEAD_TRIM, ...HEIGHT_CHECK_DATA },
    population: MANIFEST,
  },
}
