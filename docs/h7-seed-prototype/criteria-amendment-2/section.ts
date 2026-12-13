/**
 * Panel 4 of ./criteria-amendment-2.ts: a side section, depth down from the lid's (top panel's) inner face, to scale in
 * both directions. The lid (BOX.topPanel 2.25); the board at 10.7 (faint, placement-rules.json:33) and at 8.4 (solid,
 * BOX.z.panelInnerFace); the top-face limits 9.7 and 7.4, which both end 1.0 under the lid (the 1 mm tolerance, MC:285);
 * the back plate's centre face 31.0 and the lip's top 28.0 within 4 of a wall (BOX); the underside rooms 18.7 / 15.7
 * (faint, placement-rules.json:48) and 21.0 / 18.0 (solid, BOX.rooms), with R-5's 20.0 / 17.0 net of the tolerance;
 * and J8 (a 1x03 header with shunt, 8.64, 7.62 long) to scale, twice: on the new top face, where it does not fit, and on
 * the underside of the new board, where both options put it. (On the old top face it would stand through the new board
 * in this view, so it is not drawn there; a label says it fit under 9.7.)
 */
import { BACK_PLATE, BOARD_T, HEADERS, INSULATOR, LIP_BAND, LIP_TOP, NEW_DEPTH, NEW_ROOM, NEW_ROOM_NET, NEW_TOP_LIMIT, OLD_DEPTH, OLD_ROOM, OLD_TOP_LIMIT, PANEL_T, PITCH, TOL } from "./figures.ts"
import { C, INK, label, pg } from "./page.ts"

function fail(what: string): never {
  throw new Error(`criteria-amendment-2 section.ts: ${what}; the drawing does not default it`)
}
const f1 = (v: number): string => v.toFixed(1)
const J8 = HEADERS.find((h) => h.ref === "J8") ?? fail("J8 is not in HEADERS")
const J8_LEN = J8.pins * PITCH

/** Draws the section with its top-left at (x0, y0), `sc` px per mm; returns the y below it. */
export function section(x0: number, y0: number, sc: number): number {
  const D_MIN = -PANEL_T - 1.5
  const D_MAX = BACK_PLATE + 1.5
  const WALL = 76
  const X = (x: number): number => x0 + x * sc
  const Y = (d: number): number => y0 + (d - D_MIN) * sc
  const box = (xa: number, xb: number, da: number, db: number, s: Parameters<typeof pg.rect>[4]): void => pg.rect(X(xa), Y(da), X(xb), Y(db), s)
  // the box: lid, wall, back plate and lip
  box(0, WALL + 2.25, -PANEL_T, 0, { stroke: INK, width: 1, fill: "#b9b9b9" })
  box(WALL, WALL + 2.25, 0, D_MAX, { stroke: INK, width: 1, fill: "#b9b9b9" })
  box(0, WALL - LIP_BAND, BACK_PLATE, BACK_PLATE + 1.2, { stroke: INK, width: 1, fill: "#cfcfcf" })
  box(WALL - LIP_BAND, WALL, LIP_TOP, BACK_PLATE + 1.2, { stroke: INK, width: 1, fill: "#cfcfcf" })
  box(0, WALL, 0, TOL, { stroke: "none", fill: "#f3c9c9", opacity: 0.6 })
  label(X(1), Y(-PANEL_T / 2) + 5, `lid (top panel) ${PANEL_T}: its inner face is depth 0`, { size: 12.5, weight: 700, halo: false })
  label(X(WALL - 1), Y(TOL / 2) + 5, `the 1 mm tolerance under the lid (MC:285), the same before and after`, { size: 12, anchor: "end", fill: "#8a1c1c" })
  // boards
  box(0, WALL, OLD_DEPTH, OLD_DEPTH + BOARD_T, { stroke: C.ghost, width: 1.4, fill: C.ghostFill, dash: "6,4" })
  box(0, WALL, NEW_DEPTH, NEW_DEPTH + BOARD_T, { stroke: INK, width: 1.4, fill: C.board, opacity: 0.75 })
  // J8, three times
  const j8 = (xa: number, face: number, down: boolean, s: { stroke: string; fill: string; opacity: number; dash?: string }): void => {
    const sgn = down ? 1 : -1
    box(xa, xa + J8_LEN, face, face + sgn * INSULATOR, { stroke: s.stroke, width: 1.2, fill: s.fill, opacity: s.opacity, ...(s.dash === undefined ? {} : { dash: s.dash }) })
    box(xa + 0.1, xa + 2 * PITCH - 0.1, face + sgn * INSULATOR, face + sgn * J8.above, { stroke: s.stroke, width: 1.2, fill: "#2b4d8c", opacity: s.opacity * 0.7, ...(s.dash === undefined ? {} : { dash: s.dash }) })
  }
  j8(8, NEW_DEPTH, false, { stroke: INK, fill: "#3a3a3a", opacity: 0.85 })
  box(7.6, 8.4 + J8_LEN, NEW_DEPTH - J8.above, NEW_DEPTH - NEW_TOP_LIMIT, { stroke: C.over, width: 2, fill: C.over, opacity: 0.3 })
  j8(36, NEW_DEPTH + BOARD_T, true, { stroke: INK, fill: "#3a3a3a", opacity: 0.85 })
  // dimensions: board depths
  const dim = (x: number, da: number, db: number, ink: string, dash: boolean): void => {
    pg.line(X(x), Y(da), X(x), Y(db), { stroke: ink, width: 1.6, ...(dash ? { dash: "5,3" } : {}) })
    for (const d of [da, db]) pg.line(X(x) - 6, Y(d), X(x) + 6, Y(d), { stroke: ink, width: 1.6 })
  }
  dim(2, 0, NEW_DEPTH, INK, false)
  dim(4.5, 0, OLD_DEPTH, C.ghost, true)
  label(X(2) - 10, Y(NEW_DEPTH) - 4, `board now ${NEW_DEPTH} below the lid`, { size: 12.5, weight: 700, anchor: "end" })
  label(X(2) - 10, Y(OLD_DEPTH) + 14, `was ${OLD_DEPTH} (faint)`, { size: 12.5, anchor: "end", fill: "#777777" })
  // the top-face limits
  dim(6.5, TOL, NEW_DEPTH, C.over, false)
  dim(7.4, TOL, OLD_DEPTH, C.ghost, true)
  label(X(8.4 + J8_LEN) + 10, Y(3.4), `top-face limit now ${NEW_TOP_LIMIT} (R-2)`, { size: 12.5, weight: 700, fill: C.over })
  label(X(8.4 + J8_LEN) + 10, Y(4.9), `J8 on the top face: ${J8.above} tall, ${(J8.above - NEW_TOP_LIMIT).toFixed(2)} over the limit,`, { size: 12, fill: C.over })
  label(X(8.4 + J8_LEN) + 10, Y(6.2), `its top ${(J8.above - NEW_DEPTH).toFixed(2)} past the lid's inner face`, { size: 12, fill: C.over })
  label(X(20.2), Y(2.4), `top-face limit was ${OLD_TOP_LIMIT}, from the old board (faint dashed); J8 fit under it`, { size: 12, fill: "#777777" })
  label(X(36 + J8_LEN) + 8, Y(NEW_DEPTH + BOARD_T + J8.above / 2) + 4, `J8 on the underside (both options): ${J8.above} of the room`, { size: 12, weight: 700 })
  // rooms: centre
  const under = { old: OLD_DEPTH + BOARD_T, now: NEW_DEPTH + BOARD_T }
  dim(60, under.old, BACK_PLATE, C.ghost, true)
  dim(63, under.now, BACK_PLATE, INK, false)
  pg.line(X(59), Y(BACK_PLATE - TOL), X(WALL - LIP_BAND), Y(BACK_PLATE - TOL), { stroke: C.over, width: 1.2, dash: "3,3" })
  label(X(59.4), Y(24), `was ${f1(OLD_ROOM.centre)}`, { size: 12.5, anchor: "end", fill: "#777777" })
  label(X(63.6), Y(19), `centre room now ${f1(NEW_ROOM.centre)}`, { size: 12.5, weight: 700 })
  label(X(63.6), Y(20.6), `${f1(NEW_ROOM_NET.centre)} net of the 1 mm (R-5)`, { size: 12, fill: C.over })
  // rooms: lip band
  dim(WALL - 2.9, under.old, LIP_TOP, C.ghost, true)
  dim(WALL - 1.1, under.now, LIP_TOP, INK, false)
  pg.line(X(WALL - LIP_BAND), Y(LIP_TOP - TOL), X(WALL), Y(LIP_TOP - TOL), { stroke: C.over, width: 1.2, dash: "3,3" })
  const R = X(WALL + 2.25) + 14
  label(R, Y(LIP_TOP - 6), `within ${LIP_BAND} of a wall (over the lip):`, { size: 12.5, weight: 700 })
  label(R, Y(LIP_TOP - 4.6), `room now ${f1(NEW_ROOM.lip)}, ${f1(NEW_ROOM_NET.lip)} net (R-5)`, { size: 12.5, weight: 700 })
  label(R, Y(LIP_TOP - 3.2), `was ${f1(OLD_ROOM.lip)} (faint dashed)`, { size: 12.5, fill: "#777777" })
  label(R, Y(LIP_TOP) + 5, `lip top ${LIP_TOP.toFixed(1)} below the lid (MC:137)`, { size: 12 })
  label(R, Y(BACK_PLATE) + 5, `back plate ${BACK_PLATE.toFixed(1)} below the lid (MC:138)`, { size: 12 })
  label(R, Y(BACK_PLATE - TOL) - 18, "red dotted: 1 mm short of each face (net)", { size: 12, fill: C.over })
  label(R, Y(NEW_DEPTH + BOARD_T / 2) + 5, `board ${BOARD_T} thick (MC:50)`, { size: 12 })
  const bottom = Y(D_MAX) + 24
  label(x0, bottom, `Depth down from the lid's inner face, to scale (${sc} px per mm). Old faint grey and dashed, new solid. Not a cut through a particular place on the board.`, { size: 12.5, halo: false })
  return bottom + 8
}
