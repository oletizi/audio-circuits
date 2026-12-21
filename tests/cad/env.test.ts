import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { resolvePython } from "../../tools/cad/acquire.ts"
import { requireCad, runCadJson } from "../../tools/cad/env.ts"

function tmp(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "cad-env-"))
}

describe("the pinned CAD environment", () => {
  test("requireCad refuses a missing environment and names make cad", () => {
    expect(() => requireCad(tmp())).toThrow(/make cad/)
  })

  test("requireCad refuses an environment stamped from another lock", () => {
    const dir = tmp()
    fs.mkdirSync(path.join(dir, ".venv", "bin"), { recursive: true })
    fs.writeFileSync(path.join(dir, ".venv", "bin", "python"), "")
    fs.writeFileSync(path.join(dir, ".cad-built"), "0".repeat(64))
    expect(() => requireCad(dir)).toThrow(/different cad.lock/)
  })

  test("the built environment imports cadquery", () => {
    expect(runCadJson("probe.py", [])).toEqual({ cadquery: "2.8.0" })
  }, 120_000) // the first import after a build compiles bytecode and is slow
})

describe("the interpreter the environment is built from", () => {
  test("resolvePython refuses naming CAD_PYTHON when no candidate exists", () => {
    expect(() => resolvePython({}, "darwin", () => false)).toThrow(/CAD_PYTHON/)
  })

  test("CAD_PYTHON overrides the candidates, and must exist", () => {
    expect(resolvePython({ CAD_PYTHON: "/x/py" }, "darwin", () => true)).toBe("/x/py")
    expect(() => resolvePython({ CAD_PYTHON: "/x/py" }, "darwin", () => false)).toThrow(/CAD_PYTHON/)
  })
})
