/**
 * Draws one page for the owner: why a straight USB-C plug cannot go into the Daisy Seed's USB-C port with the Seed
 * in the box. Two views on one page, both at the same scale:
 *   1. plan of the left part of the box, SEEN FROM BELOW (back plate off), x mirrored so the left wall is on the right;
 *   2. section through the USB-C socket's centre line (box y of the plug volume's centre), seen from the front.
 *
 * Every figure comes from the committed layout data (`circuits/h7-seed-prototype/layout/`) or from the footprint file
 * on disk; nothing is typed in. A figure that is missing throws, naming it. Run:  bun docs/h7-seed-prototype/usb-c-access.ts
 *
 * THE SEED IS AT LAYOUT B'S SOCKET POSE, WHICH NO LONGER BINDS: the owner answered this drawing by placing the Seed
 * himself (plan 2's amendment, 2026-12-02); `./layout-b-study-pose.ts` keeps the pose it was drawn at.
 *
 * Sources: BOX (box.ts), ANCHORS (anchors.ts), SEED / SEED_SEATED / seedToBox (seed.ts), seedVolumes (clearances.ts),
 * PART_HEIGHTS (heights.ts), MAIN_OUTLINE / WALL_CLEARANCE (outline.ts), footprint-geometry.ts + pose.ts for the J6 body.
 * The courtyard is read here from the footprint's F.CrtYd lines because footprint-geometry.ts reads F.Fab only.
 */
import fs from "node:fs"
import path from "node:path"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { footprintFilePath } from "../../lib/kicad/footprint-pads.ts"
import { child, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { h7SeedPrototype } from "../../circuits/h7-seed-prototype/board.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-prototype/designators.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import { ANCHORS } from "../../circuits/h7-seed-prototype/layout/anchors.ts"
import { BOX } from "../../circuits/h7-seed-prototype/layout/box.ts"
import { seedVolumes } from "../../circuits/h7-seed-prototype/layout/clearances.ts"
import { readFootprintGeometry } from "../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { PART_HEIGHTS } from "../../circuits/h7-seed-prototype/layout/heights.ts"
import { MAIN_OUTLINE, WALL_CLEARANCE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import { placeRect, type Rect } from "../../circuits/h7-seed-prototype/layout/pose.ts"
import { SEED, SEED_SEATED, seedToBox } from "../../circuits/h7-seed-prototype/layout/seed.ts"
import { LAYOUT_B_STUDY_J1, LAYOUT_B_STUDY_SOCKETS } from "./layout-b-study-pose.ts"

// ---------------------------------------------------------------- data
function need<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new Error(`usb-c-access.ts: ${what} is missing from the layout data; the drawing does not default it`)
  return v
}
const fmt = (v: number): string => v.toFixed(2)

const network = h7SeedPrototype()
const FP_DIR = defaultFootprintDir(defaultKicadCli())
const idOfRef = (ref: string): string => need(Object.entries(DESIGNATORS).find(([, r]) => r === ref)?.[0], `designator ${ref} in DESIGNATORS`)
const fpidOf = (ref: string): string =>
  need(network.components.find((c) => c.id === idOfRef(ref))?.part?.footprint, `the footprint of ${ref}`)
const anchorOf = (ref: string) => need(ANCHORS.find((a) => a.ref === ref), `the anchor of ${ref}`)

/** The footprint's F.CrtYd bounds (lines and rectangles only; anything else refuses). */
function courtyardBounds(file: string): Rect {
  const root = parseSexpr(fs.readFileSync(file, "utf8"))
  const xs: number[] = []
  const ys: number[] = []
  for (const n of root.nodes) {
    if (child(n, "layer")?.atoms[0] !== "F.CrtYd") continue
    if (n.name !== "fp_line" && n.name !== "fp_rect") throw new Error(`${file}: an F.CrtYd item "${n.name}" this drawing does not read; add it here rather than skip it`)
    for (const k of ["start", "end"]) {
      const p = need(child(n, k), `(${n.name} ${k}) in ${file}`)
      xs.push(Number(p.atoms[0]))
      ys.push(Number(p.atoms[1]))
    }
  }
  if (xs.length === 0 || [...xs, ...ys].some((v) => !Number.isFinite(v))) throw new Error(`${file} has no readable F.CrtYd outline`)
  return { xMin: Math.min(...xs), xMax: Math.max(...xs), yMin: Math.min(...ys), yMax: Math.max(...ys) }
}

interface Jack { readonly ref: string; readonly name: string; readonly body: Rect; readonly court: Rect }
const JACK_NAMES: Readonly<Record<string, string>> = { J6: "J_OUT_L", J7: "J_OUT_R", J16: "J_EXP" }
const jackFp = fpidOf("J6")
const jackFile = footprintFilePath(jackFp, FP_DIR, PROJECT_FOOTPRINT_LIBRARIES)
const jackGeom = readFootprintGeometry(jackFile)
const jackCourtLocal = courtyardBounds(jackFile)
const JACKS: readonly Jack[] = Object.entries(JACK_NAMES).map(([ref, name]) => {
  if (fpidOf(ref) !== jackFp) throw new Error(`${ref} has a different footprint from J6; this drawing reads one jack footprint`)
  const a = anchorOf(ref)
  return { ref, name, body: placeRect(a, jackGeom.fabBounds), court: placeRect(a, jackCourtLocal) }
})
const J6 = need(JACKS.find((j) => j.ref === "J6"), "J6")
const JACK_ABOVE = need(PART_HEIGHTS[jackFp], `PART_HEIGHTS for ${jackFp}`).above
const JACK_Z = { top: BOX.z.underside.value, bottom: BOX.z.underside.value - JACK_ABOVE }

const plugVol = need(seedVolumes(LAYOUT_B_STUDY_J1).find((v) => v.name === "USB-C plug"), 'the "USB-C plug" volume in seedVolumes')
const PLUG = {
  xMin: Math.min(...plugVol.polygon.map((p) => p.x)), xMax: Math.max(...plugVol.polygon.map((p) => p.x)),
  yMin: Math.min(...plugVol.polygon.map((p) => p.y)), yMax: Math.max(...plugVol.polygon.map((p) => p.y)),
  zMin: plugVol.zMin, zMax: plugVol.zMax,
}
const PLUG_LEN = PLUG.xMax - PLUG.xMin
const PLUG_W = PLUG.yMax - PLUG.yMin
const PLUG_H = PLUG.zMax - PLUG.zMin
const CUT_Y = (PLUG.yMin + PLUG.yMax) / 2

const corner = (mx: number, my: number, mz: number) => seedToBox(LAYOUT_B_STUDY_J1, { x: mx, y: my, z: mz })
const sc = [corner(0, 0, 0), corner(SEED.board.width, SEED.board.length, SEED.board.thickness)]
const SEED_BOX = {
  xMin: Math.min(...sc.map((p) => p.x)), xMax: Math.max(...sc.map((p) => p.x)),
  yMin: Math.min(...sc.map((p) => p.y)), yMax: Math.max(...sc.map((p) => p.y)),
  zMin: Math.min(...sc.map((p) => p.z)), zMax: Math.max(...sc.map((p) => p.z)),
}
const uc = [corner(SEED.usbC.xMin, SEED.usbC.yMin, SEED.usbC.zMin), corner(SEED.usbC.xMax, SEED.usbC.yMax, SEED.usbC.zMax)]
const USB = {
  xMin: Math.min(...uc.map((p) => p.x)), xMax: Math.max(...uc.map((p) => p.x)),
  yMin: Math.min(...uc.map((p) => p.y)), yMax: Math.max(...uc.map((p) => p.y)),
  zMin: Math.min(...uc.map((p) => p.z)), zMax: Math.max(...uc.map((p) => p.z)),
}
const MOUTH_X = USB.xMin
if (Math.abs(MOUTH_X - PLUG.xMax) > 0.01) throw new Error(`the plug volume's front ${PLUG.xMax} is not at the Seed's USB-C mouth ${MOUTH_X}; one of VOLUMES or seed.ts changed`)
if (CUT_Y < USB.yMin || CUT_Y > USB.yMax) throw new Error("the cut line through the plug's centre misses the USB-C socket")

const GAP = MOUTH_X - J6.body.xMax
const OVER = { xMin: Math.max(PLUG.xMin, J6.body.xMin), xMax: Math.min(PLUG.xMax, J6.body.xMax) }
const OVER_LEN = OVER.xMax - OVER.xMin
const WALL = BOX.walls.value
const BOARD_EDGE_X = WALL_CLEARANCE.value
const SOCKET_H = SEED_SEATED.socket.height
const socketRows = LAYOUT_B_STUDY_SOCKETS
const j1 = need(LAYOUT_B_STUDY_SOCKETS.find((a) => a.ref === "J1"), "J1 at the study pose")
const socketGeom = readFootprintGeometry(footprintFilePath(fpidOf("J1"), FP_DIR, PROJECT_FOOTPRINT_LIBRARIES))
const SOCKET_BODY = placeRect(j1, socketGeom.fabBounds)

// ---------------------------------------------------------------- svg helpers
const S = 7
const esc = (t: string): string => t.replace(/&/g, "&amp;").replace(/</g, "&lt;")
const out: string[] = []
const add = (s: string): void => { out.push(s) }
const INK = "#1b1b1b"
const num = (v: number): string => v.toFixed(1)

function text(x: number, y: number, t: string, o: { anchor?: "start" | "middle" | "end"; size?: number; weight?: number; halo?: boolean } = {}): void {
  const halo = o.halo === false ? "" : ' stroke="#ffffff" stroke-width="4" paint-order="stroke" stroke-linejoin="round"'
  add(`<text x="${num(x)}" y="${num(y)}" text-anchor="${o.anchor ?? "start"}" font-size="${o.size ?? 13}" font-weight="${o.weight ?? 400}" fill="${INK}"${halo}>${esc(t)}</text>`)
}
const line = (x1: number, y1: number, x2: number, y2: number, st = INK, w = 1, dash = ""): void =>
  add(`<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}" stroke="${st}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`)
const rect = (x: number, y: number, w: number, h: number, fill: string, stroke = INK, sw = 1.2, dash = ""): void =>
  add(`<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`)
const dimLine = (x1: number, x2: number, y: number): void =>
  add(`<line x1="${num(x1)}" y1="${num(y)}" x2="${num(x2)}" y2="${num(y)}" stroke="${INK}" stroke-width="1.3" marker-start="url(#arr)" marker-end="url(#arr)"/>`)

// ---------------------------------------------------------------- plan view (seen from below, x mirrored)
const P = { x0: 40, y0: 130, xMax: 86, xMin: -26, yMin: -17, yMax: 76 }
const PX = (x: number): number => P.x0 + (P.xMax - x) * S
const PY = (y: number): number => P.y0 + (y - P.yMin) * S
const prect = (r: Rect, fill: string, stroke = INK, sw = 1.2, dash = ""): void => rect(PX(r.xMax), PY(r.yMin), (r.xMax - r.xMin) * S, (r.yMax - r.yMin) * S, fill, stroke, sw, dash)

function drawPlan(): void {
  const vx = P.x0, vy = P.y0, vw = (P.xMax - P.xMin) * S, vh = (P.yMax - P.yMin) * S
  text(vx, vy - 38, "VIEW 1. PLAN OF THE LEFT PART OF THE BOX, SEEN FROM BELOW", { weight: 700, size: 15, halo: false })
  text(vx, vy - 20, "You are looking up at the main board with the back plate off. Left and right are swapped: the left wall is on the right of this view.", { size: 12, halo: false })
  add(`<clipPath id="planclip"><rect x="${vx}" y="${vy}" width="${vw}" height="${vh}"/></clipPath>`)
  add('<g clip-path="url(#planclip)">')
  // main board
  const pts = MAIN_OUTLINE.map((p) => `${num(PX(p.x))},${num(PY(p.y))}`).join(" ")
  add(`<polygon points="${pts}" fill="#e9edf2" stroke="#3b5775" stroke-width="1.6"/>`)
  // walls
  rect(PX(0), PY(P.yMin), WALL * S, (P.yMax - P.yMin) * S, "#b9b9b9")
  rect(PX(P.xMax), PY(-WALL), (P.xMax - P.xMin) * S, WALL * S, "#b9b9b9")
  // jacks: courtyard dashed, body solid
  for (const j of JACKS) {
    prect(j.court, "none", "#7a7a7a", 1, "5 3")
    prect(j.body, "#f4e3b8")
  }
  // Seed outline and its USB-C socket
  prect({ xMin: SEED_BOX.xMin, xMax: SEED_BOX.xMax, yMin: SEED_BOX.yMin, yMax: SEED_BOX.yMax }, "#cfe6d2", INK, 1.4)
  prect({ xMin: USB.xMin, xMax: USB.xMax, yMin: USB.yMin, yMax: USB.yMax }, "#dcdcdc", INK, 1.4)
  // plug (hatched) and its overlap with J6 (shaded)
  const plugR = { xMin: PLUG.xMin, xMax: PLUG.xMax, yMin: PLUG.yMin, yMax: PLUG.yMax }
  prect(plugR, "url(#hatch)", "#8a1c1c", 1.6)
  prect({ xMin: OVER.xMin, xMax: OVER.xMax, yMin: PLUG.yMin, yMax: PLUG.yMax }, "rgba(214,40,40,0.38)", "#8a1c1c", 1.6)
  add("</g>")
  rect(vx, vy, vw, vh, "none", "#999999", 0.8)

  // labels on the geometry
  text(PX(P.xMax) + 6, PY(-WALL) - 6 + 2 * S * 0, "rear wall", { size: 12 })
  text(PX(-WALL) + 10, PY(72), "left wall", { size: 13, weight: 700 })
  for (const j of JACKS) text(PX(j.body.xMax - 0.5), PY(j.body.yMin) + 15, `${j.ref} (${j.name})`, { size: 12, weight: j.ref === "J6" ? 700 : 400 })
  // plug text, inside the hatched rectangle
  const cx = PX((PLUG.xMin + PLUG.xMax) / 2)
  text(cx, PY(CUT_Y) - 6, "the plug's body needs this space", { anchor: "middle", size: 13, weight: 700 })
  text(cx, PY(CUT_Y) + 10, "(shaded: J6's body is already there)", { anchor: "middle", size: 12 })
  // Seed text
  text(PX((SEED_BOX.xMin + SEED_BOX.xMax) / 2 + 6), PY((SEED_BOX.yMin + SEED_BOX.yMax) / 2) - 2, "Daisy Seed", { anchor: "middle", size: 14, weight: 700 })
  text(PX((SEED_BOX.xMin + SEED_BOX.xMax) / 2 + 6), PY((SEED_BOX.yMin + SEED_BOX.yMax) / 2) + 14, "chip side toward you", { anchor: "middle", size: 12 })
  text(PX((USB.xMin + USB.xMax) / 2), PY((USB.yMin + USB.yMax) / 2) + 4, "USB-C", { anchor: "middle", size: 12, weight: 700 })
  // main board edge: leader through the narrow slot between J6 and J7
  const slotY = (J6.body.yMax + need(JACKS.find((j) => j.ref === "J7"), "J7").body.yMin) / 2
  line(PX(BOARD_EDGE_X), PY(slotY), PX(-WALL) + 8, PY(slotY), INK, 1)
  text(PX(-WALL) + 12, PY(slotY) + 4, "main board edge", { size: 12 })
  // callout under the Seed
  const cy = PY(SEED_BOX.yMax) + 40
  const lx = PX(PLUG.xMax - 2)
  line(lx, PY(PLUG.yMax), lx, cy - 4, INK, 1)
  text(lx - 8, cy, "Plug body (hatched):", { anchor: "end", size: 12, weight: 700 })
  text(lx - 8, cy + 16, `${fmt(PLUG_W)} wide, ${fmt(PLUG_H)} tall, ${fmt(PLUG_LEN)} long`, { anchor: "end", size: 12 })
  text(lx - 8, cy + 32, "It starts at the USB-C mouth and runs toward the left wall.", { anchor: "end", size: 12 })
  text(PX(P.xMax) + 6, PY(P.yMax) + 18, "front of the box (toward the player)", { size: 12, halo: false })

  // dimensions, above the rear wall
  const rows = { gap: -5.2, over: -9.2, plug: -13.2 }
  const ext = (x: number, yTo: number, yFrom: number): void => line(PX(x), PY(yFrom), PX(x), PY(yTo), "#555555", 0.8, "2 2")
  ext(J6.body.xMax, rows.gap, PLUG.yMin); ext(MOUTH_X, rows.plug, PLUG.yMin)
  ext(OVER.xMin, rows.over, PLUG.yMin); ext(OVER.xMax, rows.over, PLUG.yMin); ext(PLUG.xMin, rows.plug, PLUG.yMin)
  dimLine(PX(MOUTH_X), PX(J6.body.xMax), PY(rows.gap))
  dimLine(PX(OVER.xMax), PX(OVER.xMin), PY(rows.over))
  dimLine(PX(MOUTH_X), PX(PLUG.xMin), PY(rows.plug))
  text(PX(MOUTH_X) - 8, PY(rows.gap) + 4, `gap ${fmt(GAP)}: from the USB-C mouth to J6's body`, { anchor: "end", size: 12, weight: 700 })
  text(PX((OVER.xMin + OVER.xMax) / 2), PY(rows.over) - 5, `overlap ${fmt(OVER_LEN)}`, { anchor: "middle", size: 12, weight: 700 })
  text(PX((PLUG.xMin + PLUG.xMax) / 2), PY(rows.plug) - 5, `plug length ${fmt(PLUG_LEN)}`, { anchor: "middle", size: 12, weight: 700 })
  scaleBar(P.x0 + 10, PY(P.yMax) + 40)
}

function scaleBar(x: number, y: number): void {
  const mm = 20
  line(x, y, x + mm * S, y, INK, 2)
  for (const k of [0, mm]) line(x + k * S, y - 5, x + k * S, y + 5, INK, 2)
  text(x + mm * S + 8, y + 4, `${mm} mm (both views are drawn at this scale)`, { size: 12, halo: false })
}

// ---------------------------------------------------------------- section view
const Q = { x0: 930, y0: 190, xMin: -8, xMax: 86, zTop: 14 }
const QX = (x: number): number => Q.x0 + (x - Q.xMin) * S
const QZ = (z: number): number => Q.y0 + (Q.zTop - z) * S
const qrect = (x1: number, x2: number, zLow: number, zHigh: number, fill: string, stroke = INK, sw = 1.2, dash = ""): void =>
  rect(QX(x1), QZ(zHigh), (x2 - x1) * S, (zHigh - zLow) * S, fill, stroke, sw, dash)

function drawSection(): void {
  const panelTop = BOX.z.panelInnerFace.value + BOX.topPanel.value
  text(Q.x0, Q.y0 - 68, "VIEW 2. SECTION THROUGH THE USB-C SOCKET'S CENTRE LINE, SEEN FROM THE FRONT", { weight: 700, size: 15, halo: false })
  text(Q.x0, Q.y0 - 50, `Cut at ${fmt(CUT_Y)} from the rear wall. The left wall is on the left. Up is toward the top panel.`, { size: 12, halo: false })
  // walls, panel, board
  qrect(-WALL, 0, BOX.z.rim.value, panelTop, "#b9b9b9")
  qrect(-WALL, Q.xMax, BOX.z.panelInnerFace.value, panelTop, "#b9b9b9")
  qrect(BOARD_EDGE_X, Q.xMax, BOX.z.underside.value, BOX.z.topFace.value, "#c8d4a8")
  // sockets J1/J2 are off the cut line: shown dashed, at their real height
  qrect(SOCKET_BODY.xMin, SOCKET_BODY.xMax, BOX.z.underside.value - SOCKET_H, BOX.z.underside.value, "none", "#666666", 1, "5 3")
  // J6
  qrect(J6.body.xMin, J6.body.xMax, JACK_Z.bottom, JACK_Z.top, "#f4e3b8")
  // Seed board (chip side down) and USB-C socket
  qrect(SEED_BOX.xMin, SEED_BOX.xMax, SEED_BOX.zMin, SEED_BOX.zMax, "#cfe6d2", INK, 1.4)
  qrect(USB.xMin, USB.xMax, USB.zMin, SEED_BOX.zMin, "#dcdcdc", INK, 1.4)
  // back plate
  const bp = BOX.z.backPlateCentreFace.value
  qrect(-WALL, Q.xMax, bp - 1.4, bp, "url(#plate)", INK, 1.2)
  // plug and overlap
  qrect(PLUG.xMin, PLUG.xMax, PLUG.zMin, PLUG.zMax, "url(#hatch)", "#8a1c1c", 1.6)
  qrect(OVER.xMin, OVER.xMax, PLUG.zMin, PLUG.zMax, "rgba(214,40,40,0.38)", "#8a1c1c", 1.6)
  // board break marks at the right end
  for (const dx of [0, 6]) line(QX(Q.xMax) - 4 + dx, QZ(BOX.z.topFace.value) + 4, QX(Q.xMax) + 4 + dx, QZ(BOX.z.underside.value) - 4, INK, 1)

  // names
  text(QX(-WALL) - 2, QZ(panelTop) - 8, "left wall", { size: 13, weight: 700 })
  text(QX(14), QZ(panelTop) - 8, "top panel", { size: 13, weight: 700 })
  text(QX(14), QZ(BOX.z.topFace.value) - 6, "main board", { size: 13, weight: 700 })
  text(QX(J6.body.xMin + 1), QZ(JACK_Z.top) + 17, `${J6.ref} (${J6.name}) body`, { size: 12, weight: 700 })
  text(QX(J6.body.xMin + 1), QZ(JACK_Z.top) + 32, `${fmt(JACK_ABOVE)} tall below the board`, { size: 12 })
  text(QX(32.5), QZ(BOX.z.underside.value - SOCKET_H / 2) + 4, "sockets J1, J2 (not on this cut)", { size: 11 })
  const pcx = QX((PLUG.xMin + PLUG.xMax) / 2)
  text(pcx, QZ((PLUG.zMin + PLUG.zMax) / 2) - 3, "the plug's body needs this space", { anchor: "middle", size: 13, weight: 700 })
  text(pcx, QZ((PLUG.zMin + PLUG.zMax) / 2) + 13, "(shaded: J6's body is already there)", { anchor: "middle", size: 12 })
  text(QX(46), QZ(SEED_BOX.zMin) + 16, "Daisy Seed, chip side down", { size: 13, weight: 700 })
  text(QX(USB.xMin + 1.2), QZ(USB.zMin) + 16, "USB-C socket on the Seed,", { size: 12, weight: 700 })
  text(QX(USB.xMin + 1.2), QZ(USB.zMin) + 31, "its mouth faces the left wall", { size: 12 })
  text(QX(46), QZ(bp) + 22, "back plate", { size: 13, weight: 700 })

  // gap dimension at the free height between sockets and Seed board
  const gz = (BOX.z.underside.value - SOCKET_H + SEED_BOX.zMax) / 2
  line(QX(J6.body.xMax), QZ(JACK_Z.top), QX(J6.body.xMax), QZ(PLUG.zMax) - 2, "#555555", 0.8, "2 2")
  line(QX(MOUTH_X), QZ(JACK_Z.top), QX(MOUTH_X), QZ(PLUG.zMax) - 2, "#555555", 0.8, "2 2")
  dimLine(QX(MOUTH_X), QX(J6.body.xMax), QZ(gz))
  text(QX(MOUTH_X) + 8, QZ(gz) + 1, `gap ${fmt(GAP)}: from the USB-C mouth to J6's body`, { size: 12, weight: 700 })

  // z figures down the right edge, spread so no two labels touch
  const zs: { z: number; t: string }[] = [
    { z: BOX.z.panelInnerFace.value, t: "panel's inner face" },
    { z: BOX.z.topFace.value, t: "main board top face" },
    { z: BOX.z.underside.value, t: "main board underside" },
    { z: PLUG.zMax, t: "top of the plug" },
    { z: SEED_SEATED.zPcbBottom, t: "Seed board, pin side" },
    { z: PLUG.zMin, t: "bottom of the plug" },
    { z: JACK_Z.bottom, t: "bottom of J6" },
    { z: bp, t: "back plate, inner face" },
  ].sort((a, b) => b.z - a.z)
  const labelX = QX(Q.xMax) + 40
  const ys: number[] = []
  zs.forEach((e, i) => { ys.push(Math.max(QZ(e.z), i === 0 ? -1e9 : need(ys[i - 1], "previous z label") + 17)) })
  zs.forEach((e, i) => {
    const y = need(ys[i], "z label position")
    line(QX(-WALL), QZ(e.z), QX(Q.xMax), QZ(e.z), "#9a9a9a", 0.7, "1 4")
    line(QX(Q.xMax), QZ(e.z), labelX - 6, y, "#9a9a9a", 0.8)
    text(labelX, y + 4, `z = ${e.z.toFixed(2)}  ${e.t}`, { size: 12 })
  })
  scaleBar(Q.x0 + 10, QZ(bp) + 78)
}

// ---------------------------------------------------------------- key
function drawKey(): void {
  const x = Q.x0
  const y = 620
  text(x, y, "KEY", { weight: 700, size: 13, halo: false })
  rect(x, y + 12, 34, 16, "url(#hatch)", "#8a1c1c", 1.4)
  text(x + 44, y + 25, "the plug's body (a standard USB-C plug at its reference size)", { size: 12, halo: false })
  rect(x, y + 36, 34, 16, "rgba(214,40,40,0.38)", "#8a1c1c", 1.4)
  text(x + 44, y + 49, "the part of the plug's space that J6's body already fills", { size: 12, halo: false })
  rect(x, y + 60, 34, 16, "#f4e3b8")
  text(x + 44, y + 73, "left-wall jack bodies (dashed outline in the plan: the footprint's courtyard)", { size: 12, halo: false })
  rect(x, y + 84, 34, 16, "#cfe6d2")
  text(x + 44, y + 97, "the Daisy Seed's board", { size: 12, halo: false })
  rect(x, y + 108, 34, 16, "#b9b9b9")
  text(x + 44, y + 121, "box walls and top panel", { size: 12, halo: false })
}

// ---------------------------------------------------------------- page
const W = 1860
const H = 870
add(`<rect width="${W}" height="${H}" fill="#ffffff"/>`)
text(40, 38, "Seed USB-C plug: plan from below, and section", { size: 24, weight: 700, halo: false })
text(40, 60, `Figures are read from the layout data: plug ${fmt(PLUG_W)} x ${fmt(PLUG_H)} x ${fmt(PLUG_LEN)}, Seed seated with its board ${fmt(SEED_SEATED.belowUnderside)} below the main board's underside.`, { size: 13, halo: false })
drawPlan()
drawSection()
drawKey()

const defs =
  '<defs>' +
  '<marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#1b1b1b"/></marker>' +
  '<pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="rgba(255,255,255,0.55)"/><line x1="0" y1="0" x2="0" y2="9" stroke="#8a1c1c" stroke-width="2.2"/></pattern>' +
  '<pattern id="plate" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="8" height="8" fill="#e4e4e4"/><line x1="0" y1="0" x2="0" y2="8" stroke="#777777" stroke-width="1.4"/></pattern>' +
  '</defs>'
/** Some SVG converters (ImageMagick's) read rgba() as opaque black, so translucent fills are written as fill plus fill-opacity. */
const translucent = (t: string): string =>
  t.replace(/fill="rgba\(214,40,40,0\.38\)"/g, 'fill="#d62828" fill-opacity="0.38"').replace(/fill="rgba\(255,255,255,0\.55\)"/g, 'fill="#ffffff" fill-opacity="0.55"')
const svg = translucent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif">${defs}${out.join("\n")}</svg>\n`)
const target = path.join(import.meta.dir, "usb-c-access.svg")
fs.writeFileSync(target, svg)
console.log(`wrote ${target}`)
