/**
 * TWO FORMS AN APPROVED INTENT MAY USE WHEN ITS BOARD'S OUTLINE IS SEARCHED RATHER THAN FIXED (h7 Seed bench board
 * plan, Task 9; `./resolve-intent-zones.ts` is the resolver that calls these).
 *
 * The bench board is 108 mm on the side that faces a Eurorack panel and its depth is searched in 5 mm steps up to
 * 406.4 mm (CR-BENCH-OUTLINE-SEARCH, docs/h7-seed-bench/decisions.md). Its approved intent is resolved against every
 * candidate, so:
 *
 * 1. **A zone bound may be a distance in millimetres from one edge**, `{ "from": "east", "mm": 52.5 }`, beside the
 *    fraction the four-number form takes. A fraction of the depth is the right statement for a region that should grow
 *    with the board, and the wrong one for something that sits a fixed distance from an edge at every size - the Seed's
 *    plan, whose USB end is flush with the right edge (CR-BENCH-SEED-POSE), or a strip along an edge. The distance is
 *    from an EDGE, never from an origin, so it carries no board coordinate: the same argument by which the size rule
 *    refuses a rect.
 * 2. **The envelope may state size bounds**, `size_bounds_mm: { width: { max }, height: { min, max } }`, in place of the
 *    one fixed `size_mm` that would refuse every candidate but one, and `panel_edge` names the compass edge that faces
 *    the panel. The bounds are checked against the board's outline on every resolution, so a candidate outside them is
 *    refused by name rather than graded.
 *
 * A bound that lands outside the outline, an edge on the wrong axis, a zone that is empty or inverted at the size it is
 * resolved against, and an unknown key are each refused, naming the figure. Nothing is clamped.
 */
import type { Bounds, Edge } from "./resolve-intent-zones.ts"

interface Record_ {
  readonly [key: string]: unknown
}

const isRecord = (v: unknown): v is Record_ => typeof v === "object" && v !== null && !Array.isArray(v)
const r4 = (v: number): number => Math.round(v * 10000) / 10000
const EDGES: readonly Edge[] = ["north", "south", "east", "west"]
const isEdge = (v: unknown): v is Edge => typeof v === "string" && EDGES.some((e) => e === v)

type Corner = "x0" | "y0" | "x1" | "y1"
const CORNERS: readonly Corner[] = ["x0", "y0", "x1", "y1"]

function fraction(value: unknown, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error(
      `${where}: expected a fraction of the outline between 0 and 1, got ${JSON.stringify(value)}. ` +
        "Fractions are the whole point of this construct - a millimetre figure here would be a " +
        'coordinate approved before the outline exists (a fixed distance from an edge is written { "from": <edge>, "mm": <n> }).',
    )
  }
  return value
}

/** One bound of a zone on its axis: a fraction of the outline, or a distance in from an edge on that axis. */
function bound(value: unknown, corner: Corner, bounds: Bounds, where: string): number {
  const xAxis = corner.startsWith("x")
  const lo = xAxis ? bounds.x0 : bounds.y0
  const hi = xAxis ? bounds.x1 : bounds.y1
  if (!isRecord(value)) return r4(lo + fraction(value, `${where}.${corner}`) * (hi - lo))
  const keys = Object.keys(value)
  if (keys.length !== 2 || !keys.includes("from") || !keys.includes("mm")) {
    throw new Error(`${where}.${corner}: an edge bound is exactly { "from": <edge>, "mm": <distance> }, got keys ${JSON.stringify(keys)}`)
  }
  const from = value["from"]
  const near = xAxis ? "west" : "north"
  const far = xAxis ? "east" : "south"
  if (from !== near && from !== far) {
    throw new Error(`${where}.${corner}: from ${JSON.stringify(from)}; a ${xAxis ? "x" : "y"} bound is measured from the ${near} or ${far} edge, the two on its own axis`)
  }
  const mm = value["mm"]
  if (typeof mm !== "number" || !Number.isFinite(mm)) throw new Error(`${where}.${corner}: mm ${JSON.stringify(mm)} is not a number of millimetres`)
  if (mm < 0 || mm > hi - lo) {
    throw new Error(
      `${where}.${corner}: ${mm} mm in from the ${String(from)} edge is outside the outline, which is ${r4(hi - lo)} mm on this axis. ` +
        "The bound is not clamped: a zone that reaches past the far edge at this size is a zone the intent did not state.",
    )
  }
  return r4(from === near ? lo + mm : hi - mm)
}

/**
 * A zone's rect on `bounds`: the four-fraction form `[x0, y0, x1, y1]`, or `{ x0, y0, x1, y1 }` whose bounds are each a
 * fraction or an edge distance. Refuses an empty or inverted result, naming the size it was resolved at.
 */
export function resolveZone(value: unknown, bounds: Bounds, where: string): readonly [number, number, number, number] {
  let rect: readonly [number, number, number, number]
  if (Array.isArray(value)) {
    if (value.length !== 4) {
      throw new Error(`${where} has ${value.length} entries, expected four: [x0, y0, x1, y1] as fractions of the outline.`)
    }
    const [a, b, c, d] = value.map((v: unknown, i) => fraction(v, `${where}[${i}]`))
    if (a === undefined || b === undefined || c === undefined || d === undefined) throw new Error(`${where}: four fractions expected`)
    rect = [r4(bounds.x0 + a * (bounds.x1 - bounds.x0)), r4(bounds.y0 + b * (bounds.y1 - bounds.y0)), r4(bounds.x0 + c * (bounds.x1 - bounds.x0)), r4(bounds.y0 + d * (bounds.y1 - bounds.y0))]
  } else if (isRecord(value)) {
    const unknown = Object.keys(value).filter((k) => !CORNERS.some((c) => c === k))
    if (unknown.length > 0) throw new Error(`${where}: unknown key(s) ${unknown.join(", ")}; a zone object has x0, y0, x1, y1 and nothing else`)
    const missing = CORNERS.filter((c) => value[c] === undefined)
    if (missing.length > 0) throw new Error(`${where}: no ${missing.join(", ")}; a zone object states all four bounds`)
    rect = [bound(value["x0"], "x0", bounds, where), bound(value["y0"], "y0", bounds, where), bound(value["x1"], "x1", bounds, where), bound(value["y1"], "y1", bounds, where)]
  } else {
    throw new Error(`${where}: expected [x0, y0, x1, y1] fractions or an { x0, y0, x1, y1 } object, got ${JSON.stringify(value)}`)
  }
  if (rect[0] >= rect[2] || rect[1] >= rect[3]) {
    throw new Error(
      `${where} is empty or inverted ([${rect.join(", ")}]) on the ${r4(bounds.x1 - bounds.x0)} x ${r4(bounds.y1 - bounds.y0)} mm outline. ` +
        "A zone with no area admits no part and would fail every seed.",
    )
  }
  return rect
}

export interface SideBound {
  readonly min?: number
  readonly max?: number
}

export interface SizeBounds {
  readonly width: SideBound
  readonly height: SideBound
  readonly panelEdge?: Edge
}

function sideBound(value: unknown, where: string): SideBound {
  if (!isRecord(value)) throw new Error(`${where}: expected { min?, max? } in mm`)
  const unknown = Object.keys(value).filter((k) => k !== "min" && k !== "max")
  if (unknown.length > 0) throw new Error(`${where}: unknown key(s) ${unknown.join(", ")}; a side bound has min and/or max`)
  const out: { min?: number; max?: number } = {}
  for (const k of ["min", "max"] as const) {
    const v = value[k]
    if (v === undefined) continue
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) throw new Error(`${where}.${k} is ${JSON.stringify(v)}, not a positive number of mm`)
    out[k] = v
  }
  if (out.min === undefined && out.max === undefined) throw new Error(`${where} states neither min nor max; a bound that bounds nothing reads as one to anyone who greps for it`)
  if (out.min !== undefined && out.max !== undefined && out.min > out.max) throw new Error(`${where}: min ${out.min} is greater than max ${out.max}; no outline meets it`)
  return out
}

/** The size bounds an intent's envelope declares (`size_bounds_mm`, `panel_edge`), or `undefined` when it declares none. */
export function declaredSizeBounds(intent: unknown, where: string): SizeBounds | undefined {
  const envelope = isRecord(intent) ? intent["envelope"] : undefined
  if (!isRecord(envelope) || envelope["size_bounds_mm"] === undefined) return undefined
  const spec = envelope["size_bounds_mm"]
  if (!isRecord(spec)) throw new Error(`${where}: envelope.size_bounds_mm is not an object`)
  const unknown = Object.keys(spec).filter((k) => k !== "width" && k !== "height")
  if (unknown.length > 0) throw new Error(`${where}: envelope.size_bounds_mm has unknown key(s) ${unknown.join(", ")}; it bounds width (x) and height (y)`)
  const panel = envelope["panel_edge"]
  if (panel !== undefined && !isEdge(panel)) throw new Error(`${where}: envelope.panel_edge is ${JSON.stringify(panel)}, expected one of ${EDGES.join(", ")}`)
  return {
    width: sideBound(spec["width"], `${where}: envelope.size_bounds_mm.width`),
    height: sideBound(spec["height"], `${where}: envelope.size_bounds_mm.height`),
    ...(panel !== undefined ? { panelEdge: panel } : {}),
  }
}

/** Refuses a board whose outline is outside its intent's declared size bounds; returns them, or `undefined` when none. */
export function requireDeclaredSizeBounds(intent: unknown, bounds: Bounds, intentWhere: string, boardWhere: string): SizeBounds | undefined {
  const declared = declaredSizeBounds(intent, intentWhere)
  if (declared === undefined) return undefined
  const sides: readonly (readonly ["width" | "height", number])[] = [["width", bounds.x1 - bounds.x0], ["height", bounds.y1 - bounds.y0]]
  for (const [side, measured] of sides) {
    const b = declared[side]
    const tol = 0.001
    if ((b.min !== undefined && measured < b.min - tol) || (b.max !== undefined && measured > b.max + tol)) {
      throw new Error(
        `${boardWhere} has an outline ${side} ${measured.toFixed(3)} mm, outside ${intentWhere}'s envelope.size_bounds_mm.${side} ` +
          `(min ${b.min ?? "none"}, max ${b.max ?? "none"}). THE BOUNDS ARE THE OWNER'S, so this board is not resolved: a candidate outside ` +
          "them is not a board the approved intent describes. Resize the candidate; do not widen the bounds to match it.",
      )
    }
  }
  return declared
}
