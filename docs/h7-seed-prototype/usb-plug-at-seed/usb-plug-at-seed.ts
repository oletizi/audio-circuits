/**
 * Draws one page for the owner: the space a RIGHT-ANGLE USB-C plug needs at the Seed's USB-C receptacle, with the Seed
 * where the owner placed it (USB end to the right), for each way its cable can turn (G320, "i can use a right-angle
 * usb cable"; CR-SEED-USB-RIGHT-ANGLE). The box is open whenever it is plugged in (G321), so the back plate is drawn
 * and labelled but is no limit. To scale:
 *   1-3. a plan from above (rear wall at the top) per turn the main board does not block: -z, -y, +y;
 *   4.   an elevation from the front wall (looking toward the rear wall), every depth projected onto one picture.
 * The +z turn is blocked by the main board itself and is stated in the notes, not drawn.
 *
 * Sources: the plug volumes and every clearance from `./measure.ts` (rightAnglePlugEnvelope at ownerSocketPose(),
 * against the committed board's parts); the receptacle and the Seed's board from SEED carried by seedToBox (seed.ts);
 * part bodies from `../pot-legs-at-seed/parts-data.ts`; heights from PART_HEIGHTS; walls and faces from BOX; outlines
 * from outline.ts. The straight plug the previous version of this page drew is not shown: this generator draws no
 * layers to show it faintly under. A missing figure throws, naming it.
 * Run:  bun docs/h7-seed-prototype/usb-plug-at-seed/usb-plug-at-seed.ts
 */
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { FSW2_OUTLINE, MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { OWNER_SEED_VOLUMES, ownerSocketPose } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { SEED, seedToBox } from "../../../circuits/h7-seed-prototype/layout/seed.ts"
import type { BoxDirection } from "../../../circuits/h7-seed-prototype/layout/usb-plug.ts"
import { need, readSockets } from "../pot-legs-at-seed/parts-data.ts"
import { INK, Page, writeAndRender, type Pt, type Style } from "../pot-legs-at-seed/svg.ts"
import { RIGHT_ANGLE_PLUG } from "../../../circuits/h7-seed-prototype/layout/usb-plug.ts"
import { OBSTACLES, RESULTS, type Box3, type TurnResult } from "./measure.ts"

const FIT = RIGHT_ANGLE_PLUG.fitted

// ---------------------------------------------------------------- data
const f2 = (v: number): string => v.toFixed(2)
const j1 = ownerSocketPose()
const result = (t: BoxDirection): TurnResult => need(RESULTS.find((r) => r.turn === t), `the measured result for cable ${t}`)
const obstacle = (n: string): Box3 => need(OBSTACLES.find((o) => o.name === n), `obstacle ${n}`).box
const u = SEED.usbC
const corners = [seedToBox(j1, { x: u.xMin, y: u.yMin, z: u.zMin }), seedToBox(j1, { x: u.xMax, y: u.yMax, z: u.zMax })]
const USB: Box3 = {
  xMin: Math.min(...corners.map((p) => p.x)), xMax: Math.max(...corners.map((p) => p.x)), yMin: Math.min(...corners.map((p) => p.y)),
  yMax: Math.max(...corners.map((p) => p.y)), zMin: Math.min(...corners.map((p) => p.z)), zMax: Math.max(...corners.map((p) => p.z)),
}
const SEED_BOX = obstacle("Seed board and chip side")
const MOUTH_Y = (USB.yMin + USB.yMax) / 2
const seedBodyPoly = need(OWNER_SEED_VOLUMES.find((q) => q.name === "Seed body"), 'the "Seed body" volume').polygon
const sockets = readSockets()
const UNDER = BOX.z.underside.value
const WALL_IN_X = BOX.insideX.value
const WALL_IN_Y = BOX.insideY.value
const WALL = BOX.walls.value
const BACK = BOX.z.backPlateCentreFace.value
const PLAN_TURNS: readonly BoxDirection[] = ["-z", "-y", "+y"]
for (const t of PLAN_TURNS) if (result(t).blocked !== undefined) throw new Error(`usb-plug-at-seed.ts: cable ${t} is blocked (${result(t).blocked}); this page draws it as an option`)
const BLOCKED = result("+z")
if (BLOCKED.blocked === undefined) throw new Error("usb-plug-at-seed.ts: cable +z is no longer blocked by the main board; this page's note says it is")
const PARTS = ["J3", "J4", "J5", "K1"] as const
const TITLES: Readonly<Record<string, string>> = { "-z": "cable -z: down, out of the open back", "-y": "cable -y: toward the rear wall", "+y": "cable +y: toward the player" }
const FAMILY: Readonly<Record<string, string>> = { "-z": "up/down-exit plug", "-y": "left/right-exit plug", "+y": "left/right-exit plug" }

// ---------------------------------------------------------------- page
const pg = new Page(2200, 1070)
const RED = "#d62828"
const PLUG_C = "#8a1c1c"
const SEED_C = "#2f7d3a"
const LR_C = "#5b2a86"
const JACK: Style = { stroke: "#7a5a1a", width: 1.2, fill: "#f4e3b8", opacity: 0.85 }
const PLUG_S: Style = { stroke: PLUG_C, width: 1.6, fill: "url(#hatch)" }
const OVER_S: Style = { stroke: PLUG_C, width: 1.4, fill: RED, opacity: 0.5 }
const HUNG: Style = { stroke: "#3b5775", width: 1.2, dash: "6,3", fill: "#c9d6e6", opacity: 0.35 }
type Map2 = (a: number, b: number) => Pt

// ---------------------------------------------------------------- views 1-3: plans
const S = 4.4
const PR = { xMin: 62, xMax: WALL_IN_X + WALL + 8, yMin: -WALL - 1, yMax: 108 }
function plan(t: BoxDirection, k: number, ox: number, oy: number): void {
  const r = result(t)
  const m: Map2 = (x, y) => [ox + (x - PR.xMin) * S, oy + (y - PR.yMin) * S]
  const prect = (q: Rect, s: Style): void => pg.rect(...m(q.xMin, q.yMin), ...m(q.xMax, q.yMax), s)
  pg.text(ox, oy - 34, `${k}. Plan, ${TITLES[t] ?? t}`, { size: 16, weight: 700, halo: false })
  pg.text(ox, oy - 15, `${FAMILY[t] ?? ""}; seen from above, rear wall at the top`, { size: 12, halo: false })
  const [cx0, cy0] = m(PR.xMin, PR.yMin)
  const [cx1, cy1] = m(PR.xMax, PR.yMax)
  pg.add(`<clipPath id="pl${k}"><rect x="${cx0}" y="${cy0}" width="${cx1 - cx0}" height="${cy1 - cy0}"/></clipPath><g clip-path="url(#pl${k})">`)
  prect({ xMin: PR.xMin, xMax: WALL_IN_X + WALL, yMin: -WALL, yMax: WALL_IN_Y + WALL }, { fill: "#b9b9b9" })
  prect({ xMin: PR.xMin, xMax: WALL_IN_X, yMin: 0, yMax: WALL_IN_Y }, { fill: "#ffffff" })
  pg.poly(MAIN_OUTLINE.map((p) => m(p.x, p.y)), { stroke: "#3b5775", width: 1, fill: "#e9edf2", opacity: 0.5 })
  pg.poly(FSW2_OUTLINE.map((p) => m(p.x, p.y)), HUNG)
  for (const ref of PARTS) prect(obstacle(ref), JACK)
  pg.poly(seedBodyPoly.map((p) => m(p.x, p.y)), { stroke: SEED_C, width: 1.5, fill: SEED_C, opacity: 0.12, dash: "6,3" })
  for (const q of sockets.bodies) prect(q, { stroke: "#555555", width: 0.8, fill: "#d8d8d8", opacity: 0.8 })
  prect(USB, { stroke: INK, width: 1.2, fill: "#9a9a9a" })
  for (const v of r.volumes) prect(v.box, PLUG_S)
  for (const c of r.contacts) if (c.overlap !== undefined) prect(c.overlap, OVER_S)
  pg.add("</g>")
  pg.text(...m(70, -WALL - 0.4), "rear wall", { size: 11, weight: 700 })
  pg.text(...m(70, WALL_IN_Y + WALL + 3.2), "front wall", { size: 11, weight: 700, halo: false })
  pg.text(...m(WALL_IN_X + WALL + 0.6, 6), "right", { size: 11, weight: 700, halo: false })
  pg.text(...m(WALL_IN_X + WALL + 0.6, 9.2), "wall", { size: 11, weight: 700, halo: false })
  for (const ref of PARTS) {
    const b = obstacle(ref)
    pg.text(...m(b.xMax - 0.6, b.yMin + 3.2), ref, { size: 11, weight: 700, anchor: "end" })
  }
  pg.text(...m(76, 84.5), "FSW2 hung board", { size: 11, fill: "#3b5775" })
  pg.text(...m(64, (sockets.J1.y + sockets.J2.y) / 2 + 1), "Seed", { size: 12, weight: 700, fill: SEED_C })
  // right-wall room
  const env = r.envelope
  const yd = MOUTH_Y + 2.5
  pg.dim(...m(env.xMax, yd), ...m(WALL_IN_X, yd), f2(r.walls.right), ...m((env.xMax + WALL_IN_X) / 2, yd - 1.2), { anchor: "middle", size: 12 })
  if (t === "+y") {
    const xd = env.xMax + 3
    pg.line(...m(env.xMax, WALL_IN_Y), ...m(xd + 0.6, WALL_IN_Y), { stroke: "#555555", width: 0.8, dash: "2,2" })
    pg.dim(...m(xd, WALL_IN_Y), ...m(xd, env.yMax), f2(-r.walls.front), ...m(xd + 0.8, (WALL_IN_Y + env.yMax) / 2 + 1), { size: 12 })
    pg.text(...m(xd + 0.8, (WALL_IN_Y + env.yMax) / 2 + 4.2), "past the", { size: 11 })
    pg.text(...m(xd + 0.8, (WALL_IN_Y + env.yMax) / 2 + 7.2), "front wall", { size: 11 })
  }
  const sb = m(PR.xMin + 1, PR.yMax - 2)
  pg.line(sb[0], sb[1], sb[0] + 10 * S, sb[1], { stroke: INK, width: 2 })
  pg.text(sb[0] + 10 * S + 6, sb[1] + 4, "10 mm", { size: 11 })
  // figures under the panel
  const lines = [
    `right wall: ${f2(r.walls.right)} room;  ${t === "+y" ? `front wall: ${f2(-r.walls.front)} past it` : t === "-y" ? `rear wall: ${f2(r.walls.rear)} room` : `front wall: ${f2(r.walls.front)} room`}`,
    `main board underside: ${f2(r.boardUnderside)} above the plug`,
    ...r.contacts.filter((c) => c.overlap !== undefined).flatMap((c) => {
      const o = need(c.overlap, "overlap")
      return [`overlaps ${c.obstacle}:`, `   x ${f2(o.xMin)}..${f2(o.xMax)}, y ${f2(o.yMin)}..${f2(o.yMax)}, z ${f2(o.zMin)}..${f2(o.zMax)}`]
    }),
    `Seed board edge ${f2(gapTo(r, "Seed board and chip side"))} clear; J1/J2 ${f2(gapTo(r, "J1"))} clear`,
    `lowest point z ${f2(r.envelope.zMin)}; back plate face z ${f2(BACK)}`,
    "(the back plate is off when plugged in, G321)",
  ]
  lines.forEach((s, i) => pg.text(ox, cy1 + 22 + i * 17, s, { size: 11.5, halo: false }))
}
function gapTo(r: TurnResult, name: string): number {
  return need(r.contacts.find((c) => c.obstacle === name), `${name} in the cable ${r.turn} contacts`).gap
}

// ---------------------------------------------------------------- view 4: elevation from the front
const S2 = 11
const E = { ox: 1340, oy: 175, xMin: 70, xMax: 121, zTop: BOX.z.panelInnerFace.value + BOX.topPanel.value + 1, zBot: -33 }
const e: Map2 = (x, z) => [E.ox + (x - E.xMin) * S2, E.oy + (E.zTop - z) * S2]
const erect = (b: { xMin: number; xMax: number }, z1: number, z2: number, s: Style): void => pg.rect(...e(b.xMin, z1), ...e(b.xMax, z2), s)
function elevation(): void {
  const panelTop = BOX.z.panelInnerFace.value + BOX.topPanel.value
  const boardEdgeX = Math.max(...MAIN_OUTLINE.map((p) => p.x))
  const dz = result("-z")
  const ly = result("-y")
  pg.text(E.ox, E.oy - 72, "4. Elevation, seen from the front wall", { size: 16, weight: 700, halo: false })
  pg.text(E.ox, E.oy - 53, "Looking toward the rear wall; every depth projected onto this picture.", { size: 12, halo: false })
  pg.text(E.ox, E.oy - 36, "Hatched: cable -z (head and strain relief). Purple dashed outline: cable -y and +y, which share this x and z extent.", { size: 12, halo: false })
  pg.add(`<clipPath id="ev"><rect x="${E.ox}" y="${e(0, E.zTop)[1]}" width="${(E.xMax - E.xMin) * S2}" height="${(E.zTop - E.zBot) * S2}"/></clipPath><g clip-path="url(#ev)">`)
  erect({ xMin: E.xMin, xMax: WALL_IN_X + WALL }, BOX.z.panelInnerFace.value, panelTop, { fill: "#b9b9b9", stroke: "#777777", width: 1 })
  erect({ xMin: WALL_IN_X, xMax: WALL_IN_X + WALL }, BOX.z.rim.value, panelTop, { fill: "#b9b9b9", stroke: "#777777", width: 1 })
  erect({ xMin: E.xMin, xMax: boardEdgeX }, UNDER, BOX.z.topFace.value, { fill: "#c8d4a8", stroke: "#5c7f52", width: 1 })
  pg.line(...e(E.xMin, BACK), ...e(WALL_IN_X, BACK), { stroke: INK, width: 1.4, dash: "9,5" })
  const hung = obstacle("FSW2 hung board")
  erect(hung, hung.zMin, hung.zMax, HUNG)
  for (const ref of ["J5", "J3"] as const) erect(obstacle(ref), obstacle(ref).zMin, obstacle(ref).zMax, JACK)
  for (const q of sockets.bodies) erect(q, obstacle("J1").zMin, UNDER, { stroke: "#555555", width: 1, fill: "#d8d8d8", opacity: 0.8 })
  erect(SEED_BOX, SEED_BOX.zMin, SEED_BOX.zMax, { stroke: SEED_C, width: 1.3, fill: SEED_C, opacity: 0.15, dash: "6,3" })
  erect(USB, USB.zMin, USB.zMax, { stroke: INK, width: 1.3, fill: "#9a9a9a" })
  for (const v of dz.volumes) erect(v.box, v.box.zMin, v.box.zMax, PLUG_S)
  erect(ly.envelope, ly.envelope.zMin, ly.envelope.zMax, { stroke: LR_C, width: 2.2, dash: "7,3" })
  const j3 = dz.contacts.find((c) => c.obstacle === "J3")?.overlap
  if (j3 !== undefined) erect(j3, j3.zMin, j3.zMax, OVER_S)
  pg.add("</g>")
  pg.text(...e(E.xMin + 0.4, panelTop + 0.4), "top panel", { size: 11, weight: 700 })
  pg.text(...e(E.xMin + 0.4, BOX.z.topFace.value + 0.3), "main board", { size: 11, weight: 700 })
  pg.text(...e(E.xMin + 0.4, -15.5), "Seed (dashed)", { size: 11, fill: SEED_C })
  pg.callout(...e(93.6, -24.5), ...e(86, -5), "FSW2 hung board", { size: 11, fill: "#3b5775" })
  pg.text(...e(obstacle("J3").xMin + 0.3, -3.2), "J3", { size: 11, weight: 700 })
  pg.text(...e(103.4, -15.6), "J4, J5", { size: 11, weight: 700 })
  pg.text(...e(103.4, -16.9), "(projected)", { size: 11 })
  pg.text(...e(103.2, BACK - 1.4), "back plate", { size: 11, weight: 700 })
  pg.text(...e(103.2, BACK - 2.7), "(off, G321)", { size: 11 })
  pg.text(...e(WALL_IN_X + WALL + 0.3, 2), "right wall", { size: 11, weight: 700, halo: false })
  pg.callout(...e(70.4, -29), ...e(USB.xMax - 0.4, USB.zMin + 0.3), "the Seed's USB-C receptacle", { size: 11, weight: 700 })
  const relief = need(dz.volumes.find((v) => v.name.endsWith("strain relief")), "the -z strain relief").box
  pg.callout(...e(104, -27.5), ...e(relief.xMax, (relief.zMin + relief.zMax) / 2), `-z strain relief to z ${f2(relief.zMin)}`, { size: 11 })
  // right-wall room, below the plug band
  const zr = ly.envelope.zMin - 1.6
  for (const x of [dz.envelope.xMax, WALL_IN_X]) pg.line(...e(x, ly.envelope.zMin), ...e(x, zr - 0.5), { stroke: "#555555", width: 0.8, dash: "2,2" })
  pg.dim(...e(dz.envelope.xMax, zr), ...e(WALL_IN_X, zr), `${f2(dz.walls.right)} (-z), ${f2(ly.walls.right)} (-y, +y)`, ...e(WALL_IN_X + 0.3, zr - 1.6), { size: 11, anchor: "end" })
  // z figures down the right
  const zs = [
    { z: UNDER, t: "main board underside" }, { z: dz.envelope.zMax, t: "top of the -z head" }, { z: ly.envelope.zMax, t: "top of the -y/+y envelope" },
    { z: obstacle("J3").zMin, t: "bottom of J3" }, { z: ly.envelope.zMin, t: "bottom of the -y/+y envelope" }, { z: BACK, t: "back plate face (off when plugged in)" },
    { z: dz.envelope.zMin, t: "end of the -z strain relief" },
  ].sort((a, b) => b.z - a.z)
  let last = -1e9
  for (const q of zs) {
    const y = Math.max(e(0, q.z)[1], last + 16)
    last = y
    pg.line(...e(WALL_IN_X + WALL, q.z), e(E.xMax, 0)[0] + 4, y, { stroke: "#9a9a9a", width: 0.8 })
    pg.text(e(E.xMax, 0)[0] + 8, y + 4, `z ${f2(q.z)}  ${q.t}`, { size: 11, halo: false })
  }
  const sb = e(E.xMin + 1, E.zBot + 1.5)
  pg.line(sb[0], sb[1], sb[0] + 10 * S2, sb[1], { stroke: INK, width: 2 })
  pg.text(sb[0] + 10 * S2 + 8, sb[1] + 4, "10 mm (view 4)", { size: 11 })
}

// ---------------------------------------------------------------- notes
function notes(): void {
  const x = 40
  const y0 = 905
  const lines = [
    `Cable +z (toward the main board) is not drawn: ${BLOCKED.blocked ?? ""}.`,
    `The owner's plug (measured, G323 and owner-plug-caliper.jpg): ${f2(FIT.tipToHoodBack)} from its tip to the back of its hood, less the ${f2(FIT.insertedMin)} it enters the receptacle at least (USB Type-C R2.0 Fig. 3-1, 6.20 +/- 0.20): the head ends ${f2(FIT.headDepth)} out of the mouth.`,
    "STAND-INS, not the owner's plug. -z: Newnex U4S2C92C92-010 hood 12.55 wide, 13.90 along the cable, axis 4.1 from its back, strain relief 8.6 long and 7.3 square, 4.0 in from the head's end.",
    "-y, +y: 39.8 from the hood's back to the strain relief's end (ShowMeCables SU32CC-MLMRA), 7 thick and 6.425 behind the axis (USB Type-C R2.0 Figure 3-79 bounds, inferred).",
    "Clearances are between axis-aligned boxes; bodies are F.Fab plan bounds and PART_HEIGHTS depths.",
    "FSW2 hung board stack: its outline from the main board's underside down to the hung board's underside less the 1.4 lead trim. z from the main board's top face, up positive.",
  ]
  lines.forEach((t, i) => pg.text(x, y0 + i * 19, t, { size: 12.5, halo: false, italic: i > 0 }))
  const ky = y0 + lines.length * 19 + 10
  pg.rect(x, ky, x + 30, ky + 14, PLUG_S)
  pg.text(x + 38, ky + 12, "the plug's space", { size: 12, halo: false })
  pg.rect(x + 200, ky, x + 230, ky + 14, OVER_S)
  pg.text(x + 238, ky + 12, "where a part or the hung board fills it", { size: 12, halo: false })
  pg.rect(x + 540, ky, x + 570, ky + 14, JACK)
  pg.text(x + 578, ky + 12, "part bodies under the board", { size: 12, halo: false })
  pg.rect(x + 800, ky, x + 830, ky + 14, HUNG)
  pg.text(x + 838, ky + 12, "FSW2 hung board stack", { size: 12, halo: false })
}

pg.text(40, 42, "The Seed's USB-C with the owner's right-angle plug, each way its cable can turn", { size: 24, weight: 700, halo: false })
pg.text(40, 66, "The Seed where the owner placed it. To scale. Figures from measure.ts; the box is open whenever the Seed's USB-C is plugged in (G321).", { size: 13, halo: false })
PLAN_TURNS.forEach((t, i) => plan(t, i + 1, 40 + i * 430, 150))
elevation()
notes()
writeAndRender(pg, path.join(import.meta.dir, "usb-plug-at-seed"))
for (const r of RESULTS) console.log(`cable ${r.turn}: right wall ${f2(r.walls.right)}, envelope x ${f2(r.envelope.xMin)}..${f2(r.envelope.xMax)} y ${f2(r.envelope.yMin)}..${f2(r.envelope.yMax)} z ${f2(r.envelope.zMin)}..${f2(r.envelope.zMax)}${r.blocked === undefined ? "" : " (blocked)"}`)
