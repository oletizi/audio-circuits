/**
 * Board keep-outs and 3D mechanical volumes for the h7 Seed prototype's main board (plan 2, Task 4).
 *
 * Two kinds, because a flat keep-out cannot say what a height-limited volume means:
 * - `BOARD_KEEPOUTS` are board-plane exclusions, written onto the board as Rule Areas (Task 6), used only where copper
 *   or a footprint actually conflicts: the Ø7.0 footswitch-axis holes and the hung boards' standoff holes.
 * - `VOLUMES` are in the z frame of `./box.ts` (z = 0 at the top face, up positive). A volume forbids part bodies that
 *   intersect it in three dimensions, except the designators in `permits`. It says nothing about copper. Task 9
 *   checks them; Task 6 draws them on the box view and does NOT write them as Rule Areas.
 */
import { BOX } from "./box.ts"
import { COLLAR_ALLOWANCE, CHOSEN_BUILD, SCREW, STANDOFF, STANDOFF_POSITIONS } from "./footswitch.ts"
import type { Point } from "./pose.ts"
import { SEED, seedPinPosition, seedToBox } from "./seed.ts"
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
const rect = (xMin: number, xMax: number, yMin: number, yMax: number): readonly Point[] =>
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

/**
 * Ruling 4 and CR-SEED-MODULE-OUTLINE: our own module's outline, MC:212's x -2.52..52.60, y -3.50..51.47 in the module
 * frame (J_MOD_A pins at x 0, y 2.54(n-1); J_MOD_B at x 15.24, MC:198), placed on J1/J2 the way the Seed is: by the
 * reflection box x = pin1.x + my, box y = pin1.y + mx (CR-SEED-SEED-HANDEDNESS), not the envelope's rotation. This
 * moves MC:276's x 28.85..83.82 by -0.30 to 28.55..83.52; y is unchanged, 10.70..65.82.
 */
const MODULE = { xMin: -2.52, xMax: 52.6, yMin: -3.5, yMax: 51.47 } as const
const pin1 = seedPinPosition(1)
export const MODULE_OUTLINE = {
  box: { xMin: pin1.x + MODULE.yMin, xMax: pin1.x + MODULE.yMax, yMin: pin1.y + MODULE.xMin, yMax: pin1.y + MODULE.xMax },
  shiftFromMc276: pin1.x + MODULE.yMin - 28.85,
} as const

/**
 * The USB Type-C plug in front of the Seed's socket. Section: the 12.85 x 7 bounding section MC FIG-USB-PLUG-COLUMN
 * reads from Figure 3-79 (the recommended minimum spacing between receptacle centres, so a compliant plug's overmold
 * fits within it), across the receptacle's width (box y) and height (z). Length: the 35 reference length of the plug
 * overmold in Figure 3-11. The specification sets no maximum overmold length, and the cable and strain relief beyond
 * the overmold are not dimensioned at all, so 35 is the overmold alone. The overmold's front is at the receptacle
 * mouth (Figure 3-80 draws it 0.05 min. clear of the exterior surface with the plug seated).
 */
const usbMouth = seedToBox({ x: (SEED.usbC.xMin + SEED.usbC.xMax) / 2, y: SEED.usbC.yMin, z: (SEED.usbC.zMin + SEED.usbC.zMax) / 2 })
const PLUG = { width: 12.85, height: 7, length: 35 } as const

/**
 * The 10-pin 1.27 mm cable connector on the Seed's 2 x 5 debug header: a Samtec FFSD-05 IDC socket, (5 x 1.27) +
 * 4.19 = 10.54 along the rows, 3.05 across them, 5.08 +0.15 high, plus the 1.02 polarisation key (-N option) taken on
 * both long sides because the key's side depends on the cable's orientation. It seats on the header's body top
 * (model z 3.134) and stands toward the back plate. The ribbon's exit is across the rows over the connector's top; its
 * route beyond the connector is not bounded here.
 */
const pins = SEED.debugHeader.pins
const debugSeat = seedToBox({ x: (pins.xMin + pins.xMax) / 2, y: (pins.yMin + pins.yMax) / 2, z: SEED.debugHeader.body.zMax })
const FFSD = { along: 5 * 1.27 + 4.19, across: 3.05 + 2 * 1.02, height: 5.08 + 0.15 } as const

const collar = (name: string, axis: Point): MechanicalVolume => ({
  name, polygon: rect(axis.x - 14.05 / 2, axis.x + 14.05 / 2, axis.y - 14.05 / 2, axis.y + 14.05 / 2),
  zMin: COLLAR_ALLOWANCE[CHOSEN_BUILD], zMax: BOX.z.panelInnerFace.value, permits: [],
  source: `MC:396: parts under the 14.05 collar stay at or under 4.70 (build A) and 2.61 (build B); MC:379 collar underside 7.09 below the panel in build B, so 10.7 - 7.09 - 1 = 2.61, the chosen build's (CR-SEED-FOOTSWITCH-STACKUP; build A's 4.70 is higher, so this volume covers both); ${SCREW.source} (the standoff screw heads under it, 2.40)`,
})

export const VOLUMES: readonly MechanicalVolume[] = [
  {
    name: "module outline",
    polygon: rect(MODULE_OUTLINE.box.xMin, MODULE_OUTLINE.box.xMax, MODULE_OUTLINE.box.yMin, MODULE_OUTLINE.box.yMax),
    zMin: BOX.z.backPlateCentreFace.value, zMax: BOX.z.underside.value, permits: ["J1", "J2"],
    source: `Ruling 4 and CR-SEED-MODULE-OUTLINE: MC:212 (outline x -2.52..52.60, y -3.50..51.47, module frame) and MC:198 (J_MOD_A/B), reflected onto J1/J2 by CR-SEED-SEED-HANDEDNESS, ${MODULE_OUTLINE.shiftFromMc276.toFixed(2)} in x from MC:276; down to the back plate's centre face (MC:138); ${cite("millmax-p53", "FIG. 4", "the sockets J1/J2 the module plugs into, 4.19 tall, which the volume permits")}`,
  },
  {
    name: "USB-C plug",
    polygon: rect(usbMouth.x - PLUG.length, usbMouth.x, usbMouth.y - PLUG.width / 2, usbMouth.y + PLUG.width / 2),
    zMin: usbMouth.z - PLUG.height / 2, zMax: usbMouth.z + PLUG.height / 2, permits: [],
    source: `Ruling 6 and seed-measurements.md G: ${cite("usb-c-r2","p. 136, Figure 3-79", "receptacle centres 12.85 apart side by side and 7 stacked")} (the section is inferred: a compliant overmold fits the recommended spacing; the specification states no overmold maximum); ${cite("usb-c-r2","p. 57, Figure 3-11", "overmold (35) reference length, exposed shell 6.51 min.")}; ${cite("usb-c-r2","p. 136, Figure 3-80", "overmold 0.05 min. from the exterior surface with the plug seated")}. Placed on the Seed's USB-C socket (SM:66, model y -1.301 mouth, z 0.59..3.904) under SEED_PLACEMENT / SEED_SEATED: mouth at box (${usbMouth.x.toFixed(2)}, ${usbMouth.y.toFixed(2)}, z ${usbMouth.z.toFixed(3)})`,
  },
  {
    name: "debug cable connector",
    polygon: rect(debugSeat.x - FFSD.along / 2, debugSeat.x + FFSD.along / 2, debugSeat.y - FFSD.across / 2, debugSeat.y + FFSD.across / 2),
    zMin: debugSeat.z - FFSD.height, zMax: debugSeat.z, permits: [],
    source: `Ruling 6 and seed-measurements.md G: ${cite("samtec-ffsd", "sheet 1, FIG 1", "body (No of pos x 1.27) + 4.19 long, 3.05 REF across, 5.08 +0.15/-0.08 high, -N key 1.02 REF")}; seated on the Seed's 2 x 5 header body top (SOL:467, model z 3.134) under SEED_PLACEMENT / SEED_SEATED`,
  },
  collar("collar FSW1", { x: 25.5, y: 77 }),
  collar("collar FSW2", { x: 87.16, y: 77 }),
]
