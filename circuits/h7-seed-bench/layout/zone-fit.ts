/**
 * WHERE THE BENCH BOARD'S APPROVED INTENT FIRST FITS, FROM THE PARTS (h7 Seed bench board plan, Task 9 fix round 2,
 * controller ruling R18; docs/h7-seed-bench/decisions.md CR-BENCH-CRITERIA-COLUMNS).
 *
 * Two kinds of figure, both NECESSARY CONDITIONS computed from the committed board's courtyards (pcbnew, through
 * tools/pcb/board-bodies.ts), never a packing and never a fill assumption:
 *
 * - `widthFloor`: what any layout of zones needs, so it may stand in the intent as envelope.size_bounds_mm.width.min:
 *   (a) the courtyards grown 1 mm a side (G315's 2 mm between neighbours makes the grown shapes disjoint) fitting the
 *   room they share, the outline grown by the 1 mm less the board's edge clearance - the top-face-only parts on the top
 *   face, and all parts on the two faces together, as Task 8's bound but grown; (b) the south edge's wire pads, at the rotation the criteria require (270), in a row 2 mm apart between the
 *   two corner holes' courtyards and G315's 2 mm, and likewise the north edge's.
 * - `firstFitDepth`: the first depth at which THIS intent's zones can each hold their blocks' grown courtyards and each
 *   edge zone its junctions' run. A zone holds its parts only if their grown courtyards fit inside it grown by its 0.5
 *   tolerance and the 1 mm growth, so the test is `need <= (w + 3)(h + 3)`. It is where the size search starts (Task 10);
 *   above it, the search decides.
 *
 * A grown courtyard's area is its area plus its perimeter times the growth plus a circle of the growth's radius - exact
 * for a convex courtyard. For a non-convex one (the stepped courtyards of some surface-mount packages) that formula can
 * overstate, so the Brunn-Minkowski lower bound (sqrt(area) + growth * sqrt(pi))^2 is taken instead: never more than the
 * true grown area, so the condition stays necessary.
 */
import { resolveIntentZones } from "../../../tools/pcb/resolve-intent-zones.ts"
import type { GeometryPoint } from "../../../tools/pcb/board-geometry.ts"
import { EURORACK_MAX_DEPTH_MM, EURORACK_PANEL_SIDE_MM, lowerBoundAreas, type BoundBody } from "./outline-size.ts"

const WHERE = "circuits/h7-seed-bench/layout/zone-fit.ts"
/** G315's spacing, and the growth that makes it a disjointness test: half of it a side. */
const GAP_MM = 2.0
const GROWTH_MM = GAP_MM / 2
/** The engine's default zone tolerance (the intent declares none). */
const ZONE_TOLERANCE_MM = 0.5
/** CR-BENCH-MOUNTING's hole centre inset, the stock MountingHole_3.2mm_M3 courtyard radius, and G315's gap. */
export const CORNER_RESERVE_MM = 5.0 + 3.45 + GAP_MM
/** The rotation every junction carries (placement-rules.json orientations.required). */
const JUNCTION_ROTATION = 270

export interface FitBody extends BoundBody {
  readonly rotation: number
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function openRing(ring: readonly GeometryPoint[]): readonly GeometryPoint[] {
  const first = ring[0]
  const last = ring[ring.length - 1]
  return first !== undefined && last !== undefined && ring.length > 1 && first.x === last.x && first.y === last.y ? ring.slice(0, -1) : ring
}

/** A courtyard grown by `r` all round: area + perimeter * r + pi r^2 when convex, else the Brunn-Minkowski lower bound. */
export function grownArea(ring: readonly GeometryPoint[], r: number): number {
  const pts = openRing(ring)
  if (pts.length < 3) throw new Error(`${WHERE}: a courtyard ring of ${pts.length} points has no area`)
  let twice = 0
  let perimeter = 0
  let sign = 0
  let convex = true
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]
    const c = pts[(i + 2) % pts.length]
    if (b === undefined || c === undefined) return
    twice += a.x * b.y - b.x * a.y
    perimeter += Math.hypot(b.x - a.x, b.y - a.y)
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)
    if (Math.abs(cross) < 1e-9) return
    const s = Math.sign(cross)
    if (sign === 0) sign = s
    else if (s !== sign) convex = false
  })
  const area = Math.abs(twice) / 2
  return convex ? area + perimeter * r + Math.PI * r * r : (Math.sqrt(area) + r * Math.sqrt(Math.PI)) ** 2
}

function bodyGrown(b: BoundBody): number {
  const ring = b.courtyard[0]
  if (ring === undefined || b.courtyard.length !== 1) throw new Error(`${WHERE}: ${b.ref} has ${b.courtyard.length} courtyard rings, not one`)
  return grownArea(ring, GROWTH_MM)
}

/** A junction's length along a north or south edge at rotation 270: its courtyard's extent along its pads (local y). */
function alongEdge(b: FitBody, edge: string): number {
  const ring = b.courtyard[0] ?? []
  const xs = ring.map((p) => p.x)
  const ys = ring.map((p) => p.y)
  const [w, h] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]
  const quarter = ((Math.round(b.rotation) % 360) + 360) % 360
  if (quarter % 90 !== 0) throw new Error(`${WHERE}: ${b.ref} is at rotation ${b.rotation}, not a quarter turn`)
  const [localX, localY] = quarter % 180 === 0 ? [w, h] : [h, w]
  const turned = JUNCTION_ROTATION % 180 === 0 ? [localX, localY] : [localY, localX]
  return edge === "north" || edge === "south" ? (turned[0] ?? 0) : (turned[1] ?? 0)
}

interface Parsed {
  readonly blocks: readonly { readonly name: string; readonly refs: readonly string[] }[]
  readonly edges: ReadonlyMap<string, string>
}

function parse(intent: unknown): Parsed {
  const blocks = isRecord(intent) && Array.isArray(intent["blocks"]) ? intent["blocks"] : undefined
  const edges = isRecord(intent) && Array.isArray(intent["edge_connectors"]) ? intent["edge_connectors"] : undefined
  if (blocks === undefined || edges === undefined) throw new Error(`${WHERE}: the intent has no blocks or edge_connectors list`)
  return {
    blocks: blocks.map((b: unknown) => {
      if (!isRecord(b) || typeof b["name"] !== "string" || !Array.isArray(b["refs"])) throw new Error(`${WHERE}: a block with no name or refs`)
      return { name: b["name"], refs: b["refs"].map(String) }
    }),
    edges: new Map(edges.map((c: unknown): [string, string] => {
      if (!isRecord(c) || typeof c["ref"] !== "string" || typeof c["edge"] !== "string") throw new Error(`${WHERE}: an edge connector with no ref or edge`)
      return [c["ref"], c["edge"]]
    })),
  }
}

const bodyOf = (bodies: readonly FitBody[], ref: string): FitBody => {
  const b = bodies.find((x) => x.ref === ref)
  if (b === undefined) throw new Error(`${WHERE}: ${ref} is not on the board`)
  return b
}

/** The room along an edge for a zone spanning [a0, a1] of an edge `length` long: its tolerance either side, a corner hole's reserve at a board corner. */
export function edgeAvailable(a0: number, a1: number, length: number): number {
  const start = a0 <= 1e-9 ? CORNER_RESERVE_MM : a0 - ZONE_TOLERANCE_MM
  const end = a1 >= length - 1e-9 ? length - CORNER_RESERVE_MM : a1 + ZONE_TOLERANCE_MM
  return end - start
}

/** The run of wire pads `refs` along `edge`: each junction's length there and G315's gap between neighbours. */
function run(bodies: readonly FitBody[], refs: readonly string[], edge: string): number {
  return refs.reduce((sum, r) => sum + alongEdge(bodyOf(bodies, r), edge), 0) + GAP_MM * Math.max(0, refs.length - 1)
}

/**
 * The board's copper-to-edge clearance as its project file states it (board.design_settings.rules.min_copper_edge_clearance),
 * the inset the engine's legality grades a courtyard against. Read, never typed: it is the board's constraint.
 */
export function projectEdgeClearance(kicadPro: string, text: string): number {
  const raw: unknown = JSON.parse(text)
  const board = isRecord(raw) ? raw["board"] : undefined
  const settings = isRecord(board) ? board["design_settings"] : undefined
  const rules = isRecord(settings) ? settings["rules"] : undefined
  const value = isRecord(rules) ? rules["min_copper_edge_clearance"] : undefined
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error(`${WHERE}: ${kicadPro} states no board.design_settings.rules.min_copper_edge_clearance; the width floor's room is read from it and not defaulted`)
  return value
}

/**
 * The width floor any layout of zones needs (module comment), rounded DOWN to 0.01 mm so the written figure never
 * exceeds the necessary bound. THE ROOM THE GROWN SHAPES SHARE: a courtyard may lie as near the outline as the board's
 * edge clearance `edge`, so its 1 mm-grown shape may reach (1 - edge) past it; on every side the grown shapes share the
 * outline grown by (GROWTH - edge), (W + 2g)(H + 2g) with g = 1 - 0.5 = 0.5 here (re-review N-3). THE LOCKED ANCHORS'
 * OVERHANG: the intent's must_lock parts (J1, J2, J19) are allowed further past the outline by the legality budget, and
 * they stand at a fixed distance from the edge at every size, so the part of each one's grown bounding box that lies
 * beyond that shared room, measured on the committed board of width `boardWidth`, is taken off the need. A bounding box
 * holds its shape, so this takes off at least the shape's own outside area and the bound stays necessary.
 */
export function widthFloor(bodies: readonly FitBody[], intent: unknown, edge: number, boardWidth: number): { readonly area: number; readonly southEdge: number; readonly northEdge: number; readonly value: number } {
  const parts = bodies.filter((b) => !b.boardOnly)
  const split = lowerBoundAreas(parts)
  const H = EURORACK_PANEL_SIDE_MM
  const g = GROWTH_MM - edge
  const anchors = new Set(isRecord(intent) && Array.isArray(intent["must_lock"]) ? intent["must_lock"].map(String) : [])
  /** The area of a grown anchor's bounding box outside the shared room [-g, W + g] x [-g, H + g]. */
  const outside = (b: FitBody): number => {
    const ring = b.courtyard[0] ?? []
    const x0 = Math.min(...ring.map((p) => p.x)) - GROWTH_MM
    const x1 = Math.max(...ring.map((p) => p.x)) + GROWTH_MM
    const y0 = Math.min(...ring.map((p) => p.y)) - GROWTH_MM
    const y1 = Math.max(...ring.map((p) => p.y)) + GROWTH_MM
    const inX = Math.max(0, Math.min(x1, boardWidth + g) - Math.max(x0, -g))
    const inY = Math.max(0, Math.min(y1, H + g) - Math.max(y0, -g))
    return (x1 - x0) * (y1 - y0) - inX * inY
  }
  const grown = (refs: readonly string[]): number =>
    refs.reduce((sum, r) => {
      const b = bodyOf(parts, r)
      return sum + bodyGrown(b) - (anchors.has(r) ? outside(b) : 0)
    }, 0)
  const top = grown(split.topOnly)
  const either = grown(split.eitherFace)
  const area = Math.max(top / (H + 2 * g) - 2 * g, (top + either) / (2 * (H + 2 * g)) - 2 * g)
  const { edges } = parse(intent)
  const on = (edge: string): readonly string[] => [...edges].filter(([ref, e]) => e === edge && ref !== "J19").map(([ref]) => ref)
  const southEdge = run(parts, on("south"), "south") + 2 * CORNER_RESERVE_MM
  const northEdge = run(parts, on("north"), "north") + 2 * CORNER_RESERVE_MM
  return { area, southEdge, northEdge, value: Math.floor(Math.max(area, southEdge, northEdge) * 100) / 100 }
}

/** Every way this intent's zones cannot hold their parts at depth `w` (necessary conditions only); empty when they can. */
export function zoneFindings(intent: unknown, bodies: readonly FitBody[], w: number): readonly string[] {
  const H = EURORACK_PANEL_SIDE_MM
  let resolved: Readonly<Record<string, unknown>>
  try {
    resolved = resolveIntentZones(intent, { x0: 0, y0: 0, x1: w, y1: H }, "floorplan-intent.json")
  } catch (error) {
    return [`at ${w.toFixed(1)} the zones do not resolve: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`]
  }
  const zones = new Map<string, readonly number[]>()
  for (const b of Array.isArray(resolved["blocks"]) ? resolved["blocks"] : []) {
    if (isRecord(b) && typeof b["name"] === "string" && Array.isArray(b["zone"])) zones.set(b["name"], b["zone"].map(Number))
  }
  const { blocks, edges } = parse(intent)
  const out: string[] = []
  for (const block of blocks) {
    const z = zones.get(block.name)
    if (z === undefined) continue
    const [x0, y0, x1, y1] = [z[0] ?? 0, z[1] ?? 0, z[2] ?? 0, z[3] ?? 0]
    const need = block.refs.reduce((sum, r) => sum + bodyGrown(bodyOf(bodies, r)), 0)
    const room = (x1 - x0 + 2 * (ZONE_TOLERANCE_MM + GROWTH_MM)) * (y1 - y0 + 2 * (ZONE_TOLERANCE_MM + GROWTH_MM))
    if (need > room) out.push(`${block.name}: its grown courtyards need ${need.toFixed(1)} mm2 and the zone holds ${room.toFixed(1)}`)
    for (const edge of ["north", "south", "east", "west"]) {
      const refs = block.refs.filter((r) => edges.get(r) === edge)
      if (refs.length === 0) continue
      const span = edge === "north" || edge === "south" ? edgeAvailable(x0, x1, w) : edgeAvailable(y0, y1, H)
      const needRun = run(bodies, refs, edge)
      if (needRun > span) out.push(`${block.name}: its ${refs.length} wire pad group(s) need ${needRun.toFixed(2)} mm along the ${edge} edge and the zone has ${span.toFixed(2)}`)
    }
  }
  return out
}

/** The first depth, on a 0.1 mm grid from 80 to 406.4, at which the intent's zones meet every necessary condition. */
export function firstFitDepth(intent: unknown, bodies: readonly FitBody[]): { readonly depth: number; readonly binding: string } {
  let last: readonly string[] = []
  for (let tenth = 800; tenth <= EURORACK_MAX_DEPTH_MM * 10 + 1e-6; tenth++) {
    const w = tenth / 10
    const findings = zoneFindings(intent, bodies, w)
    if (findings.length === 0) return { depth: w, binding: last[0] ?? "none: the intent fits from 80 mm" }
    last = findings
  }
  throw new Error(`${WHERE}: the intent's zones meet their necessary conditions at no depth up to ${EURORACK_MAX_DEPTH_MM} mm: ${last.join("; ")}`)
}
