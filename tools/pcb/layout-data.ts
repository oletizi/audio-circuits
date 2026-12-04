/**
 * WHERE A BOARD'S LAYOUT DATA COMES FROM: the mechanical volumes, the outlines of things mounted over the board (the h7
 * Seed prototype's Daisy Seed), the box, the part heights and the population manifest. A board in a box declares, in
 * its `pcb-board.json`, the circuit module that gathers them (`layoutData`); the module exports `LAYOUT_DATA_SOURCE`,
 * board name to `LayoutData`, and the board's `geometryBoard` names which entry is this board's, since the layout data
 * and the fixed geometry describe the same board.
 *
 * Two readers: the layout runner binds every field into its input set (`./input-set.ts`), so a change to any of them
 * invalidates an approval; and the box view (`./box-view.ts`) draws the volumes, the outlines and the box. `heights`,
 * `population` and `box.data` are carried as data to be bound, not interpreted here: Task 9's checks interpret them.
 *
 * The module is loaded by path, so its export arrives untyped and is checked field by field; a wrong shape refuses by
 * name.
 */
import path from "node:path"
import { PCB_BOARD_FILE, type PcbBoardConfig } from "./board-config.ts"
import type { GeometryPoint } from "./board-geometry.ts"

export const LAYOUT_DATA_EXPORT = "LAYOUT_DATA_SOURCE"

/** A 3D volume in the board's z frame: a plan polygon between two heights, forbidding part bodies except `permits`. */
export interface LayoutVolume {
  readonly name: string
  /** Closed: the first point repeated at the end. */
  readonly polygon: readonly GeometryPoint[]
  readonly zMin: number
  readonly zMax: number
  readonly permits: readonly string[]
  readonly source: string
}

/** The plan outline of something mounted over the board, drawn in the box view (not a constraint by itself). */
export interface LayoutOutline {
  readonly name: string
  readonly polygon: readonly GeometryPoint[]
  readonly source: string
}

export interface LayoutBox {
  /** The box's inside plan, in the board's frame. */
  readonly inside: { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number }
  readonly bosses: readonly GeometryPoint[]
  readonly cornerAllowances: readonly { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number }[]
  /** The box module's full record, bound as data. */
  readonly data: unknown
}

export interface LayoutData {
  readonly volumes: readonly LayoutVolume[]
  readonly outlines: readonly LayoutOutline[]
  readonly box: LayoutBox
  readonly heights: unknown
  readonly population: unknown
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

function points(v: unknown, what: string): readonly GeometryPoint[] {
  if (!Array.isArray(v) || v.length < 4) throw new Error(`${what} is not a closed polygon of at least three points`)
  return v.map((p: unknown, i) => {
    if (!isRecord(p)) throw new Error(`${what}[${i}] is not a point`)
    return { x: num(p["x"], `${what}[${i}].x`), y: num(p["y"], `${what}[${i}].y`) }
  })
}

function rectOf(v: unknown, what: string): LayoutBox["inside"] {
  if (!isRecord(v)) throw new Error(`${what} is not a rectangle`)
  return { xMin: num(v["xMin"], `${what}.xMin`), xMax: num(v["xMax"], `${what}.xMax`), yMin: num(v["yMin"], `${what}.yMin`), yMax: num(v["yMax"], `${what}.yMax`) }
}

function list(v: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(v)) throw new Error(`${what} is not an array`)
  return v
}

/** Checks the untyped export field by field. */
export function layoutData(raw: unknown, where: string): LayoutData {
  if (!isRecord(raw)) throw new Error(`${where} is not an object`)
  const volumes = list(raw["volumes"], `${where}.volumes`).map((v, i): LayoutVolume => {
    const w = `${where}.volumes[${i}]`
    if (!isRecord(v)) throw new Error(`${w} is not an object`)
    const zMin = num(v["zMin"], `${w}.zMin`)
    const zMax = num(v["zMax"], `${w}.zMax`)
    if (!(zMax > zMin)) throw new Error(`${w}: zMax ${zMax} is not above zMin ${zMin}`)
    const permits = list(v["permits"], `${w}.permits`).map((p, k) => str(p, `${w}.permits[${k}]`))
    return { name: str(v["name"], `${w}.name`), polygon: points(v["polygon"], `${w}.polygon`), zMin, zMax, permits, source: str(v["source"], `${w}.source`) }
  })
  const outlines = list(raw["outlines"], `${where}.outlines`).map((o, i): LayoutOutline => {
    const w = `${where}.outlines[${i}]`
    if (!isRecord(o)) throw new Error(`${w} is not an object`)
    return { name: str(o["name"], `${w}.name`), polygon: points(o["polygon"], `${w}.polygon`), source: str(o["source"], `${w}.source`) }
  })
  const box = raw["box"]
  if (!isRecord(box)) throw new Error(`${where}.box is not an object`)
  const bosses = list(box["bosses"], `${where}.box.bosses`).map((b, i) => {
    if (!isRecord(b)) throw new Error(`${where}.box.bosses[${i}] is not a point`)
    return { x: num(b["x"], `${where}.box.bosses[${i}].x`), y: num(b["y"], `${where}.box.bosses[${i}].y`) }
  })
  const corners = list(box["cornerAllowances"], `${where}.box.cornerAllowances`).map((c, i) => rectOf(c, `${where}.box.cornerAllowances[${i}]`))
  for (const key of ["heights", "population"] as const) {
    if (raw[key] === undefined) throw new Error(`${where}.${key} is missing; it is bound into every layout run's input set and is not defaulted`)
  }
  if (box["data"] === undefined) throw new Error(`${where}.box.data is missing; the box module's record is bound into every run`)
  return {
    volumes, outlines,
    box: { inside: rectOf(box["inside"], `${where}.box.inside`), bosses, cornerAllowances: corners, data: box["data"] },
    heights: raw["heights"], population: raw["population"],
  }
}

/** The board's layout data, from the module its `pcb-board.json` names, under its `geometryBoard`. */
export async function loadLayoutData(config: PcbBoardConfig): Promise<LayoutData> {
  const file = path.join(config.dir, PCB_BOARD_FILE)
  if (config.layoutData === undefined) {
    throw new Error(`${file} declares no "layoutData", so there are no volumes, heights, box or population manifest for this board. A board in a box names the circuit module gathering them (see tools/pcb/layout-data.ts).`)
  }
  if (config.geometryBoard === undefined) {
    throw new Error(`${file} declares "layoutData" but no "geometryBoard"; the layout data is looked up by the same board name as the fixed geometry, so one without the other names no board.`)
  }
  const module: unknown = await import(config.layoutData)
  const source: unknown = isRecord(module) ? module[LAYOUT_DATA_EXPORT] : undefined
  if (!isRecord(source)) throw new Error(`${config.layoutData} (named by ${file}) exports no ${LAYOUT_DATA_EXPORT} object (board name to LayoutData; see tools/pcb/layout-data.ts).`)
  const board = source[config.geometryBoard]
  if (board === undefined) {
    throw new Error(`${config.layoutData}'s ${LAYOUT_DATA_EXPORT} has no board "${config.geometryBoard}" (named by ${file}). Its boards: ${Object.keys(source).join(", ")}.`)
  }
  return layoutData(board, `${config.layoutData} ${LAYOUT_DATA_EXPORT}.${config.geometryBoard}`)
}
