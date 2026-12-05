/**
 * The numbers behind `./seed-rotation.ts`: the Daisy Seed turned, with its two sockets (J1, J2), about its own plan
 * centre to eight angles, and at each what the USB-C plug runs into, what the Seed, its sockets and its plug
 * intersect, whether they stay on the main board, and whether our own module's outline still fits.
 *
 * THE SEED IS AT LAYOUT B'S SOCKET POSE, WHICH NO LONGER BINDS: the owner answered this study by placing the Seed
 * himself (plan 2's amendment, 2026-12-02). `../layout-b-study-pose.ts` keeps the pose and the withdrawn module
 * outline this study was drawn with, so its committed picture stays reproducible.
 *
 * Every figure is read from `circuits/h7-seed-prototype/layout/` or from the footprint files on disk. A figure that
 * is missing throws, naming it. Nothing here moves a panel part: the anchors are read, never changed.
 *
 * Z bands (z = 0 at the main board's top face, up positive; BOX.z):
 * - an underside part's body: from the underside down by `heightOf(fp).above`; its courtyard takes the same band;
 * - the NMJ6HCD2's rear tab (drawn on its F.Fab): NMJ6_REAR_TAB.offFace below the underside;
 * - a top-face part's leads: from the underside down by `heightOf(fp).below` (the trim bound), over its pads;
 * - a hung footswitch board: its outline, from the hung board's own underside (standoff + shims + 1.6 board below the
 *   main board's underside) up to the main board's underside, since its standoffs, switch and header fill that gap;
 * - the Seed: its board outline and USB-C socket, from the model's lowest bottom-side part to its tallest point;
 * - the sockets: their F.Fab bodies, from the underside down to the Seed's board (socket, exposed post, insulator);
 * - walls: every z; the back plate's lip band: within BOX.lipBandWidth of a wall, below the lip's top.
 * The corner boss allowances have no z in the data, so a contact with one is reported separately, never as a figure.
 */
import fs from "node:fs"
import { defaultFootprintDir, defaultKicadCli } from "../../../lib/kicad/install.ts"
import { footprintFilePath } from "../../../lib/kicad/footprint-pads.ts"
import { child, parseSexpr } from "../../../lib/kicad/sexpr.ts"
import { h7SeedPrototype } from "../../../circuits/h7-seed-prototype/board.ts"
import { DESIGNATORS } from "../../../circuits/h7-seed-prototype/designators.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../../circuits/h7-seed-prototype/footprint-library.ts"
import { ANCHORS, FOOTSWITCH_AXES, type Anchor } from "../../../circuits/h7-seed-prototype/layout/anchors.ts"
import { BOX, cornerAllowances } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { NMJ6_REAR_TAB, straightUsbPlugVolume } from "../../../circuits/h7-seed-prototype/layout/clearances.ts"
import { readFootprintGeometry } from "../../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { refuseOpen } from "../../../circuits/h7-seed-prototype/layout/open-at-board-depth.ts"
import { heightOf } from "../../../circuits/h7-seed-prototype/layout/heights.ts"
import { FSW1_OUTLINE, FSW2_OUTLINE, MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { placeLocal, placeRect, type Point, type Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { SEED, SEED_SEATED, seedPinPosition, seedToBox } from "../../../circuits/h7-seed-prototype/layout/seed.ts"
import { LAYOUT_B_STUDY_J1, LAYOUT_B_STUDY_SOCKETS, WITHDRAWN_MODULE_VOLUME } from "../layout-b-study-pose.ts"
import { corridorContact, convexIntersection, polyInsideRing, rectPoly, rotateAbout, rotatePoly, type Poly } from "./geometry.ts"

export function need<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new Error(`seed-rotation: ${what} is missing from the layout data; the study does not default it`)
  return v
}

// ---------------------------------------------------------------- footprints
const network = h7SeedPrototype()
const FP_DIR = defaultFootprintDir(defaultKicadCli())
const idOfRef = (ref: string): string => need(Object.entries(DESIGNATORS).find(([, r]) => r === ref)?.[0], `designator ${ref} in DESIGNATORS`)
export const fpidOf = (ref: string): string => need(network.components.find((c) => c.id === idOfRef(ref))?.part?.footprint, `the footprint of ${ref}`)
const fileOf = (ref: string): string => footprintFilePath(fpidOf(ref), FP_DIR, PROJECT_FOOTPRINT_LIBRARIES)

/** A footprint's F.CrtYd bounds: lines, rectangles, circles and polygons; anything else refuses. */
function courtyardBounds(file: string): Rect {
  const root = parseSexpr(fs.readFileSync(file, "utf8"))
  const xs: number[] = []
  const ys: number[] = []
  const at = (n: (typeof root.nodes)[number], k: string): Point => {
    const p = need(child(n, k), `(${n.name} ${k}) in ${file}`)
    return { x: Number(p.atoms[0]), y: Number(p.atoms[1]) }
  }
  for (const n of root.nodes) {
    if (child(n, "layer")?.atoms[0] !== "F.CrtYd") continue
    if (n.name === "fp_line" || n.name === "fp_rect") {
      for (const p of [at(n, "start"), at(n, "end")]) { xs.push(p.x); ys.push(p.y) }
    } else if (n.name === "fp_circle") {
      const c = at(n, "center")
      const e = at(n, "end")
      const r = Math.hypot(e.x - c.x, e.y - c.y)
      xs.push(c.x - r, c.x + r); ys.push(c.y - r, c.y + r)
    } else if (n.name === "fp_poly") {
      for (const xy of need(child(n, "pts"), `(fp_poly pts) in ${file}`).nodes) { xs.push(Number(xy.atoms[0])); ys.push(Number(xy.atoms[1])) }
    } else {
      throw new Error(`${file}: an F.CrtYd item "${n.name}" this study does not read; add it here rather than skip it`)
    }
  }
  if (xs.length === 0 || [...xs, ...ys].some((v) => !Number.isFinite(v))) throw new Error(`${file} has no readable F.CrtYd outline`)
  return { xMin: Math.min(...xs), xMax: Math.max(...xs), yMin: Math.min(...ys), yMax: Math.max(...ys) }
}

// ---------------------------------------------------------------- obstacles (fixed: anchors never move)
export type Kind = "body" | "courtyard" | "leads" | "hung" | "wall" | "lip" | "corner"
export interface Solid { readonly ref: string; readonly label: string; readonly kind: Kind; readonly poly: Poly; readonly zMin: number; readonly zMax: number }

const UNDER = BOX.z.underside.value
const INF = 1e6
const SEED_REFS = ["J1", "J2"]
const isNmj6 = (fp: string): boolean => fp.includes("NMJ6HCD2")
const panelParts: readonly Anchor[] = ANCHORS.filter((a) => !FOOTSWITCH_AXES.includes(a.ref) && !SEED_REFS.includes(a.ref))

export const OBSTACLES: readonly Solid[] = (() => {
  const out: Solid[] = []
  for (const a of panelParts) {
    const fp = fpidOf(a.ref)
    const file = fileOf(a.ref)
    const g = readFootprintGeometry(file)
    const h = heightOf(fp)
    if (a.side === "bottom") {
      const z = { zMin: UNDER - h.above, zMax: UNDER }
      out.push({ ref: a.ref, label: `${a.ref} courtyard`, kind: "courtyard", poly: rectPoly(placeRect(a, courtyardBounds(file))), ...z })
      if (isNmj6(fp)) {
        // The NMJ6HCD2's F.Fab already draws the rear tab (local x -6.83..-3.91, y 3.765..12.465). Its bounds are split
        // so the tab keeps its own z band: the body proper starts where the tab ends, the tab's depth (23.53 - 20.61)
        // behind the F.Fab's back edge, and the tab spans NMJ6_REAR_TAB.halfWidth either side of the body's mid-line.
        const b = g.fabBounds
        const tabEnd = b.xMin + (NMJ6_REAR_TAB.behindFront.max - NMJ6_REAR_TAB.behindFront.min)
        const axis = (b.yMin + b.yMax) / 2
        const tab: Rect = { xMin: b.xMin, xMax: tabEnd, yMin: axis - NMJ6_REAR_TAB.halfWidth, yMax: axis + NMJ6_REAR_TAB.halfWidth }
        out.push({ ref: a.ref, label: `${a.ref} body`, kind: "body", poly: rectPoly(placeRect(a, { ...b, xMin: tabEnd })), ...z })
        out.push({ ref: a.ref, label: `${a.ref} rear tab`, kind: "body", poly: rectPoly(placeRect(a, tab)), zMin: UNDER - NMJ6_REAR_TAB.offFace.max, zMax: UNDER - NMJ6_REAR_TAB.offFace.min })
      } else {
        out.push({ ref: a.ref, label: `${a.ref} body`, kind: "body", poly: rectPoly(placeRect(a, g.fabBounds)), ...z })
      }
    } else {
      for (const p of g.pads) {
        const r = placeRect(a, { xMin: p.x - p.width / 2, xMax: p.x + p.width / 2, yMin: p.y - p.height / 2, yMax: p.y + p.height / 2 })
        out.push({ ref: a.ref, label: `${a.ref} leads`, kind: "leads", poly: rectPoly(r), zMin: UNDER - h.below, zMax: UNDER })
      }
    }
  }
  // The hung boards' z is an open owner question at this prototype's 8.4 (CR-SEED-BOARD-DEPTH): refused, not computed
  // from the 10.7 stack. The committed study is the record of the 10.7 board.
  const hungBottom: number = refuseOpen("hungStack", "docs/h7-seed-prototype/seed-rotation/study.ts (the hung boards' z)") - BOX.boardThickness.value
  for (const [ref, o] of [["FSW1 hung board", FSW1_OUTLINE], ["FSW2 hung board", FSW2_OUTLINE]] as const) {
    out.push({ ref, label: ref, kind: "hung", poly: o.slice(0, -1), zMin: hungBottom, zMax: UNDER })
  }
  const X = BOX.insideX.value
  const Y = BOX.insideY.value
  const L = BOX.lipBandWidth.value
  const walls: [string, Rect][] = [
    ["left wall", { xMin: -INF, xMax: 0, yMin: -INF, yMax: INF }], ["right wall", { xMin: X, xMax: INF, yMin: -INF, yMax: INF }],
    ["rear wall", { xMin: -INF, xMax: INF, yMin: -INF, yMax: 0 }], ["front wall", { xMin: -INF, xMax: INF, yMin: Y, yMax: INF }],
  ]
  for (const [n, r] of walls) out.push({ ref: n, label: n, kind: "wall", poly: rectPoly(r), zMin: -INF, zMax: INF })
  const lips: [string, Rect][] = [
    ["left", { xMin: 0, xMax: L, yMin: 0, yMax: Y }], ["right", { xMin: X - L, xMax: X, yMin: 0, yMax: Y }],
    ["rear", { xMin: 0, xMax: X, yMin: 0, yMax: L }], ["front", { xMin: 0, xMax: X, yMin: Y - L, yMax: Y }],
  ]
  for (const [n, r] of lips) out.push({ ref: `lip ${n}`, label: `back plate lip band (${n})`, kind: "lip", poly: rectPoly(r), zMin: -INF, zMax: BOX.z.lipTop.value })
  cornerAllowances().forEach((r, i) => out.push({ ref: `corner ${i + 1}`, label: "corner boss allowance (no height in the data)", kind: "corner", poly: rectPoly(r), zMin: -INF, zMax: INF }))
  return out
})()

/** The pot bodies on the top face: each RV16AF-41's F.Fab circle, placed. */
export const POT_BODIES: readonly { ref: string; c: Point; r: number }[] = panelParts
  .filter((a) => fpidOf(a.ref).includes("RV16AF-41"))
  .map((a) => {
    const circle = need(readFootprintGeometry(fileOf(a.ref)).fabCircles[0], `the F.Fab body circle of ${a.ref}'s footprint`)
    return { ref: a.ref, c: placeLocal(a, { x: circle.cx, y: circle.cy }), r: circle.r }
  })

// ---------------------------------------------------------------- the Seed at 0 degrees
const modelRect = (r: Rect): Poly => rectPoly(r).map((p) => { const b = seedToBox(LAYOUT_B_STUDY_J1, { x: p.x, y: p.y, z: 0 }); return { x: b.x, y: b.y } })
const zOfModel = (z: number): number => seedToBox(LAYOUT_B_STUDY_J1, { x: 0, y: 0, z }).z
export const SEED_CENTRE: Point = (() => { const b = seedToBox(LAYOUT_B_STUDY_J1, { x: SEED.board.width / 2, y: SEED.board.length / 2, z: 0 }); return { x: b.x, y: b.y } })()
const SEED_BOARD0 = modelRect({ xMin: 0, xMax: SEED.board.width, yMin: 0, yMax: SEED.board.length })
const USB0 = modelRect(SEED.usbC)
export const SEED_Z = { zMin: zOfModel(SEED.tallestZ.value), zMax: zOfModel(SEED.bottomSide.envelope.zMin) }
const USB_Z = { zMin: zOfModel(SEED.usbC.zMax), zMax: zOfModel(SEED.usbC.zMin) }
const socketAnchors = LAYOUT_B_STUDY_SOCKETS
const SOCKETS0 = socketAnchors.map((a) => ({ ref: a.ref, poly: rectPoly(placeRect(a, readFootprintGeometry(fileOf(a.ref)).fabBounds)) }))
const SOCKET_Z = { zMin: SEED_SEATED.zPcbBottom, zMax: UNDER }
export const PLUG_VOLUME = straightUsbPlugVolume(LAYOUT_B_STUDY_J1)
export const MODULE_VOLUME = WITHDRAWN_MODULE_VOLUME
const PLUG0 = PLUG_VOLUME.polygon.slice(0, -1)
const MODULE0 = MODULE_VOLUME.polygon.slice(0, -1)
const px = PLUG0.map((p) => p.x)
const py = PLUG0.map((p) => p.y)
export const PLUG_LENGTH = Math.max(...px) - Math.min(...px)
export const PLUG_HALF_WIDTH = (Math.max(...py) - Math.min(...py)) / 2
const MOUTH0: Point = { x: Math.max(...px), y: (Math.max(...py) + Math.min(...py)) / 2 }
const usbMouthX = Math.min(...USB0.map((p) => p.x))
if (Math.abs(usbMouthX - MOUTH0.x) > 0.01) throw new Error(`the plug volume's front ${MOUTH0.x} is not at the Seed's USB-C mouth ${usbMouthX}; one of VOLUMES or seed.ts changed`)
const DIR0: Point = { x: -1, y: 0 }

// ---------------------------------------------------------------- one orientation
export interface Hit { readonly label: string; readonly kind: Kind; readonly target: string }
export interface Orientation {
  readonly angle: number
  readonly faces: string
  readonly seed: Poly
  readonly usb: Poly
  readonly sockets: readonly { ref: string; poly: Poly }[]
  readonly plug: Poly
  readonly module: Poly
  readonly mouth: Point
  readonly dir: Point
  readonly free: number
  readonly firstHit: string
  readonly cornerFirst: number | undefined
  readonly fullFits: boolean
  readonly rightAngle: { depth: number; floor: string }
  readonly hits: readonly Hit[]
  readonly plugShaded: readonly Poly[]
  readonly inside: boolean
  readonly outsideParts: readonly string[]
  readonly tailsUnder: readonly string[]
  readonly moduleFits: boolean
  readonly moduleCrosses: readonly string[]
}

const zOverlap = (a: { zMin: number; zMax: number }, b: { zMin: number; zMax: number }): boolean => a.zMin < b.zMax - 1e-9 && b.zMin < a.zMax - 1e-9

function facing(d: Point): string {
  const h = d.x < -0.5 ? "left" : d.x > 0.5 ? "right" : ""
  const v = d.y < -0.5 ? "rear" : d.y > 0.5 ? "front" : ""
  if (h !== "" && v !== "") return `the ${v}-${h} corner`
  return `the ${h || v} wall`
}

export function orient(angle: number): Orientation {
  const rot = (p: Poly): Poly => rotatePoly(p, SEED_CENTRE, angle)
  const seed = rot(SEED_BOARD0)
  const usb = rot(USB0)
  const sockets = SOCKETS0.map((s) => ({ ref: s.ref, poly: rot(s.poly) }))
  const plug = rot(PLUG0)
  const module = rot(MODULE0)
  const mouth = rotateAbout(MOUTH0, SEED_CENTRE, angle)
  const tip = rotateAbout({ x: MOUTH0.x + DIR0.x, y: MOUTH0.y + DIR0.y }, SEED_CENTRE, angle)
  const dir = { x: tip.x - mouth.x, y: tip.y - mouth.y }
  const plugZ = { zMin: PLUG_VOLUME.zMin, zMax: PLUG_VOLUME.zMax }

  // the straight plug: the nearest body (not courtyard, not leads) or wall in the plug's z band
  let free = Infinity
  let firstHit = ""
  let cornerFirst: number | undefined
  for (const o of OBSTACLES) {
    if (o.kind === "courtyard" || o.kind === "leads" || !zOverlap(o, plugZ)) continue
    const t = corridorContact(mouth, dir, PLUG_HALF_WIDTH, o.poly)
    if (t === undefined) continue
    if (o.kind === "corner") { cornerFirst = Math.min(cornerFirst ?? Infinity, t); continue }
    if (t < free - 1e-9) { free = t; firstHit = o.label }
  }
  if (!Number.isFinite(free)) throw new Error(`at ${angle} degrees the plug's corridor meets no wall; the wall solids are wrong`)

  const L = BOX.lipBandWidth.value
  const nearWall = mouth.x < L || mouth.x > BOX.insideX.value - L || mouth.y < L || mouth.y > BOX.insideY.value - L
  const floorZ = nearWall ? BOX.z.lipTop.value : BOX.z.backPlateCentreFace.value
  const outsideBox = mouth.x < 0 || mouth.x > BOX.insideX.value || mouth.y < 0 || mouth.y > BOX.insideY.value
  const rightAngle = outsideBox
    ? { depth: Number.NaN, floor: "none: the mouth itself is past the wall" }
    : { depth: PLUG_VOLUME.zMin - floorZ, floor: nearWall ? "the back plate's lip top (the mouth is within the lip band)" : "the back plate's inner face" }

  // collisions with the Seed, its sockets and the full plug volume
  const targets: { name: string; polys: readonly Poly[]; z: { zMin: number; zMax: number }; leads: boolean }[] = [
    { name: "Seed", polys: [seed], z: SEED_Z, leads: false },
    { name: "Seed USB-C socket", polys: [usb], z: USB_Z, leads: false },
    ...sockets.map((s) => ({ name: `socket ${s.ref}`, polys: [s.poly], z: SOCKET_Z, leads: true })),
    { name: "plug space", polys: [plug], z: plugZ, leads: false },
  ]
  const hits: Hit[] = []
  const plugShaded: Poly[] = []
  for (const o of OBSTACLES) {
    if (o.kind === "lip") continue
    for (const t of targets) {
      if (o.kind === "leads" && !t.leads) continue
      if (!zOverlap(o, t.z)) continue
      for (const p of t.polys) {
        const x = convexIntersection(p, o.poly)
        if (x.length === 0) continue
        if (!hits.some((h) => h.label === o.label && h.target === t.name)) hits.push({ label: o.label, kind: o.kind, target: t.name })
        if (t.name === "plug space" && o.kind !== "courtyard" && o.kind !== "corner") plugShaded.push(x)
      }
    }
  }

  const ring = MAIN_OUTLINE.slice(0, -1)
  const parts: [string, Poly][] = [["Seed", seed], ["Seed USB-C socket", usb], ...sockets.map((s): [string, Poly] => [`socket ${s.ref}`, s.poly])]
  const outsideParts = parts.filter(([, p]) => !polyInsideRing(p, ring)).map(([n]) => n)

  const pins = Array.from({ length: 40 }, (_, i) => rotateAbout(seedPinPosition(LAYOUT_B_STUDY_J1, i + 1), SEED_CENTRE, angle))
  const tailsUnder = POT_BODIES.filter((b) => pins.some((p) => Math.hypot(p.x - b.c.x, p.y - b.c.y) < b.r)).map((b) => b.ref)

  const moduleCrosses: string[] = []
  for (const o of OBSTACLES) {
    if (o.kind === "courtyard" || o.kind === "leads" || MODULE_VOLUME.permits.includes(o.ref)) continue
    if (!zOverlap(o, MODULE_VOLUME)) continue
    if (convexIntersection(module, o.poly).length > 0 && !moduleCrosses.includes(o.label)) moduleCrosses.push(o.label)
  }
  if (!polyInsideRing(module, ring)) moduleCrosses.push("leaves MAIN_OUTLINE")

  return {
    angle, faces: facing(dir), seed, usb, sockets, plug, module, mouth, dir, free, firstHit, cornerFirst,
    fullFits: free >= PLUG_LENGTH - 1e-9 && (cornerFirst === undefined || cornerFirst >= PLUG_LENGTH), rightAngle, hits, plugShaded,
    inside: outsideParts.length === 0, outsideParts, tailsUnder, moduleFits: moduleCrosses.length === 0, moduleCrosses,
  }
}

export const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const
