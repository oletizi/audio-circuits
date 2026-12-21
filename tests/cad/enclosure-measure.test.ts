import fs from "node:fs"
import { describe, expect, test } from "bun:test"
import { defaultEnclosureSpecPath, loadEnclosureSpec, measureBox } from "../../tools/cad/enclosure.ts"
import { iso2768m } from "../../tools/cad/iso2768.ts"
import { vendorModelPath } from "../../tools/cad/vendor.ts"

const T = 600_000

describe("Hammond 1590N1 STEP against Hammond's drawing and the spec", () => {
  const m = measureBox(vendorModelPath("hammond-1590n1"))

  // Hammond 1590N1 drawing: top view 121.20 x 65.50, section B-B box height 35.80,
  // inside length 115.91 and inside width 60.21 (read at the floor).
  const drawing: [string, number, number][] = [
    ["outer length", m.outer[0], 121.2],
    ["outer width", m.outer[2], 65.5],
    ["box height", m.outer[1], 35.8],
    ["inside length at the floor", m.inner_floor[0], 115.91],
    ["inside width at the floor", m.inner_floor[1], 60.21],
  ]
  for (const [what, measured, stated] of drawing) {
    test(`${what} agrees with the drawing within ISO 2768 m`, () => {
      expect(Math.abs(measured - stated)).toBeLessThanOrEqual(iso2768m(stated).tolMm)
    }, T)
  }

  test("the spec's comparison field records exactly the Hammond outline measured here, and drives nothing", () => {
    const raw: Record<string, unknown> = JSON.parse(fs.readFileSync(defaultEnclosureSpecPath(), "utf8"))
    const c = raw["comparison"] as { outer_box_mm: number[] }
    expect(c.outer_box_mm[0]).toBeCloseTo(m.outer[0], 1)
    expect(c.outer_box_mm[1]).toBeCloseTo(m.outer[2], 1)
    expect(c.outer_box_mm[2]).toBeCloseTo(m.outer[1], 1)
    // the build takes Tayda's datasheet values, not Hammond's measured ones
    const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
    expect(spec.wall_mm).not.toBeCloseTo(m.wall.x, 1)
  }, T)
})
