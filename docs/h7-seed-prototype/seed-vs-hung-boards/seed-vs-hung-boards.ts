/**
 * Draws one page for the owner: in the box, each hung footswitch board sits inside the space the Daisy Seed and its
 * sockets occupy under the main board. To scale:
 *   1. a plan of the whole box seen from above (rear wall at the top), with the walls, the Seed, J1 and J2 with their
 *      pins, both hung boards with their footswitch axes, standoffs and B3F switches, and the overlaps shaded;
 *   2. close-ups of the two overlaps, each pad numbered and the overlap and its nearest neighbours dimensioned;
 *   3. a side section at constant x through FSW1's overlap, on the z axis with figures. The cut through FSW2's overlap
 *      cuts the same parts at the same y and z; `SECTIONS_AGREE` checks that and this page refuses if it fails.
 * Every figure comes from `./measure.ts`, which names its sources. A missing figure throws, naming it.
 * Run:  bun docs/h7-seed-prototype/seed-vs-hung-boards/seed-vs-hung-boards.ts
 */
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { INK, Page, writeAndRender, type Pt, type Style, type TextOpt } from "../pot-legs-at-seed/svg.ts"
import {
  HARDWARE, HUNG_PARTS, OVERLAPS, SECTIONS_AGREE, SEED_RECT, SOCKET_BODY, SOCKET_PADS, USB_OVERHANG, Z, sectionBands, type HungParts, type Overlap,
} from "./measure.ts"

if (!SECTIONS_AGREE) throw new Error(`seed-vs-hung-boards.ts: the two overlaps' sections differ (${OVERLAPS.map((o) => sectionBands(o).join("; ")).join(" | ")}); this page draws one`)
const f2 = (v: number): string => v.toFixed(2)
const X = BOX.insideX.value
const Y = BOX.insideY.value
const W = BOX.walls.value
type Map2 = (a: number, b: number) => Pt

const SEED_C = "#2f7d3a"
const HUNG_C = "#3b5775"
const RED = "#c62828"
const PAD_C = "#b07a1a"
const SEED_S: Style = { stroke: SEED_C, width: 1.8, fill: SEED_C, opacity: 0.1, dash: "8,4" }
const HUNG_S: Style = { stroke: HUNG_C, width: 1.6, fill: "#9fb6d1", opacity: 0.35 }
const OVER_S: Style = { stroke: RED, width: 2, fill: "url(#hatch)" }
const SOCK_S: Style = { stroke: "#555555", width: 1, fill: "#cfcfcf", opacity: 0.9 }

const pg = new Page(1720, 3090)
/** Every label goes through here, so overlapping labels are found and reported rather than left for the eye. */
const boxes: { s: string; r: Rect }[] = []
function label(x: number, y: number, s: string, o: TextOpt = {}): void {
  const size = o.size ?? 13
  const w = s.length * size * 0.55
  const x0 = o.anchor === "end" ? x - w : o.anchor === "middle" ? x - w / 2 : x
  boxes.push({ s, r: { xMin: x0, xMax: x0 + w, yMin: y - size * 0.8, yMax: y + size * 0.22 } })
  pg.text(x, y, s, o)
}
function callout(lx: number, ly: number, px: number, py: number, s: string, o: TextOpt = {}): void {
  const size = o.size ?? 13
  const w = s.length * size * 0.55
  const x0 = (o.anchor === "end" ? lx - w : o.anchor === "middle" ? lx - w / 2 : lx) - 3
  const sx = Math.min(Math.max(px, x0), x0 + w + 6)
  const sy = Math.min(Math.max(py, ly - size - 1), ly + 4)
  pg.line(sx, sy, px, py, { stroke: "#444444", width: 1 })
  pg.circle(px, py, 2.2, { fill: "#444444" })
  label(lx, ly, s, o)
}
const rr = (m: Map2, q: Rect, s: Style): void => pg.rect(...m(q.xMin, q.yMin), ...m(q.xMax, q.yMax), s)
const hp = (o: Overlap): HungParts => need(HUNG_PARTS.find((p) => p.hung === o.hung), `${o.hung.label}'s parts`)

/** Hung-board parts in plan: standoffs (hex across flats as a circle), washers, keepouts, switch, lead pads, tab, axis. */
function hungParts(m: Map2, s: number, p: HungParts): void {
  rr(m, p.hung.rect, HUNG_S)
  for (const k of p.keepouts) rr(m, k, { stroke: HUNG_C, width: 0.8, dash: "2,3" })
  for (const c of p.standoffs) {
    pg.circle(...m(c.x, c.y), (HARDWARE.washer.outsideDiameter / 2) * s, { stroke: "#7a5a1a", width: 1, dash: "4,2" })
    pg.circle(...m(c.x, c.y), (HARDWARE.standoff.acrossFlats / 2) * s, { stroke: "#7a5a1a", width: 1.4, fill: "#d9b860", opacity: 0.8 })
  }
  rr(m, p.switchBody, { stroke: INK, width: 1.4, fill: "#ffffff", opacity: 0.9 })
  for (const q of [...p.switchPads, ...p.leadPads]) rr(m, q.copper, { stroke: INK, width: 0.6, fill: PAD_C })
  for (const t of p.tabs) pg.line(...m(t.xMin, t.y), ...m(t.xMax, t.y), { stroke: "#e07b00", width: 4 })
  const [ax, ay] = m(p.hung.axis.x, p.hung.axis.y)
  pg.circle(ax, ay, 6, { stroke: RED, width: 1.6 })
  pg.line(ax - 10, ay, ax + 10, ay, { stroke: RED, width: 1.4 })
  pg.line(ax, ay - 10, ax, ay + 10, { stroke: RED, width: 1.4 })
}
function seedAndSockets(m: Map2, s: number): void {
  rr(m, SEED_RECT, SEED_S)
  rr(m, USB_OVERHANG, { stroke: SEED_C, width: 1.4, fill: SEED_C, opacity: 0.25 })
  rr(m, SOCKET_BODY.J1, SOCK_S)
  rr(m, SOCKET_BODY.J2, SOCK_S)
  for (const q of SOCKET_PADS) pg.circle(...m(q.x, q.y), ((q.copper.xMax - q.copper.xMin) / 2) * s, { stroke: INK, width: 0.6, fill: PAD_C })
}

// ---------------------------------------------------------------- 1. plan
const S = 11.5
const PX = 150
const PY = 190
const m: Map2 = (x, y) => [PX + x * S, PY + y * S]
label(40, 44, "The hung footswitch boards and the Daisy Seed, in the box", { size: 26, weight: 700, halo: false })
label(40, 72, "Each hung footswitch board reaches into the space the Seed and its sockets take up under the main board. To scale; every figure in mm.", { size: 14, halo: false })
label(40, 92, "Green: the Seed. Grey strips: its sockets J1 and J2. Blue: the hung boards. Red hatching: where a hung board and the Seed's outline coincide.", { size: 14, halo: false })
label(40, 140, "1. Plan, seen from above (rear wall at the top). Box frame: x from the left wall's inner face, y from the rear wall's inner face.", { size: 17, weight: 700, halo: false })
pg.rect(...m(-W, -W), ...m(X + W, Y + W), { fill: "#b9b9b9" })
pg.rect(...m(0, 0), ...m(X, Y), { fill: "#ffffff", stroke: "#777777", width: 1 })
label(...m(X / 2, -0.55), "rear wall", { size: 12, weight: 700, anchor: "middle", halo: false })
label(...m(X / 2, Y + 1.75), "front wall (player side)", { size: 12, weight: 700, anchor: "middle", halo: false })
const vtext = (x: number, y: number, s: string): void =>
  pg.add(`<text x="${x}" y="${y}" font-size="12" font-weight="700" text-anchor="middle" fill="${INK}" transform="rotate(-90 ${x} ${y})">${s}</text>`)
vtext(m(-0.55, 0)[0], m(0, Y / 2)[1], "left wall")
vtext(m(X + 1.75, 0)[0], m(0, Y / 2)[1], "right wall")
for (let x = 0; x <= X; x += 10) label(m(x, 0)[0], m(0, -W)[1] - 6, `${x}`, { size: 11, anchor: "middle", halo: false })
for (let y = 0; y <= Y; y += 10) label(m(-W, 0)[0] - 6, m(0, y)[1] + 4, `${y}`, { size: 11, anchor: "end", halo: false })
label(m(-W, 0)[0] - 6, m(0, -W)[1] - 6, "x:", { size: 11, anchor: "end", halo: false })
label(m(-W, 0)[0] - 26, m(0, 0)[1] + 4, "y:", { size: 11, anchor: "end", halo: false })
pg.poly(MAIN_OUTLINE.map((p) => m(p.x, p.y)), { stroke: "#8a8a8a", width: 1, dash: "3,3" })
label(...m(12, 13), "main board outline (dotted); its own parts are not drawn", { size: 12, fill: "#555555", halo: false })
for (const o of OVERLAPS) hungParts(m, S, hp(o))
seedAndSockets(m, S)
for (const o of OVERLAPS) rr(m, o.rect, OVER_S)
label(...m(56, 64.6), "Daisy Seed, hanging under the main board, chips facing down", { size: 13, weight: 700, anchor: "middle", fill: SEED_C })
const pad = (ref: "J1" | "J2", n: number) => need(SOCKET_PADS.find((q) => q.ref === ref && q.n === n), `${ref} pad ${n}`)
const j1Mid = (pad("J1", 1).x + pad("J1", 20).x) / 2
label(...m(j1Mid, pad("J1", 1).y - 2.2), "socket J1: Seed pins 1 to 20", { size: 12, weight: 700, anchor: "middle" })
label(...m(j1Mid, pad("J2", 1).y + 3.4), "socket J2: Seed pins 21 to 40", { size: 12, weight: 700, anchor: "middle" })
for (const [ref, n, pin, dy] of [["J1", 1, "1", -2.2], ["J1", 20, "20", -2.2], ["J2", 1, "21", 3.4], ["J2", 20, "40", 3.4]] as const) {
  label(...m(pad(ref, n).x, pad(ref, n).y + dy), `pin ${pin}`, { size: 12, weight: 700, anchor: "middle" })
}
callout(...m(88.5, 62.5), ...m((USB_OVERHANG.xMin + USB_OVERHANG.xMax) / 2, (USB_OVERHANG.yMin + USB_OVERHANG.yMax) / 2), "USB-C end", { size: 12, fill: SEED_C, weight: 700 })
const [o1, o2] = [need(OVERLAPS[0], "FSW1's overlap"), need(OVERLAPS[1], "FSW2's overlap")]
const sz = (o: Overlap): string => `${f2(o.rect.xMax - o.rect.xMin)} x ${f2(o.rect.yMax - o.rect.yMin)}`
callout(...m(3, 63.5), ...m(o1.rect.xMin + 1, (o1.rect.yMin + o1.rect.yMax) / 2), `overlap ${sz(o1)}`, { size: 13, weight: 700, fill: RED })
callout(...m(96, 68.5), ...m(o2.rect.xMax - 1, (o2.rect.yMin + o2.rect.yMax) / 2), `overlap ${sz(o2)}`, { size: 13, weight: 700, fill: RED, anchor: "middle" })
for (const o of OVERLAPS) {
  const p = hp(o)
  label(...m((p.hung.rect.xMin + p.hung.rect.xMax) / 2, p.hung.rect.yMax + 1.35), `${p.hung.label} board, hung below (x ${f2(p.hung.rect.xMin)}..${f2(p.hung.rect.xMax)}, y ${f2(p.hung.rect.yMin)}..${f2(p.hung.rect.yMax)})`, { size: 11, anchor: "middle", fill: HUNG_C, weight: 700 })
}
const sb = m(60, 82)
pg.line(sb[0], sb[1], sb[0] + 10 * S, sb[1], { stroke: INK, width: 2 })
for (const v of [0, 10]) pg.line(sb[0] + v * S, sb[1] - 5, sb[0] + v * S, sb[1] + 5, { stroke: INK, width: 2 })
label(sb[0] + 10 * S + 8, sb[1] + 4, "10 mm (plan)", { size: 11, halo: false })
const planBottom = m(0, Y + W)[1]
label(PX - 110, planBottom + 30, "In plan: red circle and cross, footswitch axis; tan disc, standoff (5.0 across flats); dashed brown circle, its washer (Ø6.0); dotted blue square, the standoff's keep-out;", { size: 12.5, halo: false })
label(PX - 110, planBottom + 48, "white square with brown pads, the B3F switch on the hung board's top face; the two brown pads below it, the footswitch wire's solder pads; thick orange line, the break-off tab left by the panel.", { size: 12.5, halo: false })

// ---------------------------------------------------------------- 2. close-ups
const SI = 32
const IY = planBottom + 120
label(40, IY - 44, "2. The two overlaps, close up (seen from above, as in 1). Socket pads numbered; J1's pad number is its Seed pin number.", { size: 17, weight: 700, halo: false })
function closeUp(o: Overlap, win: Rect, ix: number, side: "left" | "right"): number {
  const mi: Map2 = (x, y) => [ix + (x - win.xMin) * SI, IY + (y - win.yMin) * SI]
  const [l, t] = mi(win.xMin, win.yMin)
  const [r, b] = mi(win.xMax, win.yMax)
  const p = hp(o)
  label(l, t - 12, `${p.hung.label}: overlap x ${f2(o.rect.xMin)}..${f2(o.rect.xMax)}, y ${f2(o.rect.yMin)}..${f2(o.rect.yMax)}`, { size: 14, weight: 700, halo: false })
  pg.add(`<clipPath id="ci${p.hung.name}"><rect x="${l}" y="${t}" width="${r - l}" height="${b - t}"/></clipPath><g clip-path="url(#ci${p.hung.name})">`)
  hungParts(mi, SI, p)
  seedAndSockets(mi, SI)
  rr(mi, o.rect, OVER_S)
  for (const t of p.tabs) pg.line(...mi(t.xMin, t.y), ...mi(t.xMax, t.y), { stroke: "#e07b00", width: 4 })
  pg.add("</g>")
  pg.rect(l, t, r, b, { stroke: "#777777", width: 1 })
  for (const q of SOCKET_PADS.filter((s) => s.ref === "J1" && s.x > win.xMin + 0.5 && s.x < win.xMax - 0.5)) {
    label(...mi(q.x, q.y - 1.75), `${q.n}`, { size: 13, weight: 700, anchor: "middle", fill: o.padsInside.includes(q) ? RED : INK })
  }
  // overlap dimensions: width just inside the Seed above J1, depth beside the overlap
  const yw = o.rect.yMin - 2.6
  pg.line(...mi(o.rect.xMin, o.rect.yMin), ...mi(o.rect.xMin, yw - 0.4), { stroke: INK, width: 0.8, dash: "2,2" })
  pg.line(...mi(o.rect.xMax, o.rect.yMin), ...mi(o.rect.xMax, yw - 0.4), { stroke: INK, width: 0.8, dash: "2,2" })
  pg.dim(...mi(o.rect.xMin, yw), ...mi(o.rect.xMax, yw), f2(o.rect.xMax - o.rect.xMin), ...mi((o.rect.xMin + o.rect.xMax) / 2, yw - 0.35), { anchor: "middle", fill: RED })
  boxes.push({ s: "width dim", r: { xMin: mi((o.rect.xMin + o.rect.xMax) / 2, 0)[0] - 20, xMax: mi((o.rect.xMin + o.rect.xMax) / 2, 0)[0] + 20, yMin: mi(0, yw - 0.35)[1] - 11, yMax: mi(0, yw - 0.35)[1] + 3 } })
  // depth on the side away from the free column; the washer's distance below the overlap
  const left = side === "right"
  const xd = left ? o.rect.xMin - 1.2 : o.rect.xMax + 1.25
  pg.dim(...mi(xd, o.rect.yMin), ...mi(xd, o.rect.yMax), f2(o.rect.yMax - o.rect.yMin), ...mi(xd + (left ? -0.25 : 0.25), (o.rect.yMin + o.rect.yMax) / 2 + 0.15), { anchor: left ? "end" : "start", fill: RED })
  const st = need(p.standoffs.find((c) => c.x > o.rect.xMin && c.x < o.rect.xMax), `a standoff under ${p.hung.label}'s overlap`)
  const wTop = st.y - HARDWARE.washer.outsideDiameter / 2
  const xs = st.x + (left ? 1.6 : -1.6)
  pg.dim(...mi(xs, o.rect.yMax), ...mi(xs, wTop), f2(wTop - o.rect.yMax), ...mi(xs + (left ? 0.25 : -0.25), (o.rect.yMax + wTop) / 2 + 0.15), { anchor: left ? "start" : "end" })
  // labels. `free` is the side of the overlap with open space in the window: right of FSW1's, left of FSW2's.
  const free = side === "right"
  const near = free ? win.xMax - 0.3 : win.xMin + 0.3
  const far = free ? win.xMin + 0.3 : win.xMax - 0.3
  const ancNear = free ? "end" : "start"
  const ancFar = free ? "start" : "end"
  label(...mi(near, SOCKET_BODY.J1.yMin - 1.45), "socket J1", { size: 12, weight: 700, anchor: ancNear })
  const seedMid = (Math.max(win.xMin, SEED_RECT.xMin) + Math.min(win.xMax, SEED_RECT.xMax)) / 2
  label(...mi(seedMid, win.yMin + 1.4), "Seed board (green)", { size: 13, weight: 700, fill: SEED_C, anchor: "middle" })
  const edgeX = free ? p.hung.rect.xMax : p.hung.rect.xMin
  const colX = free ? edgeX + 0.3 : win.xMin + 0.3
  callout(...mi(colX, SEED_RECT.yMax + 1.6), ...mi(free ? edgeX + 2.6 : edgeX - 2.6, SEED_RECT.yMax), `Seed edge, y ${f2(SEED_RECT.yMax)}`, { size: 12, fill: SEED_C, weight: 700 })
  callout(...mi(colX, SEED_RECT.yMax + 3.6), ...mi(edgeX, SEED_RECT.yMax + 5.2), `${p.hung.label} edge, x ${f2(edgeX)}`, { size: 12, fill: HUNG_C, weight: 700 })
  label(...mi(far, p.hung.rect.yMin + 1.25), `${p.hung.label} board (hung)`, { size: 13, weight: 700, fill: HUNG_C, anchor: ancFar })
  const tab = need(p.tabs.find((tb) => tb.xMax > o.rect.xMin && tb.xMin < o.rect.xMax), `the tab under ${p.hung.label}'s overlap`)
  callout(...mi(far, p.hung.rect.yMin - 0.75), ...mi(free ? tab.xMin + 0.4 : tab.xMax - 0.4, tab.y), "break-off tab (orange)", { size: 12, anchor: ancFar, fill: "#a35600", weight: 700 })
  if (!free) callout(...mi(far, win.yMin + 1.4), ...mi((USB_OVERHANG.xMin + USB_OVERHANG.xMax) / 2, win.yMin + 1.4), "USB-C end", { size: 12, anchor: ancFar, fill: SEED_C, weight: 700 })
  // below the window: the hung board's parts
  const sw = p.switchBody
  label(...mi(p.hung.axis.x, p.hung.axis.y - 1.25), "footswitch axis", { size: 12, anchor: "middle", fill: RED, weight: 700 })
  callout(mi(st.x, 0)[0], b + 24, ...mi(st.x, st.y + HARDWARE.standoff.acrossFlats / 2), "standoff and washer", { size: 12, anchor: "middle", weight: 700 })
  // the leader meets the body's lower edge between its pads (and between the wire pads below it), clear of the axis's
  const swX = p.hung.axis.x + (free ? -0.9 : 0.9)
  callout(free ? l + 4 : r - 4, b + 46, ...mi(swX, sw.yMax), `B3F switch ${p.switchRef}, on the hung board's top face`, { size: 12, anchor: free ? "start" : "end", weight: 700 })
  return r
}
const WIN_H = 21.5
const r1 = closeUp(o1, { xMin: 22, xMax: 43, yMin: 64.5, yMax: 64.5 + WIN_H }, 60, "right")
closeUp(o2, { xMin: 70, xMax: 91, yMin: 64.5, yMax: 64.5 + WIN_H }, r1 + 50, "left")
const ciBottom = IY + WIN_H * SI + 50
label(60, ciBottom + 26, `1 mm = ${SI} px in the close-ups (${f2(SI / S)} times the plan). Red pad numbers: pad centres inside the hung board's outline.`, { size: 12.5, halo: false })
const j1p3 = o2.copperMeeting.map((q) => `J1 pad ${q.n}'s copper reaches ${f2(q.copper.xMax - o2.hung.rect.xMin)} past FSW2's edge (its centre ${f2(o2.hung.rect.xMin - q.x)} outside).`)
if (j1p3.length > 0) label(60, ciBottom + 44, j1p3.join(" "), { size: 12.5, halo: false })

// ---------------------------------------------------------------- 3. side section
const SS = 27
const SEC = { yMin: 52, yMax: Y + W, zTop: 4, zBot: -21.5 }
const SX = 150
const SY = ciBottom + 140
const ms: Map2 = (y, z) => [SX + (y - SEC.yMin) * SS, SY + (SEC.zTop - z) * SS]
const band = (y1: number, y2: number, z1: number, z2: number, s: Style): void => pg.rect(...ms(y1, z1), ...ms(y2, z2), s)
const pinsOn = (x: number): string => SOCKET_PADS.filter((q) => Math.abs(q.x - x) < 1e-6).map((q) => q.pin).sort((a, b) => a - b).join(" and ")
label(40, SY - 56, `3. Side section at x ${f2(o1.cutX)}, through FSW1's overlap, seen from the left wall: rear to the left, player to the right, up is up.`, { size: 17, weight: 700, halo: false })
label(40, SY - 34, `The cut runs along Seed pins ${pinsOn(o1.cutX)}. The cut at x ${f2(o2.cutX)} through FSW2's overlap (pins ${pinsOn(o2.cutX)}) meets the same parts at the same y and z (the generator checks this). y and z to the same scale.`, { size: 13, halo: false })
const [sl, st0] = ms(SEC.yMin, SEC.zTop)
const [sr, sbm] = ms(SEC.yMax, SEC.zBot)
pg.add(`<clipPath id="sec"><rect x="${sl}" y="${st0}" width="${sr - sl}" height="${sbm - st0}"/></clipPath><g clip-path="url(#sec)">`)
const front = MAIN_OUTLINE.reduce((a, p) => Math.max(a, p.y), 0)
band(Y, Y + W, SEC.zTop, SEC.zBot, { fill: "#b9b9b9" })
band(SEC.yMin, Y, Z.backPlate, SEC.zBot, { fill: "#b9b9b9" })
band(Y - BOX.lipBandWidth.value, Y, Z.lipTop, Z.backPlate, { fill: "#cfcfcf", stroke: "#999999", width: 0.8 })
band(SEC.yMin, front, Z.under, Z.top, { stroke: "#3c6e3c", width: 1, fill: "#9cc49c" })
const H = HARDWARE
const so = need(hp(o1).standoffs.find((c) => Math.abs(c.x - o1.cutX) < H.standoff.acrossFlats / 2), "the standoff on the cut")
band(so.y - H.screw.headDiameter / 2, so.y + H.screw.headDiameter / 2, Z.top, Z.screwHeadTop, { stroke: "#555555", width: 1, fill: "#bdbdbd" })
band(so.y - H.standoff.acrossFlats / 2, so.y + H.standoff.acrossFlats / 2, Z.standoffBottom, Z.under, { stroke: "#7a5a1a", width: 1.2, fill: "#d9b860" })
band(so.y - H.washer.outsideDiameter / 2, so.y + H.washer.outsideDiameter / 2, o1.hung.zTop, Z.standoffBottom, { stroke: "#7a5a1a", width: 1, fill: "#efe0a8" })
band(SEED_RECT.yMin, SEED_RECT.yMax, Z.underZoneBottom, Z.underZoneTop, { stroke: SEED_C, width: 1.2, dash: "5,3", fill: SEED_C, opacity: 0.12 })
band(SEED_RECT.yMin, SEED_RECT.yMax, Z.bodyBottom, Z.seedPcbChipFace, { stroke: SEED_C, width: 1.2, dash: "5,3", fill: SEED_C, opacity: 0.12 })
band(SEED_RECT.yMin, SEED_RECT.yMax, Z.seedPcbChipFace, Z.seedPcbBottom, { stroke: SEED_C, width: 1.2, fill: "#6fae78" })
for (const ref of ["J1", "J2"] as const) band(SOCKET_BODY[ref].yMin, SOCKET_BODY[ref].yMax, Z.socketBottom, Z.under, SOCK_S)
band(o1.hung.rect.yMin, o1.hung.rect.yMax, o1.hung.zUnder, o1.hung.zTop, { stroke: HUNG_C, width: 1.2, fill: "#9fb6d1" })
band(so.y - H.screw.headDiameter / 2, so.y + H.screw.headDiameter / 2, o1.hung.zUnder - H.screw.headHeight, o1.hung.zUnder, { stroke: "#555555", width: 1, fill: "#bdbdbd" })
band(o1.rect.yMin, o1.rect.yMax, o1.hung.zUnder, o1.hung.zTop, OVER_S)
for (const y of [pad("J1", 1).y, pad("J2", 1).y]) pg.line(...ms(y, Z.seedPcbBottom), ...ms(y, Z.pinTip), { stroke: INK, width: 2.4 })
const pinY = pad("J1", 1).y
pg.line(...ms(pinY, o1.hung.zUnder), ...ms(pinY, o1.hung.zTop), { stroke: RED, width: 3.4 })
pg.add("</g>")
pg.rect(sl, st0, sr, sbm, { stroke: "#777777", width: 1 })
// y figures along the top, z figures down the left
for (let y = 55; y <= SEC.yMax; y += 5) {
  pg.line(ms(y, 0)[0], st0, ms(y, 0)[0], st0 - 5, { stroke: INK, width: 1 })
  label(ms(y, 0)[0], st0 - 9, `y ${y}`, { size: 11, anchor: "middle", halo: false })
}
for (let z = 0; z >= -20; z -= 5) {
  pg.line(sl - 5, ms(0, z)[1], sl, ms(0, z)[1], { stroke: INK, width: 1 })
  label(sl - 8, ms(0, z)[1] + 4, `z ${z}`, { size: 11, anchor: "end", halo: false })
}
// in-section names
const lab = (y: number, z: number, s: string, o: TextOpt = {}): void => label(...ms(y, z), s, { size: 12, ...o })
lab(58.5, -1.15, "main board", { weight: 700 })
lab(62, -9.3, "Seed underside zone: its header insulators and bottom-side parts", { fill: SEED_C, anchor: "middle", weight: 700 })
lab(62, -11.0, "Seed board", { fill: "#ffffff", anchor: "middle", weight: 700, halo: false })
lab(62, -14.6, "Seed parts zone: chips, USB-C socket, debug header", { fill: SEED_C, anchor: "middle", weight: 700 })
lab(81.3, -9.25, `${o1.hung.label} board (hung)`, { fill: HUNG_C, weight: 700 })
lab(88.3, -4, "front wall", { anchor: "end", weight: 700 })
lab(70, -21.1, "back plate", { weight: 700 })
callout(...ms(83.2, -15.2), ...ms(Y - 1, Z.lipTop - 0.8), "lip", { size: 12, weight: 700, anchor: "end" })
callout(...ms(64.3, -3.9), ...ms(SOCKET_BODY.J1.yMin, -3.7), "socket J1", { size: 12, weight: 700 })
callout(...ms(59.5, -3.9), ...ms(SOCKET_BODY.J2.yMax, -3.7), "socket J2", { size: 12, weight: 700 })
callout(...ms(64.3, -6.8), ...ms(pinY, -6.8), "Seed pins", { size: 12, weight: 700 })
callout(...ms(81.6, -3.2), ...ms(so.y + H.standoff.acrossFlats / 2, -4.6), "standoff", { size: 12, weight: 700 })
callout(...ms(81.6, -6.3), ...ms(so.y + H.washer.outsideDiameter / 2, (Z.standoffBottom + o1.hung.zTop) / 2), "washer", { size: 12, weight: 700 })
callout(...ms(81.6, 1.6), ...ms(so.y + H.screw.headDiameter / 2, 1.2), "screw head", { size: 12, weight: 700 })
callout(...ms(81.6, -12.6), ...ms(so.y + H.screw.headDiameter / 2, o1.hung.zUnder - 1.2), "screw head", { size: 12, weight: 700 })
callout(...ms(64.0, -18.6), ...ms(o1.rect.yMin + 0.45, o1.hung.zUnder), `overlap: the hung board inside the Seed underside zone for y ${f2(o1.rect.yMin)}..${f2(o1.rect.yMax)}`, { size: 12.5, weight: 700, fill: RED, anchor: "middle" })
// z figures in a column on the right, each with a leader to its level at the section's edge
const levels: readonly [number, string][] = [
  [Z.screwHeadTop, "top of the upper screw head"], [Z.top, "main board, top face"], [Z.under, "main board, underside"],
  [Z.pinTip, "Seed pin tips, inside the sockets"], [Z.socketBottom, "socket bottoms"], [Z.underZoneTop, "top of the Seed underside zone"],
  [Z.standoffBottom, "standoff's lower end, washer top"], [o1.hung.zTop, "hung board, top face"], [o1.hung.zUnder, "hung board, underside"],
  [Z.seedPcbBottom, "Seed board, pin side"], [Z.seedPcbChipFace, "Seed board, chip side"], [o1.hung.zUnder - H.screw.headHeight, "bottom of the lower screw head"],
  [Z.bodyBottom, "lowest point of the Seed's parts"], [Z.lipTop, "lip top"], [Z.backPlate, "back plate, inner face"],
]
let prev = -Infinity
const LX = sr + 70
for (const [z, s] of [...levels].sort((a, b) => b[0] - a[0])) {
  const ty = ms(0, z)[1]
  const ly = Math.max(ty, prev + 17)
  prev = ly
  pg.line(sr, ty, sr + 30, ty, { stroke: "#666666", width: 0.8 })
  pg.line(sr + 30, ty, LX - 4, ly - 4, { stroke: "#666666", width: 0.8 })
  label(LX, ly, `z ${f2(z)}  ${s}`, { size: 12, halo: false })
}
const sb2 = [sl, sbm + 30] as const
pg.line(sb2[0], sb2[1], sb2[0] + 5 * SS, sb2[1], { stroke: INK, width: 2 })
for (const v of [0, 5]) pg.line(sb2[0] + v * SS, sb2[1] - 5, sb2[0] + v * SS, sb2[1] + 5, { stroke: INK, width: 2 })
label(sb2[0] + 5 * SS + 8, sb2[1] + 4, "5 mm (section)", { size: 11, halo: false })
const notes = [
  `The hung board's top face is z ${f2(o1.hung.zTop)} and its underside z ${f2(o1.hung.zUnder)}; the Seed underside zone runs z ${f2(Z.underZoneBottom)}..${f2(Z.underZoneTop)}, so the board's whole thickness is inside it, ${f2(Z.underZoneTop - o1.hung.zTop)} below its top and ${f2(o1.hung.zUnder - Z.underZoneBottom)} above its bottom.`,
  `The socket bottoms (z ${f2(Z.socketBottom)}) are ${f2(Z.socketBottom - o1.hung.zTop)} above the hung board's top face. The Seed's pins run from its board (z ${f2(Z.seedPcbBottom)}) up to z ${f2(Z.pinTip)}; under J1 they cross the hung board's thickness (red).`,
  "Sources: the board's layout data (layout-data.ts) read as the height check reads it; J1, J2 and every pad from the committed board; switch, standoffs, washers and screws from footswitch.ts; z from seed.ts and box.ts.",
  "The B3F switches and the footswitch wire pads are not on either cut. Nothing in this drawing has been reviewed.",
]
notes.forEach((t, i) => label(40, sbm + 72 + i * 20, t, { size: 12.5, halo: false }))
const used = sbm + 72 + notes.length * 20 + 20
if (used > pg.height) throw new Error(`seed-vs-hung-boards.ts: the page is ${pg.height} tall but the content reaches ${used}`)
for (let i = 0; i < boxes.length; i++) {
  for (let j = i + 1; j < boxes.length; j++) {
    const a = need(boxes[i], "label").r
    const b = need(boxes[j], "label").r
    if (a.xMin < b.xMax && b.xMin < a.xMax && a.yMin < b.yMax && b.yMin < a.yMax) console.log(`LABEL OVERLAP: "${boxes[i]?.s}" and "${boxes[j]?.s}"`)
  }
}
writeAndRender(pg, path.join(import.meta.dir, "seed-vs-hung-boards"))
console.log(`content height ${used}`)
