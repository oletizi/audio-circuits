/**
 * Pad copper in the box's plan, read from the footprint files on disk and placed with a pose (`./pose.ts`), and the
 * plan geometry the control-position clearances (`./control-clearances.ts`) judge it by. Nothing is transcribed: each
 * pad's shape, size, angle and position are the footprint file's.
 *
 * SHAPES. A circle and an oval are held EXACTLY, as a core segment (a point for a circle) and a radius: the copper is
 * every point within the radius of the segment. Their outline (`poly`, a circumscribed 32-gon or stadium) is kept for
 * bounding boxes and for the overlap depth only. A rect and a roundrect are the rectangle (the roundrect's corners
 * rounded off are taken as copper, so a gap is never overstated). Any other shape refuses by name. An `np_thru_hole`
 * pad has no copper and is not returned.
 *
 * GAPS (`copperGap`): between two round pads, the distance between their cores less both radii; between a round pad and
 * a polygon, the distance from its core to the polygon less its radius; between two polygons, the least
 * vertex-to-edge distance both ways. Exact where they do not meet: a margin at a limit (G331's front pots are 1.000
 * from J2's pads) is not lost to an outline's chord error. Outlines that meet return a negative figure, the deepest a
 * vertex of either outline goes inside the other (a lower bound on the overlap). The polygon measure is the small-pots
 * round's (docs/h7-seed-prototype/front-row-moved/geom.ts), restated so the layout data does not import a drawing.
 */
import fs from "node:fs"
import { child, children, parseSexpr } from "../../../lib/kicad/sexpr.ts"
import { placeLocal, type Point, type Pose, type Rect } from "./pose.ts"

export interface Copper {
  readonly poly: readonly Point[]
  readonly box: Rect
  /** A round pad exactly: every point within `r` of the segment a-b (a = b for a circle). */
  readonly round?: { readonly a: Point; readonly b: Point; readonly r: number }
}

export interface PlacedPad {
  readonly ref: string
  readonly pad: string
  readonly at: Point
  readonly copper: Copper
}

const N = 32

export const boxOf = (pts: readonly Point[]): Rect => ({
  xMin: Math.min(...pts.map((p) => p.x)), xMax: Math.max(...pts.map((p) => p.x)),
  yMin: Math.min(...pts.map((p) => p.y)), yMax: Math.max(...pts.map((p) => p.y)),
})
export const copperOf = (poly: readonly Point[]): Copper => ({ poly, box: boxOf(poly) })
export const rectCopper = (r: Rect): Copper => copperOf([{ x: r.xMin, y: r.yMin }, { x: r.xMax, y: r.yMin }, { x: r.xMax, y: r.yMax }, { x: r.xMin, y: r.yMax }])

function num(raw: string | undefined, what: string, file: string): number {
  const v = raw === undefined ? NaN : Number(raw)
  if (!Number.isFinite(v)) throw new Error(`${file}: ${what} is not a number (${String(raw)}); the footprint file is not as pad-copper.ts expects`)
  return v
}

/** A round pad's core in its own frame: the segment its radius sweeps, or undefined for a polygon pad. */
function roundCore(shape: string, w: number, h: number): { readonly a: Point; readonly b: Point; readonly r: number } | undefined {
  if (shape === "circle") return { a: { x: 0, y: 0 }, b: { x: 0, y: 0 }, r: w / 2 }
  if (shape !== "oval") return undefined
  const r = Math.min(w, h) / 2
  const half = (Math.max(w, h) - 2 * r) / 2
  return w >= h ? { a: { x: -half, y: 0 }, b: { x: half, y: 0 }, r } : { a: { x: 0, y: -half }, b: { x: 0, y: half }, r }
}

/** A pad's outline in its own frame (centre at the origin, before its angle). */
function shapeOutline(shape: string, w: number, h: number, where: string): readonly Point[] {
  if (shape === "rect" || shape === "roundrect") return [{ x: -w / 2, y: -h / 2 }, { x: w / 2, y: -h / 2 }, { x: w / 2, y: h / 2 }, { x: -w / 2, y: h / 2 }]
  if (shape === "circle") {
    const r = w / 2 / Math.cos(Math.PI / N)
    return Array.from({ length: N }, (_, i) => ({ x: r * Math.cos((2 * Math.PI * i) / N), y: r * Math.sin((2 * Math.PI * i) / N) }))
  }
  if (shape === "oval") {
    const long = Math.max(w, h)
    const rad = Math.min(w, h) / 2
    const half = (long - 2 * rad) / 2
    const ro = rad / Math.cos(Math.PI / N)
    const pts: Point[] = []
    for (let i = 0; i <= N / 2; i++) { const a = -Math.PI / 2 + (Math.PI * i) / (N / 2); pts.push({ x: half + ro * Math.cos(a), y: ro * Math.sin(a) }) }
    for (let i = 0; i <= N / 2; i++) { const a = Math.PI / 2 + (Math.PI * i) / (N / 2); pts.push({ x: -half + ro * Math.cos(a), y: ro * Math.sin(a) }) }
    return w >= h ? pts : pts.map((p) => ({ x: p.y, y: p.x }))
  }
  throw new Error(`${where}: pad shape "${shape}" is not one pad-copper.ts outlines (circle, oval, rect, roundrect); add it here rather than guess its copper`)
}

/** KiCad's angle, counter-clockwise seen from above with y down the screen (`./pose.ts`). */
const turn = (p: Point, deg: number): Point => {
  const a = (deg * Math.PI) / 180
  return { x: p.x * Math.cos(a) + p.y * Math.sin(a), y: -p.x * Math.sin(a) + p.y * Math.cos(a) }
}

/** Every copper pad of the footprint file, placed with `pose` and named for `ref`. */
export function placedPads(ref: string, file: string, pose: Pose): readonly PlacedPad[] {
  if (!fs.existsSync(file)) throw new Error(`${ref}: footprint file ${file} does not exist; resolve it with footprintFilePath`)
  const out: PlacedPad[] = []
  for (const p of children(parseSexpr(fs.readFileSync(file, "utf8")), "pad")) {
    const [number, type, shape] = p.atoms
    if (type === "np_thru_hole") continue
    const where = `${file} pad "${String(number)}"`
    if (number === undefined || type === undefined || shape === undefined) throw new Error(`${where}: a pad without a number, type or shape`)
    const at = child(p, "at")
    const size = child(p, "size")
    const centre = { x: num(at?.atoms[0], "(pad at) x", file), y: num(at?.atoms[1], "(pad at) y", file) }
    const angle = at?.atoms[2] === undefined ? 0 : num(at.atoms[2], "(pad at) angle", file)
    const w = num(size?.atoms[0], "(pad size) w", file)
    const h = num(size?.atoms[1], "(pad size) h", file)
    const place = (q: Point): Point => { const t = turn(q, angle); return placeLocal(pose, { x: centre.x + t.x, y: centre.y + t.y }) }
    const poly = shapeOutline(shape, w, h, where).map(place)
    const core = roundCore(shape, w, h)
    const copper = core === undefined ? copperOf(poly) : { ...copperOf(poly), round: { a: place(core.a), b: place(core.b), r: core.r } }
    out.push({ ref, pad: number, at: placeLocal(pose, centre), copper })
  }
  return out
}

function segDist(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = dx * dx + dy * dy
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** The least distance from `p` to the closed ring `poly`'s edges. */
export function edgeDist(p: Point, poly: readonly Point[]): number {
  let d = Infinity
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a !== undefined && b !== undefined) d = Math.min(d, segDist(p, a, b))
  }
  return d
}

function insidePoly(p: Point, poly: readonly Point[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a === undefined || b === undefined) continue
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

const cross = (a: Point, b: Point, c: Point): number => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)

function edgesCross(p: readonly Point[], q: readonly Point[]): boolean {
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i]
    const b = p[j]
    if (a === undefined || b === undefined) continue
    for (let k = 0, l = q.length - 1; k < q.length; l = k++) {
      const c = q[k]
      const d = q[l]
      if (c === undefined || d === undefined) continue
      if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true
    }
  }
  return false
}

/** Gap between two rectangles, positive apart, 0 or negative when they meet: a cheap lower bound for `copperGap`. */
export function rectGap(a: Rect, b: Rect): number {
  const dx = Math.max(b.xMin - a.xMax, a.xMin - b.xMax)
  const dy = Math.max(b.yMin - a.yMax, a.yMin - b.yMax)
  return dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy)
}

const segsCross = (a: Point, b: Point, c: Point, d: Point): boolean => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0
/** The distance between segments a-b and c-d (0 where they cross). */
function segSegDist(a: Point, b: Point, c: Point, d: Point): number {
  if (segsCross(a, b, c, d)) return 0
  return Math.min(segDist(a, c, d), segDist(b, c, d), segDist(c, a, b), segDist(d, a, b))
}
/** The distance from segment a-b to a closed ring's edges. */
function segRingDist(a: Point, b: Point, ring: readonly Point[]): number {
  let d = Infinity
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const p = ring[i]
    const q = ring[j]
    if (p !== undefined && q !== undefined) d = Math.min(d, segSegDist(a, b, p, q))
  }
  return d
}

/** The gap between two outlines: positive apart, negative (a penetration depth) when they meet. */
export function copperGap(a: Copper, b: Copper): number {
  const meets = a.poly.some((p) => insidePoly(p, b.poly)) || b.poly.some((p) => insidePoly(p, a.poly)) || edgesCross(a.poly, b.poly)
  if (!meets || a.round !== undefined || b.round !== undefined) {
    const ra = a.round
    const rb = b.round
    if (ra !== undefined && rb !== undefined) return segSegDist(ra.a, ra.b, rb.a, rb.b) - ra.r - rb.r
    const exact = (r: NonNullable<Copper["round"]>, ring: readonly Point[]): number | undefined =>
      insidePoly(r.a, ring) || insidePoly(r.b, ring) ? undefined : segRingDist(r.a, r.b, ring) - r.r
    if (ra !== undefined) { const g = exact(ra, b.poly); if (g !== undefined) return g }
    if (rb !== undefined) { const g = exact(rb, a.poly); if (g !== undefined) return g }
  }
  if (meets) {
    const depthA = Math.max(0, ...a.poly.filter((p) => insidePoly(p, b.poly)).map((p) => edgeDist(p, b.poly)))
    const depthB = Math.max(0, ...b.poly.filter((p) => insidePoly(p, a.poly)).map((p) => edgeDist(p, a.poly)))
    return -Math.max(depthA, depthB)
  }
  return Math.min(...a.poly.map((p) => edgeDist(p, b.poly)), ...b.poly.map((p) => edgeDist(p, a.poly)))
}

/** The least distance from any vertex of `c` to the closed outline `ring` (a board edge). Refuses a non-finite result. */
export function outlineGap(c: Copper, ring: readonly Point[], what: string): number {
  const g = Math.min(...c.poly.map((p) => edgeDist(p, ring)))
  if (!Number.isFinite(g)) throw new Error(`${what}: the gap to the outline came out ${g}; a check that cannot be computed is not passed`)
  return g
}
