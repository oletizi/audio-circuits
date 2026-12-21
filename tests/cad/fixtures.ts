/** Fixture STEP files for the CAD tests, written by the scripts in tools/cad/py/. */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { cleanPythonEnv, repoRoot, requireCad } from "../../tools/cad/env.ts"

export function tmpDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function runFixture(script: string, args: readonly string[]): void {
  const env = requireCad()
  const run = spawnSync(env.python, [path.join(repoRoot(), "tools", "cad", "py", script), ...args], {
    env: cleanPythonEnv(),
    encoding: "utf8",
  })
  if (run.status !== 0) throw new Error(`${script} failed: ${(run.stderr || run.stdout).slice(-600)}`)
}

export function boxStep(out: string, bump = false): string {
  runFixture("fixture_box.py", [out, ...(bump ? ["--bump"] : [])])
  return out
}

export function partStep(out: string, seat: number, pins: readonly (readonly [number, number])[]): string {
  runFixture("fixture_part.py", [out, "--seat", String(seat), ...pins.flatMap(([x, y]) => ["--pin", String(x), String(y)])])
  return out
}

/** A footprint file with the given through-hole pads (1.6 mm round) and no model. */
export function footprintFile(out: string, name: string, pads: readonly (readonly [number, number])[]): string {
  const body = pads
    .map(([x, y], i) => `  (pad "${i + 1}" thru_hole circle (at ${x} ${y}) (size 1.6 1.6) (drill 0.8) (layers "*.Cu" "*.Mask"))`)
    .join("\n")
  fs.writeFileSync(out, `(footprint "${name}" (version 20240108) (generator "test")\n  (layer "F.Cu")\n${body}\n)\n`)
  return out
}
