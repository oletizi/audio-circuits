/**
 * J19, THE BENCH BOARD'S USB-C RECEPTACLE, AS A LOCKED ANCHOR (h7 Seed bench board plan, Task 9 fix round 1, review
 * C-1 and I-5; docs/h7-seed-bench/decisions.md CR-BENCH-USB-RECEPTACLE).
 *
 * Spec ruling 4: the receptacle stays on the board, at an edge, its mouth at the edge. The engine cannot hold a
 * rotation, and a plug's volume is fixed in the board's frame, so J19 is an anchor whose pose is a function of the
 * Seed's (and so of the outline, CR-BENCH-SEED-POSE): on the east (rear) edge beside the Seed's own USB port.
 *
 * - ROTATION 90. The footprint's mouth is its local +y (its Dwgs.User "PCB Edge" mark at local y 6.10). At rotation 90
 *   KiCad turns local (0, 1) to (sin 90, cos 90) = (1, 0), east, and local (1, 0) to (0, -1), north. Measured with
 *   pcbnew on a scratch copy of the bench board: at 90 the courtyard runs 1.105 behind the origin and 9.155 in front
 *   of it along +x.
 * - THE MOUTH ON THE EDGE: the "PCB Edge" mark at the outline, x = width; the mouth's centre across its width is local
 *   x 2.975 (the footprint's centred ${REFERENCE} fab text), so it lands at y = the origin's y less 2.975.
 * - 17.0 BELOW THE SEED'S CENTRE LINE: J2's courtyard ends 9.361 below it (its pins 7.591 below, the socket courtyard
 *   1.77 round them), G315's 2.0 spacing follows, and J19's courtyard reaches 5.275 above its mouth centre (local x
 *   8.25 less 2.975): 9.361 + 2.0 + 5.275 = 16.636, rounded up to 17.0. The two plug sections (12.85 across, the USB
 *   Type-C specification's recommended receptacle-centre spacing) then stand 17.0 apart, clear of each other.
 *   G341 later removed G315's 2.0 on this board (courtyards may touch, placement-rules.json separation.part_to_part);
 *   the pose is the owner-accepted anchor (G337) and is NOT re-derived from the smaller gap: 17.0 leaves J19's courtyard
 *   2.364 from J2's, which meets G341 with room, and its other reason, the two plug sections clear, is unchanged.
 */
import type { AnchorPose } from "../../../tools/pcb/board-geometry.ts"
import type { LayoutVolume } from "../../../tools/pcb/layout-data.ts"
import { PART_HEIGHTS } from "./heights.ts"
import type { Point } from "./pose.ts"
import { FIRST_PIN_Y, PIN1_ROW_X, SEED } from "./seed-model.ts"
import type { SocketPose } from "./seed.ts"
import { cite } from "./sources.ts"

export const J19_FOOTPRINT = "Connector_USB:USB_C_Receptacle_GCT_USB4085"

/** The footprint's own figures, read from the installed library file (Connector_USB.pretty). */
export const J19_MOUTH = {
  /** The Dwgs.User "PCB Edge" mark: where the board edge belongs. */
  edgeLocalY: 6.1,
  /** The mouth's centre across its width (the ${REFERENCE} fab text's x). */
  mouthLocalX: 2.975,
  /** The F.CrtYd rectangle, line centres. */
  courtyard: { xMin: -2.3, xMax: 8.25, yMin: -1.06, yMax: 9.11 },
  source: `${J19_FOOTPRINT} (installed KiCad library): Dwgs.User "PCB Edge" at local y 6.10, \${REFERENCE} fab text at local x 2.975, F.CrtYd -2.3..8.25 x -1.06..9.11`,
} as const

export const J19_ROTATION = 90
/** The mouth's centre below the Seed's centre line (module comment). */
export const J19_BELOW_SEED_CENTRE = 17.0

const mm = (v: number): number => Math.round(v * 1e6) / 1e6

/** The board's width and the Seed's centre line, from J1's pose (seedPose: J1 at (width - FIRST_PIN_Y, centre - (PIN1_ROW_X - width/2))). */
function frame(j1: SocketPose): { readonly width: number; readonly centre: number } {
  return { width: mm(j1.x + FIRST_PIN_Y), centre: mm(j1.y + (PIN1_ROW_X - SEED.board.width / 2)) }
}

/** Where J19's mouth centre lands: on the east edge, 17.0 below the Seed's centre line. */
export function usbMouth(j1: SocketPose): Point {
  const f = frame(j1)
  return { x: f.width, y: mm(f.centre + J19_BELOW_SEED_CENTRE) }
}

/** J19's anchor pose with the Seed's sockets at `j1`. */
export function usbReceptaclePose(j1: SocketPose): Omit<AnchorPose, "ref"> {
  const m = usbMouth(j1)
  return { x: mm(m.x - J19_MOUTH.edgeLocalY), y: mm(m.y + J19_MOUTH.mouthLocalX), rotation: J19_ROTATION, side: "top" }
}

const PLUG = { width: 12.85, height: 7, length: 35 } as const

/** The straight USB-C plug's space in front of J19's mouth, permitting J19 alone. */
export function usbPlugVolume(j1: SocketPose): LayoutVolume {
  const m = usbMouth(j1)
  const height = PART_HEIGHTS[J19_FOOTPRINT]
  if (height === undefined) {
    throw new Error(`circuits/h7-seed-bench/layout/usb-receptacle.ts: no recorded height for ${J19_FOOTPRINT} in PART_HEIGHTS (./heights.ts); the plug's z is its mouth's, which is read from it`)
  }
  const zc = height.above / 2
  const [x0, x1, y0, y1] = [m.x, mm(m.x + PLUG.length), mm(m.y - PLUG.width / 2), mm(m.y + PLUG.width / 2)]
  return {
    name: "J19 USB-C plug (straight)",
    polygon: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }, { x: x0, y: y0 }],
    zMin: mm(zc - PLUG.height / 2),
    zMax: mm(zc + PLUG.height / 2),
    permits: ["J19"],
    source:
      `The largest straight USB Type-C plug body, as the Seed's plug volume: ${cite("usb-c-r2", "p. 136, Figure 3-79", "receptacle centres 12.85 apart side by side and 7 stacked")} ` +
      `(the section is inferred: a compliant overmold fits the recommended spacing); ${cite("usb-c-r2", "p. 57, Figure 3-11", "overmold (35) reference length")}. ` +
      `Out of J19's mouth along +x from the east edge, centred on the mouth at (${m.x}, ${m.y}); its z centred on the receptacle's mid-height, half of ` +
      `${cite("gct-usb4085", "sheet 1, Section A-A", "body 3.46 above the board")} (the mid-height is a reading of that drawing, not a printed figure). ${J19_MOUTH.source}`,
  }
}
