/**
 * Draws one page for the owner's question "can you rotate rv9 and rv10 cw to clear the seed headers?". Nothing passed
 * the rule of ./evaluate.ts in either case (./summary.ts), so the page draws the configuration the question names and
 * nothing else changed: RV9 and RV10 a clockwise quarter turn (KiCad 270 to 180, pins 16 rearward), RV7 and RV8 as
 * today, the front row not moved (d 0), the Seed moved as far toward the rear as its sockets' copper allows
 * (./room.ts). Its failures are in magenta; section 3 lists what refuses every case. To scale, in the frame and style
 * of ../front-row-moved/. Nothing here changes anchors.ts or the board.
 * Run:  bun docs/h7-seed-prototype/rv9-rv10-turned/rv9-rv10-turned.ts
 */
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { INK, writeAndRender } from "../pot-legs-at-seed/svg.ts"
import { SEED_RECT } from "../seed-vs-hung-boards/measure.ts"
import { HUNG_RECTS, OFF_BOARD_REFS, S_CLEAR, S_TOL, TRACK_COUNT, axisOf } from "../front-row-moved/measure.ts"
import { STYLE, type Map2 } from "../front-row-moved/style.ts"
import { evaluate } from "./evaluate.ts"
import { POTS, TODAY, padsAt, shapesAt, type Config } from "./place.ts"
import { seedRoom } from "./room.ts"
import { boxes, callout, label, metal, pg, scene, shapePoly } from "./scene.ts"
import { PASSING, summaryLines } from "./summary.ts"

const ROTS = { ...TODAY, RV9: 180, RV10: 180 } as const
const ROOM = seedRoom({ rots: ROTS, d: 0, s: 0 })
const C: Config = { rots: ROTS, d: 0, s: ROOM.value }
const E = evaluate(C)
const SHAPES = shapesAt(C)
const shape = (ref: string) => need(SHAPES.find((p) => p.ref === ref), `${ref}'s shape`)
/** A pad by reference and number; a button carries each number twice, so the one nearest `near` is taken. */
const pad = (ref: string, n: string, near: Point = { x: 56, y: 52 }) => need(padsAt(C).filter((p) => p.ref === ref && p.pad === n).sort((a, b) => Math.hypot(a.at.x - near.x, a.at.y - near.y) - Math.hypot(b.at.x - near.x, b.at.y - near.y))[0], `${ref} pad ${n}`)
const f2 = (v: number): string => v.toFixed(2)
const f3 = (v: number): string => v.toFixed(3)
const X = BOX.insideX.value
const Y = BOX.insideY.value
const W = BOX.walls.value
const tabFig = need(E.figs.find((f) => f.what.startsWith("RV7 leg 1 to RV10 frame tab")), "RV7's leg against RV10's frame tab")
const legFace = (leg: string, can: string) => need(E.legCan.find((l) => l.leg === leg && l.can === can), `${leg} to ${can}'s can`)
const rv9 = legFace("RV9 leg 2", "RV6")
const [limA, limB] = ROOM.pair.split(" / ")
const limitA = pad(need(limA, "limit pad").split(" pad ")[0] ?? "", need(limA, "limit pad").split(" pad ")[1] ?? "")
const limitB = pad(need(limB, "limit pad").split(" pad ")[0] ?? "", need(limB, "limit pad").split(" pad ")[1] ?? "", limitA.at)
const hungGap = need(HUNG_RECTS[0], "FSW1").rect.yMin - (SEED_RECT.yMax - C.s)
const overlapAt = (): Point => ({ x: 84.16 - 5, y: 38 })
const magentaParts = (m: Map2): void => {
  metal(m, shape("RV10"), STYLE.clash)
  metal(m, shape("RV7"), STYLE.rear)
  for (const l of shape("RV7").legs) shapePoly(m, l.poly, { stroke: STYLE.clash, width: 1.6, fill: STYLE.clash, opacity: 0.55 })
}

// ---------------------------------------------------------------- 1. plan
const S = 11.5
const PX = 150
const PY = 210
const m: Map2 = (x, y) => [PX + x * S, PY + y * S]
label(40, 44, "RV9 and RV10 turned clockwise, and the Seed moved toward the rear", { size: 25, weight: 700, halo: false })
label(40, 72, `RV9 and RV10 a quarter turn clockwise seen from above (KiCad ${TODAY.RV9} to 180): pin rows 16 behind the shaft. RV7, RV8 and the front row as today. Seed (J1, J2, module) moved ${f3(C.s)} toward the rear wall,`, { size: 14, halo: false })
label(40, 92, `as far as its sockets' copper allows (${ROOM.pair} at 0.25). That reaches ${f3(S_CLEAR)} (clear of the hung boards) but not ${f3(S_TOL)} (with the 1 mm tolerance). Nothing tried passes: section 3.`, { size: 14, halo: false })
label(40, 112, "Faint dashed grey: where things are today. Solid: this configuration. Magenta: what fails. Not the board: anchors.ts and the board are unchanged. To scale; mm.", { size: 14, halo: false })
label(40, 160, "1. Plan, seen from above (rear wall at the top). Box frame: x from the left wall's inner face, y from the rear wall's inner face.", { size: 17, weight: 700, halo: false })
pg.rect(...m(-W, -W), ...m(X + W, Y + W), { fill: "#b9b9b9" })
pg.rect(...m(0, 0), ...m(X, Y), { fill: "#ffffff", stroke: "#777777", width: 1 })
label(...m(X / 2, -0.55), "rear wall", { size: 12, weight: 700, anchor: "middle", halo: false })
label(...m(X / 2, Y + 1.75), "front wall (player side)", { size: 12, weight: 700, anchor: "middle", halo: false })
for (let x = 0; x <= X; x += 10) label(m(x, 0)[0], m(0, -W)[1] - 6, `${x}`, { size: 11, anchor: "middle", halo: false })
for (let y = 0; y <= Y; y += 10) label(m(-W, 0)[0] - 6, m(0, y)[1] + 4, `${y}`, { size: 11, anchor: "end", halo: false })
pg.poly(MAIN_OUTLINE.map((p) => m(p.x, p.y)), { stroke: "#8a8a8a", width: 1, dash: "3,3" })
pg.add(`<clipPath id="plan"><rect x="${m(0, 0)[0]}" y="${m(0, 0)[1]}" width="${X * S}" height="${Y * S}"/></clipPath><g clip-path="url(#plan)">`)
scene(m, S, C)
magentaParts(m)
pg.add("</g>")
for (const a of POTS) label(...m(axisOf(a).x, axisOf(a).y + 0.35), a.ref, { size: 12, weight: 700, anchor: "middle", fill: a.ref === "RV9" || a.ref === "RV10" ? STYLE.front : STYLE.rear })
for (const r of ["RV9", "RV10"] as const) {
  const o = axisOf(need(POTS.find((a) => a.ref === r), r))
  const [cx, cy] = m(o.x, o.y)
  const R = 5.4 * S
  pg.add(`<path d="M${cx - R},${cy} A${R},${R} 0 0 1 ${cx},${cy - R}" fill="none" stroke="${STYLE.front}" stroke-width="2" marker-end="url(#arr)"/>`)
}
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
callout(...m(4, 61.4 - C.s), ...m(mid(limitA.at, limitB.at).x, mid(limitA.at, limitB.at).y), `0.250: ${ROOM.pair} (the Seed's limit)`, { size: 12, weight: 700, fill: STYLE.red })
callout(...m(56, 66.2), ...m(50, SEED_RECT.yMax - C.s), `Seed edge, y ${f2(SEED_RECT.yMax - C.s)}: ${f3(hungGap)} from both hung boards (under the 1 mm tolerance)`, { size: 12, weight: 700, fill: STYLE.clash, anchor: "middle" })
callout(...m(X - 1, 41.8), ...m(overlapAt().x, overlapAt().y), `RV7's legs in RV10's frame tab: ${f3(-tabFig.value)} in plan`, { size: 12, weight: 700, fill: STYLE.clash, anchor: "end" })
callout(...m(31, 38.4), ...m(56.33, 33 + 0.25), `RV9 leg 2 to RV6's can: ${f3(rv9.face)} (${f3(rv9.tol)} past the 1 mm tolerance)`, { size: 12, weight: 700, fill: INK, anchor: "end" })
const sb = m(88, 3)
pg.line(sb[0], sb[1], sb[0] + 10 * S, sb[1], { stroke: INK, width: 2 })
for (const v of [0, 10]) pg.line(sb[0] + v * S, sb[1] - 5, sb[0] + v * S, sb[1] + 5, { stroke: INK, width: 2 })
label(sb[0] + 10 * S + 8, sb[1] + 4, "10 mm", { size: 11, halo: false })
const planBottom = m(0, Y + W)[1]
const legend = [
  "Purple: RV9 and RV10 (turned; curved arrow, the turn) with the front row. Brown: the rear row. Solid circle Ø17: a pot's can; dotted circle Ø19: its knob. Green: the Seed, moved.",
  "Dashed outlines: a pot's frame tab (long dashes) and leg strips (short dashes), drawn for RV7 (brown) and RV10 (magenta). Magenta fill: RV7's legs. Blue: the hung boards.",
]
legend.forEach((t, i) => label(PX - 110, planBottom + 30 + i * 18, t, { size: 12.5, halo: false }))

// ---------------------------------------------------------------- 2. close-ups
const SI = 34
const CY = planBottom + 120
const WW = 14
const WH = 10
label(40, CY - 46, "2. The closest places, close up (seen from above, as in 1).", { size: 17, weight: 700, halo: false })
function closeUp(c: Point, ix: number, iy: number, title: string, mark: (mi: Map2) => void): number {
  const win: Rect = { xMin: c.x - WW / 2, xMax: c.x + WW / 2, yMin: c.y - WH / 2, yMax: c.y + WH / 2 }
  const mi: Map2 = (x, y) => [ix + (x - win.xMin) * SI, iy + (y - win.yMin) * SI]
  const [l, t] = mi(win.xMin, win.yMin)
  const [r, b] = mi(win.xMax, win.yMax)
  label(l, t - 12, title, { size: 14, weight: 700, halo: false })
  pg.add(`<clipPath id="c${ix}_${iy}"><rect x="${l}" y="${t}" width="${r - l}" height="${b - t}"/></clipPath><g clip-path="url(#c${ix}_${iy})">`)
  pg.rect(l, t, r, b, { fill: "#ffffff" })
  scene(mi, SI, C)
  magentaParts(mi)
  pg.add("</g>")
  pg.rect(l, t, r, b, { stroke: "#777777", width: 1 })
  mark(mi)
  return b
}
const colX = [60, 60 + WW * SI + 70]
const c1 = mid(limitA.at, limitB.at)
const b1 = closeUp(c1, need(colX[0], "x"), CY, `${ROOM.pair}: 0.250, the Seed's limit at ${f3(C.s)}`, (mi) => {
  label(...mi(limitA.at.x, limitA.at.y + 2.0), limA ?? "", { size: 12, weight: 700, anchor: "middle" })
  label(...mi(limitB.at.x - 1.6, limitB.at.y - 0.2), limB ?? "", { size: 12, weight: 700, anchor: "end" })
})
closeUp({ x: 82, y: 36.5 }, need(colX[1], "x"), CY, `RV7's legs (magenta) in RV10's frame tab: ${f3(-tabFig.value)}`, (mi) => {
  label(...mi(84.16, 33.2), "RV10's frame tab (magenta dashes), z 7.41 to 8.63", { size: 12, weight: 700, anchor: "middle", fill: STYLE.clash })
  label(...mi(84.16, 40.3), "RV7's legs and strips, up to z 7.41", { size: 12, weight: 700, anchor: "middle", fill: STYLE.rear })
})
const b2 = closeUp({ x: 56.33, y: 31 }, need(colX[0], "x"), b1 + 70, `RV9's legs, turned, against RV6's can: face ${f3(rv9.face)}`, (mi) => {
  label(...mi(56.33, 35.0), "RV9 pins 1-3, 16 behind RV9's shaft", { size: 12, weight: 700, anchor: "middle", fill: STYLE.front })
})
label(60, b2 + 26, `1 mm = ${SI} px in the close-ups (${f2(SI / S)} times the plan).`, { size: 12.5, halo: false })

// ---------------------------------------------------------------- notes and section 3
const legs = E.legCan.filter((l) => l.face < 3).map((l) => `${l.leg} to ${l.can} ${f3(l.centre)}/${f3(l.face)}/${f3(l.tol)}`)
if (!E.copper.every((p) => p.a.startsWith("J2 ") && /^SW[456] /.test(p.b))) throw new Error("rv9-rv10-turned.ts: a copper pair under 2.0 is not J2 against SW4-SW6; the note below says it is")
const notes = [
  `Legs to cans in this configuration (centre / face / past the 1 mm tolerance), the least: ${legs.slice(0, 4).join("; ")}; the rest ${f3(need(E.legCan[4], "a fifth leg figure").face)} or more at the face.`,
  `Copper under 2.0 from a moved or turned part, all J2 against the SW4-SW6 button pads: ${E.copper.slice(0, 5).map((p) => `${p.a} / ${p.b} ${f3(p.gap)}`).join(", ")},`,
  `${E.copper.slice(5).map((p) => `${p.a} / ${p.b} ${f3(p.gap)}`).join(", ")}. The board has no tracks yet (${TRACK_COUNT}), so every figure is pad to pad.`,
  `Pot leads under J2's socket body: ${E.under.some((u) => u.what.includes("J2 socket")) ? "see the report" : "none within 2 (the turned pins sit 16 behind the shafts, away from J2)"}. ${OFF_BOARD_REFS.length} parts are unplaced and outside the box.`,
  `RV7's legs and strips and RV10's frame tab overlap in plan; in z the strips' top and the tab's underside are one plane (z 7.41, catalogue figures read to about 0.1): a contact, under the 1 mm tolerance.`,
  "Nothing in this drawing has been reviewed.",
]
notes.forEach((t, i) => label(40, b2 + 66 + i * 20, t, { size: 12.5, halo: false }))
let y = b2 + 66 + notes.length * 20 + 40
label(40, y, `3. Every case tried: RV9/RV10 at 180 (a quarter turn cw) and 90 (a half turn); A front row not moved, B moved the smallest d for ${f3(S_TOL)}; ${PASSING.length} of 64 pass.`, { size: 17, weight: 700, halo: false })
y += 26
for (const line of summaryLines()) {
  const parts = line.split(" | ")
  parts.forEach((p, i) => { label(i === 0 ? 40 : 120, y, p, { size: 11.5, halo: false }); y += 17 })
}
const used = y + 10
if (used > pg.height) throw new Error(`rv9-rv10-turned.ts: the page is ${pg.height} tall but the content reaches ${used}`)
for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
  const a = need(boxes[i], "label").r
  const b = need(boxes[j], "label").r
  if (a.xMin < b.xMax && b.xMin < a.xMax && a.yMin < b.yMax && b.yMin < a.yMax) console.log(`LABEL OVERLAP: "${boxes[i]?.s}" and "${boxes[j]?.s}"`)
}
writeAndRender(pg, path.join(import.meta.dir, "rv9-rv10-turned"))
console.log(`content height ${used}; s ${C.s} (${ROOM.pair})`)
