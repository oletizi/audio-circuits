/**
 * RESOLVE THE APPROVED, OUTLINE-INDEPENDENT INTENT AGAINST A BOARD'S ACTUAL
 * OUTLINE, and write the resolved copy the engine consumes.
 *
 * WHY THIS EXISTS, which is the only interesting thing about it. The approved
 * `floorplan-intent.json` declares no coordinates: the board outline is Task
 * 8's decision, and a rectangle approved before that decision would be stale
 * the moment the outline moved - the regrade would then check the wrong
 * rectangle while reporting a pass. But a zone-less intent cannot drive the
 * tool it exists to drive. Measured by this plan's independent reviewer, over
 * sixteen seeding runs: `place_seed.py` places a block early only when that
 * block carries a zone rect (`zones_by_name = {z.name: z for z in
 * intent.blocks if z.rect is not None}`), and its decap stage seats a cap only
 * against a supply pin of an **already-placed** IC. With no zone anywhere, U1
 * is never placed early, the decap stage seats nothing, and the one rule in
 * the intent doing real work becomes unreachable. Zero clean seeds in sixteen
 * runs.
 *
 * So the intent declares its geometry as FRACTIONS of whatever outline the
 * board turns out to have, and this tool turns those fractions into the rects
 * the engine reads. The fractions are approved; the rects are derived. That is
 * the same arrangement the mounting-hole keepouts already use, and it is what
 * keeps the agent that produces a placement from authoring the criteria it is
 * graded against: nothing here chooses a fraction, and nothing downstream
 * chooses a rect.
 *
 * THIS TOOL NEVER WRITES A BOARD AND NEVER CHOOSES AN OUTLINE. It reads
 * Edge.Cuts and refuses a board that has none, naming whose decision that is.
 */
import fs from "node:fs"
import { parseSexpr, child, type SNode } from "../../lib/kicad/sexpr.ts"
import { edgeCutsShapes, openRing, sameRing, type EdgePoint } from "./edge-cuts.ts"
import { declaredPanelBoard } from "./panel-intent.ts"

/** The outline's bounding box, in board millimetres. */
export interface Bounds {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}

/** The four compass edges the engine names, as it spells them. */
export type Edge = "north" | "south" | "east" | "west"

const EDGE_LAYER = "Edge.Cuts"
const SHAPES = /^gr_(line|rect|poly|arc|circle)$/

function pointsOf(node: SNode, where: string): readonly (readonly [number, number])[] {
  const out: (readonly [number, number])[] = []
  for (const key of ["start", "end", "mid", "center"]) {
    const found = child(node, key)
    if (found === undefined) continue
    const x = Number(found.atoms[0])
    const y = Number(found.atoms[1])
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error(`${where}: (${node.name} (${key} ...)) does not carry two numbers`)
    }
    out.push([x, y])
  }
  for (const pts of node.nodes.filter((n) => n.name === "pts")) {
    for (const xy of pts.nodes.filter((n) => n.name === "xy")) {
      out.push([Number(xy.atoms[0]), Number(xy.atoms[1])])
    }
  }
  if (out.length === 0) {
    throw new Error(
      `${where}: a (${node.name} ...) on ${EDGE_LAYER} carries no point this tool can read. It is ` +
        "refused rather than skipped: an outline shape silently dropped shrinks the bounding box " +
        "and every fraction below would resolve against the wrong rectangle.",
    )
  }
  return out
}

/**
 * The bounding box of a board's `Edge.Cuts` geometry.
 *
 * A circle or an arc is expanded to its full extent rather than read as its
 * two literal points - a rounded corner read as a chord would pull the box in.
 */
export function outlineBounds(boardText: string, where: string): Bounds {
  const root = parseSexpr(boardText)
  const xs: number[] = []
  const ys: number[] = []
  for (const node of root.nodes) {
    if (!SHAPES.test(node.name)) continue
    if (child(node, "layer")?.atoms[0] !== EDGE_LAYER) continue
    if (node.name === "gr_circle") {
      const centre = child(node, "center")
      const edge = child(node, "end")
      if (centre === undefined || edge === undefined) {
        throw new Error(`${where}: a gr_circle on ${EDGE_LAYER} has no center/end pair`)
      }
      const cx = Number(centre.atoms[0])
      const cy = Number(centre.atoms[1])
      const r = Math.hypot(Number(edge.atoms[0]) - cx, Number(edge.atoms[1]) - cy)
      xs.push(cx - r, cx + r)
      ys.push(cy - r, cy + r)
      continue
    }
    for (const [x, y] of pointsOf(node, where)) {
      xs.push(x)
      ys.push(y)
    }
  }
  if (xs.length === 0) {
    throw new Error(
      `${where} has no ${EDGE_LAYER} geometry, so there is no outline to resolve the intent's ` +
        "fractions against. This is not defaulted to a rectangle: the board outline is Task 8's " +
        "decision in docs/superpowers/plans/2026-11-12-agent-pcb-place-and-route-phase-1.md, and " +
        "a rectangle invented here would become the design by accident.",
    )
  }
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
}

/**
 * Which edge of this outline is a LONG one.
 *
 * `south` and `east` are the two the engine would call the far edges in x and
 * y. The choice between the two members of a long pair is a tie, and a tie
 * broken differently on two runs is worse than a tie broken arbitrarily once,
 * so the rule names one. A square board has no long edge and takes `south` by
 * the same argument.
 */
export function longEdge(bounds: Bounds): Edge {
  return bounds.x1 - bounds.x0 >= bounds.y1 - bounds.y0 ? "south" : "east"
}

interface Record_ {
  [key: string]: unknown
}

/**
 * The board size an intent DECLARES, or `undefined` when it declares none.
 *
 * `undefined` is not a default and not a pass: `./resolved-intent.ts`'s CLI says
 * out loud that the size went unchecked, and
 * `tests/pcb/resolve-intent-zones.test.ts` pins that the APPROVED intent carries
 * `[150, 100]` - so this key disappearing is a red test rather than a guard
 * quietly switching itself off.
 *
 * **THIS SAID `resolveIntentZones` PRINTS IT, AND IT DOES NOT.** That console
 * output moved to `./resolved-intent.ts` when the CLI moved there, so the
 * sentence named a function that prints nothing. See that file's `note` field
 * for the same class of defect and the reason both happened in one change.
 *
 * A `rect` here is REFUSED, by the same argument the approved file makes for
 * declaring a size: a rect carries an origin, an origin is a board coordinate,
 * and where the rectangle sits on the sheet is not a criterion anybody ruled on.
 */
export function declaredEnvelopeSize(
  intent: unknown,
  where: string,
): readonly [number, number] | undefined {
  const root = asRecord(intent, where)
  const envelope = root["envelope"]
  if (envelope === undefined) return undefined
  // A panel board's outline is the panel model's (`./panel-intent.ts`), which refuses a size or polygon beside it.
  if (declaredPanelBoard(intent, where) !== undefined) return undefined
  const spec = asRecord(envelope, `${where}: envelope`)
  if (spec["rect"] !== undefined) {
    throw new Error(
      `${where}: envelope.rect is declared. This file declares a SIZE, not a rect - a rect carries ` +
        "an origin, and an origin is a board coordinate that goes stale the moment the outline is " +
        "moved on the sheet. Declare envelope.size_mm and let the origin be wherever the board puts it.",
    )
  }
  const size = spec["size_mm"]
  if (size !== undefined && spec["polygon"] !== undefined) {
    throw new Error(
      `${where}: envelope declares both size_mm and polygon. They are two statements of one outline, and the ` +
        "resolver will not choose between them: declare the polygon for a fixed outline, or the size for a rectangle.",
    )
  }
  if (size === undefined && spec["polygon"] !== undefined) return undefined
  if (size === undefined) {
    throw new Error(
      `${where}: envelope is declared with no size_mm. An envelope block that constrains nothing ` +
        "is worse than none at all: it reads as a declared board size to anyone who greps for one.",
    )
  }
  const pair = asArray(size, `${where}: envelope.size_mm`)
  if (pair.length !== 2) {
    throw new Error(`${where}: envelope.size_mm has ${pair.length} entries, expected two: [width, height]`)
  }
  const [width, height] = pair.map((value, index) => {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      throw new Error(
        `${where}: envelope.size_mm[${index}] is ${JSON.stringify(value)}, not a positive number of mm.`,
      )
    }
    return value
  }) as [number, number]
  return [width, height]
}

/**
 * The closed outline polygon an intent DECLARES (`envelope.polygon`, `[x, y]` pairs with the first repeated at the
 * end), or `undefined` when it declares none.
 *
 * A POLYGON CARRIES COORDINATES, AND THAT IS WHY IT IS ACCEPTED HERE ONLY FOR A FIXED OUTLINE. The size rule above
 * refuses a rect because a rect's origin is a board coordinate nobody ruled on. A board whose outline IS ruled - the
 * h7 Seed prototype's main board, cut to the box (`circuits/h7-seed-prototype/layout/outline.ts`) - has nothing
 * else to declare, and its coordinates are the ruling. `requireDeclaredPolygon` then holds the board to it.
 */
export function declaredEnvelopePolygon(intent: unknown, where: string): readonly EdgePoint[] | undefined {
  const root = asRecord(intent, where)
  if (root["envelope"] === undefined) return undefined
  const spec = asRecord(root["envelope"], `${where}: envelope`)
  if (spec["polygon"] === undefined) return undefined
  declaredEnvelopeSize(intent, where)
  const points = asArray(spec["polygon"], `${where}: envelope.polygon`).map((pair, i) => {
    const xy = asArray(pair, `${where}: envelope.polygon[${i}]`)
    const [x, y] = xy
    if (xy.length !== 2 || typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error(`${where}: envelope.polygon[${i}] is ${JSON.stringify(pair)}, not an [x, y] pair of mm`)
    }
    return { x, y }
  })
  openRing(points, `${where}: envelope.polygon`)
  return points
}

/** How far a declared polygon's vertex may sit from the board's before it is a different outline. */
export const POLYGON_TOLERANCE_MM = 0.001

/**
 * Refuses a board whose Edge.Cuts polygon is not the one its intent declares, to `POLYGON_TOLERANCE_MM`; returns the
 * declared polygon, or `undefined` when the intent declares none. The comparison is the polygon's, vertex by vertex,
 * not its bounding box's: two outlines with one box differ in exactly the places a part or a keep-out might sit.
 */
export function requireDeclaredPolygon(intent: unknown, boardText: string, intentWhere: string, boardWhere: string): readonly EdgePoint[] | undefined {
  const declared = declaredEnvelopePolygon(intent, intentWhere)
  if (declared === undefined) return undefined
  const polys = edgeCutsShapes(boardText, boardWhere).flatMap((s) => (s.kind === "poly" ? [s.points] : []))
  if (polys.length !== 1) {
    throw new Error(
      `${intentWhere} declares envelope.polygon, and ${boardWhere} has ${polys.length === 0 ? "no Edge.Cuts polygon" : `${polys.length} Edge.Cuts polygons`}, ` +
        "so there is no one board outline to hold it to. Write the declared polygon with `bun tools/pcb/board-outline.ts " +
        "<board> --write-polygon <outline.json>`; the resolver never resolves against an outline it cannot match.",
    )
  }
  const board = polys[0] ?? []
  const ring = openRing(declared, `${intentWhere}: envelope.polygon`)
  if (!sameRing(ring, board, POLYGON_TOLERANCE_MM)) {
    throw new Error(
      `${boardWhere}'s Edge.Cuts polygon (${board.length} vertices) does not match ${intentWhere}'s envelope.polygon ` +
        `(${ring.length} vertices) to ${POLYGON_TOLERANCE_MM} mm. THE DECLARED OUTLINE IS THE RULING, so the board is ` +
        "wrong and not the intent: every zone resolves against this outline, and resolving against a different one " +
        "would move the criteria silently. Rewrite the board's outline from the layout data; do not edit the intent to match.",
    )
  }
  return declared
}

/** What the resolver says about an outline that is not a rectangle: its rects are fractions of the bounding box. */
export interface OutlineShape {
  readonly kind: "polygon"
  readonly vertices: number
  readonly note: string
}

/**
 * `undefined` for a board whose Edge.Cuts is a rectangle (pt2399-core's, unchanged); for a board whose outline is a
 * polygon that is not its own bounding box, what the resolver must say out loud: the zone fractions resolve against
 * the BOUNDING BOX, so a zone can reach into a notch or a corner allowance the polygon cuts away.
 */
export function outlineShape(boardText: string, where: string): OutlineShape | undefined {
  const polys = edgeCutsShapes(boardText, where).flatMap((s) => (s.kind === "poly" ? [s.points] : []))
  const poly = polys[0]
  if (polys.length !== 1 || poly === undefined) return undefined
  const b = outlineBounds(boardText, where)
  const corners = [{ x: b.x0, y: b.y0 }, { x: b.x1, y: b.y0 }, { x: b.x1, y: b.y1 }, { x: b.x0, y: b.y1 }]
  if (sameRing(poly, corners, POLYGON_TOLERANCE_MM)) return undefined
  return {
    kind: "polygon",
    vertices: poly.length,
    note:
      `the board outline is a ${poly.length}-vertex polygon, and every zone was resolved against its bounding box ` +
      `[${b.x0}, ${b.y0}, ${b.x1}, ${b.y1}], not the polygon: a zone can reach into a corner allowance or a notch the ` +
      "outline cuts away, and the engine's own legality check against the board edge is what catches a part placed there.",
  }
}

/** How far a board's outline may differ from the declared size before it is a different board. */
export const SIZE_TOLERANCE_MM = 0.001

/**
 * Refuses a board whose outline is not the size its intent declares.
 *
 * THIS IS THE GUARD THE APPROVED INTENT ASKED FOR AND SAID DID NOT EXIST:
 * *"No tool compares this size to the board's Edge.Cuts today... until it exists
 * this number is authored and unchecked."* It lives in the resolver because the
 * resolver is already the thing that opens the board and reads its outline.
 *
 * **WHAT IT DOES NOT BUY, corrected: this docstring claimed that "EVERY consumer
 * of the resolved intent goes through here - so a board quietly resized cannot
 * reach the seeder or the grader without passing this".** It cannot. The
 * resolved intent is a separate file handed to the engine as a separate
 * argument, so a resolved file left on disk from before an outline change
 * reaches the grader without passing anything. This guard binds the RESOLUTION;
 * `verifyResolvedIntent` and `make grade-pt2399-core` are what bind the use.
 *
 * It compares the SIZE and ignores the origin, deliberately: the intent declares
 * a size precisely so that moving the rectangle on the sheet is not a change to
 * the design.
 */
export function requireDeclaredSize(
  intent: unknown,
  bounds: Bounds,
  intentWhere: string,
  boardWhere: string,
): readonly [number, number] | undefined {
  const size = declaredEnvelopeSize(intent, intentWhere)
  if (size === undefined) return undefined
  const width = bounds.x1 - bounds.x0
  const height = bounds.y1 - bounds.y0
  const off = Math.max(Math.abs(width - size[0]), Math.abs(height - size[1]))
  if (off > SIZE_TOLERANCE_MM) {
    throw new Error(
      `${boardWhere} has a ${width.toFixed(3)} x ${height.toFixed(3)} mm outline, but ${intentWhere} ` +
        `declares envelope.size_mm ${size[0]} x ${size[1]} mm (off by ${off.toFixed(3)} mm). ` +
        "THE DECLARED SIZE IS THE OWNER'S DECISION AND THIS IS NOT RESOLVED AGAINST THE BOARD " +
        "INSTEAD: every zone fraction in this intent is a fraction OF the outline, so resolving " +
        "against a different rectangle would silently move the criteria the placement is graded " +
        "against - which is exactly the staleness the fractions exist to prevent. Write the " +
        "declared size with `bun tools/pcb/board-outline.ts <board> --write-declared " +
        "<intent> <x> <y> <uuid>`; do not edit the declared size to match the board.",
    )
  }
  return size
}

function asRecord(value: unknown, where: string): Record_ {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${where}: expected a JSON object`)
  }
  return value as Record_
}

function asArray(value: unknown, where: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`${where}: expected a JSON array`)
  return value
}

function fraction(value: unknown, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error(
      `${where}: expected a fraction of the outline between 0 and 1, got ${JSON.stringify(value)}. ` +
        "Fractions are the whole point of this construct - a millimetre figure here would be a " +
        "coordinate approved before the outline exists.",
    )
  }
  return value
}

/**
 * The approved intent plus the rects and the compass edge its
 * `context.outline_derivation` says to compute from this outline.
 *
 * It refuses an approved file that already carries a rect, because the two
 * mechanisms would then disagree silently about which one the engine read.
 */
export function resolveIntentZones(intent: unknown, bounds: Bounds, where: string): Record_ {
  const root = asRecord(intent, where)
  // The intent's own envelope block is validated HERE, wherever the intent is
  // read: a declared `rect`, or a `size_mm` that is not two positive numbers,
  // is a statement about this file and is wrong against every board. The
  // comparison against a REAL outline is in `resolveToFile` below, because this
  // function takes a `Bounds` with no board behind it and cannot tell a board's
  // own outline from one a caller made up for a unit test.
  declaredEnvelopeSize(root, where)
  const context = asRecord(root["context"], `${where}: context`)
  const derivation = context["outline_derivation"]
  if (derivation === undefined) {
    throw new Error(
      `${where}: no context.outline_derivation. This tool exists to resolve that construct and ` +
        "has nothing else to do; an intent without one either needs no resolving, in which case " +
        "do not run this, or has lost the key, in which case the zones would silently vanish.",
    )
  }
  const spec = asRecord(derivation, `${where}: context.outline_derivation`)
  const zones = asRecord(spec["zones"], `${where}: context.outline_derivation.zones`)
  const blocks = asArray(root["blocks"], `${where}: blocks`).map((b, i) =>
    asRecord(b, `${where}: blocks[${i}]`),
  )
  const width = bounds.x1 - bounds.x0
  const height = bounds.y1 - bounds.y0

  const named = new Set<string>()
  const out = blocks.map((block) => {
    const name = block["name"]
    if (typeof name !== "string") throw new Error(`${where}: a block has no string name`)
    if (block["zone"] !== undefined) {
      throw new Error(
        `${where}: block "${name}" already carries a zone rect. The approved intent declares no ` +
          "coordinates; a rect in it means either that this tool has already run on its output, " +
          "or that someone hard-coded one. Resolve from the approved file, never from a resolved one.",
      )
    }
    const frac = zones[name]
    if (frac === undefined) return block
    named.add(name)
    const four = asArray(frac, `${where}: context.outline_derivation.zones.${name}`)
    if (four.length !== 4) {
      throw new Error(
        `${where}: context.outline_derivation.zones.${name} has ${four.length} entries, expected ` +
          "four: [x0, y0, x1, y1] as fractions of the outline.",
      )
    }
    const [fx0, fy0, fx1, fy1] = four.map((v, i) =>
      fraction(v, `${where}: context.outline_derivation.zones.${name}[${i}]`),
    ) as [number, number, number, number]
    if (fx0 >= fx1 || fy0 >= fy1) {
      throw new Error(
        `${where}: context.outline_derivation.zones.${name} is empty or inverted ` +
          `([${four.join(", ")}]). A zone with no area admits no part and would fail every seed.`,
      )
    }
    return {
      ...block,
      zone: [
        round4(bounds.x0 + fx0 * width),
        round4(bounds.y0 + fy0 * height),
        round4(bounds.x0 + fx1 * width),
        round4(bounds.y0 + fy1 * height),
      ],
    }
  })

  for (const name of Object.keys(zones)) {
    if (named.has(name)) continue
    throw new Error(
      `${where}: context.outline_derivation.zones names "${name}", which is not a declared block. ` +
        "A zone for a block that does not exist constrains nothing and would resolve silently.",
    )
  }

  const edgeRule = spec["header_edge"]
  const connectors = asArray(root["edge_connectors"], `${where}: edge_connectors`).map((c, i) =>
    asRecord(c, `${where}: edge_connectors[${i}]`),
  )
  const resolvedConnectors = connectors.map((connector) => {
    if (edgeRule === undefined) return connector
    const rule = asRecord(edgeRule, `${where}: context.outline_derivation.header_edge`)
    if (rule["ref"] !== connector["ref"]) return connector
    if (connector["edge"] !== undefined) {
      throw new Error(
        `${where}: edge connector ${String(connector["ref"])} already carries an edge. The compass ` +
          "edge is derived from the outline's aspect, so a literal one in the approved file is a " +
          "coordinate decision taken before the outline existed.",
      )
    }
    return { ...connector, edge: longEdge(bounds) }
  })
  if (edgeRule !== undefined) {
    const rule = asRecord(edgeRule, `${where}: context.outline_derivation.header_edge`)
    const ref = rule["ref"]
    if (!connectors.some((c) => c["ref"] === ref)) {
      throw new Error(
        `${where}: context.outline_derivation.header_edge names ${JSON.stringify(ref)}, which is ` +
          "not in edge_connectors. The derived edge would then be computed and dropped, and the " +
          "seeder would go on refusing to seat the part - the defect this rule exists to fix.",
      )
    }
  }

  return { ...root, blocks: out, edge_connectors: resolvedConnectors }
}

function round4(value: number): number {
  return Math.round(value * 10000) / 10000
}
