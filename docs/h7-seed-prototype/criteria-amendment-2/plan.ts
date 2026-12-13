/**
 * Panel 1 of ./criteria-amendment-2.ts: the main board seen from above, in the box frame (x from the left wall's inner
 * face, y from the rear wall's inner face toward the player; BOX in layout/box.ts). Old faint grey and dashed, new
 * solid. The Seed and the two underside zones are under the board and are drawn through it.
 *
 * Old control positions: MC:269-270 (rear row y 22, front row y 49, the RV16AF-41's can; the can's Ø16.5 is
 * placement-rules.json:40's). Old buttons: rotation 0 about the same axes (anchors.ts before 1b41307e). New: the
 * anchors as anchors.ts holds them now (G329-G331), pads and body from the footprint files on disk. The Seed: its body
 * volume (`seedVolumes`, layout/clearances.ts) at OWNER_SOCKETS (old) and SEED_SOCKETS (new, G331).
 */
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../../circuits/h7-seed-prototype/footprint-library.ts"
import { LAYOUT_B_ANCHORS, type Anchor } from "../../../circuits/h7-seed-prototype/layout/anchors.ts"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { seedVolumes } from "../../../circuits/h7-seed-prototype/layout/clearances.ts"
import { readFootprintGeometry, type FootprintGeometry } from "../../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { FSW1_OUTLINE, FSW2_OUTLINE, MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { OWNER_SOCKETS, SEED_MOVE_G331, SEED_SOCKETS, type OwnerPlacedSocket } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { placeLocal, placeRect, type Point, type Pose, type Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { socketPad } from "../../../circuits/h7-seed-prototype/layout/seed.ts"
import { footprintFilePath } from "../../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../../lib/kicad/install.ts"
import type { Pt, Style, TextOpt } from "../pot-legs-at-seed/svg.ts"
import { ZONES, type Zone } from "./figures.ts"
import { C, INK, callout, label, pg } from "./page.ts"

function fail(what: string): never {
  throw new Error(`criteria-amendment-2 plan.ts: ${what}; the drawing does not default it`)
}
type Map2 = (x: number, y: number) => Pt
const fpDir = defaultFootprintDir(defaultKicadCli())
const geom = (fpid: string): FootprintGeometry => readFootprintGeometry(footprintFilePath(fpid, fpDir, PROJECT_FOOTPRINT_LIBRARIES))
const POT = geom("h7_seed_prototype:Potentiometer_Bourns_PTV09A-6_Single_Vertical")
const BTN = geom("Button_Switch_THT:SW_PUSH_6mm")
/** The PTV09A-6's shaft axis in its footprint frame (anchors.ts POT_FP: the F.Fab circles centred on (7, -2.5)). */
const SHAFT_LOCAL: Point = { x: 7, y: -2.5 }
/** The PTV09A-6's body in its footprint frame: the F.Fab rectangle, the largest of its F.Fab shapes (footprint.ts BODY_RECT). */
const POT_BODY: Rect = POT.fabBounds
/** The SW_PUSH_6mm stem axis in its footprint frame (anchors.ts BTN_FP). */
const STEM_LOCAL: Point = { x: 3.25, y: 2.25 }
/** MC:269-270: the control positions' x, and the rows' y before G331. */
const POS_X: readonly number[] = [28.5, 56.33, 84.16]
const OLD_ROW_Y = { rear: 22, front: 49 }
/** placement-rules.json:40 (R-3's old text): the RV16AF-41 "body" Ø16.5. */
const OLD_CAN_D = 16.5

const anchor = (ref: string): Anchor => LAYOUT_B_ANCHORS.find((a) => a.ref === ref) ?? fail(`${ref} is not in LAYOUT_B_ANCHORS`)
const POTS: readonly string[] = ["RV5", "RV6", "RV7", "RV8", "RV9", "RV10"]
const BUTTONS: readonly string[] = ["SW1", "SW2", "SW3", "SW4", "SW5", "SW6"]
export const newShaft = (ref: string): Point => placeLocal(anchor(ref), SHAFT_LOCAL)
const newFrontY = newShaft("RV8").y
if (Math.abs(newFrontY - 45.559) > 1e-9) fail(`RV8's shaft is at y ${newFrontY}, not G331's 45.559`)
if (Math.abs(newShaft("RV5").y - OLD_ROW_Y.rear) > 1e-9) fail(`RV5's shaft is at y ${newShaft("RV5").y}, not the rear row's 22`)

const rect = (m: Map2, r: Rect, s: Style): void => pg.rect(...m(r.xMin, r.yMin), ...m(r.xMax, r.yMax), s)
const poly = (m: Map2, pts: readonly Point[], s: Style): void => pg.poly(pts.map((p) => m(p.x, p.y)), s)
const pads = (m: Map2, sc: number, pose: Pose, g: FootprintGeometry, s: Style): void => {
  for (const p of g.pads) {
    const c = placeLocal(pose, p)
    pg.circle(...m(c.x, c.y), (Math.min(p.width, p.height) / 2) * sc, s)
  }
}
const sockets = (m: Map2, sc: number, s: OwnerPlacedSocket, st: Style): void => {
  for (let n = 1; n <= 20; n++) {
    const c = socketPad(s, n)
    pg.circle(...m(c.x, c.y), 0.75 * sc, st)
  }
}
const seedBody = (s: OwnerPlacedSocket): readonly Point[] => (seedVolumes(s).find((v) => v.name === "Seed body") ?? fail("no Seed body volume")).polygon

function frame(m: Map2, sc: number): void {
  const X = BOX.insideX.value
  const Y = BOX.insideY.value
  const W = BOX.walls.value
  pg.rect(...m(-W, -W), ...m(X + W, Y + W), { fill: "#b9b9b9" })
  pg.rect(...m(0, 0), ...m(X, Y), { fill: "#ffffff", stroke: "#777777", width: 1 })
  label(...m(X / 2, -0.6), "rear wall", { size: 12, weight: 700, anchor: "middle", halo: false })
  label(...m(X / 2, Y + 1.8), "front wall (player side)", { size: 12, weight: 700, anchor: "middle", halo: false })
  for (let x = 0; x <= X; x += 10) label(m(x, 0)[0], m(0, -W)[1] - 6, `${x}`, { size: 11, anchor: "middle", halo: false })
  for (let y = 0; y <= Y; y += 10) label(m(-W, 0)[0] - 6, m(0, y)[1] + 4, `${y}`, { size: 11, anchor: "end", halo: false })
  pg.poly(MAIN_OUTLINE.map((p) => m(p.x, p.y)), { stroke: "#555555", width: 1.2, dash: "3,3" })
  const sb = m(92, 84)
  pg.line(sb[0], sb[1], sb[0] + 10 * sc, sb[1], { stroke: INK, width: 2 })
  for (const v of [0, 10]) pg.line(sb[0] + v * sc, sb[1] - 5, sb[0] + v * sc, sb[1] + 5, { stroke: INK, width: 2 })
  label(sb[0] + 10 * sc + 8, sb[1] + 4, "10 mm", { size: 11, halo: false })
}

function zone(m: Map2, z: Zone, colour: string): void {
  rect(m, z.old, { stroke: colour, width: 1.4, dash: "7,5", fill: "none" })
  rect(m, z.now, { stroke: colour, width: 2.4, fill: colour, opacity: 0.07 })
}

/** Draws the plan with the box's inside top-left at (px, py), `sc` px per mm; returns the y below it. */
export function plan(px: number, py: number, sc: number): number {
  const m: Map2 = (x, y) => [px + x * sc, py + y * sc]
  frame(m, sc)
  const [seedZ, tallZ, codecZ] = ZONES
  if (seedZ === undefined || tallZ === undefined || codecZ === undefined) fail("ZONES is not seed, underside_tall, codec_path")
  zone(m, tallZ, C.tall)
  zone(m, codecZ, C.codec)
  zone(m, seedZ, C.seed)
  for (const o of [FSW1_OUTLINE, FSW2_OUTLINE]) poly(m, o, { stroke: C.hung, width: 1.2, dash: "2,3" })
  // the Seed, old then new
  poly(m, seedBody(OWNER_SOCKETS.J1), { stroke: C.ghost, width: 1.2, dash: "6,4" })
  for (const s of [OWNER_SOCKETS.J1, OWNER_SOCKETS.J2]) sockets(m, sc, s, { stroke: C.ghost, width: 0.8 })
  poly(m, seedBody(SEED_SOCKETS.J1), { stroke: C.seed, width: 2, fill: C.seed, opacity: 0.16 })
  for (const s of [SEED_SOCKETS.J1, SEED_SOCKETS.J2]) sockets(m, sc, s, { stroke: INK, width: 0.6, fill: "#cfcfcf" })
  // old control positions: cans and buttons
  for (const x of POS_X) {
    for (const y of [OLD_ROW_Y.rear, OLD_ROW_Y.front]) {
      pg.circle(...m(x, y), (OLD_CAN_D / 2) * sc, { stroke: C.ghost, width: 1.2, dash: "5,4" })
      const [cx, cy] = m(x, y)
      pg.line(cx - 6, cy, cx + 6, cy, { stroke: C.ghost, width: 1 })
      pg.line(cx, cy - 6, cx, cy + 6, { stroke: C.ghost, width: 1 })
      pads(m, sc, { x: x - STEM_LOCAL.x, y: y - STEM_LOCAL.y, rotation: 0, side: "top" }, BTN, { stroke: C.ghost, width: 1, dash: "2,2" })
    }
  }
  // new pots and buttons
  for (const r of POTS) {
    const a = anchor(r)
    rect(m, placeRect(a, POT_BODY), { stroke: C.pot, width: 1.8, fill: C.pot, opacity: 0.12 })
    const s = newShaft(r)
    pg.circle(...m(s.x, s.y), 4.5 * sc, { stroke: C.pot, width: 1 })
    pg.circle(...m(s.x, s.y), 2.5, { fill: C.pot })
    pads(m, sc, a, POT, { stroke: INK, width: 0.6, fill: C.pad })
    label(...m(s.x + 6.2, s.y - 4.6), r, { size: 12, weight: 700, fill: C.pot })
  }
  for (const r of BUTTONS) pads(m, sc, anchor(r), BTN, { stroke: INK, width: 0.6, fill: C.button })

  // ------------------------------------------------ callouts, left side
  const L = px - 2.25 * sc - 52
  const lo: TextOpt = { size: 12.5, anchor: "end" }
  const at = (x: number, y: number): Pt => m(x, y)
  callout(L, at(0, 14)[1], ...at(28.5 - 5, 22), "rear row stays at y 22; pins of each row face the other row (G330, G331)", { ...lo, fill: C.pot }, C.pot)
  callout(L, at(0, 36)[1], ...at(tallZ.now.xMin, 30), `underside_tall zone (underside, tall parts): front edge y ${tallZ.old.yMax.toFixed(2)} -> ${tallZ.now.yMax.toFixed(2)} (I-5)`, { ...lo, fill: C.tall, weight: 700 }, C.tall)
  callout(L, at(0, 50)[1], ...at(tallZ.now.xMin + 4, tallZ.now.yMax), `new front edge, kept clear of the moved seed zone (I-5)`, { ...lo, fill: C.tall }, C.tall)
  callout(L, at(0, 56)[1], ...at(tallZ.old.xMin + 2, tallZ.old.yMax), `old front edge, faint dashed (floorplan-intent.json:117)`, { ...lo, fill: "#777777" }, C.ghost)
  callout(L, at(0, 62)[1], ...at(seedZ.now.xMin, 60), `seed zone y ${seedZ.old.yMin.toFixed(2)}..${seedZ.old.yMax.toFixed(2)} -> ${seedZ.now.yMin.toFixed(2)}..${seedZ.now.yMax.toFixed(2)} (I-4)`, { ...lo, fill: C.seed, weight: 700 }, C.seed)
  callout(L, at(0, 68)[1], ...at(seedZ.now.xMin + 1, 66), `the Seed (underside) moved ${SEED_MOVE_G331} toward the rear wall (G331): solid green`, { ...lo, fill: C.seed }, C.seed)
  callout(L, at(0, 76)[1], ...at(seedZ.now.xMin + 2, 72.5), "the Seed where the owner first placed it: faint grey dashed", { ...lo, fill: "#777777" }, C.ghost)
  callout(L, at(0, 84)[1], ...at(20, 80), "hung footswitch boards (blue dotted), unchanged", { ...lo, fill: C.hung }, C.hung)

  // ------------------------------------------------ callouts, right side
  const R = px + (BOX.insideX.value + 2.25) * sc + 52
  const ro: TextOpt = { size: 12.5 }
  callout(R, at(0, 6)[1], ...at(84.16 + (OLD_CAN_D / 2) * Math.SQRT1_2, 22 - (OLD_CAN_D / 2) * Math.SQRT1_2), `old 16 mm pot can, Ø${OLD_CAN_D} (RV16AF-41; placement-rules.json:40): faint dashed`, { ...ro, fill: "#777777" }, C.ghost)
  callout(R, at(0, 20)[1], ...at(newShaft("RV7").x + 5.5, newShaft("RV7").y), "new pot PTV09A-6: body 10 x 12 sits on the board (G329)", { ...ro, fill: C.pot, weight: 700 }, C.pot)
  callout(R, at(0, 28)[1], ...at(codecZ.now.xMax, 30), `codec_path zone (underside, codec parts): front edge y ${codecZ.old.yMax.toFixed(2)} -> ${codecZ.now.yMax.toFixed(2)} (I-5)`, { ...ro, fill: C.codec, weight: 700 }, C.codec)
  callout(R, at(0, 42)[1], ...at(newShaft("RV10").x + 5.5, newShaft("RV10").y), `front row y ${OLD_ROW_Y.front} -> ${newFrontY}, 3.441 toward the rear wall (G331)`, { ...ro, fill: C.pot, weight: 700 }, C.pot)
  const sw6 = anchor("SW6")
  const sw6p = placeLocal(sw6, BTN.pads[3] ?? fail("SW_PUSH_6mm has fewer than 4 pads"))
  callout(R, at(0, 52)[1], ...at(sw6p.x, sw6p.y), "buttons turned a quarter turn (G331): brown pads; old pads grey dashed", { ...ro, fill: C.button }, C.button)
  callout(R, at(0, 62)[1], ...at(BOX.insideX.value - 1.5, 62), "main board outline (grey dashed), unchanged", { ...ro, fill: "#555555" }, "#555555")
  return m(0, BOX.insideY.value + BOX.walls.value)[1]
}
