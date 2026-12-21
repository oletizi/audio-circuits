/**
 * A jack model's plug axis, measured from its STEP geometry (tools/cad/py/step_axis.py),
 * under the model's vendor transform: Z up from the board.
 *
 * `axisHeight` is the bore's axis above the seating plane (the feet the part stands on),
 * `topHeight` the model's highest point above it. The bore is the widest cylindrical face
 * along Y; the script refuses a model with none rather than guessing an axis.
 */
import { runCadJson } from "./env.ts"
import type { Transform } from "./geometry.ts"

export interface AxisMeasure {
  readonly axisHeight: number
  readonly boreRadius: number
  readonly topHeight: number
  /** Z of the body's flat underside relative to the seating plane (a standoff when above 0). */
  readonly undersideHeight: number
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function num(r: Record<string, unknown>, key: string): number {
  const v = r[key]
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error(`step_axis.py printed a record whose "${key}" is not a number: the script and tools/cad/axis.ts disagree`)
  }
  return v
}

export function measureAxis(step: string, t: Transform): AxisMeasure {
  const raw = runCadJson("step_axis.py", [
    step,
    "--offset", ...t.offset.map(String),
    "--rotate", ...t.rotate.map(String),
    "--scale", ...t.scale.map(String),
  ])
  if (!isRecord(raw)) throw new Error("step_axis.py did not print a JSON object")
  const bores = raw["bores"]
  const under = raw["underside"]
  if (!Array.isArray(bores) || bores.length === 0 || !isRecord(bores[0])) {
    throw new Error(`${step} has no cylindrical bore along Y: its plug axis cannot be measured; check the transform in cad/models/vendor.json`)
  }
  if (!isRecord(under)) throw new Error("step_axis.py printed no underside")
  const seat = num(raw, "seat")
  return {
    axisHeight: num(bores[0], "z") - seat,
    boreRadius: num(bores[0], "radius"),
    topHeight: num(raw, "top") - seat,
    undersideHeight: num(under, "z") - seat,
  }
}
