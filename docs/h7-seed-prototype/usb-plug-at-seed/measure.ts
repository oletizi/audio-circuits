/**
 * Measures the Seed's right-angle USB-C plug, each cable turn at the owner's pose (CR-SEED-USB-RIGHT-ANGLE), against
 * the box and every part placed under the main board. Run it to re-derive every figure the ruling and the drawing
 * state:   bun docs/h7-seed-prototype/usb-plug-at-seed/measure.ts
 *
 * What each figure is, all in the box frame (box.ts: z = 0 at the main board's top face, up positive):
 * - wall: the volume's extent to a wall's inner face; positive is room left, negative is how far it runs past.
 * - back plate: the volume's lowest z to the back plate's inner face (z -20.3); INFORMATION ONLY, because the back
 *   plate is off whenever a plug is in (G321, "the box will not be closed when i plug in the daisy usb").
 * - board underside: room between the volume's top and the main board's underside (z -1.6).
 * - a part: the volumes as axis-aligned boxes against the part's body box, its F.Fab plan bounds read from the
 *   committed board (`../pot-legs-at-seed/parts-data.ts`, cross-checked by pcbnew) from the underside down by its
 *   PART_HEIGHTS `above`. Apart: the straight-line gap between the boxes. Overlapping: the shared box.
 * Parts: every anchored underside part (J3, J4, J5, J6, J7, J16, K1, K2), the owner-placed sockets J1 and J2, the hung
 * boards (each outline from the underside down to the hung board's underside less the 1.4 lead trim, so its standoffs,
 * switch and leads are inside), the Seed's own board and chip side (its receptacle excluded: the plug is mated to it),
 * and its debug cable connector. Top-face parts stand above the board and are not under the plug.
 */
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { refuseOpen } from "../../../circuits/h7-seed-prototype/layout/open-at-board-depth.ts"
import { LEAD_TRIM, PART_HEIGHTS } from "../../../circuits/h7-seed-prototype/layout/heights.ts"
import { FSW1_OUTLINE, FSW2_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { OWNER_SEED_VOLUMES, ownerSocketPose } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import type { Point } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { SEED, seedToBox } from "../../../circuits/h7-seed-prototype/layout/seed.ts"
import { boardBlocks, cableTurns, rightAnglePlugEnvelope, type BoxDirection } from "../../../circuits/h7-seed-prototype/layout/usb-plug.ts"
import type { MechanicalVolume } from "../../../circuits/h7-seed-prototype/layout/clearances.ts"
import { bodyOf, fpidOf, need } from "../pot-legs-at-seed/parts-data.ts"

export interface Box3 { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number; readonly zMin: number; readonly zMax: number }
export interface Obstacle { readonly name: string; readonly box: Box3 }
export interface Contact { readonly obstacle: string; readonly gap: number; readonly overlap?: Box3 }
export interface TurnResult {
  readonly turn: BoxDirection
  readonly blocked?: string
  readonly volumes: readonly { readonly name: string; readonly box: Box3 }[]
  readonly envelope: Box3
  readonly walls: { readonly left: number; readonly right: number; readonly rear: number; readonly front: number }
  readonly backPlate: number
  readonly boardUnderside: number
  readonly contacts: readonly Contact[]
}

export const box3 = (v: MechanicalVolume): Box3 => ({
  xMin: Math.min(...v.polygon.map((p) => p.x)), xMax: Math.max(...v.polygon.map((p) => p.x)),
  yMin: Math.min(...v.polygon.map((p) => p.y)), yMax: Math.max(...v.polygon.map((p) => p.y)), zMin: v.zMin, zMax: v.zMax,
})
const planBox = (poly: readonly Point[], zMin: number, zMax: number): Box3 => ({
  xMin: Math.min(...poly.map((p) => p.x)), xMax: Math.max(...poly.map((p) => p.x)), yMin: Math.min(...poly.map((p) => p.y)), yMax: Math.max(...poly.map((p) => p.y)), zMin, zMax,
})

const UNDER = BOX.z.underside.value
const underPart = (ref: string): Obstacle => {
  const b = bodyOf(ref).body
  const h = need(PART_HEIGHTS[fpidOf(ref)], `PART_HEIGHTS for ${ref} (${fpidOf(ref)})`).above
  return { name: ref, box: { ...b, zMin: UNDER - h, zMax: UNDER } }
}
// CR-SEED-HUNG-STANDOFF's stack was chosen for a board 10.7 below the panel; at this prototype's 8.4
// (CR-SEED-BOARD-DEPTH) the hung boards' z is an open owner question, so this study refuses rather than measure the
// plug against hung boards at a height nobody chose. Its committed findings are those of the 10.7 board.
const HUNG_TOP: number = refuseOpen("hungStack", "docs/h7-seed-prototype/usb-plug-at-seed/measure.ts (the hung boards' z)")
const HUNG_FLOOR = HUNG_TOP - BOX.boardThickness.value - LEAD_TRIM.general.value
const j1 = ownerSocketPose()
const seedBoard = (() => {
  const a = seedToBox(j1, { x: 0, y: 0, z: 0 })
  const b = seedToBox(j1, { x: SEED.board.width, y: SEED.board.length, z: SEED.tallestZ.value })
  return { xMin: Math.min(a.x, b.x), xMax: Math.max(a.x, b.x), yMin: Math.min(a.y, b.y), yMax: Math.max(a.y, b.y), zMin: Math.min(a.z, b.z), zMax: Math.max(a.z, b.z) }
})()
const debug = need(OWNER_SEED_VOLUMES.find((v) => v.name === "debug cable connector"), 'the "debug cable connector" volume')

export const OBSTACLES: readonly Obstacle[] = [
  ...["J3", "J4", "J5", "J6", "J7", "J16", "K1", "K2", "J1", "J2"].map(underPart),
  { name: "FSW1 hung board", box: planBox(FSW1_OUTLINE, HUNG_FLOOR, UNDER) },
  { name: "FSW2 hung board", box: planBox(FSW2_OUTLINE, HUNG_FLOOR, UNDER) },
  { name: "Seed board and chip side", box: seedBoard },
  { name: "Seed debug cable connector", box: box3(debug) },
]

const sep = (a0: number, a1: number, b0: number, b1: number): number => Math.max(0, b0 - a1, a0 - b1)
export function contact(a: Box3, b: Box3, name: string): Contact {
  const [sx, sy, sz] = [sep(a.xMin, a.xMax, b.xMin, b.xMax), sep(a.yMin, a.yMax, b.yMin, b.yMax), sep(a.zMin, a.zMax, b.zMin, b.zMax)]
  const inside = (lo: number, hi: number): boolean => hi - lo > 1e-9
  const o = { xMin: Math.max(a.xMin, b.xMin), xMax: Math.min(a.xMax, b.xMax), yMin: Math.max(a.yMin, b.yMin), yMax: Math.min(a.yMax, b.yMax), zMin: Math.max(a.zMin, b.zMin), zMax: Math.min(a.zMax, b.zMax) }
  if (inside(o.xMin, o.xMax) && inside(o.yMin, o.yMax) && inside(o.zMin, o.zMax)) return { obstacle: name, gap: 0, overlap: o }
  return { obstacle: name, gap: Math.hypot(sx, sy, sz) }
}

export function measure(turn: BoxDirection): TurnResult {
  const vols = rightAnglePlugEnvelope(j1, turn).map((v) => ({ name: v.name, box: box3(v) }))
  const env: Box3 = {
    xMin: Math.min(...vols.map((v) => v.box.xMin)), xMax: Math.max(...vols.map((v) => v.box.xMax)), yMin: Math.min(...vols.map((v) => v.box.yMin)),
    yMax: Math.max(...vols.map((v) => v.box.yMax)), zMin: Math.min(...vols.map((v) => v.box.zMin)), zMax: Math.max(...vols.map((v) => v.box.zMax)),
  }
  const contacts = OBSTACLES.map((o) => {
    const each = vols.map((v) => contact(v.box, o.box, o.name))
    const hit = each.find((c) => c.overlap !== undefined)
    return hit ?? each.reduce((m, c) => (c.gap < m.gap ? c : m))
  })
  const blocked = boardBlocks(j1, turn)
  return {
    turn, ...(blocked === undefined ? {} : { blocked }), volumes: vols, envelope: env,
    walls: { left: env.xMin - 0, right: BOX.insideX.value - env.xMax, rear: env.yMin - 0, front: BOX.insideY.value - env.yMax },
    backPlate: env.zMin - BOX.z.backPlateCentreFace.value,
    boardUnderside: UNDER - env.zMax,
    contacts,
  }
}

export const RESULTS: readonly TurnResult[] = cableTurns(j1).map(measure)

const f2 = (v: number): string => v.toFixed(2)
export const describeContact = (c: Contact): string =>
  c.overlap === undefined ? `${c.obstacle} ${f2(c.gap)} clear`
    : `${c.obstacle} OVERLAP x ${f2(c.overlap.xMin)}..${f2(c.overlap.xMax)} y ${f2(c.overlap.yMin)}..${f2(c.overlap.yMax)} z ${f2(c.overlap.zMin)}..${f2(c.overlap.zMax)}`

if (import.meta.main) {
  for (const r of RESULTS) {
    console.log(`\n== cable ${r.turn}${r.blocked === undefined ? "" : `  BLOCKED: ${r.blocked}`}`)
    for (const v of r.volumes) console.log(`  ${v.name}: x ${f2(v.box.xMin)}..${f2(v.box.xMax)} y ${f2(v.box.yMin)}..${f2(v.box.yMax)} z ${f2(v.box.zMin)}..${f2(v.box.zMax)}`)
    console.log(`  walls (room, negative = past the inner face): left ${f2(r.walls.left)} right ${f2(r.walls.right)} rear ${f2(r.walls.rear)} front ${f2(r.walls.front)}`)
    console.log(`  back plate (information only, G321): lowest z ${f2(r.envelope.zMin)}, ${f2(r.backPlate)} from its inner face z ${BOX.z.backPlateCentreFace.value}`)
    console.log(`  main board underside: ${f2(r.boardUnderside)} (negative = above it)`)
    for (const c of [...r.contacts].sort((a, b) => a.gap - b.gap)) console.log(`  ${describeContact(c)}`)
  }
}
