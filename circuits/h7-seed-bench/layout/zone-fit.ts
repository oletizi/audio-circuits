/**
 * WHERE THE BENCH BOARD'S APPROVED INTENT FIRST FITS, FROM THE PARTS (h7 Seed bench board plan, Task 9 fix round 2,
 * controller ruling R18; docs/h7-seed-bench/decisions.md CR-BENCH-CRITERIA-COLUMNS).
 *
 * Two kinds of figure, both NECESSARY CONDITIONS computed from the committed board's courtyards (pcbnew, through
 * tools/pcb/board-bodies.ts), never a packing and never a fill assumption:
 *
 * THE PART-TO-PART GAP IS READ, NOT TYPED: callers pass `partGapMm` (./part-gap.ts), placement-rules.json separation.part_to_part.min_gap_mm,
 * and every figure below takes it as `gap`, grown half a side so the grown shapes are disjoint exactly when the
 * courtyards keep the gap. It was G315's 2 mm until the owner's G341 replaced that on this board with the courtyard
 * itself (courtyards may touch, never overlap; docs/h7-seed-bench/decisions.md CR-BENCH-PART-SPACING-COURTYARD), so the
 * gap is now 0 and the courtyards are not grown. The bound stays necessary at 0: no layout the rule allows packs
 * tighter, and the placer's own 0.25 (placement-policy.json) only adds room.
 *
 * - `widthFloor`: what any layout of zones needs, so it may stand in the intent as envelope.size_bounds_mm.width.min:
 *   (a) the courtyards grown gap/2 a side fitting the room they share, the outline grown by gap/2 less the board's
 *   edge clearance - every part on the top face (since G343 no part may go on either face), as Task 8's bound but
 *   grown; (b) the south edge's wire pads, at the rotation the criteria require of each, in a row `gap` apart
 *   between the two corner holes' courtyards and the gap, and likewise the north edge's.
 * - `firstFitDepth`: the first depth at which THIS intent's zones can each hold their blocks' grown courtyards and each
 *   edge zone its junctions' run, and no two zones on one face overlap (the engine's intent_zone_overlap; added under
 *   G343, when the codec_pads zone that had made those depths unresolvable went). A zone holds its parts only if their grown courtyards fit inside it grown by its 0.5
 *   tolerance and the gap/2 growth, so the test is `need <= (w + 1 + gap)(h + 1 + gap)`. It is where the size search
 *   starts (Task 10); above it, the search decides.
 *
 * A grown courtyard's area is its area plus its perimeter times the growth plus a circle of the growth's radius - exact
 * for a convex courtyard. For a non-convex one (the stepped courtyards of some surface-mount packages) that formula can
 * overstate, so the Brunn-Minkowski lower bound (sqrt(area) + growth * sqrt(pi))^2 is taken instead: never more than the
 * true grown area, so the condition stays necessary.
 */
import { resolveIntentZones } from "../../../tools/pcb/resolve-intent-zones.ts"
import type { GeometryPoint } from "../../../tools/pcb/board-geometry.ts"
import { declaredOrientations } from "../../../tools/pcb/orientation.ts"
import { EURORACK_MAX_DEPTH_MM, EURORACK_PANEL_SIDE_MM, lowerBoundAreas, type BoundBody } from "./outline-size.ts"

const WHERE = "circuits/h7-seed-bench/layout/zone-fit.ts"
/** The engine's default zone tolerance (the intent declares none). */
const ZONE_TOLERANCE_MM = 0.5
/** CR-BENCH-MOUNTING's hole centre inset and the stock MountingHole_3.2mm_M3 courtyard radius; the part gap is added to it. */
const CORNER_HOLE_REACH_MM = 5.0 + 3.45

export interface FitBody extends BoundBody {
  /** The rotation the part has on the board its courtyard was read from. */
  readonly rotation: number
  /**
   * The rotation placement-rules.json orientations.required gives the part (`withRequiredRotations`); absent for a part no
   * rule turns. A wire pad group's run along its edge is measured at it, and one without it is refused, not defaulted.
   */
  readonly requiredRotation?: number
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)


/**
 * `bodies`, each part the rules' orientations.required names carrying that rotation as `requiredRotation` (G345). Every
 * junction was held at a fixed 270 until the compact proposal put five west-edge junctions at 0, so the rotation is read
 * from the rules the run reads. A rule naming a part not on the board is refused: its rotation would measure nothing.
 */
export function withRequiredRotations<B extends FitBody>(bodies: readonly B[], rules: unknown, rulesPath: string): readonly (B & { readonly requiredRotation?: number })[] {
  const required = declaredOrientations(rules, rulesPath)
  for (const o of required) if (!bodies.some((b) => b.ref === o.ref)) throw new Error(`${WHERE}: ${rulesPath} orientations.required names ${o.ref}, and ${o.ref} is not on the board the courtyards were read from`)
  return bodies.map((b) => {
    const o = required.find((r) => r.ref === b.ref)
    return o === undefined ? b : { ...b, requiredRotation: o.rotation }
  })
}

/** A board corner's reserve along an edge: the corner hole's courtyard reach and the part gap past it. */
export function cornerReserveMm(gap: number): number {
  return CORNER_HOLE_REACH_MM + gap
}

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

/**
 * A body's one courtyard ring, for `use`. Refused by name when the body has no ring, several, or a ring of fewer than three
 * points: an empty ring's extent is -Infinity and its bounding box NaN, which would pass into the lower bound as a number
 * rather than stop it, and how several rings combine is not guessed.
 */
function oneRing(b: BoundBody, use: string): readonly GeometryPoint[] {
  const ring = b.courtyard[0]
  if (ring === undefined || b.courtyard.length !== 1 || ring.length < 3) {
    const shape = ring === undefined || b.courtyard.length !== 1 ? `${b.courtyard.length} courtyard rings` : `one courtyard ring of ${ring.length} points`
    throw new Error(`${WHERE}: ${b.ref} has ${shape}, not one closed ring; ${use} is read from that ring and is not defaulted. Give the footprint a single closed courtyard on its face.`)
  }
  return ring
}

function bodyGrown(b: BoundBody, growth: number): number {
  return grownArea(oneRing(b, "its grown courtyard area"), growth)
}

/** A junction's length along its edge at the rotation the rules require of it: its courtyard's extent along that edge. */
export function alongEdge(b: FitBody, edge: string): number {
  const required = b.requiredRotation
  if (required === undefined) {
    throw new Error(`${WHERE}: ${b.ref} runs along the ${edge} edge and has no required rotation; its run is measured at the rotation placement-rules.json orientations.required gives it, and is not defaulted (G345: the junctions are not all at one rotation). Pass the bodies through withRequiredRotations, and give ${b.ref} a rotation in the rules.`)
  }
  const ring = oneRing(b, `its run along the ${edge} edge`)
  const xs = ring.map((p) => p.x)
  const ys = ring.map((p) => p.y)
  const [w, h] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]
  const quarter = ((Math.round(b.rotation) % 360) + 360) % 360
  if (quarter % 90 !== 0) throw new Error(`${WHERE}: ${b.ref} is at rotation ${b.rotation}, not a quarter turn`)
  const [localX, localY] = quarter % 180 === 0 ? [w, h] : [h, w]
  if (required % 90 !== 0) throw new Error(`${WHERE}: ${b.ref} is required at rotation ${required}, not a quarter turn`)
  const [turnedX, turnedY] = required % 180 === 0 ? [localX, localY] : [localY, localX]
  return edge === "north" || edge === "south" ? turnedX : turnedY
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
export function edgeAvailable(a0: number, a1: number, length: number, gap: number): number {
  const reserve = cornerReserveMm(gap)
  const start = a0 <= 1e-9 ? reserve : a0 - ZONE_TOLERANCE_MM
  const end = a1 >= length - 1e-9 ? length - reserve : a1 + ZONE_TOLERANCE_MM
  return end - start
}

/** The run of wire pads `refs` along `edge`: each junction's length there and the part gap between neighbours. */
function run(bodies: readonly FitBody[], refs: readonly string[], edge: string, gap: number): number {
  return refs.reduce((sum, r) => sum + alongEdge(bodyOf(bodies, r), edge), 0) + gap * Math.max(0, refs.length - 1)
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
 * edge clearance `edge`, so its gap/2-grown shape may reach (gap/2 - edge) past it; on every side the grown shapes share
 * the outline grown by (gap/2 - edge), (W + 2g)(H + 2g); g = 0 - 0.5 = -0.5 under G341 (1 - 0.5 = 0.5 at G315's 2 mm,
 * re-review N-3). THE LOCKED ANCHORS'
 * OVERHANG: the intent's must_lock parts (J1, J2, J19) are allowed further past the outline by the legality budget, and
 * they stand at a fixed distance from the edge at every size, so the part of each one's grown bounding box that lies
 * beyond that shared room, measured on the committed board of width `boardWidth`, is taken off the need. A bounding box
 * holds its shape, so this takes off at least the shape's own outside area and the bound stays necessary.
 */
export function widthFloor(bodies: readonly FitBody[], intent: unknown, edge: number, boardWidth: number, gap: number): { readonly area: number; readonly southEdge: number; readonly northEdge: number; readonly value: number } {
  const parts = bodies.filter((b) => !b.boardOnly)
  const split = lowerBoundAreas(parts)
  const H = EURORACK_PANEL_SIDE_MM
  const growth = gap / 2
  const g = growth - edge
  const anchors = new Set(isRecord(intent) && Array.isArray(intent["must_lock"]) ? intent["must_lock"].map(String) : [])
  const grown = (refs: readonly string[]): number =>
    refs.reduce((sum, r) => {
      const b = bodyOf(parts, r)
      return sum + bodyGrown(b, growth) - (anchors.has(r) ? anchorOutside(b, growth, boardWidth, g) : 0)
    }, 0)
  const area = grown(split.top) / (H + 2 * g) - 2 * g
  const { edges } = parse(intent)
  const on = (edge: string): readonly string[] => [...edges].filter(([ref, e]) => e === edge && ref !== "J19").map(([ref]) => ref)
  const southEdge = run(parts, on("south"), "south", gap) + 2 * cornerReserveMm(gap)
  const northEdge = run(parts, on("north"), "north", gap) + 2 * cornerReserveMm(gap)
  return { area, southEdge, northEdge, value: Math.floor(Math.max(area, southEdge, northEdge) * 100) / 100 }
}

/**
 * The area of a locked anchor's courtyard bounding box, grown by `growth`, outside the shared room [-g, W + g] x [-g, H + g]
 * of a board `boardWidth` deep (`widthFloor` credits it). The ring is refused by name, never read as empty: an empty
 * ring's box is NaN, which would pass through the width floor unseen.
 */
export function anchorOutside(b: BoundBody, growth: number, boardWidth: number, g: number): number {
  const ring = oneRing(b, "its overhang outside the shared room (a locked anchor's credit in the width floor)")
  const H = EURORACK_PANEL_SIDE_MM
  const x0 = Math.min(...ring.map((p) => p.x)) - growth
  const x1 = Math.max(...ring.map((p) => p.x)) + growth
  const y0 = Math.min(...ring.map((p) => p.y)) - growth
  const y1 = Math.max(...ring.map((p) => p.y)) + growth
  const inX = Math.max(0, Math.min(x1, boardWidth + g) - Math.max(x0, -g))
  const inY = Math.max(0, Math.min(y1, H + g) - Math.max(y0, -g))
  return (x1 - x0) * (y1 - y0) - inX * inY
}

/**
 * The zones a resolver result places, by block name: each block's four bounds and its face (undefined: on no one face).
 * A result with no `blocks` list is refused by name: read as no zones, it would report every intent as fitting at every
 * depth and set the size search's lower bound with nothing checked.
 */
export function resolvedZones(resolved: Readonly<Record<string, unknown>>, w: number): ReadonlyMap<string, { readonly rect: readonly [number, number, number, number]; readonly side: string | undefined }> {
  const blocks = resolved["blocks"]
  if (!Array.isArray(blocks)) {
    throw new Error(`${WHERE}: the zone resolver (tools/pcb/resolve-intent-zones.ts) gave no "blocks" list at depth ${w.toFixed(1)}; a missing list is not read as no zones, since every intent would then fit. Fix the resolver or the intent.`)
  }
  const zones = new Map<string, { readonly rect: readonly [number, number, number, number]; readonly side: string | undefined }>()
  for (const b of blocks) {
    if (isRecord(b) && typeof b["name"] === "string" && Array.isArray(b["zone"])) {
      // a block with no side is on no one face, so it is held against every other zone, as the engine holds it
      zones.set(b["name"], { rect: zoneRect(b["name"], b["zone"].map(Number)), side: typeof b["side"] === "string" ? b["side"] : undefined })
    }
  }
  return zones
}

/**
 * A resolved zone as its four bounds (x0, y0, x1, y1). Refuses anything but four finite numbers, naming the zone: a bound
 * read as 0 for want of one would report or hide an overlap or a shortfall without saying so.
 */
export function zoneRect(name: string, z: readonly number[]): readonly [number, number, number, number] {
  const [x0, y0, x1, y1] = z
  if (z.length !== 4 || x0 === undefined || y0 === undefined || x1 === undefined || y1 === undefined || !z.every(Number.isFinite)) {
    throw new Error(`${WHERE}: the resolver gave zone ${name} as [${z.join(", ")}], not four numbers (x0, y0, x1, y1); a zone's bounds are not defaulted, so fix the resolver or the intent`)
  }
  return [x0, y0, x1, y1]
}

/** Every way this intent's zones cannot hold their parts at depth `w` (necessary conditions only); empty when they can. */
export function zoneFindings(intent: unknown, bodies: readonly FitBody[], w: number, gap: number): readonly string[] {
  const H = EURORACK_PANEL_SIDE_MM
  const growth = gap / 2
  let resolved: Readonly<Record<string, unknown>>
  try {
    resolved = resolveIntentZones(intent, { x0: 0, y0: 0, x1: w, y1: H }, "floorplan-intent.json")
  } catch (error) {
    return [`at ${w.toFixed(1)} the zones do not resolve: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`]
  }
  const zones = resolvedZones(resolved, w)
  const { blocks, edges } = parse(intent)
  const out: string[] = []
  // Two zones on one face that overlap: the engine grades it intent_zone_overlap, an intent no placement can satisfy
  // (krt py_placer/placement/floorplan.py), so no depth at which it happens is a fit. The resolver does not refuse it.
  const named = [...zones.entries()]
  named.forEach(([a, za], i) => {
    for (const [b, zb] of named.slice(i + 1)) {
      if (za.side !== undefined && zb.side !== undefined && za.side !== zb.side) continue
      const dx = Math.min(za.rect[2], zb.rect[2]) - Math.max(za.rect[0], zb.rect[0])
      const dy = Math.min(za.rect[3], zb.rect[3]) - Math.max(za.rect[1], zb.rect[1])
      if (dx > 1e-9 && dy > 1e-9) out.push(`${a} and ${b} overlap by ${(dx * dy).toFixed(2)} mm2 on one face (intent_zone_overlap)`)
    }
  })
  for (const block of blocks) {
    const z = zones.get(block.name)
    if (z === undefined) continue
    const [x0, y0, x1, y1] = z.rect
    const need = block.refs.reduce((sum, r) => sum + bodyGrown(bodyOf(bodies, r), growth), 0)
    const room = (x1 - x0 + 2 * (ZONE_TOLERANCE_MM + growth)) * (y1 - y0 + 2 * (ZONE_TOLERANCE_MM + growth))
    if (need > room) out.push(`${block.name}: its grown courtyards need ${need.toFixed(1)} mm2 and the zone holds ${room.toFixed(1)}`)
    for (const edge of ["north", "south", "east", "west"]) {
      const refs = block.refs.filter((r) => edges.get(r) === edge)
      if (refs.length === 0) continue
      const span = edge === "north" || edge === "south" ? edgeAvailable(x0, x1, w, gap) : edgeAvailable(y0, y1, H, gap)
      const needRun = run(bodies, refs, edge, gap)
      if (needRun > span) out.push(`${block.name}: its ${refs.length} wire pad group(s) need ${needRun.toFixed(2)} mm along the ${edge} edge and the zone has ${span.toFixed(2)}`)
    }
  }
  return out
}

/** The first depth, on a 0.1 mm grid from 80 to 406.4, at which the intent's zones meet every necessary condition. */
export function firstFitDepth(intent: unknown, bodies: readonly FitBody[], gap: number): { readonly depth: number; readonly binding: string } {
  let last: readonly string[] = []
  for (let tenth = 800; tenth <= EURORACK_MAX_DEPTH_MM * 10 + 1e-6; tenth++) {
    const w = tenth / 10
    const findings = zoneFindings(intent, bodies, w, gap)
    if (findings.length === 0) return { depth: w, binding: last[0] ?? "none: the intent fits from 80 mm" }
    last = findings
  }
  throw new Error(`${WHERE}: the intent's zones meet their necessary conditions at no depth up to ${EURORACK_MAX_DEPTH_MM} mm: ${last.join("; ")}`)
}
