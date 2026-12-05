/**
 * What `./seed-vs-hung-boards.ts` draws, measured: where each hung footswitch board sits in the space the Daisy Seed and
 * its sockets occupy under the main board, in the box frame (x from the left wall's inner face, y from the rear wall
 * toward the player, z 0 at the main board's top face).
 *
 * Sources, nothing positional typed in:
 * - the Seed's plan and volumes, the hung boards' outlines, translations and z: the board's layout data
 *   (`LAYOUT_DATA_SOURCE`, circuits/h7-seed-prototype/layout/layout-data.ts) read through tools/pcb/layout-data.ts and
 *   tools/pcb/height-rules.ts, exactly as the height check reads it;
 * - J1/J2 poses, bodies and pads: `readSockets` (../pot-legs-at-seed/parts-data.ts), held equal to OWNER_SOCKETS;
 * - every pad's copper and every rule area: the committed board via pcbnew (`./board-pads.py`); a hung board's are
 *   mapped back to the box with its translation;
 * - the B3F switch and the J13/J15 pads: HUNG_BOARD_ANCHORS (layout/footswitch.ts) with the library footprint, held equal
 *   to the board's pads; standoffs, washers, screws: STANDOFF_POSITIONS, STANDOFF, SHIM_WASHER, SCREW (footswitch.ts);
 * - the Seed's z: SEED and SEED_SEATED (layout/seed.ts); the sockets' height SEED_SEATED.socket; the box: BOX;
 * - the copper clearance and copper-to-edge figures: RULE_MINIMUMS (tools/pcb/fab-standard.ts).
 * A missing or disagreeing figure throws, naming it.
 */
import { spawnSync } from "node:child_process"
import path from "node:path"
import { defaultFootprintDir, defaultKicadCli, defaultKicadPython } from "../../../lib/kicad/install.ts"
import { footprintFilePath } from "../../../lib/kicad/footprint-pads.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../../circuits/h7-seed-prototype/footprint-library.ts"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { readFootprintGeometry } from "../../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { HUNG_BOARD_ANCHORS, SCREW, SHIM_WASHER, STANDOFF, STANDOFF_POSITIONS } from "../../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { LAYOUT_DATA_SOURCE } from "../../../circuits/h7-seed-prototype/layout/layout-data.ts"
import { MAIN_OUTLINE, WALL_CLEARANCE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { PANEL_TABS, toBox, type HungBoard } from "../../../circuits/h7-seed-prototype/layout/panel.ts"
import { placeLocal, placeRect, type Point, type Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { SEED, SEED_SEATED, seedToBox } from "../../../circuits/h7-seed-prototype/layout/seed.ts"
import { RULE_MINIMUMS } from "../../../tools/pcb/fab-standard.ts"
import { heightRules, isOpen, type OpenFigure } from "../../../tools/pcb/height-rules.ts"
import { layoutData } from "../../../tools/pcb/layout-data.ts"
import { BOARD_FILE } from "../pot-terminals/board-data.ts"
import { REPO, need, readSockets } from "../pot-legs-at-seed/parts-data.ts"

const fail = (what: string): never => { throw new Error(`seed-vs-hung-boards measure.ts: ${what}; the drawing does not default it`) }
const bbox = (pts: readonly Point[]): Rect => ({
  xMin: Math.min(...pts.map((p) => p.x)), xMax: Math.max(...pts.map((p) => p.x)), yMin: Math.min(...pts.map((p) => p.y)), yMax: Math.max(...pts.map((p) => p.y)),
})
const meet = (a: Rect, b: Rect): Rect | undefined => {
  const r = { xMin: Math.max(a.xMin, b.xMin), xMax: Math.min(a.xMax, b.xMax), yMin: Math.max(a.yMin, b.yMin), yMax: Math.min(a.yMax, b.yMax) }
  return r.xMin < r.xMax && r.yMin < r.yMax ? r : undefined
}
/** Gap between two rectangles: positive apart, negative the overlap's smaller extent when they overlap. */
export const rectGap = (a: Rect, b: Rect): number => {
  const dx = Math.max(b.xMin - a.xMax, a.xMin - b.xMax)
  const dy = Math.max(b.yMin - a.yMax, a.yMin - b.yMax)
  return dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy)
}
const circleGap = (r: Rect, c: Point, rad: number): number => Math.hypot(Math.max(r.xMin - c.x, 0, c.x - r.xMax), Math.max(r.yMin - c.y, 0, c.y - r.yMax)) - rad
const shiftY = (r: Rect, d: number): Rect => ({ ...r, yMin: r.yMin + d, yMax: r.yMax + d })
const inside = (p: Point, r: Rect): boolean => p.x > r.xMin && p.x < r.xMax && p.y > r.yMin && p.y < r.yMax

// ---------------------------------------------------------------- layout data, as the height check reads it
const h7 = layoutData(LAYOUT_DATA_SOURCE.panel, "LAYOUT_DATA_SOURCE.panel")
const rules = heightRules(h7.heights, "LAYOUT_DATA_SOURCE.panel.heights")
const volume = (name: string) => need(h7.volumes.find((v) => v.name === name), `the "${name}" volume`)
export const SEED_BODY = volume("Seed body")
export const SEED_UNDER = volume("Seed underside")
const seedOutline = need(h7.outlines.find((o) => o.name === "Daisy Seed"), 'the "Daisy Seed" outline')
export const SEED_RECT = bbox(seedOutline.polygon)
if (seedOutline.polygon.some((p) => p.x !== SEED_RECT.xMin && p.x !== SEED_RECT.xMax)) fail("the Seed's outline is not an axis-aligned rectangle")
export const SEED_BODY_POLY = SEED_BODY.polygon
const under = bbox(SEED_UNDER.polygon)
if ((["xMin", "xMax", "yMin", "yMax"] as const).some((k) => Math.abs(under[k] - SEED_RECT[k]) > 1e-6)) fail("the Seed underside volume's plan is not the Seed's outline")
const sockets = readSockets()
/** The USB-C receptacle's overhang past the Seed's USB-end edge, the only part of the body volume outside the outline. */
export const USB_OVERHANG = bbox([seedToBox(sockets.J1, { x: SEED.usbC.xMin, y: SEED.usbC.yMin, z: 0 }), seedToBox(sockets.J1, { x: SEED.usbC.xMax, y: 0, z: 0 })])
const fpGeometry = (fpid: string) => readFootprintGeometry(footprintFilePath(fpid, defaultFootprintDir(defaultKicadCli()), PROJECT_FOOTPRINT_LIBRARIES))
const b3f = fpGeometry("Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x")

export interface Hung {
  readonly name: HungBoard
  readonly label: string
  readonly rect: Rect
  readonly dy: number
  readonly zTop: number
  readonly zUnder: number
  readonly axis: Point
}
/** The hung board's z, or a refusal: since CR-SEED-BOARD-DEPTH it is open, and this drawing does not guess it. */
const zTopOf = (z: number | OpenFigure): number => (isOpen(z) ? fail(z.open) : z)
export const HUNG: readonly Hung[] = rules.hungBoards.map((h): Hung => {
  const name = h.name === "fsw1" || h.name === "fsw2" ? h.name : fail(`hung board "${h.name}" is not fsw1 or fsw2`)
  if (h.dx !== 0) fail(`${h.name} has dx ${h.dx}; this drawing maps hung boards by dy only`)
  const sw = need(HUNG_BOARD_ANCHORS[name][0], `${name}'s switch anchor`)
  const axis = placeRect(sw, b3f.fabBounds)
  return {
    name, label: name.toUpperCase(), rect: bbox(h.outline.map((p) => ({ x: p.x - h.dx, y: p.y - h.dy }))), dy: h.dy,
    zTop: zTopOf(h.zTop), zUnder: zTopOf(h.zTop) - h.thickness, axis: { x: (axis.xMin + axis.xMax) / 2, y: (axis.yMin + axis.yMax) / 2 },
  }
})

// ---------------------------------------------------------------- the board's pads and rule areas (pcbnew)
interface BoardPad { readonly ref: string; readonly side: string; readonly pad: string; readonly x: number; readonly y: number; readonly copper: Rect }
const run = spawnSync(defaultKicadPython(), ["-I", path.join(import.meta.dir, "board-pads.py"), path.join(REPO, BOARD_FILE)], { encoding: "utf8", maxBuffer: 1 << 26 })
if (run.status !== 0) fail(`board-pads.py exited ${String(run.status)}: ${run.stderr}`)
const parsed: unknown = JSON.parse(run.stdout)
const field = (o: unknown, k: string): unknown => (typeof o === "object" && o !== null ? Reflect.get(o, k) : undefined)
const numOf = (v: unknown, what: string): number => (typeof v === "number" ? v : fail(`${what} is not a number in board-pads.py's output`))
const rectOf = (v: unknown, what: string): Rect => {
  if (!Array.isArray(v) || v.length !== 4) return fail(`${what} is not a bbox`)
  return { xMin: numOf(v[0], what), yMin: numOf(v[1], what), xMax: numOf(v[2], what), yMax: numOf(v[3], what) }
}
const padsRaw = field(parsed, "pads")
const areasRaw = field(parsed, "ruleAreas")
if (!Array.isArray(padsRaw) || !Array.isArray(areasRaw)) throw new Error("seed-vs-hung-boards measure.ts: board-pads.py printed no pads or no ruleAreas")
const PADS: readonly BoardPad[] = padsRaw.map((p: unknown, i) => ({
  ref: String(field(p, "ref")), side: String(field(p, "side")), pad: String(field(p, "pad")),
  x: numOf(field(p, "x"), `pad ${i}.x`), y: numOf(field(p, "y"), `pad ${i}.y`), copper: rectOf(field(p, "bbox"), `pad ${i}.bbox`),
}))
const AREAS: readonly Rect[] = areasRaw.map((a: unknown, i) => rectOf(field(a, "bbox"), `rule area ${i}`))
const padsOf = (ref: string): readonly BoardPad[] => {
  const ps = PADS.filter((p) => p.ref === ref)
  return ps.length > 0 ? ps : fail(`${ref} has no pads on ${BOARD_FILE}`)
}
const toBoxRect = (r: Rect, dy: number): Rect => ({ ...r, yMin: r.yMin - dy, yMax: r.yMax - dy })

// ---------------------------------------------------------------- the sockets
export const J1_POSE = sockets.J1
export const J2_POSE = sockets.J2
export const SOCKET_BODY = { J1: need(sockets.bodies[0], "J1's body"), J2: need(sockets.bodies[1], "J2's body") }
export interface SocketPad { readonly ref: "J1" | "J2"; readonly n: number; readonly pin: number; readonly x: number; readonly y: number; readonly copper: Rect }
export const SOCKET_PADS: readonly SocketPad[] = (["J1", "J2"] as const).flatMap((ref) => padsOf(ref).map((p) => {
  const n = Number(p.pad)
  return { ref, n, pin: ref === "J1" ? n : n + 20, x: p.x, y: p.y, copper: p.copper }
}))
for (const p of SOCKET_PADS) {
  const i = (p.ref === "J1" ? 0 : 20) + p.n - 1
  const q = need(sockets.pads[i], `readSockets pad ${p.ref}.${p.n}`)
  if (Math.hypot(q.x - p.x, q.y - p.y) > 1e-3) fail(`${p.ref} pad ${p.n}: pcbnew (${p.x}, ${p.y}) and socketPad (${q.x}, ${q.y}) disagree`)
}

// ---------------------------------------------------------------- the hung boards' parts, in the box frame
export interface HungParts {
  readonly hung: Hung
  readonly switchRef: string
  readonly switchBody: Rect
  readonly switchPads: readonly BoardPad[]
  readonly leadRef: string
  readonly leadPads: readonly BoardPad[]
  readonly standoffs: readonly Point[]
  readonly keepouts: readonly Rect[]
  readonly tabs: readonly { readonly xMin: number; readonly xMax: number; readonly y: number }[]
}
const mapPads = (ref: string, dy: number): readonly BoardPad[] => padsOf(ref).map((p) => ({ ...p, y: p.y - dy, copper: toBoxRect(p.copper, dy) }))
export const HUNG_PARTS: readonly HungParts[] = HUNG.map((h) => {
  const [sw, lead] = HUNG_BOARD_ANCHORS[h.name]
  if (sw === undefined || lead === undefined) return fail(`${h.name}'s anchors`)
  const switchPads = mapPads(sw.ref, h.dy)
  const leadPads = mapPads(lead.ref, h.dy)
  for (const [pose, geo, pads] of [[sw, b3f, switchPads], [lead, fpGeometry("Connector_Wire:SolderWire-0.25sqmm_1x02_P4.2mm_D0.65mm_OD1.7mm"), leadPads]] as const) {
    for (const lp of geo.pads) {
      const at = placeLocal(pose, lp)
      if (!pads.some((p) => Math.hypot(p.x - at.x, p.y - at.y) < 1e-3)) fail(`${pose.ref} pad ${lp.number} at (${at.x}, ${at.y}) from the anchor is not on the board`)
    }
  }
  const standoffs = STANDOFF_POSITIONS[h.name]
  const keepouts = standoffs.map((s) => need(AREAS.map((a) => toBoxRect(a, h.dy)).find((a) => Math.abs((a.xMin + a.xMax) / 2 - s.x) < 1e-3 && Math.abs((a.yMin + a.yMax) / 2 - s.y) < 1e-3), `the rule area round the standoff at (${s.x}, ${s.y})`))
  const tabs = PANEL_TABS.filter((t) => t.board === h.name).map((t) => ({ xMin: t.xMin, xMax: t.xMax, y: toBox(h.name, { x: t.xMin, y: t.yHung }).y }))
  return { hung: h, switchRef: sw.ref, switchBody: placeRect(sw, b3f.fabBounds), switchPads, leadRef: lead.ref, leadPads, standoffs, keepouts, tabs }
})

// ---------------------------------------------------------------- the overlaps
export interface Overlap { readonly hung: Hung; readonly rect: Rect; readonly padsInside: readonly SocketPad[]; readonly copperMeeting: readonly SocketPad[]; readonly cutX: number }
export const OVERLAPS: readonly Overlap[] = HUNG.map((h) => {
  const rect = need(meet(SEED_RECT, h.rect), `an overlap of the Seed with ${h.label}`)
  if (meet(USB_OVERHANG, h.rect) !== undefined) fail(`the USB-C overhang meets ${h.label}; this page draws only the outline overlap`)
  const padsInside = SOCKET_PADS.filter((p) => inside(p, h.rect))
  const copperMeeting = SOCKET_PADS.filter((p) => !inside(p, h.rect) && meet(p.copper, h.rect) !== undefined)
  const mid = (rect.xMin + rect.xMax) / 2
  const cut = need([...padsInside].sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid))[0], `a socket pad inside ${h.label}`)
  return { hung: h, rect, padsInside, copperMeeting, cutX: cut.x }
})

// ---------------------------------------------------------------- z
const UNDER = BOX.z.underside.value
export const Z = {
  top: BOX.z.topFace.value,
  under: UNDER,
  socketBottom: UNDER - SEED_SEATED.socket.height,
  seedPcbBottom: SEED_SEATED.zPcbBottom,
  seedPcbChipFace: SEED_SEATED.zPcbBottom - SEED.board.thickness,
  pinTip: SEED_SEATED.zPcbBottom + SEED.pinLength,
  underZoneTop: SEED_UNDER.zMax,
  underZoneBottom: SEED_UNDER.zMin,
  bodyBottom: SEED_BODY.zMin,
  standoffBottom: UNDER - STANDOFF.length,
  screwHeadTop: BOX.z.topFace.value + SCREW.headHeight,
  backPlate: BOX.z.backPlateCentreFace.value,
  lipTop: BOX.z.lipTop.value,
} as const
if (Math.abs(SEED_BODY.zMax - Z.seedPcbBottom) > 1e-6) fail(`the Seed body volume's top ${SEED_BODY.zMax} is not the Seed's PCB bottom ${Z.seedPcbBottom}`)
for (const h of HUNG) {
  if (Math.abs(Z.standoffBottom - SHIM_WASHER.thickness - h.zTop) > 1e-6) fail(`${h.label}'s top face ${h.zTop} is not the standoff's end less one shim (${Z.standoffBottom} - ${SHIM_WASHER.thickness})`)
}
export const HARDWARE = { standoff: STANDOFF, washer: SHIM_WASHER, screw: SCREW }

/** The section at x = cutX: which y bands of which parts it cuts. Both overlaps' sections must agree for one drawing to serve. */
export function sectionBands(o: Overlap): readonly string[] {
  const x = o.cutX
  const bands: string[] = []
  for (const ref of ["J1", "J2"] as const) { const b = SOCKET_BODY[ref]; if (x > b.xMin && x < b.xMax) bands.push(`${ref} body y ${b.yMin.toFixed(3)}..${b.yMax.toFixed(3)}`) }
  for (const p of SOCKET_PADS) if (Math.abs(p.x - x) < 1e-6) bands.push(`pin at y ${p.y.toFixed(3)}`)
  if (x > SEED_RECT.xMin && x < SEED_RECT.xMax) bands.push(`Seed y ${SEED_RECT.yMin.toFixed(3)}..${SEED_RECT.yMax.toFixed(3)}`)
  bands.push(`hung y ${o.hung.rect.yMin}..${o.hung.rect.yMax} z ${o.hung.zUnder}..${o.hung.zTop}`)
  const parts = need(HUNG_PARTS.find((p) => p.hung === o.hung), "hung parts")
  for (const s of parts.standoffs) if (Math.abs(s.x - x) < STANDOFF.acrossFlats / 2) bands.push(`standoff at y ${s.y}, ${Math.abs(s.x - x) < SCREW.headDiameter / 2 ? "screw cut" : "screw not cut"}`)
  if (x > parts.switchBody.xMin && x < parts.switchBody.xMax) bands.push("switch cut")
  return bands
}
const [s1, s2] = OVERLAPS.map(sectionBands)
export const SECTIONS_AGREE = JSON.stringify(s1) === JSON.stringify(s2)

// ---------------------------------------------------------------- ways out, as figures
export const CLEARANCE = need(RULE_MINIMUMS["min_clearance"], "RULE_MINIMUMS.min_clearance")
export const EDGE_CLEARANCE = need(RULE_MINIMUMS["min_copper_edge_clearance"], "RULE_MINIMUMS.min_copper_edge_clearance")
export const TOL = BOX.tolerance.value
const frontEdge = bbox(MAIN_OUTLINE).yMax
const mainPads = PADS.filter((p) => p.ref !== "J1" && p.ref !== "J2" && p.y <= frontEdge)
/** The main-board pads nearest the sockets' pads if the Seed (J1, J2 and all) moves d toward the rear wall. */
export function rearShift(d: number): readonly { readonly pad: BoardPad; readonly socket: SocketPad; readonly gap: number }[] {
  return SOCKET_PADS.flatMap((s) => mainPads.map((pad) => ({ pad, socket: s, gap: rectGap(shiftY(s.copper, -d), pad.copper) })))
    .filter((g) => g.gap < CLEARANCE).sort((a, b) => a.gap - b.gap)
}
/** Main-board pads whose centre falls under a socket's body after the shift. */
export const underBodies = (d: number): readonly BoardPad[] =>
  mainPads.filter((p) => (["J1", "J2"] as const).some((r) => inside(p, shiftY(SOCKET_BODY[r], -d))))
/** How far the Seed can move toward the rear before a socket pad comes within CLEARANCE of another pad. */
export const REAR_ROOM = (() => {
  let d = 0
  while (rearShift(d + 0.001).length === 0 && d < 30) d += 0.001
  return d
})()
export const NEEDED = Math.max(...OVERLAPS.map((o) => o.rect.yMax - o.rect.yMin))
export const FRONT_ROOM = HUNG.map((h) => ({ hung: h, toWall: BOX.insideY.value - h.rect.yMax, rule: WALL_CLEARANCE.value }))

export interface NotchNear { readonly what: string; readonly gap: number }
/** What on each hung board is nearest the corner the overlap covers: gaps from the overlap rectangle. */
export const NOTCH: readonly { readonly o: Overlap; readonly near: readonly NotchNear[] }[] = OVERLAPS.map((o) => {
  const p = need(HUNG_PARTS.find((q) => q.hung === o.hung), "hung parts")
  const near: NotchNear[] = [
    ...p.switchPads.map((s) => ({ what: `${p.switchRef} pad ${s.pad} copper at (${s.x.toFixed(2)}, ${s.y.toFixed(2)})`, gap: rectGap(o.rect, s.copper) })),
    { what: `${p.switchRef} body (F.Fab)`, gap: rectGap(o.rect, p.switchBody) },
    ...p.leadPads.map((s) => ({ what: `${p.leadRef} pad ${s.pad} copper at (${s.x.toFixed(2)}, ${s.y.toFixed(2)})`, gap: rectGap(o.rect, s.copper) })),
    ...p.standoffs.map((s) => ({ what: `standoff washer (outside Ø${SHIM_WASHER.outsideDiameter}) at (${s.x}, ${s.y})`, gap: circleGap(o.rect, s, SHIM_WASHER.outsideDiameter / 2) })),
    ...p.keepouts.map((k) => ({ what: `standoff keepout area x ${k.xMin.toFixed(2)}..${k.xMax.toFixed(2)}, y ${k.yMin.toFixed(2)}..${k.yMax.toFixed(2)}`, gap: rectGap(o.rect, k) })),
    ...p.tabs.map((t) => {
      const along = Math.max(0, Math.min(t.xMax, o.rect.xMax) - Math.max(t.xMin, o.rect.xMin))
      const gap = rectGap(o.rect, { xMin: t.xMin, xMax: t.xMax, yMin: t.y, yMax: t.y })
      return { what: `break-off tab x ${t.xMin}..${t.xMax} on the rear edge y ${t.y}${along > 0 ? `: ${along.toFixed(3)} of its ${(t.xMax - t.xMin).toFixed(1)} width lies on the edge the overlap covers` : ""}`, gap }
    }),
  ]
  return { o, near: near.sort((a, b) => a.gap - b.gap) }
})
