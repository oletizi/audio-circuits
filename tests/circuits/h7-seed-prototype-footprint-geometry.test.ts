/**
 * `circuits/h7-seed-prototype/layout/footprint-geometry.ts` refuses a footprint it cannot read in full, rather than
 * defaulting the missing part (plan 2 Task 3, fix round 1).
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { readFootprintGeometry } from "../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(() => {
  cleanUpTempScratch()
})

const FAB_LINE = '(fp_line (start -1 -1) (end 1 1) (stroke (width 0.1) (type solid)) (layer "F.Fab"))'
const PAD = '(pad "1" thru_hole circle (at 0 0) (size 1.6 1.6) (drill 0.8) (layers "*.Cu" "*.Mask"))'

function fixture(body: string): string {
  const dir = freshTempScratch("h7-footprint-geometry-")
  const file = path.join(dir, "Fixture.kicad_mod")
  fs.writeFileSync(file, `(footprint "Fixture" (layer "F.Cu") ${body})\n`)
  return file
}

describe("readFootprintGeometry", () => {
  test("reads a well-formed footprint", () => {
    const g = readFootprintGeometry(fixture(`${FAB_LINE} ${PAD}`))
    expect(g.pads.map((p) => p.number)).toEqual(["1"])
    expect(g.fabBounds).toEqual({ xMin: -1, xMax: 1, yMin: -1, yMax: 1 })
  })
  test("refuses a plated pad with no number, naming the pad and why", () => {
    const file = fixture(`${FAB_LINE} (pad)`)
    expect(() => readFootprintGeometry(file)).toThrow(/a plated pad has no number.*not given one here/)
  })
  test("refuses an F.Fab polygon with no points, naming it and why", () => {
    const file = fixture(`${FAB_LINE} ${PAD} (fp_poly (stroke (width 0.1) (type solid)) (layer "F.Fab"))`)
    expect(() => readFootprintGeometry(file)).toThrow(/fp_poly has no \(pts \(xy \.\.\.\)\) points.*smaller than the part/)
  })
})
