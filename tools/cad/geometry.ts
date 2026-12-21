/**
 * A STEP model measured the way KiCad places it on a footprint.
 *
 * `runGeometry` runs `tools/cad/py/step_geometry.py` in the CAD environment. The
 * transform is KiCad's: scale; then the NEGATED rotation angles about X, then Y, then
 * Z; then the offset; footprint Y is the negation of model Y. Results are in
 * footprint coordinates (X right, Y down, Z up from the board).
 * `tests/cad/kicad-reference.test.ts` holds this convention to `kicad-cli pcb export
 * step`, so a change here that disagrees with KiCad fails there.
 */
import { runCadJson } from "./env.ts"

export type Vec3 = readonly [number, number, number]

export interface Transform {
  readonly offset: Vec3
  readonly rotate: Vec3
  readonly scale: Vec3
}

export const IDENTITY: Transform = { offset: [0, 0, 0], rotate: [0, 0, 0], scale: [1, 1, 1] }

export interface Level {
  readonly z: number
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
  readonly faces: number
  /** Faces at least 3 mm wide in X and in Y: body, not pin ends. */
  readonly broadFaces: number
}

export interface NarrowFace {
  readonly x: number
  readonly y: number
  readonly z: number
}

export interface Geometry {
  readonly bbox: readonly [number, number, number, number, number, number]
  readonly levels: readonly Level[]
  /** Faces under 2.5 mm across in X and Y that reach the board: pin ends and sides, feet. */
  readonly narrowFaces: readonly NarrowFace[]
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null
}

function num(r: Record<string, unknown>, key: string): number {
  const v = r[key]
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error(`step_geometry.py printed a record whose "${key}" is not a number: the script and tools/cad/geometry.ts disagree`)
  }
  return v
}

function records(v: unknown, what: string): Record<string, unknown>[] {
  if (!Array.isArray(v) || !v.every(isRecord)) {
    throw new Error(`step_geometry.py printed "${what}" that is not a list of records: the script and tools/cad/geometry.ts disagree`)
  }
  return v
}

/** Read the script's JSON as a Geometry, refusing a shape it does not recognise. */
export function parseGeometry(raw: unknown): Geometry {
  if (!isRecord(raw)) throw new Error("step_geometry.py did not print a JSON object")
  const box = raw["bbox"]
  if (!Array.isArray(box) || box.length !== 6 || !box.every((x) => typeof x === "number" && Number.isFinite(x))) {
    throw new Error("step_geometry.py printed a bbox that is not six numbers")
  }
  return {
    bbox: [box[0], box[1], box[2], box[3], box[4], box[5]],
    levels: records(raw["levels"], "levels").map((r) => ({
      z: num(r, "z"), x0: num(r, "x0"), y0: num(r, "y0"), x1: num(r, "x1"), y1: num(r, "y1"),
      faces: num(r, "faces"), broadFaces: num(r, "broadFaces"),
    })),
    narrowFaces: records(raw["narrowFaces"], "narrowFaces").map((r) => ({ x: num(r, "x"), y: num(r, "y"), z: num(r, "z") })),
  }
}

export function runGeometry(step: string, t: Transform = IDENTITY): Geometry {
  const args = [
    step,
    "--offset", ...t.offset.map(String),
    "--rotate", ...t.rotate.map(String),
    "--scale", ...t.scale.map(String),
  ]
  return parseGeometry(runCadJson("step_geometry.py", args))
}

export const DEFAULT_DIM_TOL_MM = 0.05

/** One stated dimension of a model: `end` is the axis minimum, maximum, or extent. */
export interface DimCheck {
  readonly axis: "x" | "y" | "z"
  readonly end: "min" | "max" | "size"
  readonly mm: number
  /** The public source that states this dimension. */
  readonly cite: string
}

const AXIS_INDEX = { x: 0, y: 1, z: 2 } as const

/** The failures of `checks` against `g`; empty when every dimension agrees within `tolMm`. */
export function checkDims(g: Geometry, checks: readonly DimCheck[], tolMm: number = DEFAULT_DIM_TOL_MM): string[] {
  const failures: string[] = []
  for (const c of checks) {
    const i = AXIS_INDEX[c.axis]
    const lo = g.bbox[i] ?? NaN
    const hi = g.bbox[i + 3] ?? NaN
    const got = c.end === "min" ? lo : c.end === "max" ? hi : hi - lo
    if (!(Math.abs(got - c.mm) <= tolMm)) {
      failures.push(
        `${c.axis} ${c.end} is ${got.toFixed(3)} mm; ${c.cite} gives ${c.mm} mm (tolerance ${tolMm} mm)`,
      )
    }
  }
  return failures
}
