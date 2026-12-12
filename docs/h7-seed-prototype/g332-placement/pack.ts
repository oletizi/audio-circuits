/**
 * A PACKING, NOT AN AREA SUM: places every part of a configuration on the main board, one at a time, at the placer's
 * clearance and against the real keep-outs, and names every part for which no legal spot is left. A configuration is
 * shown to place only when this leaves nothing unplaced; area sums (./room.ts freeIn, need) are necessary conditions
 * and say nothing about whether a can fits between two button pads (the G332 review's C-1).
 *
 * The board is two bitmaps, top and underside, on a 0.1 mm grid over the main outline's bounding box. A cell is
 * blocked when its centre is outside MAIN_OUTLINE or inside a face obstacle (./room.ts `obstacles`, each grown by
 * half the clearance). A part occupies its courtyard's bounding box grown by half the clearance on its own face, and,
 * if it is through-hole, its pads' boxes grown the same on the other face (a lead comes through; the review's M-8):
 * so no lead tail comes up inside a pot body or a wall jack's body, and two parts are at least the clearance apart,
 * as the placer keeps them. An underside part's courtyard may not meet the Seed zone (R23); a top part's lead tails
 * may (seed_keep_clear.top_face).
 *
 * Each part must lie with its courtyard box inside its `allowed` rectangle (its zone, its region, or the board), on
 * one of its `faces`. Parts go in the order of how constrained they are (the smallest allowed rectangle first), then
 * largest first, so a zone's own parts are not crowded out by parts that may go anywhere; each takes the first free spot scanning from the rear-left in
 * 0.2 mm steps, at rotation 0 or 90. A greedy first fit: when it places everything, the configuration is shown to
 * place; when it does not, the configuration is NOT shown to place (a cleverer packing might still exist), and the
 * check fails rather than passing on hope.
 */
import fs from "node:fs"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Point, Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { child, parseSexpr } from "../../../lib/kicad/sexpr.ts"
import { courtyardBounds, fileOf, type Obstacles } from "./room.ts"

export type Face = "top" | "bottom"

/** A footprint's courtyard box and through-hole pad boxes, in its own frame. */
export interface Shape {
  readonly courtyard: Rect
  readonly holes: readonly Rect[]
}

export function shapeOf(fpid: string): Shape {
  const file = fileOf(fpid)
  const root = parseSexpr(fs.readFileSync(file, "utf8"))
  const holes: Rect[] = []
  for (const p of root.nodes.filter((n) => n.name === "pad")) {
    if (p.atoms[1] !== "thru_hole" && p.atoms[1] !== "np_thru_hole") continue
    const at = child(p, "at")
    const size = child(p, "size")
    const x = Number(at?.atoms[0])
    const y = Number(at?.atoms[1])
    // a pad turned by its own angle is boxed by its larger side, so no rotation is lost
    const r = Math.max(Number(size?.atoms[0]), Number(size?.atoms[1])) / 2
    if (![x, y, r].every(Number.isFinite)) throw new Error(`${file}: a through-hole pad has no position or size`)
    holes.push({ xMin: x - r, xMax: x + r, yMin: y - r, yMax: y + r })
  }
  return { courtyard: courtyardBounds(fpid), holes }
}

export interface Item {
  readonly ref: string
  readonly shape: Shape
  readonly faces: readonly Face[]
  readonly allowed: Rect
}

export interface Placed { readonly ref: string; readonly face: Face; readonly courtyard: Rect }
export interface Packing { readonly placed: readonly Placed[]; readonly unplaced: readonly string[] }

const STEP = 0.1
const SCAN = 0.2
const X0 = Math.min(...MAIN_OUTLINE.map((p) => p.x))
const X1 = Math.max(...MAIN_OUTLINE.map((p) => p.x))
const Y0 = Math.min(...MAIN_OUTLINE.map((p) => p.y))
const Y1 = Math.max(...MAIN_OUTLINE.map((p) => p.y))
const W = Math.ceil((X1 - X0) / STEP)
const H = Math.ceil((Y1 - Y0) / STEP)

function insideOutline(x: number, y: number): boolean {
  let hit = false
  for (let i = 0, j = MAIN_OUTLINE.length - 1; i < MAIN_OUTLINE.length; j = i++) {
    const a: Point | undefined = MAIN_OUTLINE[i]
    const b: Point | undefined = MAIN_OUTLINE[j]
    if (a === undefined || b === undefined) continue
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

class Grid {
  readonly cells = new Uint8Array(W * H)
  private sum = new Int32Array((W + 1) * (H + 1))
  constructor(blocked: readonly Rect[]) {
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const x = X0 + (i + 0.5) * STEP
        const y = Y0 + (j + 0.5) * STEP
        if (!insideOutline(x, y) || blocked.some((r) => x >= r.xMin && x <= r.xMax && y >= r.yMin && y <= r.yMax)) this.cells[j * W + i] = 1
      }
    }
    this.rebuild()
  }
  private rebuild(): void {
    for (let j = 0; j < H; j++) {
      let row = 0
      for (let i = 0; i < W; i++) {
        row += this.cells[j * W + i] ?? 0
        this.sum[(j + 1) * (W + 1) + i + 1] = (this.sum[j * (W + 1) + i + 1] ?? 0) + row
      }
    }
  }
  /** The cells any part of `r` overlaps. */
  private span(r: Rect): readonly [number, number, number, number] {
    return [Math.max(0, Math.floor((r.xMin - X0) / STEP)), Math.max(0, Math.floor((r.yMin - Y0) / STEP)), Math.min(W, Math.ceil((r.xMax - X0) / STEP)), Math.min(H, Math.ceil((r.yMax - Y0) / STEP))]
  }
  free(r: Rect): boolean {
    if (r.xMin < X0 || r.yMin < Y0 || r.xMax > X1 || r.yMax > Y1) return false
    const [i0, j0, i1, j1] = this.span(r)
    const at = (i: number, j: number): number => this.sum[j * (W + 1) + i] ?? 0
    return at(i1, j1) - at(i0, j1) - at(i1, j0) + at(i0, j0) === 0
  }
  mark(rs: readonly Rect[]): void {
    for (const r of rs) {
      const [i0, j0, i1, j1] = this.span(r)
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) this.cells[j * W + i] = 1
    }
    this.rebuild()
  }
}

const turn = (r: Rect, rot: 0 | 90): Rect => (rot === 0 ? r : { xMin: -r.yMax, xMax: -r.yMin, yMin: r.xMin, yMax: r.xMax })
const at = (r: Rect, dx: number, dy: number, g: number): Rect => ({ xMin: r.xMin + dx - g, xMax: r.xMax + dx + g, yMin: r.yMin + dy - g, yMax: r.yMax + dy + g })
const area = (r: Rect): number => (r.xMax - r.xMin) * (r.yMax - r.yMin)

/** Packs `items` against `obstacles` at clearance `s`; see the module comment. */
export function pack(items: readonly Item[], obstacles: Obstacles, s: number): Packing {
  const g = s / 2
  const grids: Record<Face, Grid> = { top: new Grid(obstacles.top), bottom: new Grid(obstacles.bottom) }
  const order = [...items].sort((a, b) => area(a.allowed) - area(b.allowed) || area(b.shape.courtyard) - area(a.shape.courtyard) || a.ref.localeCompare(b.ref))
  const meets = (r: Rect, q: Rect): boolean => r.xMin < q.xMax && r.xMax > q.xMin && r.yMin < q.yMax && r.yMax > q.yMin
  const placed: Placed[] = []
  const unplaced: string[] = []
  for (const it of order) {
    let done = false
    for (const face of it.faces) {
      const other: Face = face === "top" ? "bottom" : "top"
      for (const rot of [0, 90] as const) {
        const c = turn(it.shape.courtyard, rot)
        const holes = it.shape.holes.map((h) => turn(h, rot))
        for (let dy = it.allowed.yMin - c.yMin; !done && dy + c.yMax <= it.allowed.yMax; dy += SCAN) {
          for (let dx = it.allowed.xMin - c.xMin; dx + c.xMax <= it.allowed.xMax; dx += SCAN) {
            const own = at(c, dx, dy, g)
            if (!grids[face].free(own) || (face === "bottom" && meets(at(c, dx, dy, 0), obstacles.seed))) continue
            const through = holes.map((h) => at(h, dx, dy, g))
            if (!through.every((h) => grids[other].free(h))) continue
            grids[face].mark([own])
            if (through.length > 0) grids[other].mark(through)
            placed.push({ ref: it.ref, face, courtyard: at(c, dx, dy, 0) })
            done = true
            break
          }
        }
        if (done) break
      }
      if (done) break
    }
    if (!done) unplaced.push(it.ref)
  }
  return { placed, unplaced }
}
