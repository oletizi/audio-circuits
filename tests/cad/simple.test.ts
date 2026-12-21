import { describe, expect, test } from "bun:test"
import path from "node:path"
import { GENERATED } from "../../tools/cad/generated.ts"
import { measureStep } from "../../tools/cad/generated.ts"
import { buildSimple, checkSimple, SIMPLE, simpleStepPath, solidCount } from "../../tools/cad/simple.ts"
import { boxStep, tmpDir, twoSolidStep } from "./fixtures.ts"

const T = 600_000

describe("simple one-solid companions", () => {
  test("there is one for the Neutrik model and every generated model, none for the rejected Seed3 vendor model", () => {
    const names = SIMPLE.map((s) => s.detailed).sort()
    expect(names).toEqual(["neutrik-nmj6hcd2", ...GENERATED.map((g) => g.name)].sort())
    expect(names).not.toContain("daisy-seed")
  })

  test.each(SIMPLE.map((s) => [s.detailed, s] as const))("%s: exactly one valid closed solid covering the detailed model at every end", (_n, s) => {
    expect(checkSimple(s)).toEqual([])
  }, T)

  test.each(SIMPLE.map((s) => [s.detailed, s] as const))("%s: the committed companion is what the builder makes (bbox 0.01 mm, volume 0.1%)", (_n, s) => {
    const fresh = path.join(tmpDir("cad-simple-"), "fresh.step")
    buildSimple(s, fresh)
    const a = measureStep(fresh)
    const b = measureStep(simpleStepPath(s))
    a.bbox.forEach((v, i) => expect(Math.abs(v - (b.bbox[i] ?? NaN))).toBeLessThanOrEqual(0.01))
    expect(Math.abs(a.volume - b.volume) / b.volume).toBeLessThanOrEqual(0.001)
  }, T)

  test("a two-solid file fails, naming the count", () => {
    const dir = tmpDir("cad-simple-two-")
    const two = twoSolidStep(path.join(dir, "two.step"))
    const s = SIMPLE.find((x) => x.detailed === "tayda-a7156-knob")
    if (s === undefined) throw new Error("tayda-a7156-knob has no companion")
    expect(solidCount(two).solids).toBe(2)
    expect(checkSimple(s, two).join("\n")).toContain("has 2 solids, needs exactly 1")
  }, T)

  test("a companion smaller than its detailed model fails", () => {
    const s = SIMPLE.find((x) => x.detailed === "tayda-a7156-knob")
    if (s === undefined) throw new Error("tayda-a7156-knob has no companion")
    const small = boxStep(path.join(tmpDir("cad-simple-small-"), "box.step"))
    expect(checkSimple(s, small).length).toBeGreaterThan(0)
  }, T)
})
