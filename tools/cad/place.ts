/**
 * Where the board and its parts sit in the enclosure.
 *
 * Frames. BOARD frame: the frame `kicad-cli pcb export step` writes (X = KiCad x,
 * Y = -KiCad y, Z up through the board from B.Cu to F.Cu). ENCLOSURE frame: tools/cad/enclosure.ts
 * (X short axis, Y long axis, Z from the lid (0) to the face). A pose is a proper rotation and
 * an offset taking board-frame points to enclosure-frame points.
 *
 * The board's face side is the side its pots are on. With the face side on B.Cu the board is
 * turned over about the long (Y) axis, so board +X is enclosure -X, as
 * docs/soundsketch/scripts/drill-check.py also maps it (KiCad x and y both negated: a 180 degree
 * rotation in KiCad's plane, so each part of a left/right pair finds its own hole).
 *
 * The assembled pose (spec, "How the board sits") puts each NMJ6HCD2's plug axis on its side
 * hole's axis and its body front toward its side wall's inner face; `boardPose` fits the board's
 * offset to all four at once by least squares and returns each jack's residual, and never picks
 * one jack. This pose is a starting point, not the build: the top controls are fixed first and
 * locate the board across the face (owner, docs/known-gaps.md G352), which is the face-part fit
 * (fit-face.ts) applied on top of it; the board's height stays the jack-axis height, which the
 * spec records as open.
 */
import { GENERATED } from "./generated.ts"
import type { Transform, Vec3 } from "./geometry.ts"
import { placeHole, type EnclosureSpec } from "./enclosure.ts"
import { libraryToStored, toBoard, type BoardFootprint, type Layer } from "./board.ts"
import type { Side, TemplateHole } from "./template.ts"

export type Mat3 = readonly [Vec3, Vec3, Vec3]

/** How a model sits on its footprint, in KiCad's model transform, in the footprint's LIBRARY frame. */
export interface Placement {
  readonly footprint: string
  readonly transform: Transform
  /** The part passes through a face hole (pots, toggles, LEDs): it is turned to the face side and must find its hole. */
  readonly throughFace: boolean
  readonly cite: string
  /**
   * A part seated by its pins on its pads under an owner decision, where its axis then lands off
   * the axis its footprint draws: the decision (cited in the part set, tools/cad/part-set.ts) and
   * the transform that would put the axis on the footprint's own axis, so the fit can carry the
   * face hole by the same displacement (G353).
   */
  readonly onPads?: { readonly decision: string; readonly footprintAxis: Transform }
}

const ONE: Vec3 = [1, 1, 1]

export const PLACEMENTS: Readonly<Record<string, Placement>> = {
  "alpha-rv16af41-15r1": {
    footprint: "CustomFootprints:Pot_RightAngle_LongPin_16mm",
    throughFace: true,
    transform: { offset: [0, 17.3, 0], rotate: [0, 0, 0], scale: ONE },
    cite: "Seated by its pins (owner decision G353, docs/known-gaps.md): the fork's footprint (stored on B.Cu) has its pad row at stored y 1.3 and draws the shaft circle at stored (0, 16), 14.7 from the row; Alpha p.3 puts the pins 16 from the shaft axis, and the model's origin is on that axis with its pins 16 from it (generated-parts.ts, axis_to_terminal_row), so offset model-Y 1.3 + 16 = 17.3 puts the pins straight into their pads and the shaft 1.3 beyond the footprint's circle. The face hole moves with the shaft (the fit's axis-to-hole rows propose it); the pins are not bent.",
    onPads: { decision: "G353", footprintAxis: { offset: [0, 16, 0], rotate: [0, 0, 0], scale: ONE } },
  },
  "dailywell-1ms3t2b1m1": {
    footprint: "CustomFootprints:SW_Toggle_SPDT_lugs",
    throughFace: true,
    transform: { offset: [0, 0, 0], rotate: [0, 0, 0], scale: ONE },
    cite: "Footprint: bushing circle and centre lug at (0, 0), the lug row along X, each oval slot 1.0 along the row and 2.3 across it; model: origin on the bushing axis at the epoxy face, the lug row along X, each blade's 2.03 width across the row (Dailywell 1M p.3 bottom view; tools/cad/py/gen/dailywell_1ms3t2b1m1.py).",
  },
  "led-5mm-kingbright-wp7113id-standin": {
    footprint: "Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical",
    throughFace: true,
    transform: { offset: [0, -1.27, 0], rotate: [0, 0, 0], scale: ONE },
    cite: "KiCad PinHeader_1x02: pad 1 at (0, 0), pad 2 at library (0, 2.54); pad 1 is the LED's GND (cathode) on the fork board; the model's cathode lead is at model +Y 1.27, so offset -1.27 puts it on pad 1 and the lens axis between the pads.",
  },
  "neutrik-nmj6hcd2": {
    footprint: "NMJ6HCD2:NEUTRIK_NMJ6HCD2",
    throughFace: false,
    transform: { offset: [10.35, 0, 0], rotate: [-90, 0, -90], scale: ONE },
    cite: "cad/models/vendor.json transform (rotate X -90) then Z -90 to turn the plug axis to footprint +X; Neutrik's STEP then has its body front face at x 0 and its pin rows at x -4.00, -10.35, -16.70 (measured), so offset 10.35 centres the pins on the footprint's pads (x -6.35, 0, 6.35) and puts the body front face at x 10.35, where the footprint's F.SilkS outline ends.",
  },
  "sullins-pptc201lfbn": {
    footprint: "GuitarPedal125B:PinSocket1x20_P2.54mm_Vertical_JLCPCB",
    throughFace: false,
    transform: { offset: [0, 0, 0], rotate: [0, 0, 0], scale: ONE },
    cite: "Footprint pads along X from -24.13 (pad 1) to 24.13; model: origin at the row centre on the board surface, pin 1 at X -24.13 (generated-parts.ts).",
  },
}

export function placementFor(model: string, footprint: string, ref: string): Placement {
  const p = PLACEMENTS[model]
  if (p === undefined) throw new Error(`${ref}: no placement for model "${model}" on a footprint; add one to PLACEMENTS in tools/cad/place.ts, citing what puts the model on the pads`)
  if (p.footprint !== footprint) throw new Error(`${ref}: the placement of "${model}" is for footprint ${p.footprint}, but ${ref} is ${footprint}; add a placement for this footprint`)
  return p
}

/** The board-frame XY of a placed model's origin (on its axis for every axial part here). */
export function modelOriginOnBoard(fp: BoardFootprint, t: Transform): [number, number] {
  const [sx, sy] = libraryToStored(fp.layer, t.offset[0], -t.offset[1])
  const [x, y] = toBoard(fp, sx, sy)
  return [x, -y]
}

/**
 * The side a through-hole part sits on: the face side when its hole is in the face (side A),
 * whatever layer its footprint is on (the toggles); otherwise its footprint's layer.
 */
export function mountingSide(ref: string, footprintLayer: Layer, hole: TemplateHole | null, faceSide: Layer): { side: Layer; differsFromLayer: boolean } {
  if (ref.trim() === "") throw new Error("mountingSide needs the part's reference")
  const side = hole !== null && hole.side === "A" ? faceSide : footprintLayer
  return { side, differsFromLayer: side !== footprintLayer }
}

/** The face-side holes, and the one (if any) whose radius contains a point in the enclosure's XY. */
export function faceHoleAt(spec: EnclosureSpec, holes: readonly TemplateHole[], X: number, Y: number): TemplateHole | null {
  let best: { h: TemplateHole; d: number } | null = null
  for (const h of holes.filter((x) => x.side === "A")) {
    const o = placeHole(spec, h).origin
    const d = Math.hypot(o[0] - X, o[1] - Y)
    if (d <= h.dia / 2 && (best === null || d < best.d)) best = { h, d }
  }
  return best?.h ?? null
}

export interface MissedHole {
  readonly ref: string
  /** Template line of the nearest face hole, and the axis-to-centre distance to it. */
  readonly nearestHole: number
  readonly distanceMm: number
}

export interface FacePlacement {
  /** Reference -> the template line of the face hole its axis passes through. */
  readonly faceHoles: Readonly<Record<string, number>>
  /** Face parts whose axis falls in no face hole: a drill (or layout) result, listed rather than refused. */
  readonly missedHoles: readonly MissedHole[]
  /** Face parts whose footprint is on the other layer: they are turned over to the face side. */
  readonly layerOverrides: readonly string[]
}

/**
 * Where every through-face part (pots, toggles, LEDs: `throughFace` placements) meets the face.
 * A part whose axis lands in no hole is NOT refused and NOT left on its footprint's layer: it is
 * listed in `missedHoles` with its nearest hole, and still turned to the face side, because the
 * board says it goes through the face and a missed hole is exactly what the owner must see.
 */
export function facePlacement(spec: EnclosureSpec, holes: readonly TemplateHole[], pose: BoardPose, parts: readonly { fp: BoardFootprint; placement: Placement }[], faceSide: Layer): FacePlacement {
  const faceHoles: Record<string, number> = {}
  const missedHoles: MissedHole[] = []
  const layerOverrides: string[] = []
  const face = holes.filter((h) => h.side === "A")
  for (const { fp, placement } of parts) {
    if (!placement.throughFace) continue
    const at = applyPose(pose, [...modelOriginOnBoard(fp, placement.transform), 0])
    let hole = faceHoleAt(spec, holes, at[0], at[1])
    if (hole === null) {
      const nearest = face
        .map((h) => ({ h, d: Math.hypot(placeHole(spec, h).origin[0] - at[0], placeHole(spec, h).origin[1] - at[1]) }))
        .sort((a, b) => a.d - b.d)[0]
      if (nearest === undefined) throw new Error(`${fp.ref} goes through the face but the template has no face (side A) holes`)
      missedHoles.push({ ref: fp.ref, nearestHole: nearest.h.line, distanceMm: nearest.d })
      hole = nearest.h
    } else {
      faceHoles[fp.ref] = hole.line
    }
    if (mountingSide(fp.ref, fp.layer, hole, faceSide).differsFromLayer) layerOverrides.push(fp.ref)
  }
  return { faceHoles, missedHoles, layerOverrides }
}

export function faceRotation(faceSide: Layer): Mat3 {
  return faceSide === "F" ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]
}

function vec(f: (i: 0 | 1 | 2) => number): Vec3 {
  return [f(0), f(1), f(2)]
}

export function mul(m: Mat3, v: Vec3): Vec3 {
  return vec((i) => m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2])
}

export interface BoardPose {
  readonly rotation: Mat3
  readonly offset: Vec3
  readonly fits: readonly JackFit[]
}

export function applyPose(p: BoardPose, v: Vec3): Vec3 {
  const r = mul(p.rotation, v)
  return [r[0] + p.offset[0], r[1] + p.offset[1], r[2] + p.offset[2]]
}

/** A jack as it sits on the board: the point where its plug axis meets its body front face, and the axis direction out of the front, in the board frame. */
export interface JackOnBoard {
  readonly ref: string
  readonly front: Vec3
  readonly dir: Vec3
}

/**
 * Where a jack's front meets its axis. `frontX`: the body front face along the footprint's
 * local +X; `seatZ`: the board-frame Z of the seating plane on each side (measured from
 * kicad-cli's export); `axisHeight`: the plug axis above that plane (Neutrik ST-NMJ6HCD2).
 * The axis is on the jack's own side of the board: above F.Cu, or below B.Cu.
 */
export function jackOnBoard(fp: BoardFootprint, frontX: number, seatZ: Readonly<Record<Layer, number>>, axisHeight: number): JackOnBoard {
  const [x0, y0] = toBoard(fp, 0, 0)
  const [x1, y1] = toBoard(fp, frontX, 0)
  const len = Math.hypot(x1 - x0, y1 - y0)
  const z = fp.layer === "F" ? seatZ.F + axisHeight : seatZ.B - axisHeight
  return { ref: fp.ref, front: [x1, -y1, z], dir: [(x1 - x0) / len, -(y1 - y0) / len, 0] }
}

export interface JackFit {
  readonly ref: string
  readonly hole: number
  readonly side: Side
  /** Target minus placed, enclosure frame, mm: X along the axis (front face to wall), Y and Z across it. */
  readonly residual: Vec3
}

/**
 * Half the cavity's width at height Z: tools/cad/py/enclosure.py tapers the cavity by draft_deg
 * from the rim (z = lid_mm) upward. A second statement of that build, so tests/cad/place.test.ts
 * probes the built body at every jack hole's height and holds the two together within 0.01.
 */
export function innerHalfWidth(spec: EnclosureSpec, Z: number): number {
  return spec.outer[0] / 2 - spec.wall_mm - (Z - spec.lid_mm) * Math.tan((spec.draft_deg * Math.PI) / 180)
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/**
 * The board's pose: rotation from the face side, offset fitted by least squares so that each
 * jack's front-axis point lands on its hole's axis (Y, Z) and on the wall's inner face (X, at
 * the hole's height, draft included). `reading` names the spec's wall_origin reading.
 */
export function boardPose(spec: EnclosureSpec, jackHoles: readonly TemplateHole[], jacks: readonly JackOnBoard[], faceSide: Layer, reading?: string): BoardPose {
  if (jacks.length === 0) throw new Error("boardPose needs the jacks: they are what positions the board")
  const R = faceRotation(faceSide)
  const placed = jackHoles.map((h) => ({ h, p: placeHole(spec, h, reading) }))
  for (const { h, p } of placed) {
    if (Math.abs(p.outward[0]) < Math.cos((spec.draft_deg * Math.PI) / 180) - 1e-9) throw new Error(`template line ${h.line} is on side ${h.side}, whose axis is not along X (within the wall draft); only the side walls C and E hold jacks here`)
  }
  const pairs: { j: JackOnBoard; h: TemplateHole; target: Vec3; p: Vec3 }[] = []
  for (const side of ["C", "E"] as const) {
    const out = spec.sides[side].outward
    const js = jacks.filter((j) => dot(mul(R, j.dir), out) > 0.99).map((j) => ({ j, p: mul(R, j.front) })).sort((a, b) => a.p[1] - b.p[1])
    const hs = placed.filter((x) => x.h.side === side).sort((a, b) => a.p.origin[1] - b.p.origin[1])
    if (js.length !== hs.length) {
      throw new Error(`${js.length} jacks face side ${side} (${js.map((x) => x.j.ref).join(", ")}) but the template has ${hs.length} holes there; a jack and its hole must pair one to one`)
    }
    js.forEach((x, i) => {
      const hp = hs[i]!
      const Z = hp.p.origin[2]
      pairs.push({ j: x.j, h: hp.h, p: x.p, target: [Math.sign(out[0]) * innerHalfWidth(spec, Z), hp.p.origin[1], Z] })
    })
  }
  if (pairs.length !== jacks.length) {
    const facing = new Set(pairs.map((x) => x.j.ref))
    throw new Error(`jacks ${jacks.filter((j) => !facing.has(j.ref)).map((j) => j.ref).join(", ")} face neither side wall C nor E under face side ${faceSide}`)
  }
  const offset = vec((i) => pairs.reduce((s, x) => s + x.target[i] - x.p[i], 0) / pairs.length)
  const fits = pairs.map((x) => ({
    ref: x.j.ref,
    hole: x.h.line,
    side: x.h.side,
    residual: vec((i) => x.target[i] - (x.p[i] + offset[i])),
  }))
  return { rotation: R, offset, fits }
}

function datum(model: string, name: string): number {
  const d = GENERATED.find((g) => g.name === model)?.datums.find((x) => x.name === name)
  if (d === undefined) throw new Error(`generated model "${model}" has no datum "${name}"; record it in tools/cad/generated-parts.ts`)
  return d.mm
}

/**
 * A module stacked on sockets (the Daisy Seed on J6 + J7), in the board frame: origin midway
 * between the sockets' origins, model +Y toward the `plusY` pad, model +Z away from the board
 * on the sockets' side. Its underside sits on the sockets' top, raised by however much its pins
 * are longer than the sockets' insertion depth (both datasheet datums): a pin cannot go
 * deeper than the socket takes it.
 */
export function stackedPose(sockets: readonly BoardFootprint[], socketModel: string, model: string, plusY: { fp: BoardFootprint; pad: string }, seatZ: Readonly<Record<Layer, number>>): { rotation: Mat3; offset: Vec3; underside: number } {
  if (sockets.length === 0) throw new Error(`stacked ${model} sits on no sockets`)
  const layer = sockets[0]!.layer
  if (sockets.some((s) => s.layer !== layer)) throw new Error(`stacked ${model}: its sockets ${sockets.map((s) => s.ref).join(", ")} are not all on one side`)
  const cx = sockets.reduce((s, f) => s + f.x, 0) / sockets.length
  const cy = sockets.reduce((s, f) => s + f.y, 0) / sockets.length
  const pad = plusY.fp.pads.find((p) => p.number === plusY.pad)
  if (pad === undefined) throw new Error(`stacked ${model}: ${plusY.fp.ref} has no pad ${plusY.pad}`)
  const [px, py] = toBoard(plusY.fp, pad.x, pad.y)
  const [ax, ay] = toBoard(sockets[0]!, 1, 0)
  const row: [number, number] = [ax - sockets[0]!.x, -(ay - sockets[0]!.y)]
  const toward = (px - cx) * row[0] + -(py - cy) * row[1]
  const y: Vec3 = [Math.sign(toward) * row[0], Math.sign(toward) * row[1], 0]
  const z: Vec3 = layer === "F" ? [0, 0, 1] : [0, 0, -1]
  const x: Vec3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]
  const rise = datum(socketModel, "insulator_height") + Math.max(0, datum(model, "pin_len_below") - datum(socketModel, "insertion_depth"))
  const underside = layer === "F" ? seatZ.F + rise : seatZ.B - rise
  // columns are the model axes in the board frame
  const rotation: Mat3 = [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]]
  return { rotation, offset: [cx, -cy, underside], underside }
}
