/**
 * EVERY FOOTPRINT ON A BOARD AS THE LAYOUT CHECKS READ IT (plan 2 Task 9): its reference, library id, face, pose,
 * courtyard rings and pads, each pad with its net, its position, whether it passes through the board, and the copper
 * island KiCad's connectivity puts it in. Read by `./footprint-bodies.py` with KiCad's own pcbnew, so a courtyard is the
 * one DRC sees after the footprint's pose and flip, and a connection is KiCad's.
 *
 * The output is checked field by field: a field of the wrong type refuses by name rather than reading as zero.
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { defaultKicadPython } from "../../lib/kicad/install.ts"
import type { GeometryPoint } from "./board-geometry.ts"

const SCRIPT = path.join(import.meta.dir, "footprint-bodies.py")

export interface BodyPad {
  readonly number: string
  /** Empty when the pad is on no net. */
  readonly net: string
  readonly x: number
  readonly y: number
  readonly through: boolean
  readonly island: number
}

export interface BoardBody {
  readonly ref: string
  readonly fpid: string
  readonly side: "top" | "bottom"
  readonly x: number
  readonly y: number
  /** Normalised to [0, 360). */
  readonly rotation: number
  readonly locked: boolean
  /** KiCad's "Not in schematic" attribute: board hardware (a drilled hole, a mouse bite), not a part. */
  readonly boardOnly: boolean
  readonly courtyard: readonly (readonly GeometryPoint[])[]
  readonly pads: readonly BodyPad[]
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function num(v: unknown, what: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${what} is not a finite number (got ${JSON.stringify(v)})`)
  return v
}

function str(v: unknown, what: string): string {
  if (typeof v !== "string") throw new Error(`${what} is not a string`)
  return v
}

function bool(v: unknown, what: string): boolean {
  if (typeof v !== "boolean") throw new Error(`${what} is not a boolean`)
  return v
}

function arr(v: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(v)) throw new Error(`${what} is not an array`)
  return v
}

function point(v: unknown, what: string): GeometryPoint {
  const xy = arr(v, what)
  return { x: num(xy[0], `${what}[0]`), y: num(xy[1], `${what}[1]`) }
}

/** The script's JSON, checked. Exported for tests that feed it a hand-made shape. */
export function parseBodies(raw: unknown, where: string): readonly BoardBody[] {
  if (!isRecord(raw)) throw new Error(`${where} is not a JSON object`)
  return arr(raw["footprints"], `${where}.footprints`).map((f, i): BoardBody => {
    const w = `${where}.footprints[${i}]`
    if (!isRecord(f)) throw new Error(`${w} is not an object`)
    const side = f["side"]
    if (side !== "F" && side !== "B") throw new Error(`${w}.side is ${JSON.stringify(side)}, neither "F" nor "B"`)
    const rotation = num(f["rotation"], `${w}.rotation`)
    return {
      ref: str(f["ref"], `${w}.ref`),
      fpid: str(f["fpid"], `${w}.fpid`),
      side: side === "B" ? "bottom" : "top",
      x: num(f["x"], `${w}.x`),
      y: num(f["y"], `${w}.y`),
      rotation: ((rotation % 360) + 360) % 360,
      locked: bool(f["locked"], `${w}.locked`),
      boardOnly: bool(f["boardOnly"], `${w}.boardOnly`),
      courtyard: arr(f["courtyard"], `${w}.courtyard`).map((ring, r) => arr(ring, `${w}.courtyard[${r}]`).map((p, k) => point(p, `${w}.courtyard[${r}][${k}]`))),
      pads: arr(f["pads"], `${w}.pads`).map((p, k): BodyPad => {
        const pw = `${w}.pads[${k}]`
        if (!isRecord(p)) throw new Error(`${pw} is not an object`)
        return {
          number: str(p["number"], `${pw}.number`),
          net: str(p["net"], `${pw}.net`),
          x: num(p["x"], `${pw}.x`),
          y: num(p["y"], `${pw}.y`),
          through: bool(p["through"], `${pw}.through`),
          island: num(p["island"], `${pw}.island`),
        }
      }),
    }
  })
}

/** Every footprint on `boardPath`, read by KiCad's pcbnew. */
export function readBoardBodies(boardPath: string): readonly BoardBody[] {
  if (!fs.existsSync(boardPath)) throw new Error(`no board at ${boardPath}`)
  const python = defaultKicadPython()
  const run = spawnSync(python, [SCRIPT, boardPath], { encoding: "utf8", maxBuffer: 1 << 28 })
  if (run.error !== undefined) throw new Error(`could not run ${python} ${SCRIPT}: ${run.error.message}`)
  if (run.status !== 0) throw new Error(`${python} ${SCRIPT} ${boardPath} exited ${String(run.status)}: ${run.stderr.trim()}`)
  let raw: unknown
  try {
    raw = JSON.parse(run.stdout)
  } catch (error) {
    throw new Error(`${SCRIPT} printed no JSON for ${boardPath}: ${error instanceof Error ? error.message : String(error)}`)
  }
  return parseBodies(raw, `${SCRIPT} on ${boardPath}`)
}

/** The bodies by reference; a reference on the board twice refuses, since a check would then judge one of two parts. */
export function bodiesByRef(bodies: readonly BoardBody[], where: string): ReadonlyMap<string, BoardBody> {
  const out = new Map<string, BoardBody>()
  for (const b of bodies) {
    if (out.has(b.ref)) throw new Error(`${where}: ${b.ref} is on the board more than once; a check of "${b.ref}" would judge one of them`)
    out.set(b.ref, b)
  }
  return out
}
