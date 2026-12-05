/**
 * Dumps the h7 Seed prototype's layout data (box, outlines, anchors with footprints, Seed pins and placement,
 * volumes, part heights) to JSON, for the STEP assembly scripts beside it (build-pcb.py, assemble.py).
 * Usage: bun docs/h7-seed-prototype/assembly/dump-layout.ts <out.json>
 *
 * The Seed and its sockets J1/J2 are placed at the OWNER'S pose (`ownerSocketPose()` in
 * circuits/h7-seed-prototype/layout/owner-placement.ts), which plan 2 Task 6b read back from the board they placed by
 * hand.
 */
import { writeFileSync } from "node:fs"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { MAIN_OUTLINE, FSW1_OUTLINE, FSW2_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { ANCHORS } from "../../../circuits/h7-seed-prototype/layout/anchors.ts"
import { SEED, SEED_SEATED, seedPinPosition, seedPlacement, seedToBox, socketPoses } from "../../../circuits/h7-seed-prototype/layout/seed.ts"
import { ownerSocketPose } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { FIXED_VOLUMES, seedVolumes } from "../../../circuits/h7-seed-prototype/layout/clearances.ts"
import { PART_HEIGHTS, OPEN_HEIGHTS } from "../../../circuits/h7-seed-prototype/layout/heights.ts"
import { CHOSEN_BUILD, STANDOFF, STANDOFF_POSITIONS } from "../../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { refuseOpen } from "../../../circuits/h7-seed-prototype/layout/open-at-board-depth.ts"
import { DESIGNATORS } from "../../../circuits/h7-seed-prototype/designators.ts"
import { h7SeedPrototype } from "../../../circuits/h7-seed-prototype/board.ts"

const out = process.argv[2]
if (out === undefined) throw new Error("usage: dump-layout.ts <out.json>")

const network = h7SeedPrototype()
const byRef = new Map<string, string>()
for (const c of network.components) {
  const ref = DESIGNATORS[c.id]
  if (ref === undefined) throw new Error(`no designator for ${c.id}`)
  if (c.part === undefined) throw new Error(`component ${c.id} (${ref}) has no part, so no footprint to place; give it one in the board model`)
  const fp = c.part.footprint
  if (fp === undefined) throw new Error(`component ${c.id} (${ref}) has no footprint; assign one in the board model`)
  byRef.set(ref, fp)
}

const j1 = ownerSocketPose()
const sockets = socketPoses(j1)
const anchors = [...ANCHORS, { ref: "J1", ...sockets.J1, source: sockets.source }, { ref: "J2", ...sockets.J2, source: sockets.source }]
  .map((a) => ({ ...a, footprint: byRef.get(a.ref) ?? null }))
// The hung boards' z came from CR-SEED-HUNG-STANDOFF's stack, chosen for a board 10.7 below the panel. At this
// prototype's 8.4 (CR-SEED-BOARD-DEPTH) the stack is an open owner question, so the assembly is not dumped at a height
// nobody chose: it refuses here, before anything is written.
const hungTopZ: number = refuseOpen("hungStack", "docs/h7-seed-prototype/assembly/dump-layout.ts (the hung boards' z for the 3D assembly)")
const undersideZ = BOX.z.underside.value

const seedUsbMouth = seedToBox(j1, { x: (SEED.usbC.xMin + SEED.usbC.xMax) / 2, y: SEED.usbC.yMin, z: (SEED.usbC.zMin + SEED.usbC.zMax) / 2 })

writeFileSync(out, JSON.stringify({
  box: BOX,
  outlines: { main: MAIN_OUTLINE, fsw1: FSW1_OUTLINE, fsw2: FSW2_OUTLINE },
  anchors,
  footprintsByRef: Object.fromEntries(byRef),
  seed: {
    model: SEED,
    seated: SEED_SEATED,
    placement: seedPlacement(j1),
    pin1: seedPinPosition(j1, 1),
    pin20: seedPinPosition(j1, 20),
    pin21: seedPinPosition(j1, 21),
    pin40: seedPinPosition(j1, 40),
    usbMouth: seedUsbMouth,
  },
  volumes: [...FIXED_VOLUMES, ...seedVolumes(j1)],
  heights: PART_HEIGHTS,
  openHeights: OPEN_HEIGHTS,
  hung: { build: CHOSEN_BUILD, standoff: STANDOFF, topZ: hungTopZ, undersideZ: hungTopZ - BOX.boardThickness.value, standoffPositions: STANDOFF_POSITIONS },
}, null, 2))
console.log(`wrote ${out}: ${anchors.length} anchors`)
