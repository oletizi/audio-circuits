/**
 * The h7 Seed stack module boards' anchors (plan 4 Task 4): the bus header's two ESQ parts and the four standoff holes,
 * posed once in the stack frame and carried into each board's own frame. The pads a board built to the pose actually
 * gets are computed from KiCad's own footprint files and compared with the frame's points; negative controls move a
 * part one pitch and turn it a half turn.
 */
import { describe, expect, test } from "bun:test"
import { BUS_HEADER_PARTS, BUS_PINS } from "../../circuits/h7-seed-stack/bus.ts"
import {
  COLUMN_PITCH, ESQ_BODY_LENGTH, ESQ_BODY_WIDTH, HEADER_EDGE_INSET, HOLE_INSET, LOW_HOLE_Y, MIN_DEPTH, MODULE_FACING, TOP_HOLE_Y, WASHER_KEEPOUT_DIAMETER,
  bodyGap, busHeaderPose, busPinStackPoint, partPinStackPoint, partSpacingColumns, placedPartPads, stackOutline, standoffHoles,
} from "../../circuits/h7-seed-stack/layout/anchors.ts"
import { BOARD_GEOMETRY_SOURCE, MODULE_DEPTHS } from "../../circuits/h7-seed-stack/layout/board-geometry.ts"
import { toBoardFrame } from "../../circuits/h7-seed-stack/layout/frame.ts"
import { LAID_OUT_BOARDS } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { EDGE_CLEARANCE_MM } from "../../tools/pcb/board-outline.ts"
import type { AnchorPose } from "../../tools/pcb/board-geometry.ts"

const BOARD = stackOutline()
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

/** The header's body (F-226's length and width) as a box in the stack frame. */
function bodyBox(): { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number } {
  const reach = (columns: number): number => (ESQ_BODY_LENGTH.value(columns) - (columns - 1) * COLUMN_PITCH) / 2
  const first = partPinStackPoint(1, 1)
  const last = partPinStackPoint(2, 2 * BUS_HEADER_PARTS[1].columns - 1)
  const mid = first.y - COLUMN_PITCH / 2
  return { x0: first.x - reach(BUS_HEADER_PARTS[0].columns), x1: last.x + reach(BUS_HEADER_PARTS[1].columns), y0: mid - ESQ_BODY_WIDTH.value / 2, y1: mid + ESQ_BODY_WIDTH.value / 2 }
}

describe("the bus header's pose", () => {
  test("the two parts sit 16 columns apart: at 15 their F-226 bodies overlap by 0.51, at 16 they stand 2.03 apart", () => {
    // G360's split, option A: a 15-column audio part, then the digital part. The pose itself is to be redone (plan 4 Task 5).
    expect(BUS_HEADER_PARTS[0].columns).toBe(15)
    expect(bodyGap(15)).toBeCloseTo(-0.51, 9)
    expect(bodyGap(16)).toBeCloseTo(2.03, 9)
    expect(partSpacingColumns()).toBe(16)
  })

  test("every pad of both parts, turned by its pose from KiCad's footprint file, lands on the frame's point to 0.01", () => {
    expect(POSES.map((p) => [p.ref, p.rotation, p.side])).toEqual([["J38", 270, "top"], ["J39", 270, "top"]])
    expect(worstPadError(1, pose(0))).toBeLessThan(0.01)
    expect(worstPadError(2, pose(1))).toBeLessThan(0.01)
  })

  test("negative controls: a part moved one pitch, or turned a half turn, is off the frame's points", () => {
    expect(worstPadError(1, { ...pose(0), x: pose(0).x - COLUMN_PITCH })).toBeGreaterThan(2.5)
    expect(worstPadError(2, { ...pose(1), rotation: 90 })).toBeGreaterThan(2.5)
  })

  test("the bus pins are one 0.1 in field: a distinct point each, two rows 2.54 apart, column 1 on the panel's left", () => {
    const points = BUS_PINS.map((p) => busPinStackPoint(p.pin))
    expect(new Set(points.map((p) => `${p.x},${p.y}`)).size).toBe(BUS_PINS.length)
    expect(new Set(points.map((p) => p.y)).size).toBe(2)
    for (const p of points) {
      const columns = (p.x - partPinStackPoint(1, 1).x) / COLUMN_PITCH
      expect(Math.abs(columns - Math.round(columns))).toBeLessThan(1e-6)
    }
    expect(partPinStackPoint(1, 1).x).toBeLessThan(partPinStackPoint(2, 1).x)
  })

  test("the body is centred on the width, its centre line 5.0 in from the top edge, inside the outline with the fab's edge clearance", () => {
    const b = bodyBox()
    expect((b.y0 + b.y1) / 2 - BOARD.origin.y).toBeCloseTo(HEADER_EDGE_INSET.value, 9)
    expect((b.x0 + b.x1) / 2 - BOARD.origin.x).toBeCloseTo(BOARD.width / 2, 9)
    expect(b.y0 - BOARD.origin.y).toBeGreaterThanOrEqual(EDGE_CLEARANCE_MM)
    expect(b.x0 - BOARD.origin.x).toBeGreaterThanOrEqual(EDGE_CLEARANCE_MM)
    expect(BOARD.origin.x + BOARD.width - b.x1).toBeGreaterThanOrEqual(EDGE_CLEARANCE_MM)
  })
})

describe("the standoff holes", () => {
  test("four (G358): a pair just below the header's ends and a pair at the common 40 depth, 5.0 in from the sides, the same set seen from either face", () => {
    const holes = standoffHoles()
    expect(holes.map((h) => h.ref)).toEqual(["MH1", "MH2", "MH3", "MH4"])
    const inBoard = holes.map((h) => toBoardFrame(h.at, BOARD, MODULE_FACING))
    const key = (ps: readonly { x: number; y: number }[]): string[] => ps.map((p) => `${p.x},${p.y}`).sort()
    expect(key(inBoard)).toEqual(key(holes.map((h) => toBoardFrame(h.at, BOARD, "front-to-panel"))))
    for (const p of inBoard) {
      expect([HOLE_INSET.value, BOARD.width - HOLE_INSET.value]).toContain(p.x)
      expect([TOP_HOLE_Y.value, LOW_HOLE_Y.value]).toContain(p.y)
    }
  })

  test("the header's courtyard is clear of every washer keep-out by G315's 2.0, and every board reaches the low pair", () => {
    // the header's stand-in courtyard bottom, 8.04 below the top edge (1.77 past the odd row at 6.27)
    expect(TOP_HOLE_Y.value - WASHER_KEEPOUT_DIAMETER / 2 - 8.04).toBeGreaterThanOrEqual(2.0)
    for (const board of LAID_OUT_BOARDS) expect(MODULE_DEPTHS[board]).toBeGreaterThanOrEqual(MIN_DEPTH)
  })

  test("the header's body is clear of every washer keep-out", () => {
    const b = bodyBox()
    for (const h of standoffHoles()) {
      const dx = Math.max(b.x0 - h.at.x, 0, h.at.x - b.x1)
      const dy = Math.max(b.y0 - h.at.y, 0, h.at.y - b.y1)
      expect(Math.hypot(dx, dy)).toBeGreaterThan(WASHER_KEEPOUT_DIAMETER / 2)
    }
  })
})

describe("every module board's geometry", () => {
  test("the six boards are 108 wide and each its own depth (G358), with the same header and holes at the frame's poses", () => {
    expect(Object.keys(BOARD_GEOMETRY_SOURCE).sort()).toEqual([...LAID_OUT_BOARDS].sort())
    for (const board of LAID_OUT_BOARDS) {
      const g = BOARD_GEOMETRY_SOURCE[board]
      const d = MODULE_DEPTHS[board]
      expect(g.outline).toEqual([{ x: 0, y: 0 }, { x: 108, y: 0 }, { x: 108, y: d }, { x: 0, y: d }, { x: 0, y: 0 }])
      expect(g.anchors.slice(0, 2)).toEqual([...POSES])
      expect(g.anchors.slice(2).map((a) => [a.ref, a.x, a.y, a.rotation])).toEqual(board === "seed" ? [["J1", 45, 33, 90], ["J2", 93.26, 17.76, 270]] : [])
      expect(g.boardOnlyFootprints.map((h) => [h.ref, h.x, h.y])).toEqual(standoffHoles().map((h) => {
        const p = toBoardFrame(h.at, BOARD, MODULE_FACING)
        return [h.ref, p.x, p.y]
      }))
      expect(g.keepouts.map((k) => k.name)).toEqual(["MH1", "MH2", "MH3", "MH4"].map((r) => `${r} washer keep-out`))
    }
  })
})
