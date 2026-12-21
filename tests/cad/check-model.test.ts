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
    expect(r.failures.join(" ")).toContain("seats at 2.0 mm")
    const expect2: Expectation = { seat_mm: 2, note: "test: held on long legs", datums: [] }
    expect(checkModel(fp, m, IDENTITY, expect2).ok).toBe(true)
  }, T)

  test("a datum with no broad face at its height fails", () => {
    const m = partStep(path.join(dir, "datum.step"), 0, PADS)
    const r = checkModel(fp, m, IDENTITY, { seat_mm: 0, note: "test", datums: [{ z_mm: 9, what: "mounting face" }] })
    expect(r.failures).toEqual(["no broad face at 9 mm (mounting face)"])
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
