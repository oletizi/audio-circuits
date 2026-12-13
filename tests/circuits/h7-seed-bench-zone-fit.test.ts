/**
 * WHERE THE BENCH BOARD'S INTENT FIRST FITS, FROM THE PARTS (h7 Seed bench board plan, Task 9 fix round 2, ruling R18).
 *
 * Every figure here is re-derived on each run from the committed board's courtyards (pcbnew), the junction footprints'
 * courtyards and the approved part gap (placement-rules.json separation.part_to_part: 0 under G341, which replaced G315's
 * 2 mm on this board), never transcribed:
 * - the width floor the intent declares (envelope.size_bounds_mm.width.min): the larger of two conditions any layout of
 *   zones must meet, the top-face courtyards grown half the gap a side fitting the board, and the south edge's wire-pad run
 *   fitting between its corner holes;
 * - the first depth at which every zone of the approved intent can hold its parts' grown courtyards and every edge
 *   zone its junctions' run. This is a NECESSARY condition, not a packing: it is where the size search should start
 *   (Task 10), at the first 5 mm step at or above it; OUTLINE_SIZE, provisional or searched, is one of the search's candidates.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { readBoardBodies } from "../../tools/pcb/board-bodies.ts"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { declaredSizeBounds } from "../../tools/pcb/zone-bounds.ts"
import { DEPTH_STEP_MM, OUTLINE_SIZE } from "../../circuits/h7-seed-bench/layout/outline-size.ts"
import { alongEdge, anchorOutside, cornerReserveMm, edgeAvailable, firstFitDepth, type FitBody, grownArea, projectEdgeClearance, resolvedZones, widthFloor, withRequiredRotations, zoneFindings, zoneRect } from "../../circuits/h7-seed-bench/layout/zone-fit.ts"
import { partGapMm } from "../../circuits/h7-seed-bench/layout/part-gap.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")
const INTENT_PATH = path.join(DIR, "floorplan-intent.json")
const INTENT: unknown = JSON.parse(fs.readFileSync(INTENT_PATH, "utf8"))
const RULES_PATH = path.join(DIR, "placement-rules.json")
const RULES: unknown = JSON.parse(fs.readFileSync(RULES_PATH, "utf8"))
const RAW_BODIES = readBoardBodies(path.join(DIR, "h7-seed-bench.kicad_pcb"))
/** The committed board's bodies, each carrying the rotation the approved rules require of it (G345). */
const BODIES = withRequiredRotations(RAW_BODIES, RULES, RULES_PATH)
/** The approved part gap, read: 0 under G341 (courtyards may touch). */
const GAP = partGapMm(RULES, RULES_PATH)
/**
 * The committed board's width from its own Edge.Cuts, not from OUTLINE_SIZE (Task 9 criteria review n-8; Task 10
 * resolution R-c): widthFloor credits the locked anchors' overhang against the board the bodies were read from, so its
 * width must be that board's.
 */
const BOARD_WIDTH = ((): number => {
  const tree = parseSexpr(fs.readFileSync(path.join(DIR, "h7-seed-bench.kicad_pcb"), "utf8"))
  const edges = children(tree, "gr_poly").filter((g) => child(g, "layer")?.atoms[0] === "Edge.Cuts")
  const xs = edges.flatMap((g) => children(g, "pts")).flatMap((p) => children(p, "xy")).map((xy) => Number(xy.atoms[0]))
  if (edges.length !== 1 || xs.length === 0) throw new Error(`${DIR}: the committed board has ${edges.length} Edge.Cuts polygons, not one outline`)
  return Math.max(...xs) - Math.min(...xs)
})()

test("a convex courtyard grown 1 mm a side is its area, plus its perimeter, plus a unit circle; a non-convex one takes the Brunn-Minkowski lower bound", () => {
  const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 4 }, { x: 0, y: 4 }]
  expect(grownArea(square, 1)).toBeCloseTo(40 + 28 + Math.PI, 9)
  const notch = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 2, y: 1 }, { x: 0, y: 4 }]
  const area = 16 - 0.5 * 4 * 3
  expect(grownArea(notch, 1)).toBeCloseTo((Math.sqrt(area) + Math.sqrt(Math.PI)) ** 2, 9)
})

test("the part gap is the approved rules' figure: 0 under G341, so the courtyards are not grown", () => {
  expect(GAP).toBe(0)
  expect(() => partGapMm({ separation: { part_to_part: {} } }, "x")).toThrow(/rather than default it, because a defaulted gap is a spacing nobody ruled/)
  expect(() => partGapMm({ separation: { part_to_part: { min_gap_mm: -0.1 } } }, "x")).toThrow(/non-negative/)
})

test("an edge's room for wire pads leaves a corner hole's courtyard and the part gap clear at a board corner", () => {
  expect(cornerReserveMm(GAP)).toBeCloseTo(5.0 + 3.45 + GAP, 9)
  expect(cornerReserveMm(2.0)).toBeCloseTo(10.45, 9)
  expect(edgeAvailable(0, 60, 200, GAP)).toBeCloseTo(60.5 - cornerReserveMm(GAP), 9)
  expect(edgeAvailable(60, 140, 200, GAP)).toBeCloseTo(81, 9)
  expect(edgeAvailable(140, 200, 200, GAP)).toBeCloseTo(200 - cornerReserveMm(GAP) - 139.5, 9)
})

const EDGE = projectEdgeClearance(path.join(DIR, "h7-seed-bench.kicad_pro"), fs.readFileSync(path.join(DIR, "h7-seed-bench.kicad_pro"), "utf8"))

test("the grown shapes share the outline grown by half the gap less the board's edge clearance; the locked anchors' overhang is credited", () => {
  expect(EDGE).toBe(0.5)
  const floor = widthFloor(BODIES, INTENT, EDGE, BOARD_WIDTH, GAP)
  // never above the bound with a tighter room (a larger edge clearance), and below it by the room term
  const tight = widthFloor(BODIES, INTENT, EDGE + 0.5, BOARD_WIDTH, GAP)
  expect(floor.area).toBeLessThan(tight.area)
  // the declared figure is rounded DOWN, so it never exceeds what the parts need
  expect(floor.value).toBeLessThanOrEqual(Math.max(floor.area, floor.southEdge, floor.northEdge))
  expect(Math.max(floor.area, floor.southEdge, floor.northEdge) - floor.value).toBeLessThan(0.01)
})

test("the declared width floor is the larger of the grown-area and the south-edge run bounds, re-derived", () => {
  const floor = widthFloor(BODIES, INTENT, EDGE, BOARD_WIDTH, GAP)
  console.log(`width floor: grown area ${floor.area.toFixed(2)} mm, south edge run ${floor.southEdge.toFixed(2)} mm, north edge run ${floor.northEdge.toFixed(2)} mm`)
  // at G315's 2 mm the review's hand sum from the library rectangles was 72.24 + 2 x 10.45 = 93.14 and pcbnew's courtyards
  // gave 93.08; with G341's 0 the junctions' runs lose the 2 mm between neighbours and at each corner
  expect(widthFloor(BODIES, INTENT, EDGE, BOARD_WIDTH, 2.0).southEdge).toBeCloseTo(93.1, 1)
  expect(floor.southEdge).toBeCloseTo(79.1, 1)
  expect(floor.value).toBeGreaterThanOrEqual(floor.southEdge)
  expect(declaredSizeBounds(INTENT, INTENT_PATH)?.width.min).toBe(floor.value)
})

test("the intent first fits at the depth reported here; the outline is at or above its first 5 mm step", () => {
  const fit = firstFitDepth(INTENT, BODIES, GAP)
  console.log(`first fit: ${fit.depth.toFixed(1)} mm deep (binding: ${fit.binding})`)
  expect(zoneFindings(INTENT, BODIES, fit.depth, GAP)).toEqual([])
  expect(zoneFindings(INTENT, BODIES, fit.depth - 0.1, GAP).length).toBeGreaterThan(0)
  // The size search starts at the first 5 mm step at or above the first fit (tests/pcb/size-search.test.ts holds its first
  // candidate there). OUTLINE_SIZE is that step while no search has run on these criteria, and the search's answer once one
  // has (tests/circuits/h7-seed-bench-geometry.test.ts holds which); either way one of its candidates, so at or above that
  // step and a whole number of steps from it.
  const start = Math.ceil(fit.depth / DEPTH_STEP_MM) * DEPTH_STEP_MM
  expect(OUTLINE_SIZE.width).toBeGreaterThanOrEqual(start)
  expect((OUTLINE_SIZE.width - start) % DEPTH_STEP_MM).toBe(0)
  expect(zoneFindings(INTENT, BODIES, OUTLINE_SIZE.width, GAP)).toEqual([])
}, 60000)

test("two zones on one face that overlap at a depth are a finding there, as the engine's intent_zone_overlap is (G343)", () => {
  // Since G343 took codec_pads away, nothing refuses the depths at which centre_west (to its column fraction of the depth,
  // read from the intent: 0.406 under G343, 0.441 since G345) runs into seed_side (from 81.5 mm off the east edge): below
  // 81.5 / (1 - fraction) they overlap (137.2 then, 145.8 now), and the engine grades that as an intent no placement can
  // satisfy. So the first fit is a depth where they do not.
  const below = 81.5 / (1 - centreWestX1(INTENT))
  expect(zoneFindings(INTENT, BODIES, Math.floor(below / DEPTH_STEP_MM) * DEPTH_STEP_MM, GAP).some((f) => /centre_west and seed_side overlap/.test(f))).toBe(true)
  expect(zoneFindings(INTENT, BODIES, Math.ceil(below / DEPTH_STEP_MM) * DEPTH_STEP_MM, GAP).filter((f) => /overlap/.test(f))).toEqual([])
}, 60000)

test("a resolved zone that is not four finite numbers is refused by name, never read as 0 (review M1)", () => {
  expect(zoneRect("seed", [1, 2, 3, 4])).toEqual([1, 2, 3, 4])
  expect(() => zoneRect("seed", [1, 2, 3])).toThrow(/zone seed .*four numbers/)
  expect(() => zoneRect("seed", [1, 2, Number.NaN, 4])).toThrow(/zone seed .*four numbers/)
})

test("a junction's run is measured at the rotation the rules give it, and one with no required rotation is refused (G345)", () => {
  // Before G345 every junction was held at a fixed 270; the compact revision puts five at 0, so the rotation is read:
  // each junction carries the rotation the committed rules give it (J23: 270 before the promotion, 0 since).
  for (const ref of ["J23", "J27"]) expect(BODIES.find((b) => b.ref === ref)?.requiredRotation).toBe(orientationEntries(RULES).find((e) => e.refs.includes(ref))?.rotation ?? Number.NaN)
  expect(BODIES.find((b) => b.ref === "J19")?.requiredRotation).toBe(90)
  expect(() => firstFitDepth(INTENT, RAW_BODIES, GAP)).toThrow(/J\d+ runs along the \w+ edge and has no required rotation/)
  // J27 (north edge) at rotation 0: its pad row runs north-south, so its courtyard's short side lies along the edge
  const turned = withRequiredRotations(RAW_BODIES, { orientations: { required: [{ refs: ["J27"], rotation: 0, silkscreen_text_angle: 270, why: "test" }, ...orientationEntries(RULES).map((e) => ({ ...e, refs: e.refs.filter((r) => r !== "J27") }))] } }, "test rules")
  expect(widthFloor(turned, INTENT, EDGE, BOARD_WIDTH, GAP).northEdge).toBeLessThan(widthFloor(BODIES, INTENT, EDGE, BOARD_WIDTH, GAP).northEdge)
  expect(() => withRequiredRotations(RAW_BODIES, { orientations: { required: [{ refs: ["J99"], rotation: 0, why: "test" }] } }, "test rules")).toThrow(/J99 is not on the board/)
})

/** A junction-shaped body for the refusal tests: a 4 x 2 courtyard, or the rings given. */
function fixtureBody(courtyard: readonly (readonly { readonly x: number; readonly y: number }[])[]): FitBody {
  return { ref: "J98", side: "top", boardOnly: false, courtyard, pads: [], rotation: 0, requiredRotation: 0 }
}
const SQUARE = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 0, y: 2 }]

test("a junction's run along its edge refuses an empty courtyard ring by name, never -Infinity (final review m-1)", () => {
  expect(alongEdge(fixtureBody([SQUARE]), "south")).toBeCloseTo(4, 9)
  expect(alongEdge(fixtureBody([SQUARE]), "west")).toBeCloseTo(2, 9)
  expect(() => alongEdge(fixtureBody([[]]), "south")).toThrow(/J98 has one courtyard ring of 0 points, not one closed ring; its run along the south edge/)
  expect(() => alongEdge(fixtureBody([]), "south")).toThrow(/J98 has 0 courtyard rings, not one closed ring; its run along the south edge/)
})

test("a locked anchor's overhang credit refuses an empty courtyard ring by name, never NaN (final review m-1)", () => {
  // g = 0.5: the shared room is [-0.5, 100.5] x [-0.5, 108.5]. A 4 x 2 box at the origin is inside it: nothing outside;
  // moved 1.5 mm west, 1 mm of its 4 mm width lies past -0.5, so 1 x 2 = 2 mm2 outside
  expect(anchorOutside(fixtureBody([SQUARE]), 0, 100, 0.5)).toBeCloseTo(0, 9)
  expect(anchorOutside(fixtureBody([SQUARE.map((p) => ({ x: p.x - 1.5, y: p.y }))]), 0, 100, 0.5)).toBeCloseTo(2, 9)
  expect(() => anchorOutside(fixtureBody([[]]), 0, 100, 0.5)).toThrow(/J98 has one courtyard ring of 0 points, not one closed ring; its overhang outside the shared room/)
})

test("a resolver result with no blocks list is refused by name, never read as no zones (final review m-1)", () => {
  const zones = resolvedZones({ blocks: [{ name: "seed", zone: [1, 2, 3, 4], side: "top" }] }, 165)
  expect(zones.get("seed")).toEqual({ rect: [1, 2, 3, 4], side: "top" })
  expect(() => resolvedZones({}, 165)).toThrow(/gave no "blocks" list at depth 165.0/)
  expect(() => resolvedZones({ blocks: "seed" }, 165)).toThrow(/gave no "blocks" list/)
})

/** centre_west's east bound, a fraction of the depth, from the intent's context.outline_derivation.zones. */
function centreWestX1(intent: unknown): number {
  const get = (v: unknown, key: string): unknown => (typeof v === "object" && v !== null && !Array.isArray(v) && key in v ? Object.getOwnPropertyDescriptor(v, key)?.value : undefined)
  const x1 = get(get(get(get(get(intent, "context"), "outline_derivation"), "zones"), "centre_west"), "x1")
  if (typeof x1 !== "number") throw new Error(`${INTENT_PATH}: context.outline_derivation.zones.centre_west.x1 is not a number`)
  return x1
}

/** The approved rules' orientations.required entries, read for the test above. */
function orientationEntries(rules: unknown): readonly { readonly refs: readonly string[]; readonly rotation: number; readonly why: string }[] {
  const block = typeof rules === "object" && rules !== null && "orientations" in rules ? rules.orientations : undefined
  const required = typeof block === "object" && block !== null && "required" in block ? block.required : undefined
  if (!Array.isArray(required)) throw new Error(`${RULES_PATH} has no orientations.required list`)
  return required.map((e: unknown) => {
    if (typeof e !== "object" || e === null || !("refs" in e) || !("rotation" in e) || !("why" in e)) throw new Error(`${RULES_PATH}: an orientations.required entry lacks refs, rotation or why`)
    const { refs, rotation, why } = e
    if (!Array.isArray(refs) || typeof rotation !== "number" || typeof why !== "string") throw new Error(`${RULES_PATH}: an orientations.required entry is malformed`)
    return { refs: refs.map(String), rotation, why }
  })
}
