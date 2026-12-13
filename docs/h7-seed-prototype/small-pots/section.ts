/**
 * The side section for ./small-pots.ts: a cut along y through one pot's shaft (seen from the left wall, rear wall to
 * the left), depth measured down from the top panel's inner face. Drawn: the panel (BOX.topPanel 2.25), the supplied
 * washer and nut on its outer face (DS p. 3), the M9 bushing's 5.0 thread rising from the body's front face, the body
 * 8.4 deep (DS p. 3) on the board's top face, the board (1.6) at the new depth, the pins' 3.0 tails and the axis boss
 * (DS p. 3), and the Seed's socket J2 under the board where the cut meets it. Today's 16 mm can (Ø17, 9.1 deep below
 * the panel, height-check-data.ts potBodies / MC:251) and today's board at 10.7 are drawn faint and dashed.
 */
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { INK } from "../pot-legs-at-seed/svg.ts"
import { SOCKET_BODY } from "../seed-vs-hung-boards/measure.ts"
import { PART_HEIGHTS } from "../../../circuits/h7-seed-prototype/layout/heights.ts"
import { STYLE } from "../front-row-moved/style.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { D_NEW, D_OLD, THREAD_SPARE } from "./depth.ts"
import { BODY, HARDWARE, PIN_R } from "./ptv09.ts"
import { axisAt, type Config, type PotRef } from "./margins.ts"
import { label, pg } from "./scene.ts"

const SOCKET_H = need(PART_HEIGHTS["Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical"], "the socket's height").above
/** The RV16AF-41's can as this round drew it (HEIGHT_CHECK_DATA.potBodies at a67692b8): Ø17, 1.6 above the top face. Superseded by the PTV09A-6 (G331). */
const CAN = { diameter: 17, zBottom: 1.6 } as const
/** Draws the section with its top-left at (x0, y0), `sc` px per mm; returns the bottom. */
export function section(x0: number, y0: number, sc: number, ref: PotRef, c: Config, pinSign: number): number {
  const sy = axisAt(ref, c.d).y
  const yMin = sy - 13
  const yMax = sy + 13
  const dMin = -9
  const dMax = 18
  const X = (y: number): number => x0 + 70 + (y - yMin) * sc
  const Y = (depth: number): number => y0 + (depth - dMin) * sc
  const box = (ya: number, yb: number, da: number, db: number, s: { stroke?: string; width?: number; fill?: string; opacity?: number; dash?: string }): void => pg.rect(X(ya), Y(da), X(yb), Y(db), s)
  const T = BOX.boardThickness.value
  const P = BOX.topPanel.value
  // today, faint
  box(yMin, yMax, D_OLD, D_OLD + T, { stroke: "#9a9a9a", width: 1, fill: "#eeeeee", dash: "5,4" })
  box(sy - CAN.diameter / 2, sy + CAN.diameter / 2, 0, D_OLD - CAN.zBottom, { stroke: "#9a9a9a", width: 1, dash: "5,4" })
  // the panel and hardware
  box(yMin, yMax, -P, 0, { stroke: INK, width: 1, fill: "#b9b9b9" })
  label(X(yMin) - 6, Y(-P / 2) + 4, "panel 2.25", { size: 12, anchor: "end", halo: false })
  box(sy - HARDWARE.washerOD.value / 2, sy + HARDWARE.washerOD.value / 2, -P - HARDWARE.washerThick.value, -P, { stroke: INK, width: 1, fill: "#dddddd" })
  box(sy - HARDWARE.nutAcrossFlats.value / 2, sy + HARDWARE.nutAcrossFlats.value / 2, -P - HARDWARE.washerThick.value - HARDWARE.nutThick.value, -P - HARDWARE.washerThick.value, { stroke: INK, width: 1, fill: "#c4c4c4" })
  box(sy - 4.5, sy + 4.5, -BODY.thread.value, 0, { stroke: INK, width: 1.2, fill: "#e8e0c8", opacity: 0.8 })
  box(sy - 3, sy + 3, dMin, -BODY.thread.value, { stroke: INK, width: 1, dash: "4,3" })
  label(X(sy + HARDWARE.washerOD.value / 2) + 6, Y(-P - 1.6), `washer 0.4, nut 2.0 (DS p. 3); M9 thread 5.0: ${THREAD_SPARE} spare`, { size: 12, halo: false })
  // the body, board, pins, boss
  box(sy - (pinSign > 0 ? BODY.farSide.value : BODY.pinSide.value), sy + (pinSign > 0 ? BODY.pinSide.value : BODY.farSide.value), 0, D_NEW, { stroke: STYLE.front, width: 1.8, fill: STYLE.front, opacity: 0.12 })
  box(yMin, yMax, D_NEW, D_NEW + T, { stroke: INK, width: 1.2, fill: "#7fae7f", opacity: 0.6 })
  const py = sy + pinSign * PIN_R
  box(py - 0.4, py + 0.4, D_NEW - 1, D_NEW + BODY.pinTail.value, { stroke: INK, width: 0.8, fill: STYLE.pad })
  box(sy - BODY.bossDia.value / 2, sy + BODY.bossDia.value / 2, D_NEW, D_NEW + BODY.boss.value, { stroke: STYLE.red, width: 1.2, dash: "3,2" })
  pg.line(X(sy), Y(dMin), X(sy), Y(dMax), { stroke: "#666666", width: 0.8, dash: "8,3,2,3" })
  // J2 under the board where the cut meets its body
  const j2 = { ...SOCKET_BODY.J2, yMin: SOCKET_BODY.J2.yMin - c.s, yMax: SOCKET_BODY.J2.yMax - c.s }
  if (j2.yMax > yMin && j2.yMin < yMax) {
    box(Math.max(j2.yMin, yMin), Math.min(j2.yMax, yMax), D_NEW + T, D_NEW + T + SOCKET_H, STYLE.socket)
    const ty = (j2.yMin + j2.yMax) / 2
    box(ty - 0.25, ty + 0.25, D_NEW - 0.6, D_NEW + T, { stroke: INK, width: 0.8, fill: "#888888" })
    label(X(Math.min(j2.yMax, yMax)) + 6, Y(D_NEW + T + 2.5), "J2 socket (its tail trimmed to 0.6 above the top face)", { size: 12, halo: false })
  }
  // dimensions
  const dx = X(yMax) + 30
  pg.dim(dx, Y(0), dx, Y(D_NEW), "", 0, 0)
  label(dx + 8, Y(D_NEW / 2) + 4, `${D_NEW} body (DS p. 3): the board's top face now ${D_NEW} below the panel`, { size: 13, weight: 700, fill: STYLE.front, halo: false })
  pg.dim(dx + 4, Y(0), dx + 4, Y(D_OLD), "", 0, 0)
  label(dx + 12, Y(D_OLD) + 4, `today ${D_OLD} (EC-BOARD-HEIGHT, MC:50): ${(D_OLD - D_NEW).toFixed(1)} deeper`, { size: 13, weight: 700, fill: "#777777", halo: false })
  label(X(py) - 4, Y(D_NEW + BODY.pinTail.value) + 16, "pin tail 3.0 +-0.3", { size: 12, anchor: "middle", halo: false })
  label(X(sy) - 8, Y(D_NEW + BODY.boss.value) + 40, "axis boss Ø2.0, 3.5 +-0.3: no hole in DS p. 1's layout", { size: 12, fill: STYLE.red, anchor: "end", halo: false })
  label(X(yMin), Y(dMax) - 4, `today: RV16AF-41 can Ø17 and the board at ${D_OLD} (dashed grey)`, { size: 12, fill: "#777777", halo: false })
  label(X(yMin), Y(dMax) + 18, `Cut along y through ${ref}'s shaft at x ${axisAt(ref, c.d).x}, seen from the left wall (rear wall to the left). Depth down from the panel's inner face; to scale, ${sc} px per mm.`, { size: 12.5, halo: false })
  return Y(dMax) + 24
}
