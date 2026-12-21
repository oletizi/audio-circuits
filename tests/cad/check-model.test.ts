import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { checkLibrary, checkModel, type Expectation } from "../../tools/cad/check-model.ts"
import { IDENTITY } from "../../tools/cad/geometry.ts"
import { footprintFile, partStep, tmpDir } from "./fixtures.ts"

const T = 180_000
const PADS = [[-2.5, 0], [2.5, 0]] as const

describe("checkModel", () => {
  const dir = tmpDir("cad-check-")
  const fp = footprintFile(path.join(dir, "Two.kicad_mod"), "Two", PADS)

  test("a model with pins at the pads, seated on the board, passes", () => {
    const m = partStep(path.join(dir, "ok.step"), 0, PADS)
    expect(checkModel(fp, m, IDENTITY)).toEqual({ ok: true, failures: [] })
  }, T)

  test("a pin 1 mm off its pad fails, naming the pad", () => {
    const m = partStep(path.join(dir, "moved.step"), 0, [[-2.5, 0], [3.5, 0]])
    const r = checkModel(fp, m, IDENTITY)
    expect(r.ok).toBe(false)
    expect(r.failures.some((f) => f.startsWith("pad 2 has no pin"))).toBe(true)
  }, T)

  test("a seat 2 mm up fails unless the expectation says so", () => {
    const m = partStep(path.join(dir, "high.step"), 2, PADS)
    const r = checkModel(fp, m, IDENTITY)
    expect(r.ok).toBe(false)
    expect(r.failures.join(" ")).toContain("seats at 2 mm")
    const expect2: Expectation = { seat_mm: 2, note: "test: held on long legs", datums: [] }
    expect(checkModel(fp, m, IDENTITY, expect2).ok).toBe(true)
  }, T)

  test("a pin inside a large drill's radius but over 0.5 mm off centre passes; just outside fails, naming the pad", () => {
    const big = footprintFile(path.join(dir, "Big.kicad_mod"), "Big", [[0, 0]], 3)
    const inside = partStep(path.join(dir, "in.step"), 0, [[1.2, 0]])
    expect(checkModel(big, inside, IDENTITY)).toEqual({ ok: true, failures: [] })
    const outside = partStep(path.join(dir, "out.step"), 0, [[1.7, 0]])
    const r = checkModel(big, outside, IDENTITY)
    expect(r.ok).toBe(false)
    expect(r.failures[0]).toContain("pad 1")
    expect(r.failures[0]).toContain("drill radius 1.5")
  }, T)

  test("seat tolerance is ISO 2768-m for the nominal: 0.2 mm at 11.6 mm", () => {
    const e: Expectation = { seat_mm: 11.6, note: "test", datums: [] }
    expect(checkModel(fp, partStep(path.join(dir, "s15.step"), 11.75, PADS), IDENTITY, e).ok).toBe(true)
    const r = checkModel(fp, partStep(path.join(dir, "s25.step"), 11.85, PADS), IDENTITY, e)
    expect(r.ok).toBe(false)
    expect(r.failures.join(" ")).toContain("ISO 2768-1:1989 Table 1, class m")
    expect(r.failures.join(" ")).toContain("0.2")
  }, T)

  test("a datum with no broad face at its height fails", () => {
    const m = partStep(path.join(dir, "datum.step"), 0, PADS)
    const r = checkModel(fp, m, IDENTITY, { seat_mm: 0, note: "test", datums: [{ z_mm: 9, what: "mounting face" }] })
    expect(r.failures).toEqual(["no broad face at 9 mm +/-0.2 mm (ISO 2768-1:1989 Table 1, class m) (mounting face)"])
  }, T)
})

describe("checkLibrary", () => {
  test("checks every footprint against the model it names, relative to the library", () => {
    const lib = tmpDir("cad-lib-")
    partStep(path.join(lib, "a.step"), 0, PADS)
    const fp = footprintFile(path.join(lib, "A.kicad_mod"), "A", PADS)
    fs.writeFileSync(fp, fs.readFileSync(fp, "utf8").replace(/\)\n$/, `  (model "a.step" (offset (xyz 0 0 0)) (scale (xyz 1 1 1)) (rotate (xyz 0 0 0)))\n)\n`))
    footprintFile(path.join(lib, "B.kicad_mod"), "B", PADS)
    const r = checkLibrary(lib, {})
    expect(r.get("A")).toEqual({ ok: true, failures: [] })
    expect(r.get("B")?.failures[0]).toContain("names no 3D model")
  }, T)
})
