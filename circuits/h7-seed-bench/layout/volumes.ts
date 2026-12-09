/**
 * THE SEED'S MECHANICAL VOLUMES ON THE BENCH BOARD (h7 Seed bench board plan, Task 7): three 3D volumes in the bench
 * board's frame (z 0 at the top face, up positive), placed from J1's pose. A volume forbids part bodies that intersect
 * it in three dimensions, except the designators in `permits` (tools/pcb/volume-check.ts); each permits the Seed's own
 * two sockets, J1 and J2, and nothing else.
 *
 * 1. "Seed body": the Seed's board and chip side, over its whole plan with the USB-C receptacle's 1.30 overhang past
 *    the USB-end edge, from its PCB bottom (`BENCH_SEATED.zPcbBottom`) to the model's tallest point (the debug
 *    header's pin tops). Its zMin is the Seed's PCB face nearest the board, the convention the shared height check
 *    takes for a top-side Seed: the Seed's BOTTOM-SIDE PARTS are judged by it against this volume's zMin less the
 *    heights' `seed.bottomSideDepth` (1.97, to z 6.55; tools/pcb/height-pairs.ts `seedFindings`), so the body and its
 *    bottom-side parts are judged together through this one volume.
 * 2. "USB-C plug (straight)": the largest straight USB Type-C plug body the USB Type-C specification allows, in front
 *    of the Seed's receptacle: the 12.85 x 7 bounding section of Figure 3-79 (the recommended minimum spacing between
 *    receptacle centres, so a compliant plug's overmold fits within it) across the receptacle's width and height, and
 *    the 35 reference length of the overmold in Figure 3-11 out of the mouth along the Seed's long axis. The
 *    specification sets no maximum overmold length, so 35 is the overmold alone. This is the box version's
 *    `straightUsbPlugVolume` (its layout/clearances.ts at 62f46517), transcribed with its citations.
 * 3. "debug cable connector": the 10-pin 1.27 mm cable connector on the Seed's 2 x 5 debug header, a Samtec FFSD-05
 *    IDC socket: (5 x 1.27) + 4.19 = 10.54 along the rows, 3.05 across them plus the 1.02 polarisation key on both long
 *    sides (its side depends on the cable's orientation), 5.08 +0.15 high, seated on the header body's top. The
 *    ribbon's route beyond the connector is not bounded here. The box version's FFSD volume, transcribed.
 *
 * The Seed's figures are `./seed-model.ts`; its placement `benchSeedToBoard` (`./seed.ts`).
 */
import type { LayoutOutline, LayoutVolume } from "../../../tools/pcb/layout-data.ts"
import type { Point } from "./pose.ts"
import { BENCH_SEATED, SOCKET } from "./seat.ts"
import { benchSeedToBoard, SEED, type SocketPose } from "./seed.ts"
import { cite } from "./sources.ts"

export type MechanicalVolume = LayoutVolume

/** The two parts every Seed volume admits: the Seed's own sockets. */
export const SEED_VOLUME_PERMITS: readonly string[] = ["J1", "J2"]

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4
const closed = (pts: readonly Point[]): readonly Point[] => {
  const first = pts[0]
  if (first === undefined) throw new Error("circuits/h7-seed-bench/layout/volumes.ts: a polygon needs points")
  return [...pts.map((p) => ({ x: r4(p.x), y: r4(p.y) })), { x: r4(first.x), y: r4(first.y) }]
}

/** A rectangle in the Seed's model frame, carried onto the board with the sockets at `j1`, as its plan bounds. */
function modelPlan(j1: SocketPose, xMin: number, xMax: number, yMin: number, yMax: number): readonly Point[] {
  const a = benchSeedToBoard(j1, { x: xMin, y: yMin, z: 0 })
  const b = benchSeedToBoard(j1, { x: xMax, y: yMax, z: 0 })
  const [x0, x1, y0, y1] = [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.y, b.y), Math.max(a.y, b.y)]
  return closed([{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }])
}

/** A model-frame z range on the board: chip side up, so the order is kept. */
const modelZ = (zMin: number, zMax: number): { readonly zMin: number; readonly zMax: number } =>
  ({ zMin: r4(BENCH_SEATED.zPcbBottom + zMin), zMax: r4(BENCH_SEATED.zPcbBottom + zMax) })

const PLUG = { width: 12.85, height: 7, length: 35 } as const
const FFSD = { along: 5 * 1.27 + 4.19, across: 3.05 + 2 * 1.02, height: 5.08 + 0.15 } as const

const seating = (j1: SocketPose): string =>
  `J1 at (${j1.x}, ${j1.y}, ${j1.rotation}, ${j1.side}); the Seed chip side up, its PCB bottom at z ${BENCH_SEATED.zPcbBottom.toFixed(2)} (BENCH_SEATED: ${SOCKET.source})`

/** The Seed's three volumes with its sockets at `j1`, each permitting J1 and J2 only. */
export function benchSeedVolumes(j1: SocketPose): readonly MechanicalVolume[] {
  const usb = SEED.usbC
  const board = SEED.board
  const pins = SEED.debugHeader.pins
  const seat = SEED.debugHeader.body.zMax
  const ux = (usb.xMin + usb.xMax) / 2
  const dx = (pins.xMin + pins.xMax) / 2
  const dy = (pins.yMin + pins.yMax) / 2
  const mouth = benchSeedToBoard(j1, { x: ux, y: usb.yMin, z: (usb.zMin + usb.zMax) / 2 })
  const body = [
    { x: 0, y: 0 }, { x: usb.xMin, y: 0 }, { x: usb.xMin, y: usb.yMin }, { x: usb.xMax, y: usb.yMin }, { x: usb.xMax, y: 0 },
    { x: board.width, y: 0 }, { x: board.width, y: board.length }, { x: 0, y: board.length },
  ].map((p) => benchSeedToBoard(j1, { ...p, z: 0 }))
  return [
    {
      name: "Seed body",
      polygon: closed(body),
      ...modelZ(0, SEED.tallestZ.value),
      permits: SEED_VOLUME_PERMITS,
      source:
        `The Daisy Seed Rev7's board and chip side: ${board.source}; ${usb.source}; ${SEED.tallestZ.source}. Its bottom-side parts reach ` +
        `${SEED.bottomSide.depth} toward the board, to z ${BENCH_SEATED.zBottomParts.toFixed(2)} (${SEED.bottomSide.source}), judged through the heights' seed record ` +
        `against this volume's zMin. ${seating(j1)}`,
    },
    {
      name: "USB-C plug (straight)",
      polygon: modelPlan(j1, ux - PLUG.width / 2, ux + PLUG.width / 2, usb.yMin - PLUG.length, usb.yMin),
      zMin: r4(mouth.z - PLUG.height / 2), zMax: r4(mouth.z + PLUG.height / 2),
      permits: SEED_VOLUME_PERMITS,
      source:
        `The largest straight USB Type-C plug body: ${cite("usb-c-r2", "p. 136, Figure 3-79", "receptacle centres 12.85 apart side by side and 7 stacked")} ` +
        `(the section is inferred: a compliant overmold fits the recommended spacing; the specification states no overmold maximum); ` +
        `${cite("usb-c-r2", "p. 57, Figure 3-11", "overmold (35) reference length, exposed shell 6.51 min.")}; ${cite("usb-c-r2", "p. 136, Figure 3-80", "overmold 0.05 min. from the exterior surface with the plug seated")}. ` +
        `On the Seed's USB-C receptacle (${usb.source}), out of its mouth along the Seed's long axis; mouth at (${mouth.x.toFixed(3)}, ${mouth.y.toFixed(3)}, z ${mouth.z.toFixed(3)}); ${seating(j1)}`,
    },
    {
      name: "debug cable connector",
      polygon: modelPlan(j1, dx - FFSD.across / 2, dx + FFSD.across / 2, dy - FFSD.along / 2, dy + FFSD.along / 2),
      ...modelZ(seat, seat + FFSD.height),
      permits: SEED_VOLUME_PERMITS,
      source:
        `${cite("samtec-ffsd", "sheet 1, FIG 1", "body (No of pos x 1.27) + 4.19 long, 3.05 REF across, 5.08 +0.15/-0.08 high, -N key 1.02 REF")}; seated on the Seed's ` +
        `2 x 5 header body top (${SEED.debugHeader.body.source}) over its pins (${SEED.debugHeader.pins.source}); ${seating(j1)}`,
    },
  ]
}

/** The Seed's board plan with its sockets at `j1`, drawn in the bench view (not a constraint by itself). */
export function benchSeedOutline(j1: SocketPose): LayoutOutline {
  const { width, length } = SEED.board
  const corners = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: length }, { x: 0, y: length }].map((c) => benchSeedToBoard(j1, { ...c, z: 0 }))
  return { name: "Daisy Seed", polygon: closed(corners), source: `${SEED.board.source} at ${seating(j1)}` }
}
