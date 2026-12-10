/**
 * WHERE THE BENCH BOARD'S INTENT FIRST FITS, FROM THE PARTS (h7 Seed bench board plan, Task 9 fix round 2, ruling R18).
 *
 * Every figure here is re-derived on each run from the committed board's courtyards (pcbnew), the junction footprints'
 * courtyards and G315's 2 mm, never transcribed:
 * - the width floor the intent declares (envelope.size_bounds_mm.width.min): the larger of two conditions any layout of
 *   zones must meet, the top-face courtyards grown 1 mm a side fitting the board, and the south edge's wire-pad run
 *   fitting between its corner holes;
 * - the first depth at which every zone of the approved intent can hold its parts' grown courtyards and every edge
 *   zone its junctions' run. This is a NECESSARY condition, not a packing: it is where the size search should start
 *   (Task 10), and the provisional OUTLINE_SIZE is the first 5 mm step at or above it.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { readBoardBodies } from "../../tools/pcb/board-bodies.ts"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { declaredSizeBounds } from "../../tools/pcb/zone-bounds.ts"
import { DEPTH_STEP_MM, OUTLINE_SIZE } from "../../circuits/h7-seed-bench/layout/outline-size.ts"
import { CORNER_RESERVE_MM, edgeAvailable, firstFitDepth, grownArea, projectEdgeClearance, widthFloor, zoneFindings } from "../../circuits/h7-seed-bench/layout/zone-fit.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")
const INTENT_PATH = path.join(DIR, "floorplan-intent.json")
const INTENT: unknown = JSON.parse(fs.readFileSync(INTENT_PATH, "utf8"))
const BODIES = readBoardBodies(path.join(DIR, "h7-seed-bench.kicad_pcb"))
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

test("an edge's room for wire pads leaves a corner hole's courtyard and G315's 2 mm clear at a board corner", () => {
  expect(CORNER_RESERVE_MM).toBeCloseTo(5.0 + 3.45 + 2.0, 9)
  expect(edgeAvailable(0, 60, 200)).toBeCloseTo(60.5 - CORNER_RESERVE_MM, 9)
  expect(edgeAvailable(60, 140, 200)).toBeCloseTo(81, 9)
  expect(edgeAvailable(140, 200, 200)).toBeCloseTo(200 - CORNER_RESERVE_MM - 139.5, 9)
})

const EDGE = projectEdgeClearance(path.join(DIR, "h7-seed-bench.kicad_pro"), fs.readFileSync(path.join(DIR, "h7-seed-bench.kicad_pro"), "utf8"))

test("the grown shapes share the outline grown by 1 mm less the board's edge clearance; the locked anchors' overhang is credited", () => {
  expect(EDGE).toBe(0.5)
  const floor = widthFloor(BODIES, INTENT, EDGE, BOARD_WIDTH)
  // never above the bound with the room taken as the outline itself (the round-2 figure), and below it by the room term
  const tight = widthFloor(BODIES, INTENT, 1.0, BOARD_WIDTH)
  expect(floor.area).toBeLessThan(tight.area)
  // the declared figure is rounded DOWN, so it never exceeds what the parts need
  expect(floor.value).toBeLessThanOrEqual(Math.max(floor.area, floor.southEdge, floor.northEdge))
  expect(Math.max(floor.area, floor.southEdge, floor.northEdge) - floor.value).toBeLessThan(0.01)
})

test("the declared width floor is the larger of the grown-area and the south-edge run bounds, re-derived", () => {
  const floor = widthFloor(BODIES, INTENT, EDGE, BOARD_WIDTH)
  console.log(`width floor: grown area ${floor.area.toFixed(2)} mm, south edge run ${floor.southEdge.toFixed(2)} mm, north edge run ${floor.northEdge.toFixed(2)} mm`)
  // the review's hand sum from the library rectangles, 72.24 + 2 x 10.45 = 93.14; pcbnew's courtyards give 93.08
  expect(floor.southEdge).toBeCloseTo(93.1, 1)
  expect(floor.value).toBeGreaterThanOrEqual(floor.southEdge)
  expect(declaredSizeBounds(INTENT, INTENT_PATH)?.width.min).toBe(floor.value)
})

test("the intent first fits at the depth reported here; the provisional outline is the first 5 mm step at or above it", () => {
  const fit = firstFitDepth(INTENT, BODIES)
  console.log(`first fit: ${fit.depth.toFixed(1)} mm deep (binding: ${fit.binding})`)
  expect(zoneFindings(INTENT, BODIES, fit.depth)).toEqual([])
  expect(zoneFindings(INTENT, BODIES, fit.depth - 0.1).length).toBeGreaterThan(0)
  expect(OUTLINE_SIZE.width).toBe(Math.ceil(fit.depth / DEPTH_STEP_MM) * DEPTH_STEP_MM)
}, 60000)
