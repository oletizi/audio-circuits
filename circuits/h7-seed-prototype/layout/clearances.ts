/**
 * Board keep-outs and 3D mechanical volumes for the h7 Seed prototype's main board (plan 2, Task 4).
 *
 * Two kinds, because a flat keep-out cannot say what a height-limited volume means:
 * - `BOARD_KEEPOUTS` are board-plane exclusions, written onto the board as Rule Areas (Task 6), used only where copper
 *   or a footprint actually conflicts: the Ø7.0 footswitch-axis holes and the hung boards' standoff holes.
 * - Mechanical volumes are in the z frame of `./box.ts` (z = 0 at the top face, up positive). A volume forbids part
 *   bodies that intersect it in three dimensions, except the designators in `permits`. It says nothing about copper.
 *   Task 9 checks them; they are never written as Rule Areas. `FIXED_VOLUMES` stand wherever the Seed goes;
 *   `seedVolumes(j1)` are the Seed's own, placed from J1's pose (`./seed.ts`), which is the owner's (plan 2's
 *   amendment) - so a caller takes `OWNER_SEED_VOLUMES` (`./owner-placement.ts`), computed at the pose plan 2 Task 6b
 *   read back from their hand placement.
 *
 * NO MODULE-OUTLINE VOLUME. Ruling 4 reserved our own module's 55 x 55 outline under the board at layout B's socket
 * position; it is withdrawn (docs/h7-seed-prototype/decisions.md, "Ruling 4 withdrawn") now that the owner places the
 * Seed by hand, and the volume went with it.
 */
import { BOX } from "./box.ts"
import { COLLAR_ALLOWANCE, CHOSEN_BUILD, SCREW, STANDOFF, STANDOFF_POSITIONS } from "./footswitch.ts"
import type { Point } from "./pose.ts"
import { SEED, SEED_SEATED, seedToBox, type SocketPose } from "./seed.ts"
import { cite } from "./sources.ts"
import { RULE_MINIMUMS } from "../../../tools/pcb/fab-standard.ts"

export interface BoardKeepout {
  readonly name: string
  readonly polygon: readonly Point[]
  readonly layers: readonly ("F.Cu" | "B.Cu" | "F.Courtyard" | "B.Courtyard")[]
  readonly forbids: readonly ("copper" | "footprints" | "vias")[]
  readonly source: string
}

export interface MechanicalVolume {
  readonly name: string
  readonly polygon: readonly Point[]
  readonly zMin: number
  readonly zMax: number
  readonly permits: readonly string[]
  readonly source: string
}

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4
const closed = (pts: readonly Point[]): readonly Point[] => {
  const first = pts[0]
  if (first === undefined) throw new Error("clearances.ts: a polygon needs points")
  return [...pts.map((p) => ({ x: r4(p.x), y: r4(p.y) })), { x: r4(first.x), y: r4(first.y) }]
}
/** An axis-aligned plan rectangle as a closed polygon, corners rounded to 0.1 um (`./usb-plug.ts` builds its volumes with it). */
export const rect = (xMin: number, xMax: number, yMin: number, yMax: number): readonly Point[] =>
  closed([{ x: xMin, y: yMin }, { x: xMax, y: yMin }, { x: xMax, y: yMax }, { x: xMin, y: yMax }])
/** A circle as a 32-gon circumscribing it, so the polygon never cuts inside the circle. */
const circle = (c: Point, r: number): readonly Point[] => {
  const n = 32
  const R = r / Math.cos(Math.PI / n)
  return closed(Array.from({ length: n }, (_, k) => ({ x: c.x + R * Math.cos((2 * Math.PI * k) / n), y: c.y + R * Math.sin((2 * Math.PI * k) / n) })))
}

const EDGE = RULE_MINIMUMS.min_copper_edge_clearance
const ALL_LAYERS = ["F.Cu", "B.Cu", "F.Courtyard", "B.Courtyard"] as const

// ---- board keep-outs ----
const AXIS_HOLE_R = 3.5
const STANDOFF_HOLE_R = 1.6
const axisHole = (name: string, c: Point): BoardKeepout => ({
  name, polygon: circle(c, AXIS_HOLE_R + EDGE), layers: ALL_LAYERS, forbids: ["copper", "vias", "footprints"],
  source: `MC:394: a Ø7.0 non-plated hole on the footswitch axis (the Ø5.0 spring plus 1 a side); copper ${EDGE} clear of its edge (docs/standards/pcbway-fab-rules.md, RULE_MINIMUMS.min_copper_edge_clearance); ${cite("omron-b3f", "p. 4", "the B3F plunger, Ø3.5, centred under it on the hung board (in build B its top is 14.50 below the panel, 2.20 under the underside, and the spring tip comes 0.79 out of the hole to meet it)")}`,
})
/**
 * The standoff hole: Ø3.2 for M3, the clearance this repository's M3 fixings use (parts/screw-m3-pan-head-6mm-steel-
 * zinc.json). Copper is kept clear of the screw head's footprint on the top face and the hex standoff's on the
 * underside, whichever is larger, plus the edge clearance; no footprint may sit on either.
 */
const standoffHole = (name: string, c: Point): BoardKeepout => {
  const hexCircumradius = STANDOFF.acrossFlats / Math.sqrt(3)
  const r = Math.max(SCREW.headDiameter / 2, hexCircumradius, STANDOFF_HOLE_R) + EDGE
  return {
    name, polygon: circle(c, r), layers: ALL_LAYERS, forbids: ["copper", "vias", "footprints"],
    source: `CR-SEED-HUNG-STANDOFF: an M3 clearance hole Ø3.2 at ${c.x}, ${c.y}; ${SCREW.source}; ${STANDOFF.source}; keep-out radius = max(head 2.8, hex ${hexCircumradius.toFixed(3)}) + ${EDGE}`,
  }
}

/**
 * A round non-plated hole through a board. The board writes the footswitch-axis holes as routed Edge.Cuts circles and
 * the standoff holes as drilled NPTH footprints (`./board-geometry.ts`, CR-SEED-BOARD-HOLES as amended in Task 6d).
 */
export interface BoardHole {
  readonly name: string
  readonly x: number
  readonly y: number
  readonly diameter: number
  readonly source: string
}

/** The holes the keep-outs below surround: the Ø7.0 footswitch-axis holes (main board) and the Ø3.2 standoff holes (main and hung boards). */
export const BOARD_HOLES: readonly BoardHole[] = [
  ...([["FSW1 axis hole", 25.5], ["FSW2 axis hole", 87.16]] as const).map(([name, x]) => ({
    name, x, y: 77, diameter: 2 * AXIS_HOLE_R, source: "MC:394: a Ø7.0 non-plated hole on the footswitch axis (the Ø5.0 spring plus 1 a side)",
  })),
  ...(["fsw1", "fsw2"] as const).flatMap((b) => STANDOFF_POSITIONS[b].map((p, i) => ({
    name: `${b.toUpperCase()} standoff hole ${i === 0 ? "A" : "B"}`, x: p.x, y: p.y, diameter: 2 * STANDOFF_HOLE_R,
    source: "CR-SEED-HUNG-STANDOFF: an M3 clearance hole Ø3.2, in the main board and in the hung board",
  }))),
]

export const BOARD_KEEPOUTS: readonly BoardKeepout[] = [
  axisHole("FSW1 axis hole", { x: 25.5, y: 77 }),
  axisHole("FSW2 axis hole", { x: 87.16, y: 77 }),
  ...(["fsw1", "fsw2"] as const).flatMap((b) => STANDOFF_POSITIONS[b].map((p, i) => standoffHole(`${b.toUpperCase()} standoff hole ${i === 0 ? "A" : "B"}`, p))),
]

/**
 * The NMJ6HCD2's rear tab, in the jack's own terms (CR-SEED-NMJ6-REAR-EXTENT): from `behindFront` back from the
 * front face, `halfWidth` either side of the axis, and `offFace` measured from the board face it mounts on. Read
 * from Neutrik's STEP model (docs/h7-seed-prototype/tools/nmj6hcd2-rear-tab.txt); the plan figures agree with the
 * drawing ST-NMJ6HCD2 (20.61, 23.53).
 */
export const NMJ6_REAR_TAB = {
  behindFront: { min: 20.61, max: 23.53 },
  halfWidth: 4.35,
  offFace: { min: 3.925, max: 12.355 },
  source: `${cite("neutrik-nmj6hcd2-3d", "STEP model", "rear tab z -23.53..-20.61, x +/-4.35, 3.925..12.355 off the board face (step_region.py, docs/h7-seed-prototype/tools/nmj6hcd2-rear-tab.txt)")}; ${cite("neutrik-nmj6hcd2", "sheet 1/1", "20.61 to the body's back, 23.53 to the rear tab")}`,
} as const

// ---- volumes ----

/** A rectangle in the Seed's model frame, carried to the box frame with the sockets at `j1`, as its plan bounds. */
function modelBoxPlan(j1: SocketPose, xMin: number, xMax: number, yMin: number, yMax: number, z: number): readonly Point[] {
  const corners = [seedToBox(j1, { x: xMin, y: yMin, z }), seedToBox(j1, { x: xMax, y: yMax, z })]
  return rect(Math.min(...corners.map((c) => c.x)), Math.max(...corners.map((c) => c.x)), Math.min(...corners.map((c) => c.y)), Math.max(...corners.map((c) => c.y)))
}
/** A model-frame z range in the box frame: face-down, so the two ends swap. */
function modelZ(j1: SocketPose, zMin: number, zMax: number): { readonly zMin: number; readonly zMax: number } {
  const a = seedToBox(j1, { x: 0, y: 0, z: zMin }).z
  const b = seedToBox(j1, { x: 0, y: 0, z: zMax }).z
  return { zMin: Math.min(a, b), zMax: Math.max(a, b) }
}

/**
 * The USB Type-C plug in front of the Seed's socket. Section: the 12.85 x 7 bounding section MC FIG-USB-PLUG-COLUMN
 * reads from Figure 3-79 (the recommended minimum spacing between receptacle centres, so a compliant plug's overmold
 * fits within it), across the receptacle's width (model x) and height (z). Length: the 35 reference length of the plug
 * overmold in Figure 3-11, out of the mouth along the Seed's long axis (model -y). The specification sets no maximum
 * overmold length, and the cable and strain relief beyond the overmold are not dimensioned at all, so 35 is the
 * overmold alone. The overmold's front is at the receptacle mouth (Figure 3-80 draws it 0.05 min. clear of the exterior
 * surface with the plug seated).
 */
const PLUG = { width: 12.85, height: 7, length: 35 } as const

/**
 * The 10-pin 1.27 mm cable connector on the Seed's 2 x 5 debug header: a Samtec FFSD-05 IDC socket, (5 x 1.27) +
 * 4.19 = 10.54 along the rows (model y), 3.05 across them (model x), 5.08 +0.15 high, plus the 1.02 polarisation key
 * (-N option) taken on both long sides because the key's side depends on the cable's orientation. It seats on the
 * header's body top (model z 3.134) and stands toward the back plate. The ribbon's exit is across the rows over the
 * connector's top; its route beyond the connector is not bounded here.
 */
const FFSD = { along: 5 * 1.27 + 4.19, across: 3.05 + 2 * 1.02, height: 5.08 + 0.15 } as const

/**
 * THE STRAIGHT PLUG, SUPERSEDED FOR THE SEED BY G320 ("i can use a right-angle usb cable"; docs/known-gaps.md). The
 * Seed's USB-C volume is the right-angle plug's, `./usb-plug.ts` (CR-SEED-USB-RIGHT-ANGLE), and this volume is in
 * neither `seedVolumes` nor `OWNER_SEED_VOLUMES`. It is kept only because two committed studies of layout B's pose draw
 * it to show why the Seed moved (docs/h7-seed-prototype/usb-c-access.ts, docs/h7-seed-prototype/seed-rotation/), and
 * the layout-B findings in tests/circuits/h7-seed-prototype-mech.test.ts carry its figures.
 */
export function straightUsbPlugVolume(j1: SocketPose): MechanicalVolume {
  const usb = SEED.usbC
  const mouth = seedToBox(j1, { x: (usb.xMin + usb.xMax) / 2, y: usb.yMin, z: (usb.zMin + usb.zMax) / 2 })
  const ux = (usb.xMin + usb.xMax) / 2
  return {
    name: "USB-C plug (straight, superseded for the Seed by G320)",
    polygon: modelBoxPlan(j1, ux - PLUG.width / 2, ux + PLUG.width / 2, usb.yMin - PLUG.length, usb.yMin, 0),
    zMin: mouth.z - PLUG.height / 2, zMax: mouth.z + PLUG.height / 2, permits: [],
    source: `Ruling 6 and seed-measurements.md G: ${cite("usb-c-r2", "p. 136, Figure 3-79", "receptacle centres 12.85 apart side by side and 7 stacked")} (the section is inferred: a compliant overmold fits the recommended spacing; the specification states no overmold maximum); ${cite("usb-c-r2", "p. 57, Figure 3-11", "overmold (35) reference length, exposed shell 6.51 min.")}; ${cite("usb-c-r2", "p. 136, Figure 3-80", "overmold 0.05 min. from the exterior surface with the plug seated")}. Placed on the Seed's USB-C socket (SM:66, model y -1.301 mouth, z 0.59..3.904) with J1 at (${j1.x}, ${j1.y}, ${j1.rotation}, ${j1.side}), ${SEATING}: mouth at box (${mouth.x.toFixed(2)}, ${mouth.y.toFixed(2)}, z ${mouth.z.toFixed(3)})`,
  }
}

export const SEATING = `under SEED_SEATED, the Seed's PCB bottom ${SEED_SEATED.belowUnderside.toFixed(2)} below the underside, z ${SEED_SEATED.zPcbBottom.toFixed(2)} (${cite("millmax-p53", "FIG. 4", "801-XX-0__-10-012000: insulator 4.19, bore 3.71")})`

/**
 * The Seed's own volumes, with its sockets at `j1`: its debug cable's space, and the Seed itself. Its USB-C plug is not
 * here: since G320 the plug is a right-angle one whose cable turn is the owner's to choose, so its volumes are per turn,
 * `seedUsbPlugOptions` in `./usb-plug.ts` (CR-SEED-USB-RIGHT-ANGLE). The Seed is two
 * envelopes, each over its whole board plan (SM:64), so a part of ours under any point of it is caught:
 * - "Seed body": the board and its chip side, from the board's bottom face to the tallest point of the model (the
 *   debug header's pin tops, model z 6.934, SOL:1), with the USB-C receptacle's 1.30 overhang past the USB-end edge;
 * - "Seed underside": the bottom-side parts (to 1.97 below the board, SM:68) and the header insulators (2.54, SM:69),
 *   the layer between the Seed's board and our sockets' tops.
 */
export function seedVolumes(j1: SocketPose): readonly MechanicalVolume[] {
  const usb = SEED.usbC
  const pins = SEED.debugHeader.pins
  const seat = SEED.debugHeader.body.zMax
  const dx = (pins.xMin + pins.xMax) / 2
  const dy = (pins.yMin + pins.yMax) / 2
  const body = SEED.board
  const bodyOutline = [
    { x: 0, y: 0 }, { x: usb.xMin, y: 0 }, { x: usb.xMin, y: usb.yMin }, { x: usb.xMax, y: usb.yMin }, { x: usb.xMax, y: 0 },
    { x: body.width, y: 0 }, { x: body.width, y: body.length }, { x: 0, y: body.length },
  ].map((p) => seedToBox(j1, { ...p, z: 0 }))
  return [
    {
      name: "debug cable connector",
      polygon: modelBoxPlan(j1, dx - FFSD.across / 2, dx + FFSD.across / 2, dy - FFSD.along / 2, dy + FFSD.along / 2, seat),
      ...modelZ(j1, seat, seat + FFSD.height), permits: [],
      source: `Ruling 6 and seed-measurements.md G: ${cite("samtec-ffsd", "sheet 1, FIG 1", "body (No of pos x 1.27) + 4.19 long, 3.05 REF across, 5.08 +0.15/-0.08 high, -N key 1.02 REF")}; seated on the Seed's 2 x 5 header body top (SOL:467, model z 3.134), J1 at (${j1.x}, ${j1.y}, ${j1.rotation}, ${j1.side}), ${SEATING}`,
    },
    {
      name: "Seed body",
      polygon: closed(bodyOutline),
      ...modelZ(j1, 0, SEED.tallestZ.value), permits: [],
      source: `The Daisy Seed Rev7's board and chip side: SM:64 (board 18.00 x 51.15), SM:66 (USB-C 1.30 past the USB-end edge), SOL:1 (the model's z max 6.934); J1 at (${j1.x}, ${j1.y}, ${j1.rotation}, ${j1.side}), ${SEATING}`,
    },
    {
      name: "Seed underside",
      polygon: closed([{ x: 0, y: 0 }, { x: body.width, y: 0 }, { x: body.width, y: body.length }, { x: 0, y: body.length }].map((p) => seedToBox(j1, { ...p, z: 0 }))),
      ...modelZ(j1, -Math.max(SEED.insulator, -SEED.bottomSide.envelope.zMin), 0), permits: [],
      source: `The Daisy Seed Rev7's bottom side, toward our board: SM:68 (parts to 1.97 below the board), SM:69 (header insulators 2.54); over the whole board plan (SM:64); J1 at (${j1.x}, ${j1.y}, ${j1.rotation}, ${j1.side}), ${SEATING}`,
    },
  ]
}

const collar = (name: string, axis: Point): MechanicalVolume => ({
  name, polygon: rect(axis.x - 14.05 / 2, axis.x + 14.05 / 2, axis.y - 14.05 / 2, axis.y + 14.05 / 2),
  zMin: COLLAR_ALLOWANCE[CHOSEN_BUILD], zMax: BOX.z.panelInnerFace.value, permits: [],
  source: `MC:396's method at this prototype's board depth (CR-SEED-BOARD-DEPTH): parts under the 14.05 collar stay at or under ${COLLAR_ALLOWANCE.A} (build A) and ${COLLAR_ALLOWANCE.B} (build B); MC:379 collar underside 7.09 below the panel in build B, so ${BOX.topFaceBelowPanel.value} - 7.09 - 1, the chosen build's (CR-SEED-FOOTSWITCH-STACKUP; build A's is higher, so this volume covers both). The standoff screw heads under it (${SCREW.headHeight}, ${SCREW.source}) do not fit at this depth: part of the open hung-board question, CR-SEED-BOARD-DEPTH`,
})

/** The volumes that stand wherever the Seed goes: the footswitch collars. */
export const FIXED_VOLUMES: readonly MechanicalVolume[] = [
  collar("collar FSW1", { x: 25.5, y: 77 }),
  collar("collar FSW2", { x: 87.16, y: 77 }),
]
