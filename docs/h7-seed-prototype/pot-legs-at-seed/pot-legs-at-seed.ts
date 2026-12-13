/**
 * Draws one page for the owner: where the six pots' legs land on the main board, seen from above, with the Seed where
 * the owner placed it and the wall jacks under the board. Two panels side by side, to the same scale:
 *   (a) as the board is now: front-row pins 16 behind their shaft (y 33), rear-row pins 16 ahead of theirs (y 38);
 *   (b) the front row turned half a turn about each shaft: front-row pins at y 65, between the Seed's socket rows.
 * Below them, close-ups of the three spots where a pin meets a jack's rear block.
 *
 * A RECORD OF A SUPERSEDED STATE. "As the board is now" in (a) means the board before G324 (docs/known-gaps.md): the
 * owner then chose a third option, neither panel, turning RV5, RV6, RV9 and RV10 a quarter turn. The page is kept as
 * what they decided from.
 *
 * Sources: pots from the board at `POT_RECORD_REVISION`, layout B's pot poses, via pcbnew
 * (`../pot-terminals/board-data.ts`; regenerating reproduces the committed page byte for byte); jacks, J3 and the Seed
 * sockets from the board's poses with their library F.Fab drawings, cross-checked against the board's own
 * fabrication segments (`./parts-data.ts`); the Seed from OWNER_SEED_VOLUMES (owner-placement.ts); leg strips from
 * the Alpha catalogue (`../pot-terminals/catalogue.ts`); lead trim from MC (docs/h7-platform/mechanical-and-controls.md)
 * and LEAD_TRIM (heights.ts); the jack's rear tab height from NMJ6_REAR_TAB (clearances.ts).
 * A missing figure throws, naming it. Run:  bun docs/h7-seed-prototype/pot-legs-at-seed/pot-legs-at-seed.ts
 */
import fs from "node:fs"
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { NMJ6_REAR_TAB } from "../../../circuits/h7-seed-prototype/layout/clearances.ts"
import { LEAD_TRIM, PART_HEIGHTS } from "../../../circuits/h7-seed-prototype/layout/heights.ts"
import { OWNER_SEED_VOLUMES } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { SEED_SEATED } from "../../../circuits/h7-seed-prototype/layout/seed.ts"
import { readColumns, type Pot } from "../pot-terminals/board-data.ts"
import { SCALED } from "../pot-terminals/catalogue.ts"
import { JACKS, REPO, bodyOf, fpidOf, inPolygon, need, pointToRect, readSockets, type Jack } from "./parts-data.ts"
import { INK, Page, writeAndRender, type Pt } from "./svg.ts"

// ---------------------------------------------------------------- data
const MC = "docs/h7-platform/mechanical-and-controls.md"
const mcLines = fs.readFileSync(path.join(REPO, MC), "utf8").split("\n")
const trimLineIdx = mcLines.findIndex((l) => l.includes("lead within the module outline is trimmed after soldering"))
const trimMatch = /(Every pot, button and LED lead within the module outline is trimmed after soldering to at most (\d+(?:\.\d+)?) below the audio board)/.exec(mcLines[trimLineIdx] ?? "")
if (trimLineIdx < 0 || trimMatch === null || trimMatch[1] === undefined) throw new Error(`pot-legs-at-seed.ts: the lead-trim sentence (EC-LEAD-TRIM) is not in ${MC}; the note quotes it and does not paraphrase it`)
const TRIM_QUOTE = trimMatch[1]

const { pots, columns } = readColumns(REPO)
const sockets = readSockets()
const seedBody = need(OWNER_SEED_VOLUMES.find((v) => v.name === "Seed body"), 'the "Seed body" volume')
const seedUnder = need(OWNER_SEED_VOLUMES.find((v) => v.name === "Seed underside"), 'the "Seed underside" volume')
const J3 = bodyOf("J3")
const LEG_W = SCALED.legWidth.value
const LEG_START = SCALED.legStartRadius.value
const WALL = BOX.walls.value
const X = BOX.insideX.value
const Y = BOX.insideY.value
const UNDER = BOX.z.underside.value
const potBelow = need(PART_HEIGHTS[fpidOf("RV5")], "PART_HEIGHTS for the pot").below
const f2 = (v: number): string => v.toFixed(2)
const f1 = (v: number): string => v.toFixed(1)

/** A front-row pot turned half a turn about its shaft: every pin reflected through the shaft centre. */
const turned = (p: Pot): Pot => ({ ...p, toward: 1, pins: p.pins.map((q) => ({ ...q, x: 2 * p.cx - q.x, y: 2 * p.cy - q.y })) })
const rearPots = pots.filter((p) => p.toward === 1)
const frontPots = pots.filter((p) => p.toward === -1)
if (rearPots.length !== 3 || frontPots.length !== 3) throw new Error("pot-legs-at-seed.ts: the board does not have three rear-row and three front-row pots")
const PANEL_A: readonly Pot[] = pots
const PANEL_B: readonly Pot[] = [...rearPots, ...frontPots.map(turned)]
const frontRowB = need(frontPots.map(turned)[0]?.pins[0]?.y, "the turned front row's pin y")

interface PinHit { readonly pot: Pot; readonly pin: Pot["pins"][number]; readonly jack: Jack; readonly d: number }
/** Every pin whose pad, in plan, reaches a jack's rear block: centre-to-block distance under the pad's radius. */
function blockHits(set: readonly Pot[]): readonly PinHit[] {
  return set.flatMap((pot) => pot.pins.flatMap((pin) => JACKS.map((jack) => ({ pot, pin, jack, d: pointToRect(pin, jack.block) }))
    .filter((h) => h.d < h.pin.size / 2)))
}
const underSeed = (set: readonly Pot[]): readonly { pot: Pot; pin: Pot["pins"][number] }[] =>
  set.filter((p) => p.toward === 1 && p.cy > 40).flatMap((pot) => pot.pins.filter((pin) => inPolygon(pin, seedBody.polygon)).map((pin) => ({ pot, pin })))
const hitsA = blockHits(PANEL_A)
const hitsB = blockHits(PANEL_B)
const seedB = underSeed(PANEL_B)
if (underSeed(PANEL_A).length !== 0) throw new Error("pot-legs-at-seed.ts: a pin of panel (a) is under the Seed; this drawing's lists do not cover that")

// ---------------------------------------------------------------- plan panel
const S = 6.6
const OY = 190
const REAR_C = "#1f5fa8"
const FRONT_C = "#b25a12"
const RED = "#d62828"
const SEED_C = "#2f7d3a"
const colourOf = (p: Pot): string => (p.cy < 30 ? REAR_C : FRONT_C)
type Map2 = (x: number, y: number) => Pt
const pg = new Page(1840, 1440)

function drawPot(m: Map2, p: Pot): void {
  const c = colourOf(p)
  const [cx, cy] = m(p.cx, p.cy)
  pg.circle(cx, cy, p.bodyR * S, { stroke: c, width: 1.8, fill: c, opacity: 0.08 })
  pg.line(cx - 6, cy, cx + 6, cy, { stroke: c, width: 1.4 })
  pg.line(cx, cy - 6, cx, cy + 6, { stroke: c, width: 1.4 })
  const t = Math.sign(need(p.pins[0], "pin").y - p.cy)
  for (const pin of p.pins) {
    const [x1, y1] = m(pin.x - LEG_W / 2, p.cy + t * LEG_START)
    const [x2, y2] = m(pin.x + LEG_W / 2, pin.y)
    pg.rect(x1, y1, x2, y2, { stroke: c, width: 1, fill: c, opacity: 0.3 })
  }
  for (const pin of p.pins) {
    const [x, y] = m(pin.x, pin.y)
    pg.circle(x, y, (pin.size / 2) * S, { stroke: INK, width: 0.8, fill: c })
    pg.circle(x, y, (pin.drill / 2) * S, { fill: "#ffffff" })
  }
  pg.text(cx, cy - 10 * t - (t > 0 ? 0 : -14), p.ref, { size: 14, weight: 700, anchor: "middle", fill: c })
}

function drawJack(m: Map2, j: Jack): void {
  const r = (q: Rect, fill: string, op: number, dash?: string): void => {
    const [a, b] = m(q.xMin, q.yMin)
    const [c, d] = m(q.xMax, q.yMax)
    pg.rect(a, b, c, d, { stroke: "#7a5a1a", width: 1.2, fill, opacity: op, dash })
  }
  r(j.bushing, "#9a9a9a", 0.6)
  r(j.body, "#f4e3b8", 0.7, "6,3")
  r(j.block, "#e08a1e", 0.75)
  const left = j.body.xMin < X / 2
  const [lx, ly] = m(left ? j.body.xMin + 1 : j.body.xMax - 1, j.body.yMax - 2.2)
  pg.text(lx, ly, `${j.ref} ${j.name}`, { size: 12, weight: 700, anchor: left ? "start" : "end" })
}

function panel(OX: number, title: string, sub: string, set: readonly Pot[], b: boolean): Map2 {
  const m: Map2 = (x, y) => [OX + x * S, OY + y * S]
  pg.text(OX - WALL * S, OY - 92, title, { size: 18, weight: 700, halo: false })
  pg.text(OX - WALL * S, OY - 72, sub, { size: 13, halo: false })
  pg.rect(...m(-WALL, -WALL), ...m(X + WALL, Y + WALL), { fill: "#b9b9b9" })
  pg.rect(...m(0, 0), ...m(X, Y), { fill: "#ffffff", stroke: "#777777", width: 1 })
  pg.text(...m(X / 2, -WALL - 1.2), "rear wall", { size: 12, anchor: "middle", weight: 700 })
  pg.text(...m(X / 2, Y + WALL + 3.2), "front wall (player side)", { size: 12, anchor: "middle", weight: 700, halo: false })
  // guide lines and their y figures, left of the box
  const ys = b ? [22, 38, 49, frontRowB] : [22, 33, 38, 49]
  for (const y of ys) {
    pg.line(...m(-WALL, y), ...m(X, y), { stroke: "#9a9a9a", width: 0.7, dash: "2,4" })
    pg.text(m(-WALL, y)[0] - 5, m(0, y)[1] + 4, `y ${f1(y)}`, { size: 11, anchor: "end", halo: false })
  }
  for (const x of [...new Set(set.map((p) => p.cx))]) pg.text(...m(x, -WALL - 4.6), `x ${x}`, { size: 11, anchor: "middle", halo: false })
  // under the board: jacks, J3, the Seed and its sockets
  for (const j of JACKS) drawJack(m, j)
  pg.rect(...m(J3.body.xMin, J3.body.yMin), ...m(J3.body.xMax, J3.body.yMax), { stroke: "#7a5a1a", width: 1.2, fill: "#f4e3b8", opacity: 0.7, dash: "6,3" })
  pg.text(...m(J3.body.xMax - 1, J3.body.yMin + 3), "J3 DC", { size: 12, weight: 700, anchor: "end" })
  pg.poly(seedBody.polygon.map((p) => m(p.x, p.y)), { stroke: SEED_C, width: 1.8, fill: SEED_C, opacity: 0.1, dash: "8,4" })
  for (const r of sockets.bodies) pg.rect(...m(r.xMin, r.yMin), ...m(r.xMax, r.yMax), { stroke: "#555555", width: 1, fill: "#d8d8d8", opacity: 0.8 })
  for (const p of sockets.pads) pg.circle(...m(p.x, p.y), 0.5 * S, { fill: "#555555" })
  // top face: pots
  for (const p of set) drawPot(m, p)
  return m
}

function seedLabels(m: Map2): void {
  pg.text(...m(57.8, 69.7), "Daisy Seed (under the board)", { size: 12, weight: 700, fill: SEED_C })
  const [ux, uy] = m(82.9, 75.8)
  pg.text(ux, uy, "USB end", { size: 12, weight: 700, anchor: "end", fill: SEED_C })
  pg.text(...m(30.4, sockets.J1.y + 3.6), `J1 row, y ${f2(sockets.J1.y)}`, { size: 11, weight: 700 })
  pg.text(...m(30.4, sockets.J2.y - 2.1), `J2 row, y ${f2(sockets.J2.y)}`, { size: 11, weight: 700 })
}

const listY = OY + (Y + WALL) * S + 40
function list(OX: number, lines: readonly string[]): void {
  lines.forEach((l, i) => pg.text(OX - WALL * S, listY + i * 19, l, { size: 13, halo: false }))
}
const pinName = (h: { pot: Pot; pin: Pot["pins"][number] }): string => `${h.pot.ref} pin ${h.pin.number} (${f2(h.pin.x)}, ${f2(h.pin.y)})`
const hitText = (h: PinHit): string => {
  const q = h.jack.block
  const where = h.d < 0 ? `centre ${f2(-h.d)} inside the block` : `centre ${f2(h.d)} from the block`
  return `${pinName(h)} on ${h.jack.ref}'s rear block (x ${f2(q.xMin)}..${f2(q.xMax)}, y ${f2(q.yMin)}..${f2(q.yMax)}): ${where}; Ø${f1(h.pin.size)} pad reaches ${f2(h.pin.size / 2 - h.d)} into the block`
}

// ---------------------------------------------------------------- panel (a)
const OXA = 110
const mA = panel(OXA, "(a) As now", "Front-row pins 16 behind their shaft (y 33); rear-row pins 16 ahead of theirs (y 38).", PANEL_A, false)
seedLabels(mA)
let k = 1
const listA: string[] = []
for (const c of columns) {
  for (const x of c.xs) pg.rect(...mA(x - LEG_W / 2, c.sharedFrom), ...mA(x + LEG_W / 2, c.sharedTo), { stroke: RED, width: 1.4, fill: RED, opacity: 0.7 })
  const [mx, my] = mA(c.rear.cx, (c.sharedFrom + c.sharedTo) / 2)
  pg.marker(mx, my, 0, k, 0, -0.1, RED)
  listA.push(`${k}  ${c.rear.ref} and ${c.front.ref}: both pots' legs in y ${f1(c.sharedFrom)}..${f1(c.sharedTo)} (${f1(c.sharedTo - c.sharedFrom)}) at x ${c.xs.map(f2).join(", ")}`)
  k++
}
const colB = need(columns[1], "the middle column")
const [dxA] = mA(Math.max(...colB.xs) + 3, 0)
pg.dim(dxA, mA(0, colB.sharedFrom)[1], dxA, mA(0, colB.sharedTo)[1], f1(colB.sharedTo - colB.sharedFrom), dxA + 6, mA(0, (colB.sharedFrom + colB.sharedTo) / 2)[1] + 5)
const spotKey = (h: PinHit): string => `${h.pot.ref}/${h.pin.number}/${h.jack.ref}/${h.pin.x},${h.pin.y}`
const spotNumber = new Map<string, number>()
const hitMarks = (m: Map2, hits: readonly PinHit[], out: string[]): void => {
  for (const h of hits) {
    const known = spotNumber.get(spotKey(h))
    const kk = known ?? k
    if (known === undefined) { spotNumber.set(spotKey(h), k); k++ }
    const [px, py] = m(h.pin.x, h.pin.y)
    const left = h.pin.x < X / 2
    pg.marker(px, py, 2.0 * S, kk, left ? -42 : 42, h.pin.y > 50 ? 30 : -26, RED)
    out.push(known === undefined ? `${kk}  ${hitText(h)}` : `${kk}  as in panel (a): ${h.pot.ref} pin ${h.pin.number} on ${h.jack.ref}'s rear block`)
  }
}
hitMarks(mA, hitsA, listA)
list(OXA, listA)

// ---------------------------------------------------------------- panel (b)
const OXB = 1000
const mB = panel(OXB, "(b) Front row turned half a turn", `Front-row pins 16 ahead of their shaft (y ${f1(frontRowB)}), between the Seed's socket rows; rear row unchanged.`, PANEL_B, true)
seedLabels(mB)
const listB: string[] = []
hitMarks(mB, hitsB, listB)
for (const h of seedB) pg.circle(...mB(h.pin.x, h.pin.y), 2.0 * S, { stroke: RED, width: 2.4 })
const seedMarkPin = need(seedB.find((h) => h.pot.ref === "RV9" && h.pin.number === "2"), "RV9 pin 2 under the Seed")
pg.marker(...mB(seedMarkPin.pin.x, seedMarkPin.pin.y), 2.0 * S, k, 0, 70, RED)
listB.push(`${k}  Under the Seed's outline: ${seedB.map((h) => `${h.pot.ref} pin ${h.pin.number} (x ${f2(h.pin.x)})`).join(", ")}; all at y ${f2(frontRowB)}`)
const dimX = 44
const [dx] = mB(dimX, 0)
pg.dim(dx, mB(0, sockets.J2.y)[1], dx, mB(0, frontRowB)[1], f2(frontRowB - sockets.J2.y), dx + 6, mB(0, (sockets.J2.y + frontRowB) / 2)[1] + 5)
pg.dim(dx, mB(0, frontRowB)[1], dx, mB(0, sockets.J1.y)[1], f2(sockets.J1.y - frontRowB), dx + 6, mB(0, (sockets.J1.y + frontRowB) / 2)[1] + 5)
const nearBody = Math.min(...sockets.bodies.map((r) => Math.min(Math.abs(frontRowB - r.yMax), Math.abs(r.yMin - frontRowB))))
listB.push(`     pin row to J2's pin row ${f2(frontRowB - sockets.J2.y)}, to J1's ${f2(sockets.J1.y - frontRowB)}; to the nearer socket body's edge ${f2(nearBody)}`)
list(OXB, listB)

// ---------------------------------------------------------------- close-ups of the block spots
const SI = 30
const INSET_W = 4.4
const INSET_H = 3.6
const insetY = listY + Math.max(listA.length, listB.length) * 19 + 70
function inset(ix: number, h: PinHit, kk: number, panelName: string): void {
  const W2 = INSET_W
  const H2 = INSET_H
  const cx = h.pin.x
  const cy = h.pin.y
  const m: Map2 = (x, y) => [ix + (x - cx + W2) * SI, insetY + (y - cy + H2) * SI]
  const [l, t] = m(cx - W2, cy - H2)
  const [r, b] = m(cx + W2, cy + H2)
  pg.text(l, t - 26, `${kk}: ${h.pot.ref} pin ${h.pin.number} and ${h.jack.ref}'s rear block (${panelName})`, { size: 14, weight: 700, halo: false })
  pg.add(`<clipPath id="in${kk}"><rect x="${l}" y="${t}" width="${r - l}" height="${b - t}"/></clipPath><g clip-path="url(#in${kk})">`)
  const q = (rr: Rect, fill: string, op: number, dash?: string): void => pg.rect(...m(rr.xMin, rr.yMin), ...m(rr.xMax, rr.yMax), { stroke: "#7a5a1a", width: 1.4, fill, opacity: op, dash })
  q(h.jack.body, "#f4e3b8", 0.7, "6,3")
  q(h.jack.block, "#e08a1e", 0.75)
  const c = colourOf(h.pot)
  const t2 = Math.sign(h.pin.y - h.pot.cy)
  pg.rect(...m(h.pin.x - LEG_W / 2, h.pot.cy + t2 * LEG_START), ...m(h.pin.x + LEG_W / 2, h.pin.y), { stroke: c, width: 1, fill: c, opacity: 0.3 })
  pg.circle(...m(h.pin.x, h.pin.y), (h.pin.size / 2) * SI, { stroke: INK, width: 1, fill: c, opacity: 0.8 })
  pg.circle(...m(h.pin.x, h.pin.y), (h.pin.drill / 2) * SI, { fill: "#ffffff" })
  pg.add("</g>")
  pg.rect(l, t, r, b, { stroke: "#777777", width: 1 })
  const blk = h.jack.block
  const left = blk.xMax < X / 2
  const edgeX = left ? blk.xMax : blk.xMin
  const padEdge = left ? h.pin.x - h.pin.size / 2 : h.pin.x + h.pin.size / 2
  if (h.pin.y >= blk.yMin && h.pin.y <= blk.yMax) {
    const yy = m(0, cy - 2.9)[1]
    pg.line(...m(edgeX, cy - 2.95), ...m(edgeX, cy + 1.3), { stroke: INK, width: 0.8, dash: "2,2" })
    pg.dim(m(padEdge, 0)[0], yy, m(edgeX, 0)[0], yy, f2(Math.abs(edgeX - padEdge)), m((padEdge + edgeX) / 2, 0)[0], yy - 6, { anchor: "middle" })
    pg.text(l + 6, b - 10, `pin centre x ${f2(h.pin.x)}; block edge x ${f2(edgeX)}: centre ${f2(Math.abs(h.pin.x - edgeX))} inside`, { size: 12 })
  } else {
    const edgeY = h.pin.y > blk.yMax ? blk.yMax : blk.yMin
    const xx = m(cx + 1.9, 0)[0]
    pg.line(...m(edgeX, edgeY), xx + 4, m(0, edgeY)[1], { stroke: INK, width: 0.8, dash: "2,2" })
    pg.line(...m(cx, cy), xx + 4, m(0, cy)[1], { stroke: INK, width: 0.8, dash: "2,2" })
    pg.dim(xx, m(0, edgeY)[1], xx, m(0, cy)[1], f2(Math.abs(cy - edgeY)), xx + 6, m(0, (edgeY + cy) / 2)[1] + 5)
    pg.text(l + 6, b - 10, `pin centre (${f2(h.pin.x)}, ${f2(h.pin.y)}); block corner (${f2(edgeX)}, ${f2(edgeY)})`, { size: 12 })
  }
  const away = left ? 1 : -1
  const beside = h.pin.y >= blk.yMin && h.pin.y <= blk.yMax
  const [plx, ply] = beside ? m(cx + away * (h.pin.size / 2 + 0.25), cy + 0.15) : m(cx, cy + h.pin.size / 2 + 0.65)
  pg.text(plx, ply, `${h.pot.ref} pin ${h.pin.number}, Ø${f1(h.pin.size)} pad`, { size: 12, weight: 700, anchor: beside ? (left ? "start" : "end") : "middle", fill: c })
  const [bx, by] = m((blk.xMin + blk.xMax) / 2, Math.min(blk.yMax, cy + H2) - (blk.yMax < cy + H2 ? 0.5 : 1.3))
  pg.text(bx, by, `${h.jack.ref} rear block`, { size: 12, weight: 700, anchor: "middle" })
}
const insets: { h: PinHit; k: number; panel: string }[] = [
  ...hitsA.map((h) => ({ h, k: need(spotNumber.get(spotKey(h)), "a spot's number"), panel: hitsB.some((b) => spotKey(b) === spotKey(h)) ? "both panels" : "panel a" })),
  ...hitsB.filter((h) => !hitsA.some((a) => spotKey(a) === spotKey(h))).map((h) => ({ h, k: need(spotNumber.get(spotKey(h)), "a spot's number"), panel: "panel b" })),
]
insets.forEach((e, i) => inset(110 + i * 590, e.h, e.k, e.panel))
pg.text(110, insetY - 52, `Close-ups, ${f1(SI / S)} times the panels' scale. A jack's rear block is under the board; a pot's pin comes through the board from the top face.`, { size: 13, halo: false })

// ---------------------------------------------------------------- notes
const tabTop = UNDER - NMJ6_REAR_TAB.offFace.min
const tabBot = UNDER - NMJ6_REAR_TAB.offFace.max
const leadEnd = UNDER - potBelow
const sockBot = UNDER - SEED_SEATED.socket.height
const noteY = insetY + 2 * INSET_H * SI + 50
const notes = [
  `MC line ${trimLineIdx + 1} (${MC}): "${TRIM_QUOTE}."`,
  `This board extends the 1.4 to every through-hole lead: ${LEAD_TRIM.general.source} (circuits/h7-seed-prototype/layout/heights.ts).`,
  `Heights below the board, z from the top face (underside z ${f2(UNDER)}): a pot lead trimmed to ${f1(potBelow)} ends at z ${f2(leadEnd)}; a jack's rear block (NMJ6_REAR_TAB) spans z ${f2(tabBot)}..${f2(tabTop)};`,
  `the Seed sockets' insulators reach z ${f2(sockBot)}; the Seed's own underside layer ("Seed underside" volume) spans z ${f2(seedUnder.zMin)}..${f2(seedUnder.zMax)}.`,
  `Plan only: the panels and close-ups show positions seen from above and say nothing about height. Pots (top face): can outline Ø${f1(2 * need(pots[0], "pot").bodyR)} (footprint F.Fab), legs ${f1(LEG_W)} wide from ${f1(LEG_START)} out (scaled from the Alpha catalogue).`,
  "Under the board, drawn through it: jack bodies dashed, each jack's rear block solid orange, bushings grey; the Seed's outline dashed green with its USB-C overhang; socket rows grey with their pads.",
]
notes.forEach((t, i) => pg.text(110, noteY + i * 20, t, { size: 13, italic: i >= 4, halo: false }))
const sbY = noteY + notes.length * 20 + 24
pg.line(110, sbY, 110 + 10 * S, sbY, { stroke: INK, width: 2 })
for (const v of [0, 10]) pg.line(110 + v * S, sbY - 5, 110 + v * S, sbY + 5, { stroke: INK, width: 2 })
pg.text(110 + 10 * S + 8, sbY + 4, "10 mm in panels (a) and (b)", { size: 12, halo: false })

pg.text(40, 44, "Pot legs on the main board, with the Seed where the owner placed it", { size: 26, weight: 700, halo: false })
pg.text(40, 70, "Seen from above, to scale. Blue: rear-row pots. Brown: front-row pots. Red: where a pot's legs or pins coincide in plan with another part.", { size: 14, halo: false })

const used = sbY + 30
if (used > pg.height) throw new Error(`pot-legs-at-seed.ts: the page is ${pg.height} tall but the content reaches ${used}`)
writeAndRender(pg, path.join(import.meta.dir, "pot-legs-at-seed"))
for (const h of [...hitsA, ...hitsB]) console.log(`block hit: ${hitText(h)}`)
for (const h of seedB) console.log(`under Seed: ${pinName(h)}`)
console.log(`content height ${used}`)
