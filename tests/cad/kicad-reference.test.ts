/**
 * KiCad itself is the reference for the model transform. For each rotation (one per
 * axis, and a combined one that exposes order errors), place an asymmetric model in a
 * one-footprint board, export the board as STEP with kicad-cli, and compare KiCad's
 * placed model with runGeometry's. X and Y must agree; Z differs only by the constant
 * height at which the export stands components (the board's thickness).
 */
import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { runGeometry, type Transform } from "../../tools/cad/geometry.ts"
import { boxStep, tmpDir } from "./fixtures.ts"

const OFFSET: Transform["offset"] = [1, 2, 3]

function board(model: string, rotate: Transform["rotate"]): string {
  return `(kicad_pcb (version 20240108) (generator "test") (generator_version "8.0")
  (general (thickness 1.6) (legacy_teardrops no))
  (paper "A4")
  (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user))
  (setup (pad_to_mask_clearance 0))
  (footprint "Probe:Probe" (layer "F.Cu") (at 100 100)
    (property "Reference" "P1" (at 0 0 0) (layer "F.SilkS"))
    (attr through_hole)
    (model "${model}" (offset (xyz ${OFFSET.join(" ")})) (scale (xyz 1 1 1)) (rotate (xyz ${rotate.join(" ")})))
  )
  (gr_rect (start 80 80) (end 120 120) (stroke (width 0.1) (type solid)) (fill no) (layer "Edge.Cuts"))
)
`
}

describe("runGeometry agrees with kicad-cli's placement of a model", () => {
  const dir = tmpDir("cad-ref-")
  const model = boxStep(path.join(dir, "asym.step"), true)

  function kicadPlaced(rotate: Transform["rotate"]): readonly number[] {
    const pcb = path.join(dir, "probe.kicad_pcb")
    const step = path.join(dir, "probe.step")
    fs.writeFileSync(pcb, board(model, rotate))
    const r = spawnSync(defaultKicadCli(), ["pcb", "export", "step", "--no-board-body", "--user-origin", "100x100mm", "-f", "-o", step, pcb], { encoding: "utf8" })
    if (r.status !== 0 || !fs.existsSync(step)) throw new Error(`kicad-cli pcb export step failed: ${r.stdout}${r.stderr}`)
    // The export is in board coordinates (Y up); the identity transform maps it the same way.
    return runGeometry(step).bbox
  }

  const rotations: Transform["rotate"][] = [[0, 0, 0], [0, 0, 90], [90, 0, 0], [0, 90, 0], [30, 40, 60]]
  test("for a rotation about each axis and a combined rotation", () => {
    const zShift: number[] = []
    for (const rotate of rotations) {
      const theirs = kicadPlaced(rotate)
      const ours = runGeometry(model, { offset: OFFSET, rotate, scale: [1, 1, 1] }).bbox
      for (const i of [0, 1, 3, 4]) {
        expect(Math.abs((ours[i] ?? NaN) - (theirs[i] ?? NaN)), `rotate ${rotate.join(",")} bbox[${i}]`).toBeLessThan(0.05)
      }
      zShift.push((theirs[2] ?? NaN) - (ours[2] ?? NaN), (theirs[5] ?? NaN) - (ours[5] ?? NaN))
    }
    const first = zShift[0] ?? NaN
    for (const z of zShift) expect(Math.abs(z - first)).toBeLessThan(0.05)
  }, 600_000)
})
