/**
 * WHAT A BOARD'S `Edge.Cuts` LAYER HOLDS, read shape by shape, and the comparison that says whether a polygon on it
 * is a declared one.
 *
 * `./resolve-intent-zones.ts` reads Edge.Cuts as one bounding box, which is all a rectangle needs. A fixed polygon
 * outline (the h7 Seed prototype's main board, with its corner allowances and rear-edge tabs) needs more: whether
 * the board's outline IS the declared polygon, and whether anything else on Edge.Cuts - a footprint's own edge
 * lines, a stray segment - would make KiCad read a different outline. Both are answered here from the board's
 * bytes, never from what a writer reported.
 *
 * Footprint-level Edge.Cuts graphics (`fp_line` and friends inside a `(footprint ...)`) are reported separately:
 * KiCad merges them into the board outline, and two of this repository's library footprints (the SJ1-3523N's
 * nose notch) carry them, which made kicad-cli report "Board outline is malformed" on a board with a declared
 * polygon of its own.
 */
import { child, parseSexpr, type SNode } from "../../lib/kicad/sexpr.ts"

export interface EdgePoint {
  readonly x: number
  readonly y: number
}

/** One top-level `gr_*` shape on Edge.Cuts. A polygon's points are its vertices, unclosed, as KiCad stores them. */
export type EdgeShape =
  | { readonly kind: "poly"; readonly points: readonly EdgePoint[]; readonly uuid: string | undefined }
  | { readonly kind: "circle"; readonly center: EdgePoint; readonly radius: number; readonly uuid: string | undefined }
  | { readonly kind: "line" | "rect" | "arc"; readonly uuid: string | undefined }

export const EDGE_CUTS = "Edge.Cuts"

function xy(node: SNode | undefined, where: string): EdgePoint {
  const x = Number(node?.atoms[0])
  const y = Number(node?.atoms[1])
  if (node === undefined || !Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`${where}: a point that does not carry two numbers`)
  return { x, y }
}

const onEdgeCuts = (node: SNode): boolean => child(node, "layer")?.atoms[0] === EDGE_CUTS

/** Every top-level Edge.Cuts shape on the board, in file order. */
export function edgeCutsShapes(boardText: string, where: string): readonly EdgeShape[] {
  const out: EdgeShape[] = []
  for (const node of parseSexpr(boardText).nodes) {
    if (!/^gr_(line|rect|poly|arc|circle)$/.test(node.name) || !onEdgeCuts(node)) continue
    const uuid = child(node, "uuid")?.atoms[0]
    if (node.name === "gr_poly") {
      const pts = child(node, "pts")
      const points = (pts?.nodes ?? []).filter((n) => n.name === "xy").map((n) => xy(n, `${where}: gr_poly`))
      if (points.length < 3) throw new Error(`${where}: an Edge.Cuts gr_poly with ${points.length} point(s) is not a polygon`)
      out.push({ kind: "poly", points, uuid })
    } else if (node.name === "gr_circle") {
      const center = xy(child(node, "center"), `${where}: gr_circle center`)
      const end = xy(child(node, "end"), `${where}: gr_circle end`)
      out.push({ kind: "circle", center, radius: Math.hypot(end.x - center.x, end.y - center.y), uuid })
    } else {
      const kind = node.name === "gr_line" ? "line" : node.name === "gr_rect" ? "rect" : "arc"
      out.push({ kind, uuid })
    }
  }
  return out
}

/** Each footprint (by reference) that carries Edge.Cuts graphics of its own, with how many. */
export function footprintEdgeCuts(boardText: string): readonly { readonly ref: string; readonly count: number }[] {
  const out: { ref: string; count: number }[] = []
  for (const fp of parseSexpr(boardText).nodes.filter((n) => n.name === "footprint")) {
    const count = fp.nodes.filter((n) => /^fp_(line|rect|poly|arc|circle)$/.test(n.name) && onEdgeCuts(n)).length
    if (count === 0) continue
    const ref = fp.nodes.find((n) => n.name === "property" && n.atoms[0] === "Reference")?.atoms[1] ?? fp.atoms[0] ?? "?"
    out.push({ ref, count })
  }
  return out
}

/** A declared polygon's vertices: the closing repeat dropped. Refuses one that is not closed. */
export function openRing(closed: readonly EdgePoint[], where: string): readonly EdgePoint[] {
  const first = closed[0]
  const last = closed[closed.length - 1]
  if (first === undefined || last === undefined || first.x !== last.x || first.y !== last.y) {
    throw new Error(`${where}: a declared polygon is closed, its first point repeated at the end; this one is not`)
  }
  return closed.slice(0, -1)
}

/**
 * Whether two vertex rings are the same polygon to `tolerance` mm: the same number of vertices, matching in order
 * from some starting vertex, in either direction. KiCad keeps the vertices as written, but a ring written from
 * another starting point or traced the other way round is the same outline, and the comparison does not pretend
 * otherwise.
 */
export function sameRing(a: readonly EdgePoint[], b: readonly EdgePoint[], tolerance: number): boolean {
  if (a.length !== b.length || a.length === 0) return false
  const n = a.length
  const close = (p: EdgePoint | undefined, q: EdgePoint | undefined): boolean =>
    p !== undefined && q !== undefined && Math.abs(p.x - q.x) <= tolerance && Math.abs(p.y - q.y) <= tolerance
  for (const direction of [1, -1]) {
    for (let shift = 0; shift < n; shift += 1) {
      let all = true
      for (let i = 0; i < n && all; i += 1) all = close(a[i], b[(((shift + direction * i) % n) + n) % n])
      if (all) return true
    }
  }
  return false
}
