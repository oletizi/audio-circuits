/**
 * Draws one page for an owner question: the front row of control positions (POS4-POS6) moved d toward the rear wall,
 * so the Daisy Seed (J1, J2 and the module together) can move s toward the rear wall clear of the hung footswitch boards.
 * d is the smallest that keeps every J1/J2 pad 0.25 from every other pad with s = the overlap depth plus the box's 1 mm
 * tolerance (./measure.ts `SOLVES[0]`). To scale, in the frame and style of ../seed-vs-hung-boards/:
 *   1. a plan of the box seen from above: both control rows (front row at its old place faint, at its new place solid),
 *      the Seed at its old place faint and its new place solid, the hung boards, and the closest gaps with their figures;
 *   2. close-ups of the four closest places, each to the same larger scale, the two legs inside a can in magenta;
 *   3. round 2: RV7 and RV8 turned through their four quarter turns each (./round2.ts, ./turns.ts), what refuses each.
 * Nothing here changes anchors.ts or the board. Every figure comes from ./measure.ts and ./figures.ts.
 * Run:  bun docs/h7-seed-prototype/front-row-moved/front-row-moved.ts
 */
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { INK, Page, writeAndRender, type Style, type TextOpt } from "../pot-legs-at-seed/svg.ts"
import { SEED_RECT, SOCKET_BODY } from "../seed-vs-hung-boards/measure.ts"
import { legsToCans, seedAfter } from "./figures.ts"
import { round2Lines, R1, slabOf } from "./round2.ts"
import {
  FRONT, FSW_AXES, HUNG_RECTS, KNOB_D, MAIN_PADS, MOVED_REFS, NUT_D, OFF_BOARD_REFS, POT_BODY_R, REAR, SOLVES, TRACK_COUNT, axisOf, closePadGaps, knobFigures, moved, type Pad,
} from "./measure.ts"
import { STYLE, type Map2 } from "./style.ts"

const SOLVE = need(SOLVES[0], "the solve for the shift with tolerance")
const D = need(SOLVE.dMin, `a front-row move that clears the sockets at s ${SOLVE.s}`)
const SS = SOLVE.s
const f2 = (v: number): string => v.toFixed(2)
const f3 = (v: number): string => v.toFixed(3)
const X = BOX.insideX.value
const Y = BOX.insideY.value
const W = BOX.walls.value
const SOCK = new Set(["J1", "J2"])
const DRAWN = new Set([...REAR, ...FRONT].map((a) => a.ref))

const pg = new Page(1720, 2860)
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
  pg.line(Math.min(Math.max(px, x0), x0 + w + 6), Math.min(Math.max(py, ly - size - 1), ly + 4), px, py, { stroke: "#444444", width: 1 })
  pg.circle(px, py, 2.2, { fill: "#444444" })
  label(lx, ly, s, o)
}
const rr = (m: Map2, q: Rect, s: Style): void => pg.rect(...m(q.xMin, q.yMin), ...m(q.xMax, q.yMax), s)
const padPoly = (m: Map2, p: Pad, s: Style): void => pg.poly(p.copper.poly.map((q) => m(q.x, q.y)), s)
const shiftR = (r: Rect, dy: number): Rect => ({ ...r, yMin: r.yMin + dy, yMax: r.yMax + dy })
const at = (ref: string, pad: string, d: number, s: number): Pad => moved(need(MAIN_PADS.find((p) => p.ref === ref && p.pad === pad), `${ref} pad ${pad}`), d, s)

/** The two control rows: cans (Ø17), knobs (Ø19), pads; the front row at `d`, styled `ghost` or solid. */
function controls(m: Map2, sc: number, d: number, ghost: boolean, rows: "rear" | "front"): void {
  const anchors = rows === "rear" ? REAR : FRONT
  const ink = ghost ? STYLE.ghost : rows === "rear" ? STYLE.rear : STYLE.front
  for (const a of anchors) {
    const c = axisOf(a)
    const [cx, cy] = m(c.x, c.y - (rows === "front" ? d : 0))
    if (a.ref.startsWith("RV")) {
      pg.circle(cx, cy, (KNOB_D / 2) * sc, { stroke: ink, width: ghost ? 0.9 : 1.2, dash: "2,3" })
      pg.circle(cx, cy, POT_BODY_R * sc, { stroke: ink, width: ghost ? 1 : 1.6, fill: ink, opacity: ghost ? 0.03 : 0.08, dash: ghost ? "6,4" : undefined })
      pg.circle(cx, cy, 3 * sc, { stroke: ink, width: 1 })
    }
    for (const p of MAIN_PADS.filter((q) => q.ref === a.ref)) padPoly(m, moved(p, rows === "front" ? d : 0, 0), ghost ? { stroke: STYLE.ghost, width: 0.6, fill: "#dddddd", opacity: 0.6 } : { stroke: INK, width: 0.6, fill: STYLE.pad })
  }
}
function seed(m: Map2, s: number, ghost: boolean): void {
  const ink = ghost ? STYLE.ghost : STYLE.seed
  rr(m, shiftR(SEED_RECT, -s), { stroke: ink, width: ghost ? 1 : 1.8, fill: ink, opacity: ghost ? 0.03 : 0.1, dash: ghost ? "6,4" : "8,4" })
  for (const r of ["J1", "J2"] as const) rr(m, shiftR(SOCKET_BODY[r], -s), ghost ? { stroke: STYLE.ghost, width: 0.8, dash: "4,3" } : STYLE.socket)
  for (const p of MAIN_PADS.filter((q) => SOCK.has(q.ref))) padPoly(m, moved(p, 0, s), ghost ? { stroke: STYLE.ghost, width: 0.5, fill: "#e4e4e4", opacity: 0.6 } : { stroke: INK, width: 0.6, fill: STYLE.pad })
}
function hung(m: Map2): void {
  for (const h of HUNG_RECTS) rr(m, h.rect, STYLE.hung)
}
function others(m: Map2): void {
  for (const p of MAIN_PADS.filter((q) => !DRAWN.has(q.ref) && !SOCK.has(q.ref))) padPoly(m, p, { stroke: "#9a9a9a", width: 0.5, fill: "#d6d6d6" })
}
function scene(m: Map2, sc: number): void {
  hung(m)
  others(m)
  seed(m, 0, true)
  controls(m, sc, 0, true, "front")
  controls(m, sc, 0, false, "rear")
  seed(m, SS, false)
  controls(m, sc, D, false, "front")
}

// ---------------------------------------------------------------- the figures drawn
const g1 = need(closePadGaps(D, SS, 2.0)[0], "the closest pad pair")
const g2 = need(closePadGaps(D, SS, 2.0).find((g) => g.a !== g1.a), "the second part's closest pad pair")
const legs = legsToCans(D).filter((l) => l.gap < 0)
/** The leg's face (its 0.5 x 3.57 vertical run, pot-shapes.ts) against the can, from ./turns.ts at today's rotations. */
const faceOf = (l: (typeof legs)[number]): number => {
  const [ref, , pin] = l.leg.split(" ")
  return need(R1.legCan.find((q) => q.leg === `${ref} leg ${pin}` && q.can === l.can), `${l.leg}'s face figure`).face
}
const slabs = (m: Map2): void => {
  for (const l of legs) {
    const [ref, , pin] = l.leg.split(" ")
    pg.poly(slabOf(ref ?? "", Number(pin), D).poly.map((q) => m(q.x, q.y)), { stroke: STYLE.clash, width: 2, fill: STYLE.clash, opacity: 0.55 })
  }
}
const sa = seedAfter(SS, D)
const kf = knobFigures(D)
const kf0 = knobFigures(0)

// ---------------------------------------------------------------- 1. plan
const S = 11.5
const PX = 150
const PY = 210
const m: Map2 = (x, y) => [PX + x * S, PY + y * S]
label(40, 44, "The front row of controls moved toward the rear, and the Seed moved clear of the hung boards", { size: 25, weight: 700, halo: false })
label(40, 72, `Front row (POS4-POS6: pots RV8, RV9, RV10 and buttons SW4, SW5, SW6) moved ${f3(D)} toward the rear wall, x kept. Seed (J1, J2 and the module) moved ${f3(SS)} toward the rear wall.`, { size: 14, halo: false })
label(40, 92, `${f3(SS)} is the hung boards' overlap depth ${f3(SS - BOX.tolerance.value)} plus the box's ${BOX.tolerance.value} mm tolerance; ${f3(D)} is the smallest front-row move that keeps every J1/J2 pad 0.25 from every other pad. To scale; mm.`, { size: 14, halo: false })
label(40, 112, "Faint dashed grey: the front row and the Seed where they are now. Solid: where this move puts them. Not the board: anchors.ts and the board are unchanged.", { size: 14, halo: false })
label(40, 160, "1. Plan, seen from above (rear wall at the top). Box frame: x from the left wall's inner face, y from the rear wall's inner face.", { size: 17, weight: 700, halo: false })
pg.rect(...m(-W, -W), ...m(X + W, Y + W), { fill: "#b9b9b9" })
pg.rect(...m(0, 0), ...m(X, Y), { fill: "#ffffff", stroke: "#777777", width: 1 })
label(...m(X / 2, -0.55), "rear wall", { size: 12, weight: 700, anchor: "middle", halo: false })
label(...m(X / 2, Y + 1.75), "front wall (player side)", { size: 12, weight: 700, anchor: "middle", halo: false })
for (let x = 0; x <= X; x += 10) label(m(x, 0)[0], m(0, -W)[1] - 6, `${x}`, { size: 11, anchor: "middle", halo: false })
for (let y = 0; y <= Y; y += 10) label(m(-W, 0)[0] - 6, m(0, y)[1] + 4, `${y}`, { size: 11, anchor: "end", halo: false })
pg.poly(MAIN_OUTLINE.map((p) => m(p.x, p.y)), { stroke: "#8a8a8a", width: 1, dash: "3,3" })
pg.add(`<clipPath id="plan"><rect x="${m(0, 0)[0]}" y="${m(0, 0)[1]}" width="${X * S}" height="${Y * S}"/></clipPath><g clip-path="url(#plan)">`)
scene(m, S)
slabs(m)
pg.add("</g>")
for (const f of FSW_AXES) {
  const [fx, fy] = m(f.x, f.y)
  pg.circle(fx, fy, (NUT_D / 2) * S, { stroke: STYLE.red, width: 1.2, dash: "3,2" })
  pg.line(fx - 8, fy, fx + 8, fy, { stroke: STYLE.red, width: 1.3 })
  pg.line(fx, fy - 8, fx, fy + 8, { stroke: STYLE.red, width: 1.3 })
}
for (const a of FRONT.filter((q) => q.ref.startsWith("RV"))) {
  const c = axisOf(a)
  label(...m(c.x, c.y - D + 0.35), `${a.ref}`, { size: 12, weight: 700, anchor: "middle", fill: STYLE.front })
  pg.add(`<line x1="${m(c.x + 3.6, c.y)[0]}" y1="${m(0, c.y)[1]}" x2="${m(c.x + 3.6, c.y - D)[0]}" y2="${m(0, c.y - D)[1]}" stroke="${STYLE.front}" stroke-width="1.6" marker-end="url(#arr)"/>`)
}
for (const a of REAR.filter((q) => q.ref.startsWith("RV"))) label(...m(axisOf(a).x, axisOf(a).y + 0.35), a.ref, { size: 12, weight: 700, anchor: "middle", fill: STYLE.rear })
label(...m(56, 64.0 - SS), "Daisy Seed, moved", { size: 13, weight: 700, anchor: "middle", fill: STYLE.seed })
for (const h of HUNG_RECTS) label(...m((h.rect.xMin + h.rect.xMax) / 2, h.rect.yMax - 1.0), `${h.label} board, hung below`, { size: 11, anchor: "middle", fill: STYLE.hungInk, weight: 700 })
// the gaps
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const pA = (g: typeof g1): Point => mid(at(g.a, g.padA, D, SS).at, at(g.b, g.padB, D, SS).at)
callout(...m(37, 61.3 - SS + 1.2), ...m(pA(g2).x, pA(g2).y), `${f3(g2.gap)}: ${g2.a} pin ${g2.padA} to ${g2.b} pad ${g2.padB}`, { size: 12, weight: 700, fill: STYLE.red })
callout(...m(70, 61.3 - SS + 1.2), ...m(pA(g1).x, pA(g1).y), `${f3(g1.gap)}: ${g1.a} pin ${g1.padA} to ${g1.b} pad ${g1.padB}`, { size: 12, weight: 700, fill: STYLE.red })
const hg = need(sa.hung[0], "FSW1's gap")
callout(...m(56, 65.6), ...m(50, sa.seedRect.yMax), `Seed edge, y ${f2(sa.seedRect.yMax)}: ${f3(hg.seedGap)} from both hung boards (y ${f2(need(HUNG_RECTS[0], "FSW1").rect.yMin)})`, { size: 12, weight: 700, fill: STYLE.seed, anchor: "middle" })
for (const l of legs) {
  const right = l.at.x > X / 2
  callout(...m(right ? X - 1 : 1, right ? 41.8 : 38.4), ...m(l.at.x, l.at.y), `${l.leg} leg in ${l.can}'s can: ${f3(-l.gap)} (face ${f3(-faceOf(l))})`, { size: 12, weight: 700, fill: STYLE.clash, anchor: right ? "end" : "start" })
}
const [k1, k2] = kf.knobGapPair.split("-")
const ka = need(FRONT.concat(REAR).find((a) => a.ref === k2), "the knob pair's front pot")
const kb = need(REAR.concat(FRONT).find((a) => a.ref === k1), "the knob pair's rear pot")
const kTop = axisOf(kb).y + KNOB_D / 2
const kBot = axisOf(ka).y - D - KNOB_D / 2
const kx = axisOf(need(REAR.find((a) => a.ref === "RV6"), "RV6")).x
pg.dim(...m(kx, kTop), ...m(kx, kBot), "", 0, 0)
label(...m(kx + 0.6, (kTop + kBot) / 2 + 0.3), `knobs ${f2(kf.knobGap)} apart front to back (was ${f2(kf0.knobGap)}), each column`, { size: 12, weight: 700 })
callout(...m(4, 69.5), ...m(FSW_AXES[0]?.x ?? 0, (FSW_AXES[0]?.y ?? 0) - NUT_D / 2), `knob to nut ${f2(kf.nutGap)} (was ${f2(kf0.nutGap)})`, { size: 12, weight: 700, fill: STYLE.red })
const sb = m(88, 3)
pg.line(sb[0], sb[1], sb[0] + 10 * S, sb[1], { stroke: INK, width: 2 })
for (const v of [0, 10]) pg.line(sb[0] + v * S, sb[1] - 5, sb[0] + v * S, sb[1] + 5, { stroke: INK, width: 2 })
label(sb[0] + 10 * S + 8, sb[1] + 4, "10 mm", { size: 11, halo: false })
const planBottom = m(0, Y + W)[1]
const legend = [
  "Purple: the front row, moved. Brown: the rear row (POS1-POS3), not moved. Solid circle Ø17: a pot's can (the plan the height check uses); dotted circle Ø19: its knob;",
  "small circle: the shaft. Green: the Seed, moved, with its sockets J1, J2 (grey strips). Blue: the hung footswitch boards. Red cross: footswitch axis; dashed red circle: its",
  `nut across the corners (Ø${f2(NUT_D)}). Light grey pads: the main board's other parts, not moved. Orange pads: the parts this drawing moves or measures against.`,
]
legend.forEach((t, i) => label(PX - 110, planBottom + 30 + i * 18, t, { size: 12.5, halo: false }))

// ---------------------------------------------------------------- 2. close-ups
const SI = 34
const CY = planBottom + 140
label(40, CY - 46, "2. The four closest places, close up (seen from above, as in 1). Old places faint and dashed, new places solid.", { size: 17, weight: 700, halo: false })
function closeUp(win: Rect, ix: number, iy: number, title: string, mark: (mi: Map2) => void): number {
  const mi: Map2 = (x, y) => [ix + (x - win.xMin) * SI, iy + (y - win.yMin) * SI]
  const [l, t] = mi(win.xMin, win.yMin)
  const [r, b] = mi(win.xMax, win.yMax)
  label(l, t - 12, title, { size: 14, weight: 700, halo: false })
  pg.add(`<clipPath id="c${ix}_${iy}"><rect x="${l}" y="${t}" width="${r - l}" height="${b - t}"/></clipPath><g clip-path="url(#c${ix}_${iy})">`)
  pg.rect(l, t, r, b, { fill: "#ffffff" })
  scene(mi, SI)
  slabs(mi)
  pg.add("</g>")
  pg.rect(l, t, r, b, { stroke: "#777777", width: 1 })
  mark(mi)
  return b
}
const WW = 14
const WH = 10
const win = (c: Point): Rect => ({ xMin: c.x - WW / 2, xMax: c.x + WW / 2, yMin: c.y - WH / 2, yMax: c.y + WH / 2 })
const padMark = (mi: Map2, g: typeof g1, side: "start" | "end"): void => {
  const a = at(g.a, g.padA, D, SS)
  const b = at(g.b, g.padB, D, SS)
  const c = mid(a.at, b.at)
  callout(...mi(c.x + (side === "start" ? 1.6 : -1.6), c.y - 3.4), ...mi(c.x, c.y), `${f3(g.gap)} copper gap (was ${f3(g.before)})`, { size: 13, weight: 700, fill: STYLE.red, anchor: side })
  const up = a.at.y < b.at.y ? -1 : 1
  label(...mi(a.at.x + (side === "start" ? -1.4 : 1.4), a.at.y + 0.15),`${g.a} pin ${g.padA}, moved`, { size: 12, weight: 700, anchor: side === "start" ? "end" : "start", fill: STYLE.front })
  label(...mi(b.at.x, b.at.y - up * 1.75), `${g.b} pad ${g.padB}`, { size: 12, weight: 700, anchor: "middle" })
}
const legMark = (mi: Map2, l: (typeof legs)[number], up: boolean): void => {
  const dir = up ? -1 : 1
  const edge = { x: l.centre.x, y: l.centre.y - dir * POT_BODY_R }
  pg.dim(...mi(l.at.x + 2.2, l.at.y), ...mi(l.at.x + 2.2, edge.y), "", 0, 0, { fill: STYLE.clash })
  label(...mi(l.at.x, l.at.y - dir * (up ? 2.0 : 1.4)), `${l.leg} (its leg)`, { size: 12, weight: 700, anchor: "middle", fill: MOVED_REFS.has(l.leg.split(" ")[0] ?? "") ? STYLE.front : STYLE.rear })
  label(...mi(l.at.x, l.at.y + dir * 3.4), `${l.can}'s can, Ø${f2(POT_BODY_R * 2)}`, { size: 12, weight: 700, anchor: "middle", fill: MOVED_REFS.has(l.can) ? STYLE.front : STYLE.rear })
}
const c1 = mid(at(g2.a, g2.padA, D, SS).at, at(g2.b, g2.padB, D, SS).at)
const c2 = mid(at(g1.a, g1.padA, D, SS).at, at(g1.b, g1.padB, D, SS).at)
const L0 = need(legs[0], "a leg inside a can")
const L1 = need(legs[1], "a second leg inside a can")
const colX = [60, 60 + WW * SI + 70]
const b1 = closeUp(win(c1), need(colX[0], "x"), CY, `${g2.a} pin ${g2.padA} and ${g2.b}`, (mi) => padMark(mi, g2, "start"))
closeUp(win(c2), need(colX[1], "x"), CY, `${g1.a} pin ${g1.padA} and ${g1.b}`, (mi) => padMark(mi, g1, "end"))
const CY2 = b1 + 70
const lw = (l: typeof L0): Rect => win({ x: l.at.x - 3, y: l.at.y })
const b2 = closeUp(lw(L0), need(colX[0], "x"), CY2, `${L0.leg}'s leg (magenta) inside ${L0.can}'s can: centre ${f3(-L0.gap)}, face ${f3(-faceOf(L0))}`, (mi) => legMark(mi, L0, L0.centre.y < L0.at.y))
closeUp(lw(L1), need(colX[1], "x"), CY2, `${L1.leg}'s leg (magenta) inside ${L1.can}'s can: centre ${f3(-L1.gap)}, face ${f3(-faceOf(L1))}`, (mi) => legMark(mi, L1, L1.centre.y < L1.at.y))
label(60, b2 + 26, `1 mm = ${SI} px in the close-ups (${f2(SI / S)} times the plan).`, { size: 12.5, halo: false })

// ---------------------------------------------------------------- figures
const under2 = closePadGaps(D, SS, 2.0)
const notes = [
  `Copper (pad outlines from the committed board, pcbnew), the Seed moved ${f3(SS)} and the front row ${f3(D)}: ${under2.length} pad pairs from a moved part are under 2.0,`,
  `${under2.map((g) => `${g.a} pin ${g.padA} to ${g.b} pad ${g.padB} ${f3(g.gap)}`).join(", ")}. The board has no tracks yet (${TRACK_COUNT}), so every figure is pad to pad.`,
  `Pot legs in the other row's can (magenta): a pot's leg stands from the board to its mounting face (10.7); the can starts 1.6 above the board. ${legs.map((l) => `${l.leg}: centre ${f3(-l.gap)}, face ${f3(-faceOf(l))} inside ${l.can}'s Ø17 plan`).join("; ")}.`,
  `Underside, not ruled on (no rule on record): ${R1.under.filter((u) => u.copper < 0).map((u) => `${u.what}: pad copper ${f3(-u.copper)} under it, the lead (Ø1.2 drill) ${f3(u.lead)} clear`).join("; ")}.`,
  `Knobs (19 mm): front to back ${f2(kf.knobGap)} apart (rule at least 4); knob to footswitch nut ${f2(kf.nutGap)} (rule at least 10). Seed to the hung boards ${f3(hg.seedGap)}; J1's body ${f3(hg.j1BodyGap)}, its copper ${f3(hg.j1CopperGap)}.`,
  `${OFF_BOARD_REFS.length} of the board's parts are not placed yet and sit outside the box (not drawn); every "nothing else nearby" figure holds for the parts placed so far only.`,
  "Nothing in this drawing has been reviewed.",
]
notes.forEach((t, i) => label(40, b2 + 70 + i * 20, t, { size: 12.5, halo: false }))
const R2Y = b2 + 70 + notes.length * 20 + 50
label(40, R2Y, `3. RV7 and RV8 turned about their shafts (G318), every quarter turn (KiCad rotation; today RV7 0, RV8 180), d re-solved for the ${f3(SS)} Seed move: none passes.`, { size: 17, weight: 700, halo: false })
label(40, R2Y + 22, "Each line: the figures that refuse it, as how far past its limit (pot parts: plan overlap; legs to a can: less the 1 mm tolerance; copper: less 0.25).", { size: 12.5, halo: false })
const r2 = round2Lines()
r2.forEach((t, i) => label(40, R2Y + 46 + i * 19, t, { size: 12.5, halo: false }))
const used = R2Y + 46 + r2.length * 19 + 20
if (used > pg.height) throw new Error(`front-row-moved.ts: the page is ${pg.height} tall but the content reaches ${used}`)
for (let i = 0; i < boxes.length; i++) {
  for (let j = i + 1; j < boxes.length; j++) {
    const a = need(boxes[i], "label").r
    const b = need(boxes[j], "label").r
    if (a.xMin < b.xMax && b.xMin < a.xMax && a.yMin < b.yMax && b.yMin < a.yMax) console.log(`LABEL OVERLAP: "${boxes[i]?.s}" and "${boxes[j]?.s}"`)
  }
}
writeAndRender(pg, path.join(import.meta.dir, "front-row-moved"))
console.log(`content height ${used}; d ${D}, s ${SS}`)
