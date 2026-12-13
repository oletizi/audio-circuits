/**
 * HOW CLOSE COPPER COMES TO EACH MOUNTING HOLE, against the washer that sits
 * there.
 *
 * WHY THIS EXISTS AS A MEASUREMENT RATHER THAN AS A RULE AREA. The four
 * `mounting_hole_*` keepouts `place-mounting-holes.ts` writes are a MECHANISM:
 * they tell the router and the zone filler to leave the washer's footprint
 * alone. The CRITERION underneath them is physical and belongs to the hardware -
 * a 7.0 mm washer clamped under an M3 screw head covers a 3.5 mm radius of the
 * board, and copper under it is copper under a metal washer.
 *
 * The owner removed the Rule Areas from the board he hand-laid before sending it
 * to fabrication, so on that board the mechanism is gone and the criterion is an
 * open question rather than an enforced one. A test asserting the Rule Areas
 * exist can only report their absence; this reports what their absence did to
 * the copper, which is the thing a person actually needs to decide about.
 *
 * WHAT IT READS, AND WHAT IT DOES NOT. Track segments (with their width taken
 * into account), vias (with their outer diameter), and every zone's
 * `filled_polygon` - the three things that put copper where no part is. It does
 * NOT read footprint pads: a pad's outline needs its parent's rotation and its
 * own shape, `pour-geometry.ts` already does that work for the pour reader, and
 * pad-to-hole clearance is governed by DRC against the board's own netclasses,
 * which is a check that already runs. **So a clear result here means "no track,
 * via or pour under the washer", not "no copper of any kind"**, and that is
 * stated rather than implied because the narrower claim is the one the caller
 * gets.
 *
 * DISTANCE IS FROM THE HOLE CENTRE, which is the washer's centre: a hole's own
 * barrel is not copper on this footprint (it is all-NPTH, see
 * `mounting-hardware.ts`), so there is nothing to subtract at the middle.
 */
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import type { SNode } from "../../lib/kicad/sexpr.ts"
import type { Bounds } from "./resolve-intent-zones.ts"
import { mountingHoles, type MountingHoleRule } from "./mounting-hardware.ts"

export type Pt = readonly [number, number]

/** One piece of copper, reduced to a fat segment: a track, a via, or one edge of a fill. */
interface CopperSpan {
  readonly kind: "track" | "via" | "pour"
  readonly layer: string
  readonly a: Pt
  readonly b: Pt
  /** Half the track width or the via diameter; 0 for a fill edge, which is already the boundary. */
  readonly half: number
}

export interface WasherClearance {
  readonly corner: string
  readonly centre: Pt
  /** Distance from the hole centre to the nearest copper, in mm. `Infinity` when the board carries none. */
  readonly gapMm: number
  readonly nearest: string
  /** `gapMm` minus the washer radius: negative means copper sits under the washer. */
  readonly marginMm: number
}

function at(node: SNode | undefined, what: string, where: string): Pt {
  const x = Number(node?.atoms[0])
  const y = Number(node?.atoms[1])
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new Error(`${where}: ${what} is not a pair of numbers, so no clearance can be measured from it.`)
  }
  return [x, y]
}

function positive(node: SNode | undefined, what: string, where: string): number {
  const value = Number(node?.atoms[0])
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${where}: ${what} is ${JSON.stringify(node?.atoms[0])}, not a positive number. It is not defaulted: a width read as 0 would understate every clearance below it.`)
  }
  return value
}

/** Point-to-segment distance. A zero-length segment degrades to point-to-point. */
export function distanceToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const length2 = dx * dx + dy * dy
  if (length2 === 0) return Math.hypot(p[0] - a[0], p[1] - a[1])
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length2))
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
}

function copperSpans(root: SNode, where: string): readonly CopperSpan[] {
  const spans: CopperSpan[] = []
  for (const segment of children(root, "segment")) {
    spans.push({
      kind: "track",
      layer: String(child(segment, "layer")?.atoms[0] ?? "?"),
      a: at(child(segment, "start"), "a segment's (start x y)", where),
      b: at(child(segment, "end"), "a segment's (end x y)", where),
      half: positive(child(segment, "width"), "a segment's (width w)", where) / 2,
    })
  }
  for (const via of children(root, "via")) {
    const centre = at(child(via, "at"), "a via's (at x y)", where)
    spans.push({
      kind: "via",
      layer: "all",
      a: centre,
      b: centre,
      half: positive(child(via, "size"), "a via's (size d)", where) / 2,
    })
  }
  for (const zone of children(root, "zone")) {
    for (const polygon of children(zone, "filled_polygon")) {
      const layer = String(child(polygon, "layer")?.atoms[0] ?? "?")
      const pts = child(polygon, "pts")
      if (pts === undefined) continue
      const points = children(pts, "xy").map((node) => at(node, "a filled_polygon (xy x y)", where))
      for (let i = 0; i < points.length; i += 1) {
        spans.push({
          kind: "pour",
          layer,
          a: points[i] as Pt,
          b: points[(i + 1) % points.length] as Pt,
          half: 0,
        })
      }
    }
  }
  return spans
}

/**
 * The nearest track, via or pour to each mounting hole the rule derives, in the
 * rule's own corner order.
 *
 * Holes come from `mountingHoles(bounds, rule)` and not from the board, for the
 * reason `mounting-hardware.ts` gives at length: a measurement taken around
 * whatever position a hole happens to occupy grades the artifact against itself.
 */
export function washerClearances(
  boardText: string,
  where: string,
  bounds: Bounds,
  rule: MountingHoleRule,
): readonly WasherClearance[] {
  const spans = copperSpans(parseSexpr(boardText), where)
  const radius = rule.envelopeDiameterMm / 2
  return mountingHoles(bounds, rule).map((hole) => {
    const centre: Pt = [hole.x, hole.y]
    let gapMm = Number.POSITIVE_INFINITY
    let nearest = "no track, via or pour on this board"
    for (const span of spans) {
      const gap = distanceToSegment(centre, span.a, span.b) - span.half
      if (gap < gapMm) {
        gapMm = gap
        nearest = `${span.kind} on ${span.layer}`
      }
    }
    return { corner: hole.corner, centre, gapMm, nearest, marginMm: gapMm - radius }
  })
}
