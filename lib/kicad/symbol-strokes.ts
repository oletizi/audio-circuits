/**
 * The straight strokes a KiCad symbol draws besides its pins' legs, and where a pin's body-side end
 * meets them: the geometry half of the symbol readers, split out of `./symbol-library.ts` (which
 * keeps the name, flattening, pin and embedding readers) so each file stays under 500 lines (h7
 * pedal pages plan, final review M2). Its one use is the mounting-lug test
 * `tests/kicad/symbol-library-disk.ts` builds on `strokeEndpointsAt`.
 */
import type { SNode } from "./sexpr.ts"
import { singleUnitSubSymbols } from "./symbol-library.ts"
import type { SymbolPin } from "./symbol-library.ts"

/** A straight stroke's two endpoints, in the library frame (raw mm, not snapped to any grid). */
export type SymbolSegment = readonly [readonly [number, number], readonly [number, number]]

/** The two numbers of an `(xy x y)`-shaped child of `node` named `childName`, or undefined if absent. */
function xyOf(node: SNode, childName: string): readonly [number, number] | undefined {
  const child = node.nodes.find((n) => n.name === childName)
  if (child === undefined) return undefined
  const [x, y] = child.atoms.map(Number)
  if (x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) return undefined
  return [x, y]
}

/** Consecutive points turned into legs: `[p0,p1], [p1,p2], ...` - a single-segment `(pts ...)`
 * (every polyline this repository has read off Switch.kicad_sym) becomes exactly one leg. */
function legsOf(points: readonly (readonly [number, number])[]): SymbolSegment[] {
  const legs: SymbolSegment[] = []
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (a === undefined || b === undefined) continue
    legs.push([a, b])
  }
  return legs
}

/**
 * The straight strokes a symbol's supported units draw, BESIDES the pins' own legs: rectangle
 * edges, polyline/bezier legs, and a circle's bounding-box edges (which is what
 * `lib/schgen/render/lib-graphics.ts`'s `drawn()` - the function this ports the one assertion
 * of - also puts into its `segments` list; an `arc` there contributes to `blocks`, a
 * text-avoidance concern, and never to `segments`, so arcs are deliberately not read here
 * either). **This is scoped to exactly what `strokeEndpointsAt` needs - a stroke's ENDPOINTS -
 * and nothing past that**: no de-duplication, no bounding-box union, no µm snapping. The
 * original ported those for ITS OWN purpose (placement clearance and text avoidance in a
 * generator this repository has since deleted); reproducing them here would be writing a second
 * symbol parser for a purpose nothing in this repository has. Coordinates stay in the raw mm
 * floats `symbolPins` already returns, which is why `strokeEndpointsAt` can compare a pin's
 * computed body-side point against these endpoints without converting either side's units.
 */
export function symbolStrokeSegments(block: string): readonly SymbolSegment[] {
  const { units } = singleUnitSubSymbols(
    block,
    "symbolStrokeSegments reads single-unit symbols only, and it stays that way because nothing on " +
      "the drawing path needs it: its one use is strokeEndpointsAt's mounting-lug test, run on " +
      "single-unit switch symbols. Widen it, with a test over a real multi-unit symbol, when " +
      "something needs a multi-unit symbol's strokes.",
  )
  const segments: SymbolSegment[] = []
  for (const unit of units) {
    for (const item of unit.nodes) {
      if (item.name === "polyline" || item.name === "bezier") {
        const pts = item.nodes.find((n) => n.name === "pts")
        if (pts === undefined) continue
        const points = pts.nodes
          .filter((n) => n.name === "xy")
          .map((n): readonly [number, number] | undefined => {
            const [x, y] = n.atoms.map(Number)
            return x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)
              ? undefined
              : [x, y]
          })
          .filter((p): p is readonly [number, number] => p !== undefined)
        segments.push(...legsOf(points))
      } else if (item.name === "rectangle") {
        const start = xyOf(item, "start")
        const end = xyOf(item, "end")
        if (start === undefined || end === undefined) continue
        const [x0, y0] = start
        const [x1, y1] = end
        segments.push(...legsOf([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]))
      } else if (item.name === "circle") {
        const center = xyOf(item, "center")
        const radiusText = item.nodes.find((n) => n.name === "radius")?.atoms[0]
        const radius = radiusText === undefined ? Number.NaN : Number(radiusText)
        if (center === undefined || !Number.isFinite(radius)) continue
        const [cx, cy] = center
        segments.push(...legsOf([
          [cx - radius, cy - radius], [cx + radius, cy - radius],
          [cx + radius, cy + radius], [cx - radius, cy + radius], [cx - radius, cy - radius],
        ]))
      }
    }
  }
  return segments
}

/** Coordinates equal within float noise from two independently-evaluated expressions over the
 * same decimal literals (addition on one side, direct parse on the other). */
const COINCIDENT_EPSILON = 1e-6

/**
 * Where a pin's own drawn leg ends, at its body-side (inward) connection point - the point
 * `strokeEndpointsAt` asks whether any OTHER stroke in the symbol also ends at.
 *
 * Carried over from `endpointsAt` in `tests/schgen/ir/mechanical-pins.test.ts`: `angle` is
 * always a multiple of 90 on every symbol this repository reads, so `Math.round` on `cos`/`sin`
 * turns the trig functions' float noise (`cos(90deg)` is not exactly 0) into the exact -1/0/1
 * the direction actually is.
 */
export function pinBodyEnd(pin: SymbolPin): readonly [number, number] {
  const rad = (pin.angle * Math.PI) / 180
  return [pin.x + pin.length * Math.round(Math.cos(rad)), pin.y + pin.length * Math.round(Math.sin(rad))]
}

/**
 * How many of the symbol's OTHER strokes (`symbolStrokeSegments`, which never includes the
 * pins' own legs) have an endpoint at `pin`'s body-side connection point. Zero means no
 * conductor drawn inside the symbol reaches that pin - the geometric test
 * `lib/schgen/ir/mechanical-pins.ts`'s header and `tests/schgen/ir/mechanical-pins.test.ts`'s
 * arm 1 used to tell a mounting lug from an electrical pin, both `passive` in the library data
 * alike. Ported assertion, not a re-derivation: see that test's `endpointsAt` for the original.
 */
export function strokeEndpointsAt(block: string, pin: SymbolPin): number {
  const [ix, iy] = pinBodyEnd(pin)
  const at = (p: number, q: number): boolean => Math.abs(p - ix) < COINCIDENT_EPSILON && Math.abs(q - iy) < COINCIDENT_EPSILON
  return symbolStrokeSegments(block).filter(([a, b]) => at(a[0], a[1]) || at(b[0], b[1])).length
}
