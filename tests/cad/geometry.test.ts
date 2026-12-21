import { describe, expect, test } from "bun:test"
import path from "node:path"
import { checkDims, runGeometry, type DimCheck } from "../../tools/cad/geometry.ts"
import { boxStep, tmpDir } from "./fixtures.ts"

const T = 120_000 // the first cadquery import in a fresh process is slow

describe("runGeometry", () => {
  const step = boxStep(path.join(tmpDir("cad-geo-"), "box.step"))

  test("reports a 10 x 6 x 4 box's bounding box", () => {
    const { bbox } = runGeometry(step)
    const want = [-5, -3, 0, 5, 3, 4]
    want.forEach((w, i) => expect(Math.abs((bbox[i] ?? NaN) - w)).toBeLessThan(0.01))
  }, T)

  test("a 90 degree turn about Z swaps the X and Y extents", () => {
    const { bbox } = runGeometry(step, { offset: [0, 0, 0], rotate: [0, 0, 90], scale: [1, 1, 1] })
    expect(bbox[3] - bbox[0]).toBeCloseTo(6, 2)
    expect(bbox[4] - bbox[1]).toBeCloseTo(10, 2)
  }, T)

  test("the offset moves the box and footprint Y is the negation of model Y", () => {
    const { bbox } = runGeometry(step, { offset: [1, 2, 3], rotate: [0, 0, 0], scale: [1, 1, 1] })
    expect(bbox[0]).toBeCloseTo(-4, 2)
    expect(bbox[1]).toBeCloseTo(-5, 2) // model y 2 +/- 3 is footprint y -5..1
    expect(bbox[2]).toBeCloseTo(3, 2)
  }, T)

  test("the seat level is a broad face at z 0", () => {
    const { levels } = runGeometry(step)
    expect(levels[0]?.z).toBe(0)
    expect(levels[0]?.broadFaces).toBe(1)
  }, T)
})

describe("checkDims", () => {
  const g = {
    bbox: [-5, -3, 0, 5, 3, 4] as const,
    levels: [],
    narrowFaces: [],
  }
  const cite = "datasheet X, p. 2"

  test("passes dimensions that agree and names none", () => {
    const checks: DimCheck[] = [
      { axis: "x", end: "size", mm: 10, cite },
      { axis: "z", end: "max", mm: 4.04, cite },
    ]
    expect(checkDims(g, checks)).toEqual([])
  })

  test("a failure names the axis, the value, the source and the tolerance", () => {
    const [f] = checkDims(g, [{ axis: "y", end: "size", mm: 6.5, cite }])
    expect(f).toContain("y size")
    expect(f).toContain("6.000")
    expect(f).toContain(cite)
    expect(f).toContain("0.05")
  })

  test("a stated tolerance replaces the default", () => {
    expect(checkDims(g, [{ axis: "y", end: "size", mm: 6.5, cite }], 0.6)).toEqual([])
  })
})
