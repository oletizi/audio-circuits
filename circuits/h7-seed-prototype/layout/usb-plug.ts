/**
 * The Seed's USB-C plug as a RIGHT-ANGLE plug (CR-SEED-USB-RIGHT-ANGLE, docs/h7-seed-prototype/decisions.md), which
 * the owner decided the Seed takes: docs/known-gaps.md G320, "i can use a right-angle usb cable". The box is open
 * whenever it is plugged in (G321, "the box will not be closed when i plug in the daisy usb"), so the back plate is no
 * limit on the plug or its cable; the walls, the main board and the parts in the box body still are.
 *
 * A right-angle plug turns its cable square to its insertion axis, one of four ways. Two families make those turns:
 * - UP/DOWN EXIT: the cable leaves across the plug's thin side (the receptacle's height, the Seed's model z). One
 *   such plug gives both turns, because the plug is reversible and goes in either way up.
 * - LEFT/RIGHT EXIT: the cable leaves across the plug's wide side (the receptacle's width, model x); likewise both.
 * Which family a turn needs is computed from the pose (`seedToBox`), never assumed.
 *
 * Frame (`./box.ts`): z = 0 at the main board's top face, up positive. Every volume starts at the receptacle's mouth
 * (SEED.usbC, model y -1.301, its x and z centres), as the straight plug's did (`straightUsbPlugVolume`).
 */
import { BOX } from "./box.ts"
import { rect, SEATING, type MechanicalVolume } from "./clearances.ts"
import { MAIN_OUTLINE } from "./outline.ts"
import type { Point } from "./pose.ts"
import { SEED, seedToBox, type Point3, type SocketPose } from "./seed.ts"
import { cite } from "./sources.ts"

export type BoxDirection = "+x" | "-x" | "+y" | "-y" | "+z" | "-z"
const DIRECTIONS: readonly BoxDirection[] = ["+x", "-x", "+y", "-y", "+z", "-z"]
type Vec = readonly [number, number, number]
const VEC: Readonly<Record<BoxDirection, Vec>> = { "+x": [1, 0, 0], "-x": [-1, 0, 0], "+y": [0, 1, 0], "-y": [0, -1, 0], "+z": [0, 0, 1], "-z": [0, 0, -1] }

/**
 * The figures. THE HEAD'S DEPTH IS THE OWNER'S PLUG (G323, "i have a right angle plug that only needs 16mm clearance",
 * the 16 measured "from the plug's tip"); every other figure is a STAND-IN from a published drawing, because the owner
 * gave no width, thickness, cable turn or strain relief.
 *
 * FITTED - the owner's plug, an owner-supplied fact, measured: their caliper photo
 * (docs/h7-seed-prototype/usb-plug-at-seed/owner-plug-caliper.jpg, sha256 3ae14e74...331edc) reads 15.40 from the
 * plug's tip to the back of its hood along the insertion axis; it supersedes G323's rounder 16 for the figure. Fully
 * seated, the plug enters the receptacle by the receptacle's effective shell length, 6.20 +/- 0.20 from its Datum A
 * (USB Type-C R2.0 Figure 3-1 SECTION A-A "(6.20)", p. 42, and its Note 7, p. 40: "shell length of 6.20 +/- 0.20 mm to
 * provide proper mechanical and electrical mating of the plug ... full seating"). The plug's own shell is 6.65 +/- 0.10
 * from its overmold to its tip (Figure 3-3 SECTION C-C, p. 47), so it cannot enter further than the receptacle allows,
 * and Figure 3-80 (p. 136) draws the overmold 0.05 min. clear of the receptacle's face. The head therefore ends
 * 15.40 - 6.00 = 9.40 out of the mouth, taking the least insertion (6.20 - 0.20) so the head reaches furthest.
 *
 * UP/DOWN EXIT stand-ins - Newnex U4S2C92C92-010 (USB-C male angle both ends), drawn at its title block's scale 1:1:
 * - hoodWidth 12.55: the dimensioned "12.55" of the side view, across the plug's wide side.
 * - hoodAlongExit 13.90: the dimensioned "13.90" of the end view, the hood along the cable's direction.
 * - axisToBack 4.1, relief: NOT dimensioned; scaled from the 1:1 drawing rendered at 300 dpi (11.811 px/mm). The scale
 *   was checked on the dimensioned features first: 13.90 measures 13.97, 20 measures 19.98 and 12.55 measures 12.45,
 *   so a scaled figure is good to about 0.1 and each is rounded UP to the next 0.1. The plug's centre is 4.06 from the
 *   hood's back face (4.1); the ribbed strain relief runs 8.55 beyond the hood (8.6), is 7.2 square (7.3) - in both
 *   views - and its axis sits 4.0 in from the hood's far end (Newnex: 15.96 from the plug face of a 20 hood), which is
 *   where it is kept on the owner's shorter head.
 *
 * LEFT/RIGHT EXIT stand-ins - no single drawing found gives every figure, so the envelope is a composite:
 * - toReliefEnd 39.8: ShowMeCables SU32CC-MLMRA, P2 "1.57 [39.8]" from the hood's back face to the strain relief's end
 *   along the cable. The drawing is scaled NONE, so where the plug's axis sits inside that 39.8 is not read: the
 *   envelope runs the full 39.8 from the axis on the cable's side, and backFromAxis behind it.
 * - backFromAxis 6.425: half the 12.85 side-by-side receptacle spacing of USB Type-C R2.0 Figure 3-79 (the bound the
 *   straight plug's section took), as the most the hood's back face sits behind the plug's axis. No drawing found
 *   dimensions it; this is the inferred bound, the same inference CR-SEED-PLUG-VOLUMES made.
 * - thickness 7: Figure 3-79's 7 stacked spacing; it holds SU32CC-MLMRA's dimensioned 6.35 hood thickness. The strain
 *   relief's thickness is not dimensioned in any drawing found and is taken within the same 7, and its extent along the
 *   insertion axis within the owner's head depth.
 */
const TIP_TO_HOOD_BACK = 15.4
const INSERTED_MIN = 6.2 - 0.2
export const RIGHT_ANGLE_PLUG = {
  fitted: {
    tipToHoodBack: TIP_TO_HOOD_BACK, insertedMin: INSERTED_MIN, headDepth: Math.round((TIP_TO_HOOD_BACK - INSERTED_MIN) * 1e4) / 1e4,
    source: `the owner's right-angle plug, owner-supplied fact, measured: 15.40 from its tip to the back of its hood along the insertion axis (docs/h7-seed-prototype/usb-plug-at-seed/owner-plug-caliper.jpg; G323 "i have a right angle plug that only needs 16mm clearance", from "the plug's tip"); ${cite("usb-c-r2", "p. 42, Figure 3-1 SECTION A-A and p. 40 Note 7", "receptacle effective shell length (6.20), 6.20 +/- 0.20 from Datum A for full seating: the plug enters at least 6.00")}; ${cite("usb-c-r2", "p. 47, Figure 3-3 SECTION C-C", "plug shell 6.65 +/- 0.10 from overmold to tip")}; so the head ends 15.40 - 6.00 = 9.40 out of the mouth`,
  },
  upDown: {
    hoodWidth: 12.55, hoodAlongExit: 13.9, axisToBack: 4.1,
    relief: { length: 8.6, section: 7.3, fromHeadEnd: 4.0 },
    source: `STAND-INS (the owner gave no width, thickness or strain relief): ${cite("newnex-u4s2c92c92", "sheet 1 of 1, P1", "hood 12.55 across, 13.90 along the cable (dimensioned); at the drawing's 1:1 scale the plug axis 4.06 from the hood's back face, the strain relief 8.55 long and 7.2 square with its axis 4.0 in from the hood's far end (scaled, rounded up to 0.1)")}`,
  },
  leftRight: {
    toReliefEnd: 39.8, backFromAxis: 12.85 / 2, thickness: 7,
    source: `STAND-INS (the owner gave no width, thickness or strain relief): ${cite("smc-su32cc-mlmra", "sheet 1, P2", "1.57 [39.8] hood back face to strain relief end, hood .250 [6.35] thick; scale NONE")}; ${cite("usb-c-r2", "p. 136, Figure 3-79", "receptacle centres 12.85 apart side by side and 7 stacked: the hood's back face taken no more than 6.425 behind the axis and the section no thicker than 7 (inferred bounds; no drawing found dimensions them)")}`,
  },
} as const

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4
const sub = (a: Point3, b: Point3): Vec => [a.x - b.x, a.y - b.y, a.z - b.z]

/** The box direction a model-frame unit step takes at `j1`; refuses one that is not along a box axis. */
function boxDirectionOf(j1: SocketPose, step: Point3, what: string): BoxDirection {
  const v = sub(seedToBox(j1, step), seedToBox(j1, { x: 0, y: 0, z: 0 }))
  const d = DIRECTIONS.find((k) => VEC[k].every((c, i) => Math.abs(c - (v[i] ?? NaN)) < 1e-9))
  if (d === undefined) throw new Error(`usb-plug.ts: ${what} maps to (${v.join(", ")}) at J1 (${j1.x}, ${j1.y}, ${j1.rotation}), not a box axis; a right-angle plug volume is built only on quarter-turn poses`)
  return d
}

interface Frame { readonly mouth: Point3; readonly out: BoxDirection; readonly height: BoxDirection; readonly width: BoxDirection }
function plugFrame(j1: SocketPose): Frame {
  const usb = SEED.usbC
  return {
    mouth: seedToBox(j1, { x: (usb.xMin + usb.xMax) / 2, y: usb.yMin, z: (usb.zMin + usb.zMax) / 2 }),
    out: boxDirectionOf(j1, { x: 0, y: -1, z: 0 }, "the plug's way out of the mouth (model -y)"),
    height: boxDirectionOf(j1, { x: 0, y: 0, z: 1 }, "the receptacle's height (model z)"),
    width: boxDirectionOf(j1, { x: 1, y: 0, z: 0 }, "the receptacle's width (model x)"),
  }
}
const axisOf = (d: BoxDirection): string => d[1] ?? ""

/** The four ways the cable can turn at `j1`: every box direction square to the insertion axis. */
export function cableTurns(j1: SocketPose): readonly BoxDirection[] {
  const f = plugFrame(j1)
  return DIRECTIONS.filter((d) => axisOf(d) !== axisOf(f.out))
}

/** A local box (along the insertion axis, along the cable's turn, across both) placed in the box frame. */
interface Local { readonly out: readonly [number, number]; readonly exit: readonly [number, number]; readonly across: readonly [number, number] }
function place(f: Frame, turn: BoxDirection, across: BoxDirection, l: Local): { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number; readonly zMin: number; readonly zMax: number } {
  const corners: Point3[] = []
  for (const o of l.out) for (const e of l.exit) for (const w of l.across) {
    const [a, b, c] = [VEC[f.out], VEC[turn], VEC[across]]
    corners.push({ x: f.mouth.x + o * a[0] + e * b[0] + w * c[0], y: f.mouth.y + o * a[1] + e * b[1] + w * c[1], z: f.mouth.z + o * a[2] + e * b[2] + w * c[2] })
  }
  const lo = (k: "x" | "y" | "z"): number => r4(Math.min(...corners.map((p) => p[k])))
  const hi = (k: "x" | "y" | "z"): number => r4(Math.max(...corners.map((p) => p[k])))
  return { xMin: lo("x"), xMax: hi("x"), yMin: lo("y"), yMax: hi("y"), zMin: lo("z"), zMax: hi("z") }
}

/**
 * The right-angle plug's volumes with the cable turned `turn`, by geometry alone (no check against the board): the
 * up/down-exit head and strain relief when the turn is along the receptacle's height, the left/right-exit envelope
 * when it is along its width. Refuses a turn along the insertion axis, which no right-angle plug makes.
 */
export function rightAnglePlugEnvelope(j1: SocketPose, turn: BoxDirection): readonly MechanicalVolume[] {
  const f = plugFrame(j1)
  if (axisOf(turn) === axisOf(f.out)) {
    throw new Error(`usb-plug.ts: a cable turned ${turn} runs along the plug's own insertion axis (${f.out} out of the mouth at J1 (${j1.x}, ${j1.y}, ${j1.rotation})); a right-angle plug turns its cable square to that axis: ${cableTurns(j1).join(", ")}`)
  }
  const at = `J1 at (${j1.x}, ${j1.y}, ${j1.rotation}, ${j1.side}), ${SEATING}: mouth at box (${f.mouth.x.toFixed(3)}, ${f.mouth.y.toFixed(3)}, z ${f.mouth.z.toFixed(3)}); CR-SEED-USB-RIGHT-ANGLE (G320, G321)`
  const vol = (part: string, b: ReturnType<typeof place>, source: string): MechanicalVolume => ({
    name: `Seed USB-C right-angle plug, cable ${turn}: ${part}`, polygon: rect(b.xMin, b.xMax, b.yMin, b.yMax), zMin: b.zMin, zMax: b.zMax, permits: [], source: `${source}; ${at}`,
  })
  if (axisOf(turn) === axisOf(f.height)) {
    const u = RIGHT_ANGLE_PLUG.upDown
    const d = RIGHT_ANGLE_PLUG.fitted.headDepth
    const centre = d - u.relief.fromHeadEnd
    const front = u.hoodAlongExit - u.axisToBack
    const half = u.relief.section / 2
    return [
      vol("head", place(f, turn, f.width, { out: [0, d], exit: [-u.axisToBack, front], across: [-u.hoodWidth / 2, u.hoodWidth / 2] }), `up/down-exit hood: ${RIGHT_ANGLE_PLUG.fitted.source}; ${u.source}`),
      vol("strain relief", place(f, turn, f.width, { out: [centre - half, centre + half], exit: [front, front + u.relief.length], across: [-half, half] }), `up/down-exit strain relief: ${RIGHT_ANGLE_PLUG.fitted.source}; ${u.source}`),
    ]
  }
  const l = RIGHT_ANGLE_PLUG.leftRight
  return [vol("head and strain relief", place(f, turn, f.height, { out: [0, RIGHT_ANGLE_PLUG.fitted.headDepth], exit: [-l.backFromAxis, l.toReliefEnd], across: [-l.thickness / 2, l.thickness / 2] }), `left/right-exit envelope: ${RIGHT_ANGLE_PLUG.fitted.source}; ${l.source}`)]
}

function insideOutline(p: Point): boolean {
  let inside = false
  for (let i = 0, j = MAIN_OUTLINE.length - 1; i < MAIN_OUTLINE.length; j = i++) {
    const a = MAIN_OUTLINE[i]
    const b = MAIN_OUTLINE[j]
    if (a === undefined || b === undefined) throw new Error("usb-plug.ts: MAIN_OUTLINE has a missing point")
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/**
 * Why the main board blocks the cable turned `turn`, or undefined if it does not: a volume that rises past the board's
 * underside where the board is over it (its plan's centre or a corner inside MAIN_OUTLINE) would have to pass through
 * the board, so that plug cannot be seated.
 */
export function boardBlocks(j1: SocketPose, turn: BoxDirection): string | undefined {
  const under = BOX.z.underside.value
  for (const v of rightAnglePlugEnvelope(j1, turn)) {
    if (v.zMax <= under) continue
    const xs = v.polygon.map((p) => p.x)
    const ys = v.polygon.map((p) => p.y)
    const c = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }
    if ([c, ...v.polygon].some(insideOutline)) {
      return `the "${v.name}" volume reaches z ${v.zMax.toFixed(3)}, ${(v.zMax - under).toFixed(3)} above the main board's underside (z ${under}) under the board at plan (${c.x.toFixed(2)}, ${c.y.toFixed(2)}), so a plug turned ${turn} would have to pass through the board`
    }
  }
  return undefined
}

/** The right-angle plug's volumes turned `turn`; refuses a turn the main board blocks, naming the figures. */
export function rightAnglePlugVolumes(j1: SocketPose, turn: BoxDirection): readonly MechanicalVolume[] {
  const blocked = boardBlocks(j1, turn)
  if (blocked !== undefined) throw new Error(`usb-plug.ts: cable turn ${turn} is not possible at J1 (${j1.x}, ${j1.y}, ${j1.rotation}): ${blocked}`)
  return rightAnglePlugEnvelope(j1, turn)
}

/** Every turn the main board does not block, with its volumes. Which one is fitted is the owner's (CR-SEED-USB-RIGHT-ANGLE). */
export function seedUsbPlugOptions(j1: SocketPose): Readonly<Partial<Record<BoxDirection, readonly MechanicalVolume[]>>> {
  return Object.fromEntries(cableTurns(j1).filter((t) => boardBlocks(j1, t) === undefined).map((t) => [t, rightAnglePlugVolumes(j1, t)]))
}
