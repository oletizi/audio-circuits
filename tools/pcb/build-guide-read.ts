/**
 * THE BOARD, READ FOR SOMEONE WHO IS ABOUT TO POPULATE IT.
 *
 * Everything a build guide says about where a part goes and which way round it
 * faces is a MEASUREMENT off the fabricated board, taken here, so the guide is
 * regenerated rather than transcribed. `CLAUDE.md` is explicit about why: a
 * figure written into prose is a transcription with a date on it, and this
 * board has already moved once under the owner's hand.
 *
 * **WHICH WAY ROUND A PART GOES IS TAKEN FROM THE MARK THE BUILDER CAN
 * ACTUALLY SEE, and from two independent marks rather than one.** A polarised
 * part carries a `+` on the front silkscreen - two 0.5 mm strokes crossing -
 * and its positive pad is drawn as a square rather than a circle. This module
 * finds both and REFUSES when they disagree, because the thing being prevented
 * is a guide that confidently names the wrong end. Neither is the KiCad
 * convention asserted from memory: the glyph and the pad shape are both in the
 * board file the fabricator was sent.
 *
 * **THE FRAME IS THE PLOT'S FRAME AND NOTHING ELSE.** Board x increases to the
 * right and board y increases DOWNWARD, which is how `kicad-cli` plots the
 * front of the board and how the silkscreen text reads upright. Every
 * direction this module reports is in that frame, so "the + end is at the
 * bottom" means what it says when the guide and the plot are side by side.
 *
 * Nothing here decides what a part IS - see `./build-guide-parts.ts` for the
 * footprint families and the order they are fitted in - and nothing here
 * formats anything.
 */
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import type { SNode } from "../../lib/kicad/sexpr.ts"
import { toBoard } from "./pour-geometry.ts"
import type { Pt } from "./pour-geometry.ts"
import type { Bounds } from "./resolve-intent-zones.ts"

/**
 * The longest a stroke of the silkscreen `+` can be, in mm.
 *
 * **IT IS A BOUND AND NOT A FIGURE, because the glyph scales with the body.**
 * KiCad's generator draws it at 0.5 mm on a 5 mm can and 0.63 mm on a 6.3 mm
 * one, and pinning the figure at 0.5 found the `+` on three of this board's
 * four electrolytics and refused the fourth. What identifies the glyph is not
 * its size: it is two strokes of EQUAL length, at right angles, crossing at
 * their midpoints. A radial can's shaded half is drawn from dozens of strokes
 * in this length range and not one pair of them is perpendicular.
 */
const PLUS_STROKE_MAX_MM = 1.2
/** How far two measured lengths may differ and still be the same nominal figure. */
const EPS = 1e-3

/** Pad shapes KiCad draws with corners. Pin 1 is the cornered pad among round ones. */
const CORNERED = new Set(["rect", "roundrect", "custom", "trapezoid"])

export class BuildGuideRefusal extends Error {
  constructor(message: string) {
    super(message)
    this.name = "BuildGuideRefusal"
  }
}

export interface GuidePad {
  readonly number: string
  /** `circle`, `rect`, `roundrect`, `oval`. A pad drawn unlike its neighbours is how pin 1 is marked. */
  readonly shape: string
  /** The net this pad sits on, as the board names it, or null for an unconnected or non-plated hole. */
  readonly net: string | null
  readonly centre: Pt
  /** The pad's drawn size, in mm. With `pad_to_mask_clearance` it gives the solder-mask opening. */
  readonly sizeMm: readonly [number, number]
  /** The hole through the pad, in mm, or null for a pad with no hole. */
  readonly drillMm: number | null
  /** The layers the pad is on, as the board spells them: `*.Cu`, `*.Mask`, `F.Cu`. */
  readonly layers: readonly string[]
}

export interface GuidePart {
  readonly ref: string
  readonly value: string
  /** `Library:Footprint`, as the board carries it. */
  readonly library: string
  readonly origin: Pt
  readonly pads: readonly GuidePad[]
  /**
   * The pad drawn differently from every other pad of this part - KiCad's pin-1
   * mark - or null when the part's pads are all the same shape.
   */
  readonly keyedPad: string | null
  /** The pad the silkscreen `+` sits nearest, or null when the part carries no `+`. */
  readonly plusPad: string | null
}

export interface GuideBoard {
  readonly outline: Bounds
  readonly parts: readonly GuidePart[]
  /**
   * `(pad_to_mask_clearance ...)` from the board's setup: how far the solder
   * mask is pulled back from every pad edge. Read and never defaulted - a
   * guessed zero here would turn "the mask opening is the hole" into a claim
   * about a board nobody measured.
   */
  readonly padToMaskClearanceMm: number
}

function num(atom: string | undefined, what: string, where: string): number {
  const value = Number(atom)
  if (atom === undefined || !Number.isFinite(value)) {
    throw new BuildGuideRefusal(`${where}: ${what} is "${atom}", which is not a number.`)
  }
  return value
}

function propertyOf(footprint: SNode, name: string): string | null {
  const found = footprint.nodes.find((n) => n.name === "property" && n.atoms[0] === name)
  const value = found?.atoms[1]
  return value === undefined ? null : String(value)
}

/** The Edge.Cuts rectangle. A board drawn with anything else is refused rather than guessed at. */
export function guideOutline(root: SNode, where: string): Bounds {
  const rects = children(root, "gr_rect").filter((r) => child(r, "layer")?.atoms[0] === "Edge.Cuts")
  const otherEdge = ["gr_line", "gr_arc", "gr_poly", "gr_circle"].flatMap((name) =>
    children(root, name).filter((n) => child(n, "layer")?.atoms[0] === "Edge.Cuts"),
  )
  if (rects.length !== 1 || otherEdge.length > 0) {
    throw new BuildGuideRefusal(
      `${where}: the outline is ${rects.length} Edge.Cuts rectangle(s) and ${otherEdge.length} other Edge.Cuts ` +
        "shape(s). This reader states a board's size and its corners from one rectangle; a cut-out or a rounded " +
        "outline would be reported as the rectangle it is not. Describe the outline by hand rather than widening " +
        "this.",
    )
  }
  const start = child(rects[0], "start")
  const end = child(rects[0], "end")
  if (start === undefined || end === undefined) {
    throw new BuildGuideRefusal(`${where}: the Edge.Cuts rectangle has no (start ...) or (end ...).`)
  }
  const xs = [num(start.atoms[0], "outline x0", where), num(end.atoms[0], "outline x1", where)]
  const ys = [num(start.atoms[1], "outline y0", where), num(end.atoms[1], "outline y1", where)]
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
}

function padsOf(footprint: SNode, origin: Pt, degrees: number, where: string): readonly GuidePad[] {
  const out: GuidePad[] = []
  for (const pad of children(footprint, "pad")) {
    const at = child(pad, "at")
    if (at === undefined) throw new BuildGuideRefusal(`${where}: a pad has no (at ...).`)
    const net = child(pad, "net")
    // KiCad 10 writes a pad's net as `(net "GND")` and earlier versions wrote
    // `(net 3 "GND")`. Taking the SECOND atom when there is one and the first
    // otherwise reads the name under both spellings, which matters because the
    // board this guide describes was saved by 10 and the fixtures are hand-written.
    const name = net?.atoms[1] ?? net?.atoms[0]
    const size = child(pad, "size")
    if (size === undefined) throw new BuildGuideRefusal(`${where}: a pad has no (size ...).`)
    const drill = child(pad, "drill")?.atoms[0]
    out.push({
      number: String(pad.atoms[0] ?? ""),
      shape: String(pad.atoms[2] ?? ""),
      net: name === undefined ? null : String(name),
      centre: toBoard([num(at.atoms[0], "pad x", where), num(at.atoms[1], "pad y", where)], origin, degrees),
      sizeMm: [num(size.atoms[0], "pad width", where), num(size.atoms[1], "pad height", where)],
      drillMm: drill === undefined ? null : num(drill, "pad drill", where),
      layers: (child(pad, "layers")?.atoms ?? []).map(String),
    })
  }
  return out
}

/**
 * The one pad drawn with corners while every other pad of the part is round -
 * the mark a builder reads as pin 1.
 *
 * **COUNTING WHICH SHAPE IS RARE DOES NOT WORK AND WAS THE FIRST ATTEMPT.** On
 * a two-pad part each shape occurs exactly once, so "the pad whose shape no
 * other pad shares" matches BOTH pads and names neither; every electrolytic on
 * this board came back unmarked. Cornered-among-round is the rule KiCad
 * actually draws and it does not depend on how many pads there are.
 */
function keyedPadOf(pads: readonly GuidePad[]): string | null {
  if (pads.length < 2) return null
  const cornered = pads.filter((p) => CORNERED.has(p.shape))
  return cornered.length === 1 ? cornered[0].number : null
}

interface Stroke {
  readonly a: Pt
  readonly b: Pt
}

function silkStrokes(footprint: SNode, origin: Pt, degrees: number, where: string): readonly Stroke[] {
  const out: Stroke[] = []
  for (const line of children(footprint, "fp_line")) {
    if (child(line, "layer")?.atoms[0] !== "F.SilkS") continue
    const start = child(line, "start")
    const end = child(line, "end")
    if (start === undefined || end === undefined) continue
    out.push({
      a: toBoard([num(start.atoms[0], "silk x", where), num(start.atoms[1], "silk y", where)], origin, degrees),
      b: toBoard([num(end.atoms[0], "silk x", where), num(end.atoms[1], "silk y", where)], origin, degrees),
    })
  }
  return out
}

const midpoint = (s: Stroke): Pt => [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]
const length = (s: Stroke): number => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1])
const distance = (p: Pt, q: Pt): number => Math.hypot(p[0] - q[0], p[1] - q[1])

/** Whether two strokes meet at right angles, by the dot product of their directions. */
function perpendicular(a: Stroke, b: Stroke): boolean {
  const u: Pt = [a.b[0] - a.a[0], a.b[1] - a.a[1]]
  const v: Pt = [b.b[0] - b.a[0], b.b[1] - b.a[1]]
  const lu = Math.hypot(u[0], u[1])
  const lv = Math.hypot(v[0], v[1])
  if (lu < EPS || lv < EPS) return false
  return Math.abs((u[0] * v[0] + u[1] * v[1]) / (lu * lv)) < EPS
}

/**
 * The pad nearest the silkscreen `+`, or null when the part carries none.
 *
 * The glyph is two strokes of equal length, at right angles, crossing at their
 * midpoints - see `PLUS_STROKE_MAX_MM` for why the length is a bound rather
 * than a figure. Two glyphs on one part is refused: a guide that picked one of
 * them would be choosing an end rather than reading it.
 */
function plusPadOf(footprint: SNode, pads: readonly GuidePad[], origin: Pt, degrees: number, where: string): string | null {
  const strokes = silkStrokes(footprint, origin, degrees, where).filter((s) => length(s) <= PLUS_STROKE_MAX_MM)
  const centres: Pt[] = []
  for (let i = 0; i < strokes.length; i++) {
    for (let j = i + 1; j < strokes.length; j++) {
      if (Math.abs(length(strokes[i]) - length(strokes[j])) > EPS) continue
      if (!perpendicular(strokes[i], strokes[j])) continue
      if (distance(midpoint(strokes[i]), midpoint(strokes[j])) > EPS) continue
      centres.push(midpoint(strokes[i]))
    }
  }
  if (centres.length === 0) return null
  if (centres.length > 1) {
    throw new BuildGuideRefusal(
      `${where}: ${centres.length} silkscreen "+" glyphs were found on one footprint. A build guide names ONE ` +
        "positive end; naming one of several would be a choice rather than a reading.",
    )
  }
  const sorted = [...pads].sort((a, b) => distance(a.centre, centres[0]) - distance(b.centre, centres[0]))
  return sorted[0].number
}

export function readGuideBoard(boardText: string, where: string): GuideBoard {
  const root = parseSexpr(boardText)
  const parts: GuidePart[] = []
  for (const footprint of children(root, "footprint")) {
    const ref = propertyOf(footprint, "Reference")
    if (ref === null || ref === "") {
      throw new BuildGuideRefusal(`${where}: a footprint has no Reference. A guide names parts by designator.`)
    }
    const partWhere = `${where}: ${ref}`
    const at = child(footprint, "at")
    if (at === undefined) throw new BuildGuideRefusal(`${partWhere} has no (at ...).`)
    const origin: Pt = [num(at.atoms[0], "footprint x", partWhere), num(at.atoms[1], "footprint y", partWhere)]
    const degrees = at.atoms[2] === undefined ? 0 : num(at.atoms[2], "footprint rotation", partWhere)
    const layer = child(footprint, "layer")?.atoms[0]
    if (layer !== "F.Cu") {
      throw new BuildGuideRefusal(
        `${partWhere} is on layer "${layer}". Every part on this board is fitted from the front; a back-side ` +
          "footprint is stored mirrored and this reader would report its ends the wrong way round.",
      )
    }
    const pads = padsOf(footprint, origin, degrees, partWhere)
    const keyedPad = keyedPadOf(pads)
    const plusPad = plusPadOf(footprint, pads, origin, degrees, partWhere)
    if (plusPad !== null && keyedPad !== null && plusPad !== keyedPad) {
      throw new BuildGuideRefusal(
        `${partWhere}: the silkscreen "+" is nearest pad ${plusPad} but pad ${keyedPad} is the one drawn ` +
          "differently from its neighbours. The two marks a builder would read disagree, so neither is reported.",
      )
    }
    parts.push({
      ref,
      value: propertyOf(footprint, "Value") ?? "",
      library: String(footprint.atoms[0] ?? ""),
      origin,
      pads,
      keyedPad,
      plusPad,
    })
  }
  const setup = child(root, "setup")
  const clearance = setup === undefined ? undefined : child(setup, "pad_to_mask_clearance")?.atoms[0]
  if (clearance === undefined) {
    throw new BuildGuideRefusal(
      `${where}: the board's (setup ...) carries no (pad_to_mask_clearance ...). The solder-mask opening around ` +
        "a pad is its size plus twice that figure, and a guide that assumed zero would be describing a mask " +
        "nobody measured.",
    )
  }
  return {
    outline: guideOutline(root, where),
    parts,
    padToMaskClearanceMm: num(clearance, "pad_to_mask_clearance", where),
  }
}

/** Every (ref, pad) on a net, as the board names it. */
export function netMembers(board: GuideBoard, net: string): readonly string[] {
  return board.parts
    .flatMap((p) => p.pads.filter((pad) => pad.net === net).map((pad) => `${p.ref}.${pad.number}`))
    .sort((a, b) => a.localeCompare(b))
}
