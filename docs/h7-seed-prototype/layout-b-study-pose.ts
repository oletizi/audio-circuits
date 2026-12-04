/**
 * THE POSE TWO DRAWINGS WERE MADE AT, AND NOTHING ELSE. `./usb-c-access.ts` and `./seed-rotation/` drew the Daisy
 * Seed where layout B's socket rows put it (MC:253), and the owner answered them on 2026-12-02 by taking the Seed's
 * placement for himself (plan 2's amendment: "Then I will place the daisy seed by hand"). Their committed pictures are
 * the record of that exchange, so the scripts keep the pose they were drawn at, here, to stay reproducible.
 *
 * THIS IS NOT THE SEED'S POSE. The Seed's pose is the owner's, `ownerSocketPose()` in
 * `circuits/h7-seed-prototype/layout/owner-placement.ts`, recorded by plan 2 Task 6b. Nothing under `circuits/` or `tools/` may
 * import this file; `tests/circuits/h7-seed-prototype-layout-data.test.ts` holds that.
 *
 * The module outline is here for the same reason: ruling 4 reserved our own module's 55 x 55 outline at layout B's
 * sockets (CR-SEED-MODULE-OUTLINE, MC:212 reflected onto J1/J2), the rotation study drew it, and ruling 4 is now
 * withdrawn ("Ruling 4 withdrawn" in docs/h7-seed-prototype/decisions.md). It binds nothing.
 */
import { BOX } from "../../circuits/h7-seed-prototype/layout/box.ts"
import type { MechanicalVolume } from "../../circuits/h7-seed-prototype/layout/clearances.ts"
import { seedPinPosition, socketPoses, type SocketPose } from "../../circuits/h7-seed-prototype/layout/seed.ts"

/** J1 at layout B's rear socket row: J_MOD_A's body centre (56.18, 13.22) less 24.13 to pad 1 (MC:253). */
export const LAYOUT_B_STUDY_J1: SocketPose = { x: 32.05, y: 13.22, rotation: 270, side: "bottom" }

/** J1 and J2 at that pose, as the studies placed them. */
export const LAYOUT_B_STUDY_SOCKETS: readonly (SocketPose & { readonly ref: "J1" | "J2" })[] = (() => {
  const p = socketPoses(LAYOUT_B_STUDY_J1)
  return [{ ref: "J1", ...p.J1 }, { ref: "J2", ...p.J2 }]
})()

/** MC:212: our module's outline in the module frame, x -2.52..52.60, y -3.50..51.47, reflected onto J1/J2. */
const MODULE = { xMin: -2.52, xMax: 52.6, yMin: -3.5, yMax: 51.47 } as const
const pin1 = seedPinPosition(LAYOUT_B_STUDY_J1, 1)
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4
const box = { xMin: r4(pin1.x + MODULE.yMin), xMax: r4(pin1.x + MODULE.yMax), yMin: r4(pin1.y + MODULE.xMin), yMax: r4(pin1.y + MODULE.xMax) }

/** The withdrawn module-outline volume, exactly as the rotation study drew it. */
export const WITHDRAWN_MODULE_VOLUME: MechanicalVolume = {
  name: "module outline",
  polygon: [
    { x: box.xMin, y: box.yMin }, { x: box.xMax, y: box.yMin }, { x: box.xMax, y: box.yMax }, { x: box.xMin, y: box.yMax }, { x: box.xMin, y: box.yMin },
  ],
  zMin: BOX.z.backPlateCentreFace.value,
  zMax: BOX.z.underside.value,
  permits: ["J1", "J2"],
  source: "ruling 4 and CR-SEED-MODULE-OUTLINE as they stood for the rotation study; both withdrawn 2026-12-02 (decisions.md, \"Ruling 4 withdrawn\")",
}
