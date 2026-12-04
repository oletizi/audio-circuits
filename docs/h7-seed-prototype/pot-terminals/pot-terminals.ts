/**
 * Draws one page for the owner: where the front and back pots in each column of layout B meet at their legs.
 * Three views on one page:
 *   1. plan of the whole top face, seen from above (rear wall at the top of the page);
 *   2. close-up plan of the RV5/RV8 column;
 *   3. side view of that column, cut through its centre pins, seen from the left wall.
 *
 * A RECORD OF LAYOUT B'S POT POSES, SUPERSEDED BY G324 (docs/known-gaps.md): the owner turned RV5, RV6, RV9 and RV10 a
 * quarter turn, which ended the shared columns this page shows. It is kept as what the owner decided on.
 *
 * Sources: pins, body circles and shaft centres from the board at `POT_RECORD_REVISION` via pcbnew (`./board-data.ts`,
 * the last revision with layout B's pot poses; regenerating at it reproduces the committed page byte for byte); the box,
 * lid gap and panel from BOX (circuits/h7-seed-prototype/layout/box.ts); the knob size from MC §4.1
 * (docs/h7-platform/mechanical-and-controls.md); the pot's shape from the Alpha catalogue (`./catalogue.ts`).
 * A missing figure throws, naming it. Run:  bun docs/h7-seed-prototype/pot-terminals/pot-terminals.ts
 */
import fs from "node:fs"
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { readColumns, type Column, type Pot } from "./board-data.ts"
import { DIMENSIONED, SCALED, SCALES } from "./catalogue.ts"

const REPO = path.resolve(import.meta.dir, "..", "..", "..")
const MC = "docs/h7-platform/mechanical-and-controls.md"
const knobMatch = /between (\d+(?:\.\d+)?) mm knobs/.exec(fs.readFileSync(path.join(REPO, MC), "utf8"))
if (knobMatch === null || knobMatch[1] === undefined) throw new Error(`pot-terminals.ts: no "between N mm knobs" in ${MC} §4.1; the knob size is not defaulted`)
const KNOB_D = Number(knobMatch[1])

const { pots, columns } = readColumns(REPO)
const col = columns.find((c) => c.rear.ref === "RV5" && c.front.ref === "RV8")
if (col === undefined) throw new Error("pot-terminals.ts: no column pairs RV5 (rear) with RV8 (front) on the board")

const LID = BOX.z.panelInnerFace.value
const PANEL_T = BOX.topPanel.value
const WALL = BOX.walls.value
const LEG_W = SCALED.legWidth.value
const LEG_START = SCALED.legStartRadius.value
const TAB_R = SCALED.frameTabRadius.value
const TAB_HW = SCALED.frameTabHalfWidth.value
const f1 = (v: number): string => v.toFixed(1)

// Every column's legs must actually share the span: each pot's leg runs from LEG_START to its pin row.
for (const c of columns) {
  const rearLeg = [c.rear.cy + LEG_START, c.rear.cy + c.rear.rowOffset]
  const frontLeg = [c.front.cy - c.front.rowOffset, c.front.cy - LEG_START]
  if (c.rear.toward !== 1 || c.front.toward !== -1) throw new Error(`pot-terminals.ts: ${c.rear.ref}/${c.front.ref} pins do not point at each other; this drawing does not cover that case`)
  if (!(rearLeg[0] !== undefined && frontLeg[1] !== undefined && c.sharedFrom >= rearLeg[0] && c.sharedTo <= frontLeg[1])) {
    throw new Error(`pot-terminals.ts: ${c.rear.ref}/${c.front.ref} shared span ${c.sharedFrom}..${c.sharedTo} is not inside both legs`)
  }
}

// ---------------------------------------------------------------- svg primitives
const out: string[] = []
const add = (s: string): void => { out.push(s) }
interface Style { stroke?: string; width?: number; fill?: string; opacity?: number; dash?: string }
const st = (s: Style): string =>
  `stroke="${s.stroke ?? "none"}" stroke-width="${s.width ?? 1}" fill="${s.fill ?? "none"}"` +
  (s.opacity === undefined ? "" : ` fill-opacity="${s.opacity}"`) + (s.dash === undefined ? "" : ` stroke-dasharray="${s.dash}"`)
const line = (x1: number, y1: number, x2: number, y2: number, s: Style): void => add(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${st(s)}/>`)
const rect = (x1: number, y1: number, x2: number, y2: number, s: Style): void =>
  add(`<rect x="${Math.min(x1, x2)}" y="${Math.min(y1, y2)}" width="${Math.abs(x2 - x1)}" height="${Math.abs(y2 - y1)}" ${st(s)}/>`)
const circle = (cx: number, cy: number, r: number, s: Style): void => add(`<circle cx="${cx}" cy="${cy}" r="${r}" ${st(s)}/>`)
const poly = (pts: readonly (readonly [number, number])[], s: Style, closed: boolean): void =>
  add(`<path d="M${pts.map(([x, y]) => `${x},${y}`).join(" L")}${closed ? " Z" : ""}" ${st(s)}/>`)
interface TextOpt { size?: number; weight?: number; anchor?: "start" | "middle" | "end"; fill?: string; italic?: boolean }
const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
const text = (x: number, y: number, s: string, o: TextOpt = {}): void =>
  add(`<text x="${x}" y="${y}" font-size="${o.size ?? 14}" font-weight="${o.weight ?? 400}" text-anchor="${o.anchor ?? "start"}" fill="${o.fill ?? "#1b1b1b"}"${o.italic === true ? ' font-style="italic"' : ""} stroke="#ffffff" stroke-width="3.5" paint-order="stroke">${esc(s)}</text>`)
/** A label with a leader to a point. */
const callout = (lx: number, ly: number, px: number, py: number, s: string, o: TextOpt = {}): void => {
  // The leader leaves the label's approximate box at the point nearest the target, so it never crosses the text.
  const size = o.size ?? 14
  const w = s.length * size * 0.54
  const x0 = (o.anchor === "end" ? lx - w : o.anchor === "middle" ? lx - w / 2 : lx) - 4
  const x1 = x0 + w + 8
  const y0 = ly - size - 2
  const y1 = ly + 5
  const sx = Math.min(Math.max(px, x0), x1)
  const sy = Math.min(Math.max(py, y0), y1)
  line(sx, sy, px, py, { stroke: "#444444", width: 1 })
  circle(px, py, 2.2, { fill: "#444444" })
  text(lx, ly, s, o)
}
/** A dimension between two points on a vertical line at x, label beside it. */
const vdim = (x: number, y1: number, y2: number, label: string, side: "left" | "right"): void => {
  line(x, y1, x, y2, { stroke: "#1b1b1b", width: 1.2 })
  add(`<path d="M${x},${y1} l-4,9 l8,0 z M${x},${y2} l-4,-9 l8,0 z" fill="#1b1b1b"/>`)
  text(side === "right" ? x + 7 : x - 7, (y1 + y2) / 2 + 5, label, { size: 15, weight: 700, anchor: side === "right" ? "start" : "end" })
}

const REAR_C = "#1f5fa8"
const FRONT_C = "#b25a12"
const RED = "#d62828"
const colour = (p: Pot): string => (p.toward === 1 ? REAR_C : FRONT_C)

// ---------------------------------------------------------------- plan views (1 and 2) share one drawer
type Map2 = (x: number, y: number) => readonly [number, number]
function planPot(p: Pot, m: Map2, s: number, detail: boolean): void {
  const c = colour(p)
  const [cx, cy] = m(p.cx, p.cy)
  circle(cx, cy, (KNOB_D / 2) * s, { stroke: "#555555", width: 1.3, dash: "2,4" })
  circle(cx, cy, p.bodyR * s, { stroke: c, width: 2, fill: c, opacity: 0.1 })
  if (detail) {
    const t = p.toward
    const pts: (readonly [number, number])[] = [
      m(p.cx - TAB_HW, p.cy + t * Math.sqrt(p.bodyR ** 2 - TAB_HW ** 2)), m(p.cx - TAB_HW, p.cy + t * TAB_R),
      m(p.cx + TAB_HW, p.cy + t * TAB_R), m(p.cx + TAB_HW, p.cy + t * Math.sqrt(p.bodyR ** 2 - TAB_HW ** 2)),
    ]
    poly(pts, { stroke: c, width: 1.6, dash: "7,4" }, false)
  }
  for (const pin of p.pins) {
    const [x1, y1] = m(pin.x - LEG_W / 2, p.cy + p.toward * LEG_START)
    const [x2, y2] = m(pin.x + LEG_W / 2, pin.y)
    rect(x1, y1, x2, y2, { stroke: c, width: 1.2, fill: c, opacity: 0.25, dash: detail ? "4,3" : undefined })
    if (detail) {
      const [e1, f1y] = m(pin.x - LEG_W / 2, p.cy + p.toward * TAB_R)
      rect(e1, f1y, x2, y2, { stroke: c, width: 1.4, fill: c, opacity: 0.2 })
    }
  }
}
function planPins(p: Pot, m: Map2, s: number): void {
  for (const pin of p.pins) {
    const [x, y] = m(pin.x, pin.y)
    circle(x, y, (pin.size / 2) * s, { stroke: "#1b1b1b", width: 1, fill: colour(p) })
    circle(x, y, (pin.drill / 2) * s, { fill: "#ffffff" })
  }
}
function planShared(c: Column, m: Map2): void {
  for (const x of c.xs) {
    const [x1, y1] = m(x - LEG_W / 2, c.sharedFrom)
    const [x2, y2] = m(x + LEG_W / 2, c.sharedTo)
    rect(x1, y1, x2, y2, { stroke: RED, width: 1.5, fill: RED, opacity: 0.6 })
  }
}

// ---------------------------------------------------------------- view 1: the whole top face
const S1 = 7.2
const OX1 = 70
const OY1 = 175
const m1: Map2 = (x, y) => [OX1 + x * S1, OY1 + y * S1]
function view1(): void {
  const X = BOX.insideX.value
  const Y = BOX.insideY.value
  text(OX1 - WALL * S1, 112, "1. The whole top face, seen from above", { size: 19, weight: 700 })
  rect(OX1 - WALL * S1, OY1 - WALL * S1, OX1 + (X + WALL) * S1, OY1 + (Y + WALL) * S1, { fill: "#b9b9b9" })
  rect(OX1, OY1, OX1 + X * S1, OY1 + Y * S1, { fill: "#ffffff", stroke: "#777777", width: 1 })
  text(OX1 + (X * S1) / 2, OY1 - WALL * S1 - 8, "rear wall", { size: 15, weight: 700, anchor: "middle" })
  text(OX1 + (X * S1) / 2, OY1 + (Y + WALL) * S1 + 20, "front wall (player side)", { size: 15, weight: 700, anchor: "middle" })
  for (const p of pots) planPot(p, m1, S1, false)
  for (const c of columns) planShared(c, m1)
  for (const p of pots) {
    planPins(p, m1, S1)
    const [x, y] = m1(p.cx, p.cy)
    text(x, y + 5, p.ref, { size: 15, weight: 700, anchor: "middle", fill: colour(p) })
    text(x, y + 22, p.toward === 1 ? "back pot" : "front pot", { size: 12, anchor: "middle", fill: colour(p) })
  }
  const [a, b] = m1(V2.x0, V2.y0)
  const [cc, d] = m1(V2.x1, V2.y1)
  rect(a, b, cc, d, { stroke: "#444444", width: 1, dash: "3,3" })
  text(a + 3, d - 4, "view 2", { size: 12, fill: "#444444" })
}

// ---------------------------------------------------------------- view 2: close-up of RV5/RV8
const V2 = { x0: 12, x1: 43, y0: 9, y1: 62 } as const
const S2 = 12
const OX2 = 1000
const OY2 = 175
const m2: Map2 = (x, y) => [OX2 + (x - V2.x0) * S2, OY2 + (y - V2.y0) * S2]
function view2(c: Column): void {
  const [l, t] = m2(V2.x0, V2.y0)
  const [r, b] = m2(V2.x1, V2.y1)
  text(l, 112, `2. Close-up of the ${c.rear.ref} / ${c.front.ref} column, seen from above`, { size: 19, weight: 700 })
  add(`<clipPath id="v2"><rect x="${l}" y="${t}" width="${r - l}" height="${b - t}"/></clipPath><g clip-path="url(#v2)">`)
  rect(l, t, r, b, { fill: "#ffffff" })
  planPot(c.rear, m2, S2, true)
  planPot(c.front, m2, S2, true)
  planShared(c, m2)
  planPins(c.rear, m2, S2)
  planPins(c.front, m2, S2)
  add("</g>")
  rect(l, t, r, b, { stroke: "#777777", width: 1 })
  // the pin rows tagged with their pot, left of pin 1
  for (const p of [c.rear, c.front]) {
    const row = p.cy + p.toward * p.rowOffset
    const [x, y] = m2(p.cx - TAB_HW - 0.6, row)
    text(x, y + 5, `${p.ref} pins`, { size: 13, weight: 700, anchor: "end", fill: colour(p) })
  }
  // 10.0 between the bodies, on the line of the shafts, carried out to the left
  const gapTop = c.rear.cy + c.rear.bodyR
  const gapBot = c.front.cy - c.front.bodyR
  for (const y of [gapTop, gapBot]) {
    const [x0, yy] = m2(c.rear.cx, y)
    const [x1] = m2(V2.x0 + 1.2, y)
    line(x1 - 4, yy, x0, yy, { stroke: "#1b1b1b", width: 0.8, dash: "2,2" })
  }
  const [dx, dy1] = m2(V2.x0 + 1.7, gapTop)
  const [, dy2] = m2(V2.x0 + 1.7, gapBot)
  vdim(dx, dy1, dy2, f1(c.bodyGap), "left")
  text(dx - 7, (dy1 + dy2) / 2 + 22, "between", { size: 12, anchor: "end" })
  text(dx - 7, (dy1 + dy2) / 2 + 36, "bodies", { size: 12, anchor: "end" })
  // 5.0 shared, at the right
  const pinRight = Math.max(...c.xs) + LEG_W / 2
  for (const y of [c.sharedFrom, c.sharedTo]) {
    const [x0, yy] = m2(pinRight + 0.3, y)
    const [x1] = m2(V2.x1 - 3.2, y)
    line(x0, yy, x1 + 4, yy, { stroke: "#1b1b1b", width: 0.8, dash: "2,2" })
  }
  const [sx, sy1] = m2(V2.x1 - 3.2, c.sharedFrom)
  const [, sy2] = m2(V2.x1 - 3.2, c.sharedTo)
  vdim(sx, sy1, sy2, f1(c.sharedTo - c.sharedFrom), "left")
  // callouts, right of the window
  const L = r + 18
  const at = (x: number, y: number): readonly [number, number] => m2(x, y)
  const co = (ly: number, p: readonly [number, number], s: string, fill: string): void => callout(L, OY2 + (ly - V2.y0) * S2, p[0], p[1], s, { size: 14, fill })
  const rr = c.rear
  const fr = c.front
  co(13, at(rr.cx + rr.bodyR * Math.SQRT1_2, rr.cy - rr.bodyR * Math.SQRT1_2), `${rr.ref}, back pot: body Ø${f1(2 * rr.bodyR)}`, REAR_C)
  co(19, at(rr.cx + TAB_HW, rr.cy + 6.5), `${rr.ref}'s metal frame tab (scaled)`, REAR_C)
  co(24.5, at(Math.max(...c.xs) + LEG_W / 2, rr.cy + (LEG_START + TAB_R) / 2), `${rr.ref}'s legs, dashed under its frame tab`, REAR_C)
  co(30.5, at(Math.max(...c.xs), c.sharedFrom), `${fr.ref}'s pins, y ${f1(c.sharedFrom)}`, FRONT_C)
  co(35.8, [sx, (sy1 + sy2) / 2], `${f1(c.sharedTo - c.sharedFrom)} mm: both pots' legs need this spot`, RED)
  co(40.5, at(rr.cx + TAB_HW, (rr.cy + TAB_R + fr.cy - TAB_R) / 2), `frame tabs ${f1(fr.cy - TAB_R - (rr.cy + TAB_R))} apart, y ${f1(rr.cy + TAB_R)} to ${f1(fr.cy - TAB_R)} (scaled)`, "#1b1b1b")
  co(45, at(Math.max(...c.xs), c.sharedTo), `${rr.ref}'s pins, y ${f1(c.sharedTo)}`, REAR_C)
  co(50, at(fr.cx + TAB_HW, fr.cy - 6.5), `${fr.ref}'s metal frame tab (scaled)`, FRONT_C)
  co(55, at(fr.cx + fr.bodyR * Math.SQRT1_2, fr.cy + fr.bodyR * Math.SQRT1_2), `${fr.ref}, front pot: body Ø${f1(2 * fr.bodyR)}`, FRONT_C)
}

// ---------------------------------------------------------------- view 3: side view of the column
const S3 = 14
const V3 = { y0: 4, y1: 61, zTop: 19, zBot: -12 } as const
const OX3 = 300
const OY3 = 975
const m3: Map2 = (y, z) => [OX3 + (y - V3.y0) * S3, OY3 + (V3.zTop - z) * S3]
function sidePot(p: Pot): void {
  const c = colour(p)
  const t = p.toward
  const solid: Style = { stroke: c, width: 1.6, fill: c, opacity: 0.12 }
  const box = (ya: number, yb: number, za: number, zb: number, s: Style): void => {
    const [x1, y1] = m3(ya, za)
    const [x2, y2] = m3(yb, zb)
    rect(x1, y1, x2, y2, s)
  }
  const bushR = DIMENSIONED.bushingDiameter.value / 2
  const shaftR = DIMENSIONED.shaftDiameter.value / 2
  const bushTop = LID + DIMENSIONED.bushingLength.value
  box(p.cy - bushR, p.cy + bushR, LID, bushTop, { stroke: c, width: 1.6, fill: "#ffffff" })
  box(p.cy - shaftR, p.cy + shaftR, bushTop, V3.zTop, { stroke: c, width: 1.6, fill: "#ffffff" })
  line(...m3(p.cy, -BOX.boardThickness.value - 1), ...m3(p.cy, V3.zTop), { stroke: c, width: 0.8, dash: "10,3,2,3" })
  box(p.cy - p.bodyR, p.cy + p.bodyR, LID - SCALED.frameFrontDepth.value, LID, solid)
  box(p.cy - t * p.bodyR, p.cy + t * TAB_R, LID - SCALED.frameBackDepth.value, LID - SCALED.frameFrontDepth.value, solid)
  const canR = DIMENSIONED.canDiameter.value / 2
  box(p.cy - canR, p.cy + canR, LID - DIMENSIONED.canDepth.value, LID - SCALED.legBackDepth.value, solid)
  // the centre pin's leg: radial run, then down through the board
  const row = p.cy + t * p.rowOffset
  const h = DIMENSIONED.legThickness.value / 2
  const zf = LID - SCALED.frameBackDepth.value
  const zb = LID - SCALED.legBackDepth.value
  const zEnd = LID - DIMENSIONED.legToBoard.value - DIMENSIONED.pinPastBoard.value
  poly([m3(p.cy + t * LEG_START, zf), m3(row + t * h, zf), m3(row + t * h, zEnd), m3(row - t * h, zEnd), m3(row - t * h, zb), m3(p.cy + t * LEG_START, zb)],
    { stroke: c, width: 1.2, fill: c, opacity: 0.85 }, true)
}
function view3(c: Column): void {
  const [l, top] = m3(V3.y0, V3.zTop)
  const [r, bot] = m3(V3.y1, V3.zBot)
  const centreX = c.xs[1]
  if (centreX === undefined) throw new Error(`pot-terminals.ts: ${c.rear.ref} has no centre pin column`)
  text(l, OY3 - 48, `3. Side view of the ${c.rear.ref} / ${c.front.ref} column, cut through the centre pins (x ${f1(centreX)}), seen from the left wall`, { size: 19, weight: 700 })
  add(`<clipPath id="v3"><rect x="${l}" y="${top}" width="${r - l}" height="${bot - top}"/></clipPath><g clip-path="url(#v3)">`)
  rect(...m3(V3.y0, LID + PANEL_T), ...m3(V3.y1, LID), { fill: "#b9b9b9", stroke: "#777777", width: 1 })
  rect(...m3(V3.y0, 0), ...m3(V3.y1, -BOX.boardThickness.value), { fill: "#cfe3c8", stroke: "#5c7f52", width: 1 })
  sidePot(c.rear)
  sidePot(c.front)
  const [x1, y1] = m3(c.sharedFrom, LID - SCALED.frameBackDepth.value)
  const [x2, y2] = m3(c.sharedTo, LID - SCALED.legBackDepth.value)
  rect(x1, y1 - 3, x2, y2 + 3, { stroke: RED, width: 2, fill: RED, opacity: 0.6 })
  add("</g>")
  rect(l, top, r, bot, { stroke: "#777777", width: 1 })
  // labels at the left
  text(l - 10, m3(0, LID + PANEL_T / 2)[1] + 5, "top panel (lid)", { size: 14, weight: 700, anchor: "end" })
  text(l - 10, m3(0, -BOX.boardThickness.value / 2)[1] + 5, "main board", { size: 14, weight: 700, anchor: "end" })
  const [dx, dTop] = m3(V3.y0 + 1.2, LID)
  const [, dBot] = m3(V3.y0 + 1.2, 0)
  vdim(dx, dTop, dBot, f1(LID), "right")
  text(dx + 7, (dTop + dBot) / 2 + 22, "lid to board", { size: 12 })
  // pot names above
  for (const p of [c.rear, c.front]) text(m3(p.cy, 0)[0], top - 8, `${p.ref}, ${p.toward === 1 ? "back" : "front"} pot`, { size: 15, weight: 700, anchor: "middle", fill: colour(p) })
  // callouts: right side and below
  const R = r + 16
  const zLeg = LID - (SCALED.frameBackDepth.value + SCALED.legBackDepth.value) / 2
  const fr = c.front
  const rr = c.rear
  callout(R, m3(0, 14)[1], ...m3(fr.cy + fr.bodyR - 1, LID - SCALED.frameFrontDepth.value / 2), "mounting face against the lid", { size: 14 })
  callout(R, m3(0, 9.6)[1], ...m3(fr.cy - TAB_R + 1.5, LID - (SCALED.frameFrontDepth.value + SCALED.frameBackDepth.value) / 2), `${fr.ref}'s metal frame tab (depth scaled)`, { size: 14, fill: FRONT_C })
  callout(R, m3(0, 5.6)[1], ...m3(fr.cy - LEG_START - 3, zLeg), `legs run out under the lid, ${f1(SCALED.frameBackDepth.value)} to ${f1(SCALED.legBackDepth.value)} below it (scaled)`, { size: 14, fill: FRONT_C })
  callout(R, m3(0, 1.6)[1], ...m3(fr.cy + DIMENSIONED.canDiameter.value / 2, 4), `body can Ø${DIMENSIONED.canDiameter.value}, ${DIMENSIONED.canDepth.value} deep`, { size: 14, fill: FRONT_C })
  callout(R, m3(0, -3.6)[1], ...m3(fr.cy - fr.rowOffset, -3.5), `pins ${DIMENSIONED.legToBoard.value} + ${DIMENSIONED.pinPastBoard.value} below the mounting face`, { size: 14 })
  const mid = (c.sharedFrom + c.sharedTo) / 2
  callout(m3(mid, 0)[0], m3(0, -9.6)[1], ...m3(mid, zLeg), `both pots' legs need this spot, y ${f1(c.sharedFrom)} to ${f1(c.sharedTo)}`, { size: 15, weight: 700, anchor: "middle", fill: RED })
  callout(m3(V3.y0 + 0.5, 0)[0], m3(0, -6.2)[1], ...m3(c.sharedFrom, zLeg - 0.6), `${fr.ref}'s leg turns down at y ${f1(c.sharedFrom)}, inside ${rr.ref}'s leg`, { size: 14, fill: FRONT_C })
  callout(m3(V3.y1 - 0.5, 0)[0], m3(0, -6.2)[1], ...m3(c.sharedTo, zLeg - 0.6), `${rr.ref}'s leg turns down at y ${f1(c.sharedTo)}, inside ${fr.ref}'s leg`, { size: 14, anchor: "end", fill: REAR_C })
  text(l, bot + 20, "rear", { size: 14, weight: 700 })
  text(r, bot + 20, "front (player side)", { size: 14, weight: 700, anchor: "end" })
}

// ---------------------------------------------------------------- page
const W = 1760
const H = 1560
add(`<rect width="${W}" height="${H}" fill="#ffffff"/>`)
text(40, 44, "Layout B: the front and back pots in each column, at their legs", { size: 26, weight: 700 })
text(40, 72, `Alpha RV16AF-41 pots. Pins, bodies and shafts read from the board with KiCad's pcbnew; knobs Ø${KNOB_D} dotted (MC §4.1). Blue: back-row pot. Brown: front-row pot. Red: the spot both pots' legs need.`, { size: 14 })
view1()
view2(col)
view3(col)
const capY = H - 62
text(40, capY, "The legs' shape is read from the Alpha catalogue's 2D side and front views (Rapid 571098_v1, p. 3, row RV16AF-41, https://static.rapidonline.com/pdf/571098_v1.pdf), not from a 3D model.", { size: 14, italic: true })
text(40, capY + 22, `Figures marked "scaled" are measured off that drawing, which does not dimension them; the drawing's own dimensions give scales from ${Math.min(SCALES.radial, SCALES.depth, SCALES.across).toFixed(1)} to ${Math.max(SCALES.radial, SCALES.depth, SCALES.across).toFixed(1)} px per mm, so each carries that spread.`, { size: 14, italic: true })
text(40, capY + 44, `Leg strips drawn ${f1(LEG_W)} wide (scaled) from ${f1(LEG_START)} out from the shaft to the pin; frame tabs ${f1(2 * TAB_HW)} wide to ${f1(TAB_R)} out (scaled). Bodies Ø${f1(2 * col.rear.bodyR)} are the footprint's F.Fab circle.`, { size: 14, italic: true })

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif">${out.join("\n")}</svg>\n`
const target = path.join(import.meta.dir, "pot-terminals.svg")
fs.writeFileSync(target, svg)
console.log(`wrote ${target}`)
for (const c of columns) {
  console.log(`${c.rear.ref} (rear, shaft ${c.rear.cx},${c.rear.cy}) / ${c.front.ref} (front, shaft ${c.front.cx},${c.front.cy}): pin x ${c.xs.join(" / ")}; shared y ${c.sharedFrom}..${c.sharedTo} = ${f1(c.sharedTo - c.sharedFrom)}; body gap ${f1(c.bodyGap)}`)
}
console.log(`knob Ø${KNOB_D}; lid ${LID} above the top face; panel ${PANEL_T}; scales ${JSON.stringify(SCALES)}`)
for (const [k, f] of Object.entries(SCALED)) console.log(`${k} = ${f.value}: ${f.source}`)
