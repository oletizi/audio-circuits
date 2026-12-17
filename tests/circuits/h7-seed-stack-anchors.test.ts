/**
 * The h7 Seed stack module boards' anchors (plan 4 Task 4, re-set on the owner's arrangement 3, G361): the bus header's
 * two ESQ parts and the four standoff holes, posed once in a module board's own frame and the same on every board. The
 * pads a board built to the pose actually gets are computed from KiCad's own footprint files and compared with the
 * frame's points; negative controls move a part one pitch and turn it a half turn.
 */
import { describe, expect, test } from "bun:test"
import { BUS_HEADER_PARTS, BUS_PINS } from "../../circuits/h7-seed-stack/bus.ts"
import {
  COLUMN_PITCH, HEADER_EDGE_INSET, LOW_HOLE_Y, MIN_DEPTH, MIN_WIDTH, PART_SPACING_COLUMNS, TOP_HOLE_Y, WASHER_KEEPOUT_DIAMETER,
  boardOutline, busHeaderPose, busPinStackPoint, partCourtyard, partPinBoardPoint, partPinStackPoint, placedPartPads, stackEnvelope, standoffHoles,
} from "../../circuits/h7-seed-stack/layout/anchors.ts"
import { BOARD_GEOMETRY_SOURCE, MODULE_SIZES } from "../../circuits/h7-seed-stack/layout/board-geometry.ts"
import { LAID_OUT_BOARDS } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import type { AnchorPose } from "../../tools/pcb/board-geometry.ts"

const POSES = busHeaderPose()

/** The farthest any of a part's pads is from where the frame puts it. */
function worstPadError(part: number, pose: AnchorPose): number {
  const placed = placedPartPads(part, pose)
  expect(placed.size).toBe(2 * BUS_HEADER_PARTS[part - 1].columns)
  let worst = 0
  for (const [pin, p] of placed) {
    const want = partPinStackPoint(part, pin)
    worst = Math.max(worst, Math.hypot(p.x - want.x, p.y - want.y))
  }
  return worst
}

const pose = (i: number): AnchorPose => {
  const p = POSES[i]
  if (p === undefined) throw new Error(`no pose ${i}`)
  return p
}

/** The distance from a point to a box. */
const toBox = (b: readonly [number, number, number, number], x: number, y: number): number =>
  Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3]))

describe("the bus header's pose (G361, arrangement 3)", () => {
  test("J38 along the west edge, J39 parallel to it PART_SPACING_COLUMNS east, both with column 1 at the north", () => {
    expect(POSES.map((p) => [p.ref, p.x, p.y, p.rotation, p.side])).toEqual([["J38", 5.81, 3.27, 0, "top"], ["J39", 46.45, 3.27, 0, "top"]])
    expect(partPinBoardPoint(2, 1).x - partPinBoardPoint(1, 1).x).toBeCloseTo(PART_SPACING_COLUMNS.value * COLUMN_PITCH, 9)
    expect(partPinBoardPoint(1, 27).y).toBeGreaterThan(partPinBoardPoint(1, 1).y)
    expect(partPinBoardPoint(2, 63).y).toBeGreaterThan(partPinBoardPoint(1, 27).y)
  })

  test("each courtyard sits HEADER_EDGE_INSET in from the west and top edges, and J39's sets the least width and depth", () => {
    expect(partCourtyard(1).slice(0, 2)).toEqual([HEADER_EDGE_INSET.value, HEADER_EDGE_INSET.value])
    expect(partCourtyard(2)[1]).toBe(HEADER_EDGE_INSET.value)
    expect(MIN_WIDTH).toBeCloseTo(partCourtyard(2)[2] + HEADER_EDGE_INSET.value, 9)
    expect(MIN_DEPTH).toBeCloseTo(partCourtyard(2)[3] + HEADER_EDGE_INSET.value, 9)
  })

  test("every pad of both parts, turned by its pose from KiCad's footprint file, lands on the frame's point to 0.01", () => {
    expect(worstPadError(1, pose(0))).toBeLessThan(0.01)
    expect(worstPadError(2, pose(1))).toBeLessThan(0.01)
  })

  test("negative controls: a part moved one pitch, or turned a half turn, is off the frame's points", () => {
    expect(worstPadError(1, { ...pose(0), x: pose(0).x - COLUMN_PITCH })).toBeGreaterThan(2.5)
    expect(worstPadError(2, { ...pose(1), rotation: 180 })).toBeGreaterThan(2.5)
  })

  test("the bus pins are one 0.1 in field: a distinct point each, on the 2.54 grid from J38's pin 1", () => {
    const points = BUS_PINS.map((p) => busPinStackPoint(p.pin))
    expect(new Set(points.map((p) => `${p.x},${p.y}`)).size).toBe(BUS_PINS.length)
    const o = partPinStackPoint(1, 1)
    for (const p of points) {
      for (const d of [(p.x - o.x) / COLUMN_PITCH, (p.y - o.y) / COLUMN_PITCH]) expect(Math.abs(d - Math.round(d))).toBeLessThan(1e-6)
    }
  })

  test("the boards share KiCad's west edge: a narrow and a wide board put it at one stack-frame x", () => {
    const narrow = boardOutline(MIN_WIDTH)
    const wide = boardOutline(stackEnvelope().width)
    expect(narrow.origin.x + narrow.width).toBeCloseTo(wide.origin.x + wide.width, 9)
    expect(() => boardOutline(MIN_WIDTH - 1)).toThrow(/outside/)
  })
})

describe("the standoff holes", () => {
  test("four (G358): a pair at 14 and a pair at the common 40, between the two sockets", () => {
    expect(standoffHoles().map((h) => [h.ref, h.at.x, h.at.y])).toEqual([
      ["MH1", 13.5, TOP_HOLE_Y.value], ["MH2", 36.5, TOP_HOLE_Y.value], ["MH3", 36.5, LOW_HOLE_Y.value], ["MH4", 13.5, LOW_HOLE_Y.value],
    ])
  })

  test("both courtyards are clear of every washer keep-out by G315's 2.0", () => {
    for (const h of standoffHoles()) {
      for (const part of [1, 2]) expect(toBox(partCourtyard(part), h.at.x, h.at.y) - WASHER_KEEPOUT_DIAMETER / 2).toBeGreaterThanOrEqual(2.0)
    }
  })
})

describe("every module board's geometry", () => {
  test("each board its own width and depth (G358, G361), inside the envelope and never below the header's, with the same header and holes", () => {
    expect(Object.keys(BOARD_GEOMETRY_SOURCE).sort()).toEqual([...LAID_OUT_BOARDS].sort())
    const e = stackEnvelope()
    for (const board of LAID_OUT_BOARDS) {
      const g = BOARD_GEOMETRY_SOURCE[board]
      const { width: w, depth: d } = MODULE_SIZES[board]
      expect(w).toBeGreaterThanOrEqual(MIN_WIDTH)
      expect(d).toBeGreaterThanOrEqual(MIN_DEPTH)
      expect(w).toBeLessThanOrEqual(e.width)
      expect(d).toBeLessThanOrEqual(e.height)
      expect(g.outline).toEqual([{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: d }, { x: 0, y: d }, { x: 0, y: 0 }])
      expect(g.anchors.slice(0, 2)).toEqual([...POSES])
      expect(g.anchors.slice(2).map((a) => [a.ref, a.x, a.y, a.rotation])).toEqual(board === "seed" ? [["J1", 52, 38, 0], ["J2", 67.24, 86.26, 180]] : [])
      expect(g.boardOnlyFootprints.map((h) => [h.ref, h.x, h.y])).toEqual(standoffHoles().map((h) => [h.ref, h.at.x, h.at.y]))
      expect(g.keepouts.map((k) => k.name)).toEqual(["MH1", "MH2", "MH3", "MH4"].map((r) => `${r} washer keep-out`))
    }
  })
})
