/**
 * The geometry plan 2 reads from a footprint file on disk: its pads, and its F.Fab body drawing (lines, rectangles,
 * circles, arcs, polygons). Nothing is transcribed; the file named is the authority, and a file this reader cannot
 * classify refuses rather than being read in part. Resolve the file with `footprintFilePath`
 * (`lib/kicad/footprint-pads.ts`) and `PROJECT_FOOTPRINT_LIBRARIES` (`../footprint-library.ts`).
 *
 * F.Fab and not F.CrtYd, for the reason `lib/kicad/footprint-extent.ts` measures: the courtyard adds pads and an
 * assembly clearance, the fabrication layer is the body.
 */
import fs from "node:fs"
import { child, children, parseSexpr, type SNode } from "../../../lib/kicad/sexpr.ts"
import type { Point, Rect } from "./pose.ts"

export interface FootprintPad {
  readonly number: string
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface Segment {
  readonly x1: number
  readonly y1: number
  readonly x2: number
  readonly y2: number
}

export interface Circle {
  readonly cx: number
  readonly cy: number
  readonly r: number
}

export interface FootprintGeometry {
  readonly file: string
  readonly pads: readonly FootprintPad[]
  readonly fabSegments: readonly Segment[]
  readonly fabCircles: readonly Circle[]
  /** Bounds of every F.Fab line, rectangle, circle, arc and polygon. */
  readonly fabBounds: Rect
}

function num(node: SNode | undefined, i: number, what: string, file: string): number {
  const raw = node?.atoms[i]
  const v = raw === undefined ? NaN : Number(raw)
  if (!Number.isFinite(v)) throw new Error(`${file}: ${what} has no number at position ${i}; the footprint file is not as this reader expects`)
  return v
}

function point(node: SNode, name: string, file: string): Point {
  const p = child(node, name)
  return { x: num(p, 0, `(${node.name} ${name})`, file), y: num(p, 1, `(${node.name} ${name})`, file) }
}

const onFab = (n: SNode): boolean => child(n, "layer")?.atoms[0] === "F.Fab"

/** The circle through three points. */
function circleThrough(a: Point, b: Point, c: Point): Circle {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y))
  if (Math.abs(d) < 1e-12) throw new Error("an F.Fab arc's three points are collinear")
  const sq = (p: Point): number => p.x * p.x + p.y * p.y
  const cx = (sq(a) * (b.y - c.y) + sq(b) * (c.y - a.y) + sq(c) * (a.y - b.y)) / d
  const cy = (sq(a) * (c.x - b.x) + sq(b) * (a.x - c.x) + sq(c) * (b.x - a.x)) / d
  return { cx, cy, r: Math.hypot(a.x - cx, a.y - cy) }
}

/** The points that bound an arc from start through mid to end: its ends and every axis extreme it sweeps. */
function arcExtremes(start: Point, mid: Point, end: Point): Point[] {
  const c = circleThrough(start, mid, end)
  const ang = (p: Point): number => Math.atan2(p.y - c.cy, p.x - c.cx)
  const norm = (t: number): number => ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  const a0 = ang(start)
  const sweepToMid = norm(ang(mid) - a0)
  const sweepToEnd = norm(ang(end) - a0)
  // Counter-clockwise in angle if mid comes before end going that way; otherwise the arc runs the other way.
  const ccw = sweepToMid < sweepToEnd
  const sweep = ccw ? sweepToEnd : 2 * Math.PI - sweepToEnd
  const out = [start, mid, end]
  for (let k = 0; k < 4; k++) {
    const t = (k * Math.PI) / 2
    const along = ccw ? norm(t - a0) : norm(a0 - t)
    if (along <= sweep) out.push({ x: c.cx + c.r * Math.cos(t), y: c.cy + c.r * Math.sin(t) })
  }
  return out
}

export function readFootprintGeometry(file: string): FootprintGeometry {
  if (!fs.existsSync(file)) throw new Error(`footprint file ${file} does not exist; resolve it with footprintFilePath`)
  const root = parseSexpr(fs.readFileSync(file, "utf8"))
  if (root.name !== "footprint") throw new Error(`${file} is not a footprint file (top form "${root.name}")`)
  const pads: FootprintPad[] = children(root, "pad")
    .filter((p) => p.atoms[1] !== "np_thru_hole")
    .map((p) => {
      const number = p.atoms[0]
      if (number === undefined) {
        throw new Error(`${file}: a plated pad has no number. Pads are matched to the model's pins by number, so an unnumbered pad is not given one here; fix the footprint`)
      }
      const at = child(p, "at")
      const size = child(p, "size")
      return {
        number,
        x: num(at, 0, "(pad at)", file),
        y: num(at, 1, "(pad at)", file),
        width: num(size, 0, "(pad size)", file),
        height: num(size, 1, "(pad size)", file),
      }
    })
  const segments: Segment[] = []
  const circles: Circle[] = []
  const pts: Point[] = []
  for (const n of root.nodes.filter(onFab)) {
    if (n.name === "fp_line") {
      const a = point(n, "start", file)
      const b = point(n, "end", file)
      segments.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y })
      pts.push(a, b)
    } else if (n.name === "fp_rect") {
      const a = point(n, "start", file)
      const b = point(n, "end", file)
      const corners = [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }]
      corners.forEach((p, i) => {
        const q = corners[(i + 1) % 4]
        if (q !== undefined) segments.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y })
      })
      pts.push(...corners)
    } else if (n.name === "fp_circle") {
      const c = point(n, "center", file)
      const e = point(n, "end", file)
      const r = Math.hypot(e.x - c.x, e.y - c.y)
      circles.push({ cx: c.x, cy: c.y, r })
      pts.push({ x: c.x - r, y: c.y - r }, { x: c.x + r, y: c.y + r })
    } else if (n.name === "fp_arc") {
      pts.push(...arcExtremes(point(n, "start", file), point(n, "mid", file), point(n, "end", file)))
    } else if (n.name === "fp_poly") {
      const ring = child(n, "pts")
      const xys = ring === undefined ? [] : children(ring, "xy")
      if (xys.length === 0) {
        throw new Error(`${file}: an F.Fab fp_poly has no (pts (xy ...)) points. It is not read as an empty shape, because the body's bounds would then be smaller than the part; fix the footprint`)
      }
      for (const xy of xys) pts.push({ x: num(xy, 0, "(fp_poly xy)", file), y: num(xy, 1, "(fp_poly xy)", file) })
    } else if (n.name === "point") {
      // KiCad 10's anchor point: a marker (LED_D5.0mm puts one on its body centre), not part of the body's outline.
    } else if (n.name !== "fp_text" && n.name !== "property") {
      throw new Error(`${file}: an F.Fab item "${n.name}" this reader does not classify; add it here rather than skip it`)
    }
  }
  if (pts.length === 0) throw new Error(`${file} draws nothing on F.Fab, so it states no body to read`)
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  return {
    file,
    pads,
    fabSegments: segments,
    fabCircles: circles,
    fabBounds: { xMin: Math.min(...xs), xMax: Math.max(...xs), yMin: Math.min(...ys), yMax: Math.max(...ys) },
  }
}
