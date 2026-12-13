/**
 * Draws one page for G329 (the 16 mm control pots replaced by a 9 mm board-mount pot) and the owner's preference that
 * each row's pins face the other row: (1) the smallest departure from that pose that passes every test of
 * ./margins.ts (./search.ts), the six PTV09A-6 pots at today's shaft axes with the 16 mm cans faint; (2) the owner's
 * pose as asked, its failures marked in magenta; (3) a side section through one pot, the new depth against 10.7.
 * Nothing here changes anchors.ts, the board or any criteria file.  Run:  bun docs/h7-seed-prototype/small-pots/small-pots.ts
 */
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { writeAndRender } from "../pot-legs-at-seed/svg.ts"
import { SEED_RECT } from "../seed-vs-hung-boards/measure.ts"
import { HUNG_RECTS, OFF_BOARD_REFS, TRACK_COUNT } from "../front-row-moved/measure.ts"
import { STYLE, type Map2 } from "../front-row-moved/style.ts"
import { D_NEW, D_OLD, RESTORE_B, STEM_13, STEM_FOR_405, THREAD_SPARE, THREAD_SPARE_WORST, TALL_TOP } from "./depth.ts"
import { POT_REFS, axisAt, type Config, type M } from "./margins.ts"
import { BLOCKED, CHOICE, CHOSEN_MS, D_BASE, LUG_BUTTONS, OWNER, ROOM, TURNS_AT_CHOICE } from "./search.ts"
import { section } from "./section.ts"
import { MAGENTA, boxes, callout, frame, label, marks, pg, scene } from "./scene.ts"

const f3 = (v: number): string => v.toFixed(3)
const C = CHOICE.config
const S = 11.5
const Y = BOX.insideY.value
const X = BOX.insideX.value
const leastOf = (ms: readonly M[], test: (m: M) => boolean, what: string): M => need(ms.find(test), what)
function names(m: Map2, c: Config): void {
  for (const r of POT_REFS) { const o = axisAt(r, c.d); label(...m(o.x, o.y - 6.6), `${r}, KiCad ${c.angles[r]}`, { size: 12, weight: 700, anchor: "middle", fill: STYLE.front }) }
}

// ---------------------------------------------------------------- header
label(40, 44, "Six 9 mm Bourns PTV09A-6 pots at the control positions, pins of each row facing the other row", { size: 25, weight: 700, halo: false })
label(40, 72, `1: the owner's pose with the least departure that passes: front row moved ${f3(C.d)} toward the rear wall, buttons turned 90 degrees; Seed moved ${f3(C.s)}.`, { size: 14, halo: false })
label(40, 92, `2: the owner's pose as asked (front row not moved, buttons as today, Seed moved ${f3(OWNER.s)}): ${BLOCKED.length} failing tests, marked in magenta.`, { size: 14, halo: false })
label(40, 112, `3: a section through RV9. The board's top face goes from ${D_OLD} to ${D_NEW} below the panel's inner face. Faint grey and dashed: today (the 16 mm cans Ø17, the Seed where it is).`, { size: 14, halo: false })
label(40, 132, "Not the board: anchors.ts, the board and the criteria files are unchanged. To scale; mm. Box frame: x from the left wall's inner face, y from the rear wall's.", { size: 14, halo: false })

// ---------------------------------------------------------------- 1. the departure
const P1 = { x: 150, y: 220 }
label(40, P1.y - 50, `1. The departure that passes: front row moved ${f3(C.d)}, buttons ${[...C.turnedButtons].sort().join(" ")} turned 90 degrees; pots as the owner asked.`, { size: 17, weight: 700, halo: false })
const m1 = frame(P1.x, P1.y, S)
pg.add(`<clipPath id="p1"><rect x="${m1(0, 0)[0]}" y="${m1(0, 0)[1]}" width="${X * S}" height="${Y * S}"/></clipPath><g clip-path="url(#p1)">`)
scene(m1, S, C)
pg.add("</g>")
names(m1, C)
const body = (r: string): M => leastOf(CHOSEN_MS, (q) => q.kind === "body-pad" && q.what.startsWith(`${r} body`), `${r}'s least body figure`)
callout(...m1(8, 60.5), ...m1(body("RV8").at.x, body("RV8").at.y), `RV8 body / J2 pad 1: ${f3(body("RV8").value + 1)} (limit 1)`, { size: 12, weight: 700, fill: STYLE.red })
callout(...m1(40, 62.5), ...m1(body("RV9").at.x, body("RV9").at.y), `RV9 body / J2 pads 9-12: ${f3(body("RV9").value + 1)} (limit 1)`, { size: 12, weight: 700, fill: STYLE.red })
callout(...m1(74, 60.5), ...m1(body("RV10").at.x, body("RV10").at.y), `RV10 body / J2 pad 20: ${f3(body("RV10").value + 1)} (limit 1)`, { size: 12, weight: 700, fill: STYLE.red })
const knob = leastOf(CHOSEN_MS, (q) => q.kind === "knob" && q.what.startsWith("knob gap"), "the knob gap")
callout(...m1(2, 35.8), ...m1(28.5, (22 + 49 - C.d) / 2), `knob gap RV5-RV8: ${f3(knob.value + 4)} (limit 4)`, { size: 12, weight: 700 })
const lug = leastOf(CHOSEN_MS, (q) => q.kind === "copper" && / MP/.test(q.what), "the least lug copper")
callout(...m1(70, 34.2), ...m1(lug.at.x, lug.at.y), `${lug.what.replace("copper ", "")}: ${f3(lug.value + 0.25)} copper`, { size: 12, weight: 700, fill: STYLE.red })
const jsw = leastOf(CHOSEN_MS, (q) => q.kind === "copper" && q.what.includes("J2") && q.what.includes("SW"), "J2 / button")
callout(...m1(2, 64), ...m1(jsw.at.x, jsw.at.y), `${jsw.what.replace("copper ", "")}: ${f3(jsw.value + 0.25)} copper`, { size: 12, weight: 700, fill: STYLE.red })
const hungGap = need(HUNG_RECTS[0], "FSW1").rect.yMin - (SEED_RECT.yMax - C.s)
callout(...m1(56, 71.2), ...m1(50, SEED_RECT.yMax - C.s), `Seed edge, y ${(SEED_RECT.yMax - C.s).toFixed(2)}: ${f3(hungGap)} from both hung boards`, { size: 12, weight: 700, fill: STYLE.seed, anchor: "middle" })
const b1 = m1(0, Y + BOX.walls.value)[1]
label(P1.x - 110, b1 + 28, "Purple: PTV09A-6 body (10.0 x 12.0, DS p. 3), M9 bushing circle and Ø19 knob (dotted); pads: 3 pins and 2 oval lug slots (./Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod).", { size: 12.5, halo: false })
label(P1.x - 110, b1 + 46, "Light brown: the button pads (SW1-SW6, turned). Green: the Seed, moved. Blue: the hung boards. Grey dashed circles: today's 16 mm cans. Red figures: the least margins, each beside its limit.", { size: 12.5, halo: false })

// ---------------------------------------------------------------- 2. the owner's pose, blocked
const P2 = { x: 150, y: b1 + 150 }
label(40, P2.y - 50, "2. The owner's pose as asked: front row not moved, buttons as today. Magenta rings: every failing test.", { size: 17, weight: 700, halo: false })
const m2 = frame(P2.x, P2.y, S)
pg.add(`<clipPath id="p2"><rect x="${m2(0, 0)[0]}" y="${m2(0, 0)[1]}" width="${X * S}" height="${Y * S}"/></clipPath><g clip-path="url(#p2)">`)
scene(m2, S, OWNER)
marks(m2, BLOCKED.map((q) => q.at))
pg.add("</g>")
names(m2, OWNER)
const worst = (pred: (q: M) => boolean, what: string): M => leastOf(BLOCKED, pred, what)
const bodyW = worst((q) => q.kind === "body-pad", "a body failure")
const lugW = worst((q) => / MP/.test(q.what), "a lug failure")
const baseW = worst((q) => q.what.startsWith("copper J2"), "a J2/button failure")
callout(...m2(22, 60.5), ...m2(bodyW.at.x, bodyW.at.y), `front pot bodies over J2's tails: ${BLOCKED.filter((q) => q.kind === "body-pad").length} pads, deepest overlap ${f3(-(bodyW.value + 1))} (limit 1 clear)`, { size: 12, weight: 700, fill: MAGENTA }, MAGENTA)
callout(...m2(40, 64.5), ...m2(baseW.at.x, baseW.at.y), `J2 / button copper: ${BLOCKED.filter((q) => q.what.startsWith("copper J2")).length} pairs, worst gap ${f3(baseW.value + 0.25)} (limit 0.25; no pot changes it)`, { size: 12, weight: 700, fill: MAGENTA }, MAGENTA)
callout(...m2(62, 34.2), ...m2(lugW.at.x, lugW.at.y), `lug slot / own button pad: ${f3(lugW.value + 0.25)} copper (limit 0.25), all six positions`, { size: 12, weight: 700, fill: MAGENTA }, MAGENTA)
const b2 = m2(0, Y + BOX.walls.value)[1]

// ---------------------------------------------------------------- 3. section
label(40, b2 + 50, `3. Section through RV9: the board ${D_NEW} below the panel against today's ${D_OLD}.`, { size: 17, weight: 700, halo: false })
const b3 = section(40, b2 + 80, 22, "RV9", C, -1)

// ---------------------------------------------------------------- notes
const turns = POT_REFS.map((r) => `${r} ${TURNS_AT_CHOICE[r] === undefined ? "none within 90" : `${TURNS_AT_CHOICE[r]}`}`).join(", ")
const notes = [
  `Least front-row move: ${f3(C.d)}, set by the front pot bodies against J2's tails at the 1 mm tolerance (MC:279); J2 against the buttons alone needs ${f3(D_BASE)}. Seed's largest move at this configuration ${f3(ROOM.s)} (${ROOM.pair}).`,
  `Pots turned instead of buttons (front row at ${f3(C.d)}, buttons as today), least turn off the owner's pose that clears, degrees KiCad: ${turns}.`,
  `Lug slots ${[...LUG_BUTTONS].length === 6 ? "meet all six buttons" : "meet some buttons"}: the oval pad (2.71 x 2.31 on a 2.2 x 1.8 slot) reaches within 0.19 of a SW_PUSH_6mm pad when the lug line runs across the box.`,
  `Depth: thread spare ${THREAD_SPARE} (${THREAD_SPARE_WORST} at the thickest nut). TC-6610-17 stem proud 6.35; ${STEM_FOR_405} would restore 4.05; TC-6610-13: ${STEM_13.proud} (${STEM_13.worst} worst).`,
  `Footswitch build B restored by a ${need(RESTORE_B[0], "a restoring stack").standoff} mm standoff with ${need(RESTORE_B[0], "a restoring stack").shims} shim (rest gap Alpha ${need(RESTORE_B[0], "a restoring stack").alpha}). Top-face parts above ${D_NEW - 1}: ${TALL_TOP.filter((t) => !t.ref.startsWith("SW")).map((t) => `${t.ref} ${t.above}`).join(", ")}.`,
  `Copper is pad to pad (${TRACK_COUNT} tracks on the board). ${OFF_BOARD_REFS.length} parts are not placed yet and sit outside the box. Nothing in this drawing has been reviewed.`,
]
notes.forEach((t, i) => label(40, b3 + 30 + i * 20, t, { size: 12.5, halo: false }))
const used = b3 + 30 + notes.length * 20 + 10
if (used > pg.height) throw new Error(`small-pots.ts: the page is ${pg.height} tall but the content reaches ${used}`)
for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
  const a = need(boxes[i], "label").r
  const b = need(boxes[j], "label").r
  if (a.xMin < b.xMax && b.xMin < a.xMax && a.yMin < b.yMax && b.yMin < a.yMax) console.log(`LABEL OVERLAP: "${boxes[i]?.s}" and "${boxes[j]?.s}"`)
}
writeAndRender(pg, path.join(import.meta.dir, "small-pots"))
console.log(`content height ${used}; d ${C.d}; turned ${[...C.turnedButtons].join(",")}`)
