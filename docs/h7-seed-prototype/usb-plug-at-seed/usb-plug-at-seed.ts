/**
 * Draws one page for the owner: the space a USB-C plug needs in front of the Seed's USB-C receptacle, with the Seed
 * where the owner placed it (USB end to the right). Two views, each to scale:
 *   1. plan from above (rear wall at the top of the page), through the main board;
 *   2. elevation from the front wall (looking toward the rear wall), every depth projected onto one picture.
 *
 * Sources: the plug volume, Seed body and their z from OWNER_SEED_VOLUMES (seedVolumes(ownerSocketPose()),
 * circuits/h7-seed-prototype/layout/owner-placement.ts); the receptacle and the Seed's board from SEED carried by
 * seedToBox (seed.ts); J3 and J19 from the board's poses with their library F.Fab drawings, cross-checked against the
 * board (`../pot-legs-at-seed/parts-data.ts`); heights from PART_HEIGHTS (heights.ts); walls and faces from BOX
 * (box.ts); the main board's outline from MAIN_OUTLINE (outline.ts). A missing figure throws, naming it.
 * Run:  bun docs/h7-seed-prototype/usb-plug-at-seed/usb-plug-at-seed.ts
 */
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { PART_HEIGHTS } from "../../../circuits/h7-seed-prototype/layout/heights.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { OWNER_SEED_VOLUMES, ownerSocketPose } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { SEED, seedToBox } from "../../../circuits/h7-seed-prototype/layout/seed.ts"
import { bodyOf, fpidOf, need, readSockets } from "../pot-legs-at-seed/parts-data.ts"
import { INK, Page, writeAndRender, type Pt, type Style } from "../pot-legs-at-seed/svg.ts"

// ---------------------------------------------------------------- data
const f2 = (v: number): string => v.toFixed(2)
interface Box3 { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number; readonly zMin: number; readonly zMax: number }
const volume = (name: string): Box3 => {
  const v = need(OWNER_SEED_VOLUMES.find((q) => q.name === name), `the "${name}" volume in OWNER_SEED_VOLUMES`)
  const xs = v.polygon.map((p) => p.x)
  const ys = v.polygon.map((p) => p.y)
  return { xMin: Math.min(...xs), xMax: Math.max(...xs), yMin: Math.min(...ys), yMax: Math.max(...ys), zMin: v.zMin, zMax: v.zMax }
}
const PLUG = volume("USB-C plug")
const SEED_VOL = volume("Seed body")
const seedBodyPoly = need(OWNER_SEED_VOLUMES.find((q) => q.name === "Seed body"), 'the "Seed body" volume').polygon
const j1 = ownerSocketPose()
const boxOf = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): Box3 => {
  const c = [seedToBox(j1, a), seedToBox(j1, b)]
  return {
    xMin: Math.min(...c.map((p) => p.x)), xMax: Math.max(...c.map((p) => p.x)), yMin: Math.min(...c.map((p) => p.y)),
    yMax: Math.max(...c.map((p) => p.y)), zMin: Math.min(...c.map((p) => p.z)), zMax: Math.max(...c.map((p) => p.z)),
  }
}
const u = SEED.usbC
const USB = boxOf({ x: u.xMin, y: u.yMin, z: u.zMin }, { x: u.xMax, y: u.yMax, z: u.zMax })
const SEED_PCB = boxOf({ x: 0, y: 0, z: 0 }, { x: SEED.board.width, y: SEED.board.length, z: SEED.board.thickness })
const sockets = readSockets()
const UNDER = BOX.z.underside.value
const J3 = bodyOf("J3")
const J3_Z = { zMax: UNDER, zMin: UNDER - need(PART_HEIGHTS[fpidOf("J3")], "PART_HEIGHTS for J3").above }
const J19 = bodyOf("J19")
const SOCKET_Z = { zMax: UNDER, zMin: UNDER - need(PART_HEIGHTS[fpidOf("J1")], "PART_HEIGHTS for J1").above }
const WALL_IN = BOX.insideX.value
const WALL = BOX.walls.value
const OVERRUN = PLUG.xMax - WALL_IN
const OVER: Box3 = {
  xMin: Math.max(PLUG.xMin, J3.body.xMin), xMax: Math.min(PLUG.xMax, J3.body.xMax),
  yMin: Math.max(PLUG.yMin, J3.body.yMin), yMax: Math.min(PLUG.yMax, J3.body.yMax),
  zMin: Math.max(PLUG.zMin, J3_Z.zMin), zMax: Math.min(PLUG.zMax, J3_Z.zMax),
}
if (OVER.xMin >= OVER.xMax || OVER.yMin >= OVER.yMax || OVER.zMin >= OVER.zMax) throw new Error("usb-plug-at-seed.ts: the plug volume and J3's body do not overlap; this drawing's overlap labels do not apply")
if (Math.abs(PLUG.xMin - USB.xMax) > 0.01) throw new Error(`usb-plug-at-seed.ts: the plug's start ${PLUG.xMin} is not at the receptacle's mouth ${USB.xMax}; seed.ts or clearances.ts changed`)
const boardEdgeX = Math.max(...MAIN_OUTLINE.map((p) => p.x))

// ---------------------------------------------------------------- page
const pg = new Page(1920, 1000)
const RED = "#d62828"
const PLUG_C = "#8a1c1c"
const SEED_C = "#2f7d3a"
const JACK: Style = { stroke: "#7a5a1a", width: 1.3, fill: "#f4e3b8", opacity: 0.85 }
const PLUG_S: Style = { stroke: PLUG_C, width: 1.8, fill: "url(#hatch)" }
const OVER_S: Style = { stroke: PLUG_C, width: 1.8, fill: RED, opacity: 0.45 }
const EXT: Style = { stroke: "#555555", width: 0.8, dash: "2,2" }
type Map2 = (a: number, b: number) => Pt

// ---------------------------------------------------------------- view 1: plan from above
const S = 7
const P = { ox: 70, oy: 170, xMin: -WALL, yMin: -WALL - 1 }
const m: Map2 = (x, y) => [P.ox + (x - P.xMin) * S, P.oy + (y - P.yMin) * S]
const prect = (r: Rect, s: Style): void => pg.rect(...m(r.xMin, r.yMin), ...m(r.xMax, r.yMax), s)
function plan(): void {
  const X = WALL_IN
  const Y = BOX.insideY.value
  pg.text(P.ox, P.oy - 62, "1. Plan, seen from above, through the main board", { size: 18, weight: 700, halo: false })
  pg.text(P.ox, P.oy - 42, "Rear wall at the top, player side at the bottom. The Seed hangs chip side down under the board.", { size: 13, halo: false })
  prect({ xMin: -WALL, xMax: X + WALL, yMin: -WALL, yMax: Y + WALL }, { fill: "#b9b9b9" })
  prect({ xMin: 0, xMax: X, yMin: 0, yMax: Y }, { fill: "#ffffff", stroke: "#777777", width: 1 })
  pg.poly(MAIN_OUTLINE.map((p) => m(p.x, p.y)), { stroke: "#3b5775", width: 1.2, fill: "#e9edf2", opacity: 0.6 })
  pg.text(...m(X / 2, -WALL - 0.4), "rear wall", { size: 12, weight: 700, anchor: "middle" })
  pg.text(...m(X / 2, Y + WALL + 2.8), "front wall (player side)", { size: 12, weight: 700, anchor: "middle", halo: false })
  pg.text(...m(X + WALL + 0.5, 20), "right", { size: 12, weight: 700, halo: false })
  pg.text(...m(X + WALL + 0.5, 22.4), "wall", { size: 12, weight: 700, halo: false })
  pg.text(...m(4, 84), "main board outline (blue)", { size: 12, fill: "#3b5775" })
  prect(J19.body, { ...JACK, fill: "#cfcfcf" })
  pg.callout(...m(50, 14), ...m(J19.body.xMax, (J19.body.yMin + J19.body.yMax) / 2), "J19, the panel USB-C on the rear wall (top face), for reference", { size: 12 })
  prect(J3.body, JACK)
  pg.text(...m(J3.body.xMax, J3.body.yMin - 0.7), "J3 DC jack (under the board)", { size: 12, weight: 700, anchor: "end" })
  pg.poly(seedBodyPoly.map((p) => m(p.x, p.y)), { stroke: SEED_C, width: 1.8, fill: SEED_C, opacity: 0.12, dash: "8,4" })
  for (const r of sockets.bodies) prect(r, { stroke: "#555555", width: 1, fill: "#d8d8d8", opacity: 0.8 })
  for (const p of sockets.pads) pg.circle(...m(p.x, p.y), 0.5 * S, { fill: "#555555" })
  pg.text(...m(36, (sockets.J1.y + sockets.J2.y) / 2 + 0.6), "Daisy Seed (under the board)", { size: 13, weight: 700, fill: SEED_C })
  prect(USB, { stroke: INK, width: 1.4, fill: "#9a9a9a" })
  prect(PLUG, PLUG_S)
  prect(OVER, OVER_S)
  pg.callout(...m(60, 80), ...m(USB.xMin + 0.6, USB.yMax - 0.8), "the Seed's USB-C receptacle", { size: 12, weight: 700 })
  pg.text(...m((PLUG.xMin + J3.body.xMin) / 2, (PLUG.yMin + PLUG.yMax) / 2 + 2.6), "plug", { size: 13, weight: 700, anchor: "middle" })
  pg.callout(...m(86, 54.5), ...m((OVER.xMin + OVER.xMax) / 2, (OVER.yMin + OVER.yMax) / 2), "shaded: the plug's space that J3's body fills", { size: 12, weight: 700, anchor: "end" })
  // dimensions: overrun and length below the plug, overlap above J3
  const yR = PLUG.yMax + 3
  const yL = PLUG.yMax + 7
  for (const x of [WALL_IN, PLUG.xMax]) pg.line(...m(x, PLUG.yMax), ...m(x, yR + 0.6), EXT)
  for (const x of [PLUG.xMin, PLUG.xMax]) pg.line(...m(x, PLUG.yMax), ...m(x, yL + 0.6), EXT)
  pg.dim(...m(WALL_IN, yR), ...m(PLUG.xMax, yR), f2(OVERRUN), ...m(PLUG.xMax + 0.6, yR + 0.6))
  pg.dim(...m(PLUG.xMin, yL), ...m(PLUG.xMax, yL), `plug ${f2(PLUG.xMax - PLUG.xMin)} long`, ...m((PLUG.xMin + PLUG.xMax) / 2, yL - 0.7), { anchor: "middle" })
  pg.text(...m(WALL_IN - 0.6, yR + 0.6), "past the wall's inner face", { size: 12, anchor: "end" })
  const yO = J3.body.yMin - 4.2
  for (const x of [OVER.xMin, OVER.xMax]) pg.line(...m(x, J3.body.yMin), ...m(x, yO - 0.6), EXT)
  pg.dim(...m(OVER.xMin, yO), ...m(OVER.xMax, yO), f2(OVER.xMax - OVER.xMin), ...m((OVER.xMin + OVER.xMax) / 2, yO - 0.7), { anchor: "middle" })
  const xO = OVER.xMin - 2.2
  for (const y of [OVER.yMin, OVER.yMax]) pg.line(...m(xO - 0.6, y), ...m(OVER.xMin, y), EXT)
  pg.dim(...m(xO, OVER.yMin), ...m(xO, OVER.yMax), f2(OVER.yMax - OVER.yMin), ...m(xO - 0.8, (OVER.yMin + OVER.yMax) / 2 + 0.6), { anchor: "end" })
  const sb = m(0, BOX.insideY.value + WALL + 6.5)
  pg.line(sb[0], sb[1], sb[0] + 10 * S, sb[1], { stroke: INK, width: 2 })
  for (const v of [0, 10]) pg.line(sb[0] + v * S, sb[1] - 5, sb[0] + v * S, sb[1] + 5, { stroke: INK, width: 2 })
  pg.text(sb[0] + 10 * S + 8, sb[1] + 4, "10 mm (view 1)", { size: 12, halo: false })
}

// ---------------------------------------------------------------- view 2: elevation from the front
const S2 = 12
const E = { ox: 1010, oy: 230, xMin: 66, xMax: 121, zTop: BOX.z.panelInnerFace.value + BOX.topPanel.value + 1 }
const e: Map2 = (x, z) => [E.ox + (x - E.xMin) * S2, E.oy + (E.zTop - z) * S2]
const erect = (x1: number, x2: number, z1: number, z2: number, s: Style): void => pg.rect(...e(x1, z1), ...e(x2, z2), s)
function elevation(): void {
  const panelTop = BOX.z.panelInnerFace.value + BOX.topPanel.value
  const bp = BOX.z.backPlateCentreFace.value
  pg.text(E.ox, E.oy - 122, "2. Elevation, seen from the front wall", { size: 18, weight: 700, halo: false })
  pg.text(E.ox, E.oy - 102, "Looking toward the rear wall; every depth is projected onto this picture.", { size: 13, halo: false })
  pg.text(E.ox, E.oy - 84, `J3 and the plug overlap in plan only for y ${f2(OVER.yMin)}..${f2(OVER.yMax)} (view 1).`, { size: 13, halo: false })
  pg.add(`<clipPath id="ev"><rect x="${E.ox}" y="${e(0, E.zTop)[1]}" width="${(E.xMax - E.xMin) * S2}" height="${(E.zTop - bp + 2) * S2}"/></clipPath><g clip-path="url(#ev)">`)
  erect(E.xMin, WALL_IN + WALL, BOX.z.panelInnerFace.value, panelTop, { fill: "#b9b9b9", stroke: "#777777", width: 1 })
  erect(WALL_IN, WALL_IN + WALL, BOX.z.rim.value, panelTop, { fill: "#b9b9b9", stroke: "#777777", width: 1 })
  erect(E.xMin, boardEdgeX, UNDER, BOX.z.topFace.value, { fill: "#c8d4a8", stroke: "#5c7f52", width: 1 })
  pg.line(...e(E.xMin, bp), ...e(WALL_IN, bp), { stroke: INK, width: 1.6 })
  for (const r of sockets.bodies) erect(r.xMin, r.xMax, SOCKET_Z.zMin, SOCKET_Z.zMax, { stroke: "#555555", width: 1, fill: "#d8d8d8", opacity: 0.8 })
  erect(SEED_PCB.xMin, SEED_PCB.xMax, SEED_PCB.zMin, SEED_PCB.zMax, { stroke: SEED_C, width: 1.4, fill: SEED_C, opacity: 0.35 })
  erect(SEED_VOL.xMin, SEED_VOL.xMax, SEED_VOL.zMin, SEED_PCB.zMin, { stroke: SEED_C, width: 1.2, dash: "6,3" })
  erect(USB.xMin, USB.xMax, USB.zMin, USB.zMax, { stroke: INK, width: 1.4, fill: "#9a9a9a" })
  erect(J3.body.xMin, J3.body.xMax, J3_Z.zMin, J3_Z.zMax, JACK)
  erect(PLUG.xMin, PLUG.xMax, PLUG.zMin, PLUG.zMax, PLUG_S)
  erect(OVER.xMin, OVER.xMax, OVER.zMin, OVER.zMax, OVER_S)
  pg.add("</g>")
  pg.text(...e(E.xMin + 0.5, panelTop + 0.5), "top panel", { size: 12, weight: 700 })
  pg.text(...e(E.xMin + 0.5, BOX.z.topFace.value + 0.4), "main board", { size: 12, weight: 700 })
  pg.text(...e(E.xMin + 0.5, SOCKET_Z.zMin - 1.3), "sockets J1, J2", { size: 12 })
  pg.text(...e(E.xMin + 0.5, SEED_PCB.zMax + 0.5), "Seed board", { size: 12, weight: 700, fill: SEED_C })
  pg.text(...e(E.xMin + 0.5, SEED_VOL.zMin + 0.6), "dashed: chip side", { size: 12, fill: SEED_C })
  pg.text(...e(96, bp + 0.5), "back plate, inner face", { size: 12, weight: 700 })
  pg.text(...e(J3.body.xMin + 0.4, J3_Z.zMax - 1.4), "J3 body", { size: 12, weight: 700 })
  pg.text(...e(WALL_IN + WALL + 0.3, 3), "right wall", { size: 12, weight: 700, halo: false })
  pg.callout(...e(E.xMin + 0.5, -18.7), ...e(USB.xMin + 0.5, USB.zMin + 0.5), "the Seed's USB-C receptacle", { size: 12, weight: 700 })
  pg.text(...e((PLUG.xMin + OVER.xMin) / 2, (PLUG.zMin + PLUG.zMax) / 2 - 0.5), "plug", { size: 13, weight: 700, anchor: "middle" })
  // z overlap, left of J3; overrun, below the plug
  const xz = OVER.xMin - 1.6
  for (const z of [OVER.zMin, OVER.zMax]) pg.line(...e(xz - 0.5, z), ...e(OVER.xMin, z), EXT)
  pg.dim(...e(xz, OVER.zMin), ...e(xz, OVER.zMax), f2(OVER.zMax - OVER.zMin), ...e(xz - 0.6, (OVER.zMin + OVER.zMax) / 2 - 0.4), { anchor: "end" })
  const zr = PLUG.zMin - 1.6
  for (const x of [WALL_IN, PLUG.xMax]) pg.line(...e(x, PLUG.zMin), ...e(x, zr - 0.5), EXT)
  pg.dim(...e(WALL_IN, zr), ...e(PLUG.xMax, zr), f2(OVERRUN), ...e((WALL_IN + PLUG.xMax) / 2, zr - 1.5), { anchor: "middle" })
  // z figures down the right
  const zs = [
    { z: UNDER, t: "main board underside" }, { z: OVER.zMax, t: "top of the plug" }, { z: OVER.zMin, t: "bottom of J3" },
    { z: PLUG.zMin, t: "bottom of the plug" },
  ].sort((a, b) => b.z - a.z)
  let last = -1e9
  for (const q of zs) {
    const y = Math.max(e(0, q.z)[1], last + 17)
    last = y
    pg.line(...e(PLUG.xMax, q.z), e(E.xMax, 0)[0] + 4, y, { stroke: "#9a9a9a", width: 0.8 })
    pg.text(e(E.xMax, 0)[0] + 8, y + 4, `z ${f2(q.z)}  ${q.t}`, { size: 12, halo: false })
  }
  const sb = e(E.xMin, bp - 3.5)
  pg.line(sb[0], sb[1], sb[0] + 10 * S2, sb[1], { stroke: INK, width: 2 })
  for (const v of [0, 10]) pg.line(sb[0] + v * S2, sb[1] - 5, sb[0] + v * S2, sb[1] + 5, { stroke: INK, width: 2 })
  pg.text(sb[0] + 10 * S2 + 8, sb[1] + 4, "10 mm (view 2)", { size: 12, halo: false })
}

// ---------------------------------------------------------------- notes
function notes(): void {
  const x = E.ox
  const lines = [
    `Plug space: ${f2(PLUG.yMax - PLUG.yMin)} wide, ${f2(PLUG.zMax - PLUG.zMin)} tall, from the receptacle's mouth at x ${f2(PLUG.xMin)} to x ${f2(PLUG.xMax)} (${f2(PLUG.xMax - PLUG.xMin)}).`,
    `Right wall: inner face x ${f2(WALL_IN)}, ${f2(WALL)} thick. The plug space ends ${f2(OVERRUN)} past the inner face, ${f2(OVERRUN - WALL)} past the outer face.`,
    `Overlap with J3's body (x ${f2(J3.body.xMin)}..${f2(J3.body.xMax)}): x ${f2(OVER.xMin)}..${f2(OVER.xMax)}, y ${f2(OVER.yMin)}..${f2(OVER.yMax)}, z ${f2(OVER.zMin)}..${f2(OVER.zMax)}.`,
    "The 35 is the USB Type-C plug overmold's reference length; the cable and strain relief beyond it are not in the volume (clearances.ts).",
    "z is measured from the main board's top face, up positive (box.ts).",
  ]
  lines.forEach((t, i) => pg.text(x, 725 + i * 20, t, { size: 13, halo: false, italic: i >= 3 }))
  pg.rect(x, 840, x + 34, 856, PLUG_S)
  pg.text(x + 44, 853, "the plug's space (seedVolumes, \"USB-C plug\")", { size: 12, halo: false })
  pg.rect(x, 866, x + 34, 882, OVER_S)
  pg.text(x + 44, 879, "the part of it that J3's body fills", { size: 12, halo: false })
  pg.rect(x, 892, x + 34, 908, JACK)
  pg.text(x + 44, 905, "J3's body (F.Fab, PART_HEIGHTS)", { size: 12, halo: false })
}

pg.text(40, 44, "The Seed's USB-C plug, with the Seed where the owner placed it", { size: 26, weight: 700, halo: false })
pg.text(40, 70, "To scale. Figures read from the layout data and the committed board.", { size: 14, halo: false })
plan()
elevation()
notes()
writeAndRender(pg, path.join(import.meta.dir, "usb-plug-at-seed"))
console.log(`plug x ${f2(PLUG.xMin)}..${f2(PLUG.xMax)} y ${f2(PLUG.yMin)}..${f2(PLUG.yMax)} z ${f2(PLUG.zMin)}..${f2(PLUG.zMax)}; overrun ${f2(OVERRUN)}`)
console.log(`overlap with J3: x ${f2(OVER.xMin)}..${f2(OVER.xMax)} y ${f2(OVER.yMin)}..${f2(OVER.yMax)} z ${f2(OVER.zMin)}..${f2(OVER.zMax)}`)
console.log(`J19 body ${JSON.stringify(J19.body)}; receptacle ${JSON.stringify(USB)}`)
