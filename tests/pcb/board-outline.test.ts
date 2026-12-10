/**
 * `tools/pcb/board-outline.ts --write-polygon`: a fixed polygon outline written to Edge.Cuts as one `gr_poly`
 * (plan 2, Task 6). The board text is the committed empty fixture's, edited in memory; nothing here writes a board.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { withOutlinePolygon } from "../../tools/pcb/board-outline.ts"
import { edgeCutsShapes, openRing, sameRing } from "../../tools/pcb/edge-cuts.ts"

const EMPTY = fs.readFileSync(path.resolve(import.meta.dir, "../fixtures/pcb/pt2399-core-empty/pt2399-core.kicad_pcb"), "utf8")

/** An L with a notch: not a rectangle, so a bounding box cannot pass for it. */
const POLY = [
  { x: 10, y: 10 }, { x: 60, y: 10 }, { x: 60, y: 9.4 }, { x: 64.4, y: 9.4 }, { x: 64.4, y: 10 }, { x: 80, y: 10 },
  { x: 80, y: 50 }, { x: 40, y: 50 }, { x: 40, y: 70 }, { x: 10, y: 70 }, { x: 10, y: 10 },
]
const UUID = "0a110000-0000-4000-8000-000000000001"

test("a polygon outline round-trips", () => {
  const written = withOutlinePolygon(EMPTY, "fixture", POLY, UUID)
  const shapes = edgeCutsShapes(written.text, "fixture")
  expect(shapes.length).toBe(1)
  const only = shapes[0]
  if (only === undefined || only.kind !== "poly") throw new Error(`expected one gr_poly, got ${JSON.stringify(shapes)}`)
  expect(only.uuid).toBe(UUID)
  expect(only.points.length).toBe(POLY.length - 1)
  expect(sameRing(only.points, openRing(POLY, "POLY"), 1e-9)).toBe(true)
  // a second write over the first replaces it and produces the same bytes
  const again = withOutlinePolygon(written.text, "fixture", POLY, UUID)
  expect(again.replaced).toBe(1)
  expect(again.text).toBe(written.text)
})

test("every other Edge.Cuts shape is replaced, and the count says so", () => {
  const stray = `\t(gr_line\n\t\t(start 0 0)\n\t\t(end 5 0)\n\t\t(stroke\n\t\t\t(width 0.05)\n\t\t\t(type default)\n\t\t)\n\t\t(layer "Edge.Cuts")\n\t)\n`
  const withStray = `${EMPTY.trimEnd().slice(0, -1)}${stray})\n`
  const written = withOutlinePolygon(withStray, "fixture", POLY, UUID)
  expect(written.replaced).toBe(1)
  expect(edgeCutsShapes(written.text, "fixture").map((s) => s.kind)).toEqual(["poly"])
})

test("an open point list is refused rather than closed along an edge nobody drew", () => {
  expect(() => withOutlinePolygon(EMPTY, "fixture", POLY.slice(0, -1), UUID)).toThrow(/not closed/)
})

test("sameRing: a ring from another start or traced backwards is the same; a moved vertex is not", () => {
  const ring = openRing(POLY, "POLY")
  const rotated = [...ring.slice(3), ...ring.slice(0, 3)]
  expect(sameRing(ring, rotated, 1e-9)).toBe(true)
  expect(sameRing(ring, [...ring].reverse(), 1e-9)).toBe(true)
  const moved = ring.map((p, i) => (i === 4 ? { x: p.x + 0.002, y: p.y } : p))
  expect(sameRing(ring, moved, 0.001)).toBe(false)
  expect(sameRing(ring, moved, 0.003)).toBe(true)
})
