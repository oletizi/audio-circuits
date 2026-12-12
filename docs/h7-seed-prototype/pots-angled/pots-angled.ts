/**
 * Draws one page for the owner's question "have you tried rotating them 45 degrees or less?": RV9 and RV10 at the angles
 * ./choose.ts picks (RV7 and RV8 held at today's pose, the front row moved the smallest d the Seed's buttons need), the
 * Seed moved S_TOL toward the rear wall, today's poses faint, each turned pot labelled with its turn from today seen
 * from above, and the closest gaps labelled. To scale, in the frame and style of ../front-row-moved/. Nothing here
 * changes anchors.ts or the board.  Run:  bun docs/h7-seed-prototype/pots-angled/pots-angled.ts
 */
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { INK, writeAndRender } from "../pot-legs-at-seed/svg.ts"
import { SEED_RECT } from "../seed-vs-hung-boards/measure.ts"
import { HUNG_RECTS, OFF_BOARD_REFS, S_TOL, TRACK_COUNT, knobFigures } from "../front-row-moved/measure.ts"
import { STYLE, type Map2 } from "../front-row-moved/style.ts"
import { BASE0, CHOSEN, D, NEAREST, REGION_HELD, RV7_FORCED, delta } from "./choose.ts"
import { margins, padsFor, seedRoom, underSockets, window } from "./detail.ts"
import { POTS, sense, shaftOf } from "./geometry.ts"
import { boxes, callout, label, pg, scene } from "./scene.ts"

const C = CHOSEN
const S_ = S_TOL
const f2 = (v: number): string => v.toFixed(2)
const f3 = (v: number): string => v.toFixed(3)
const X = BOX.insideX.value
const Y = BOX.insideY.value
const W = BOX.walls.value
const MS = margins(C, D, S_)
const fig = (start: string) => need(MS.find((m) => m.what.startsWith(start)), `the figure "${start}"`)
const PADS = padsFor(C, D, S_)
const pad = (ref: string, n: string, near: Point) => need(PADS.filter((p) => p.ref === ref && p.pad === n).sort((a, b) => Math.hypot(a.at.x - near.x, a.at.y - near.y) - Math.hypot(b.at.x - near.x, b.at.y - near.y))[0], `${ref} pad ${n}`)
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const limit = fig("copper J2 pad 1 to SW4 pad 2")
const j2p1 = pad("J2", "1", { x: 30, y: 52 })
const sw4p2 = pad("SW4", "2", j2p1.at)
const rv9g = fig("copper RV9 pad 3 to J2 pad 4")
const rv9p3 = pad("RV9", "3", { x: 40, y: 52 })
const j2p4 = pad("J2", "4", rv9p3.at)
const rv10g = fig("copper RV10 pad 1 to J2 pad 16")
const rv10p1 = pad("RV10", "1", { x: 70, y: 52 })
const j2p16 = pad("J2", "16", rv10p1.at)
const legCan = fig("RV7 leg 2 face to RV10's can")
const room = seedRoom(C, D, S_)
const k = knobFigures(D)
const hungGap = need(HUNG_RECTS[0], "FSW1").rect.yMin - (SEED_RECT.yMax - S_)
const turnText = (ref: "RV7" | "RV9" | "RV10"): string => `${ref}: ${sense(delta(ref, C[ref]))} (KiCad ${C[ref]})`
if (RV7_FORCED !== "") throw new Error(`pots-angled.ts: ${RV7_FORCED}; this page is written for RV7 held at today's pose`)

// ---------------------------------------------------------------- 1. plan
const S = 11.5
const PX = 150
const PY = 230
const m: Map2 = (x, y) => [PX + x * S, PY + y * S]
label(40, 44, "RV9 and RV10 turned less than a quarter turn, and the Seed moved clear of the hung boards", { size: 25, weight: 700, halo: false })
label(40, 72, `${turnText("RV9")}; ${turnText("RV10")}; seen from above. RV7 and RV8 as today. Front row (POS4-POS6) moved ${f3(D)} toward the rear wall.`, { size: 14, halo: false })
label(40, 92, `Seed (J1, J2, module) moved ${f3(S_)} toward the rear wall: the hung boards' overlap depth plus the 1 mm tolerance. Every test of rounds 1-3 passes; the least margins are labelled.`, { size: 14, halo: false })
label(40, 112, `${f3(D)} is the least front-row move that keeps J2's pads 0.25 from the SW4-SW6 button pads at that Seed move; with the front row not moved no angle passes (J2 pad 1 to SW4 pad 2 copper ${f3(BASE0.value + 0.25)}, overlapping).`, { size: 14, halo: false })
label(40, 132, "Faint dashed grey: where things are today. Solid: this configuration. Not the board: anchors.ts and the board are unchanged. To scale; mm.", { size: 14, halo: false })
label(40, 178, "1. Plan, seen from above (rear wall at the top). Box frame: x from the left wall's inner face, y from the rear wall's inner face.", { size: 17, weight: 700, halo: false })
pg.rect(...m(-W, -W), ...m(X + W, Y + W), { fill: "#b9b9b9" })
pg.rect(...m(0, 0), ...m(X, Y), { fill: "#ffffff", stroke: "#777777", width: 1 })
label(...m(X / 2, -0.55), "rear wall", { size: 12, weight: 700, anchor: "middle", halo: false })
label(...m(X / 2, Y + 1.75), "front wall (player side)", { size: 12, weight: 700, anchor: "middle", halo: false })
for (let x = 0; x <= X; x += 10) label(m(x, 0)[0], m(0, -W)[1] - 6, `${x}`, { size: 11, anchor: "middle", halo: false })
for (let y = 0; y <= Y; y += 10) label(m(-W, 0)[0] - 6, m(0, y)[1] + 4, `${y}`, { size: 11, anchor: "end", halo: false })
pg.poly(MAIN_OUTLINE.map((p) => m(p.x, p.y)), { stroke: "#8a8a8a", width: 1, dash: "3,3" })
pg.add(`<clipPath id="plan"><rect x="${m(0, 0)[0]}" y="${m(0, 0)[1]}" width="${X * S}" height="${Y * S}"/></clipPath><g clip-path="url(#plan)">`)
scene(m, S, C, D, S_)
pg.add("</g>")
for (const a of POTS) { const o = shaftOf(a.ref, D); label(...m(o.x, o.y + 0.35), a.ref, { size: 12, weight: 700, anchor: "middle", fill: a.ref === "RV9" || a.ref === "RV10" ? STYLE.front : STYLE.rear }) }
for (const r of ["RV9", "RV10"] as const) {
  const o = shaftOf(r, D)
  const dl = delta(r, C[r])
  const R = 5.2 * S
  const [cx, cy] = m(o.x, o.y)
  const a0 = -Math.PI / 2
  const a1 = a0 - (dl * Math.PI) / 180
  pg.add(`<path d="M${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} A${R},${R} 0 0 ${dl > 0 ? 0 : 1} ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)}" fill="none" stroke="${STYLE.front}" stroke-width="2.2" marker-end="url(#arr)"/>`)
}
callout(...m(36, 41.0), ...m(shaftOf("RV9", D).x - 3, shaftOf("RV9", D).y - 5), `RV9: ${sense(delta("RV9", C.RV9))}`, { size: 13, weight: 700, fill: STYLE.front, anchor: "end" })
callout(...m(X - 1, 41.0), ...m(shaftOf("RV10", D).x + 3, shaftOf("RV10", D).y - 5), `RV10: ${sense(delta("RV10", C.RV10))}`, { size: 13, weight: 700, fill: STYLE.front, anchor: "end" })
callout(...m(3, 60.5), ...m(mid(j2p1.at, sw4p2.at).x, mid(j2p1.at, sw4p2.at).y), `${f3(limit.value + 0.25)}: J2 pad 1 / SW4 pad 2`, { size: 12, weight: 700, fill: STYLE.red })
callout(...m(36, 60.5), ...m(mid(rv9p3.at, j2p4.at).x, mid(rv9p3.at, j2p4.at).y), `${f3(rv9g.value + 0.25)}: RV9 pin 3 / J2 pad 4`, { size: 12, weight: 700, fill: STYLE.red })
callout(...m(66, 60.5), ...m(mid(rv10p1.at, j2p16.at).x, mid(rv10p1.at, j2p16.at).y), `${f3(rv10g.value + 0.25)}: RV10 pin 1 / J2 pad 16`, { size: 12, weight: 700, fill: STYLE.red })
callout(...m(X - 1, 35.6), ...m(84.16, 38), `RV7 leg 2 to RV10's can: ${f3(legCan.value + 1)} (${f3(legCan.value)} past the 1 mm tolerance)`, { size: 12, weight: 700, anchor: "end" })
callout(...m(56, 66.2), ...m(50, SEED_RECT.yMax - S_), `Seed edge, y ${f2(SEED_RECT.yMax - S_)}: ${f3(hungGap)} from both hung boards`, { size: 12, weight: 700, fill: STYLE.seed, anchor: "middle" })
const sb = m(88, 3)
pg.line(sb[0], sb[1], sb[0] + 10 * S, sb[1], { stroke: INK, width: 2 })
for (const v of [0, 10]) pg.line(sb[0] + v * S, sb[1] - 5, sb[0] + v * S, sb[1] + 5, { stroke: INK, width: 2 })
label(sb[0] + 10 * S + 8, sb[1] + 4, "10 mm", { size: 11, halo: false })
const planBottom = m(0, Y + W)[1]
label(PX - 110, planBottom + 30, "Purple: RV9 and RV10 (turned; curved arrow from today's pose, the turn) with the front row. Brown: the rear row as today; RV8 is with the front row. Circle Ø17: a can; dotted Ø19: a knob.", { size: 12.5, halo: false })
label(PX - 110, planBottom + 48, "Dashed outlines on the turned pots: frame tab (long dashes) and leg strips (short dashes). Green: the Seed, moved. Blue: the hung boards. Red figures: copper gaps (limit 0.25).", { size: 12.5, halo: false })

// ---------------------------------------------------------------- 2. close-ups
const SI = 34
const WW = 14
const WH = 10
const CY = planBottom + 130
label(40, CY - 46, "2. The closest places, close up (seen from above, as in 1).", { size: 17, weight: 700, halo: false })
function closeUp(c: Point, ix: number, iy: number, title: string): number {
  const win: Rect = { xMin: c.x - WW / 2, xMax: c.x + WW / 2, yMin: c.y - WH / 2, yMax: c.y + WH / 2 }
  const mi: Map2 = (x, y) => [ix + (x - win.xMin) * SI, iy + (y - win.yMin) * SI]
  const [l, t] = mi(win.xMin, win.yMin)
  const [r, b] = mi(win.xMax, win.yMax)
  label(l, t - 12, title, { size: 14, weight: 700, halo: false })
  pg.add(`<clipPath id="c${ix}_${iy}"><rect x="${l}" y="${t}" width="${r - l}" height="${b - t}"/></clipPath><g clip-path="url(#c${ix}_${iy})">`)
  pg.rect(l, t, r, b, { fill: "#ffffff" })
  scene(mi, SI, C, D, S_)
  pg.add("</g>")
  pg.rect(l, t, r, b, { stroke: "#777777", width: 1 })
  return b
}
const colX = [60, 60 + WW * SI + 70]
const b1 = closeUp(mid(j2p1.at, sw4p2.at), need(colX[0], "x"), CY, `J2 pad 1 / SW4 pad 2: ${f3(limit.value + 0.25)} (sets d)`)
closeUp(mid(rv9p3.at, j2p4.at), need(colX[1], "x"), CY, `RV9 pin 3 / J2 pad 4: ${f3(rv9g.value + 0.25)}`)
const b2 = closeUp(mid(rv10p1.at, j2p16.at), need(colX[0], "x"), b1 + 70, `RV10 pin 1 / J2 pad 16: ${f3(rv10g.value + 0.25)}`)
closeUp({ x: 84.16, y: 38 + 0.5 }, need(colX[1], "x"), b1 + 70, `RV7 leg 2 and RV10's can: ${f3(legCan.value + 1)} at the leg's face`)
label(60, b2 + 26, `1 mm = ${SI} px in the close-ups (${f2(SI / S)} times the plan).`, { size: 12.5, halo: false })

// ---------------------------------------------------------------- notes
const und = underSockets(C, D, S_)
const und0 = need(und[0], "the nearest lead to a socket body")
const w9 = window(C, "RV9", D, S_, 25)
const w10 = window(C, "RV10", D, S_, 25)
/** Consecutive angles as runs, each given as turns from today seen from above. */
function runs(w: readonly number[], ref: "RV9" | "RV10", step: number): string {
  const ds = w.map((a) => delta(ref, a)).sort((a, b) => a - b)
  const out: [number, number][] = []
  for (const x of ds) { const l = out[out.length - 1]; if (l !== undefined && Math.abs(x - l[1] - step) < 1e-6) l[1] = x; else out.push([x, x]) }
  const word = (x: number): string => (x === 0 ? "0" : `${Math.abs(x)} ${x > 0 ? "ccw" : "cw"}`)
  return out.map(([a, b]) => (a === b ? word(a) : `${word(a)} to ${word(b)}`)).join(", ")
}
const notes = [
  `Least margins (mm past each limit): J2 pad 1 / SW4 pad 2 copper ${f3(limit.value)} (the front-row move is set by it); ${MS.filter((x) => x.value < 1.2 && !x.what.includes("SW")).slice(0, 4).map((x) => `${x.what} ${f3(x.value)}`).join("; ")}.`,
  `The Seed's largest move here: ${f3(room.s)} (${room.pair}). Knobs ${f2(k.knobGap)} apart (rule 4), ${f2(k.nutGap)} to a footswitch nut (rule 10). Copper is pad to pad: the board has no tracks yet (${TRACK_COUNT}).`,
  `Each turned pot's passing window at 1 degree, the other held: RV9 ${runs(w9, "RV9", 1)}; RV10 ${runs(w10, "RV10", 1)} (degrees from today, within 25). RV7 was held at today's pose and never needed turning.`,
  `With RV7 at 0, the 5-degree sweep finds passing pairs with RV9 at ${runs(REGION_HELD.RV9, "RV9", 5)};`,
  `and RV10 at ${runs(REGION_HELD.RV10, "RV10", 5)} (degrees from today, ccw or cw seen from above).`,
  `Nearest passing pose to today: RV9 and RV10 each ${sense(delta("RV9", NEAREST.RV9))}, angle margin ${f3(NEAREST.margin)} (pin 3 between J2's pads). Not chosen: its margin is the smaller.`,
  `Pot leads against J2's socket body (MC:279 says "at least 1 clear"; reported, not ruled): ${und0.what}, pad copper ${f3(und0.copper)}, lead (Ø1.2 drill) ${f3(und0.lead)}.`,
  `${OFF_BOARD_REFS.length} parts are not placed yet and sit outside the box. Nothing in this drawing has been reviewed.`,
]
notes.forEach((t, i) => label(40, b2 + 66 + i * 20, t, { size: 12.5, halo: false }))
const used = b2 + 66 + notes.length * 20 + 10
if (used > pg.height) throw new Error(`pots-angled.ts: the page is ${pg.height} tall but the content reaches ${used}`)
for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
  const a = need(boxes[i], "label").r
  const b = need(boxes[j], "label").r
  if (a.xMin < b.xMax && b.xMin < a.xMax && a.yMin < b.yMax && b.yMin < a.yMax) console.log(`LABEL OVERLAP: "${boxes[i]?.s}" and "${boxes[j]?.s}"`)
}
writeAndRender(pg, path.join(import.meta.dir, "pots-angled"))
console.log(`content height ${used}; RV9 ${C.RV9}, RV10 ${C.RV10}, d ${D}`)
