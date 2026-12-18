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
 * TWO MECHANICAL PROFILES (h7 Seed bench board plan, Task 6; controller ruling CR-BENCH-PROFILE-SHAPE in
 * docs/h7-seed-bench/decisions.md). A board in a box carries `box` (`BoxLayoutData`); a board on the bench, fitted to
 * no enclosure, carries `bench` (`BenchLayoutData`), its frame: the board's thickness, the measurement tolerance its
 * rooms are judged net of, and the face its fitted parts are on. The profile is told by which key is present; both, or
 * neither, refuses, because either way the checks could not tell whether a box judgement was meant to be made. A
 * bench board is never given an invented oversized box to stand for "no box" (spec "The layout": forbidden).
 *
 * A STACKED BOARD (h7 Seed stack plan 4) is a bench board with something in front of its faces: its bench frame adds
 * `faceLimits` (`FaceLimits`), the room the next board leaves in front of each face, judged by `./face-limits.ts`. A
 * bench board fitted to no stack leaves it out, and the height check names the face rooms as not judged every run
 * (`notJudged`, `./height-check.ts`), so its absence is a stated property of the board, never a silent pass.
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

/** The frame of a board fitted to no enclosure: every z is from its top face, up positive, as in the box frame. */
export interface BenchFrame {
  readonly thickness: number
  /** The measurement margin every room is judged net of. */
  readonly tolerance: number
  /** The face every fitted part is on (spec ruling 6). */
  readonly fittedFace: "top"
  readonly source: string
  /** A stacked board's room in front of its faces; absent on a board nothing stands in front of (see the module comment). */
  readonly faceLimits?: FaceLimits
}

/** A plan rectangle in the board's frame, named for what stands over it. */
export interface NamedRect {
  readonly name: string
  readonly xMin: number
  readonly xMax: number
  readonly yMin: number
  readonly yMax: number
}

/**
 * The room in front of a stacked board's two faces (`./face-limits.ts` judges it):
 * - `outline`: the board's own outline, closed. A part whose courtyard is not within it (a part still parked off the
 *   board) has no room in front of it to judge, and is `unchecked`, never a fit;
 * - `above`: no part on the fitted face stands more than `limit` above it where its courtyard's extent meets one of
 *   `where`, each a rectangle another board can stand over; `where` empty says nothing stands over the face anywhere;
 * - `leads`: no through-hole lead reaches more than `limit` past the other face, except the footprints in `except`
 *   (contacts that leave that face by design).
 */
export interface FaceLimits {
  readonly outline: readonly GeometryPoint[]
  readonly above: { readonly limit: number; readonly where: readonly NamedRect[]; readonly source: string }
  readonly leads: { readonly limit: number; readonly except: readonly string[]; readonly source: string }
}

interface LayoutCommon {
  readonly volumes: readonly LayoutVolume[]
  readonly outlines: readonly LayoutOutline[]
  readonly heights: unknown
  readonly population: unknown
}

/** A board in a box. `bench` is never present, so a reader of `box` on either kind reads `undefined`, not a guess. */
export interface BoxLayoutData extends LayoutCommon {
  readonly box: LayoutBox
  readonly bench?: undefined
}

/** A board fitted to no enclosure. `box` is never present. */
export interface BenchLayoutData extends LayoutCommon {
  readonly bench: BenchFrame
  readonly box?: undefined
}

export type LayoutData = BoxLayoutData | BenchLayoutData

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

function benchFrame(v: unknown, where: string): BenchFrame {
  if (!isRecord(v)) throw new Error(`${where} is not an object`)
  const thickness = num(v["thickness"], `${where}.thickness`)
  if (!(thickness > 0)) throw new Error(`${where}.thickness is ${thickness}: a board has a positive thickness`)
  const tolerance = num(v["tolerance"], `${where}.tolerance`)
  if (tolerance < 0) throw new Error(`${where}.tolerance is ${tolerance}: a measurement margin is not negative`)
  if (v["fittedFace"] !== "top") {
    throw new Error(`${where}.fittedFace is ${JSON.stringify(v["fittedFace"])}; the bench profile knows only "top" (spec ruling 6: every fitted part on the top face), and it is not defaulted`)
  }
  const frame = { thickness, tolerance, fittedFace: "top", source: str(v["source"], `${where}.source`) } as const
  return v["faceLimits"] === undefined ? frame : { ...frame, faceLimits: faceLimits(v["faceLimits"], `${where}.faceLimits`) }
}

function positive(v: unknown, what: string): number {
  const n = num(v, what)
  if (!(n > 0)) throw new Error(`${what} is ${n}: a room in front of a face is positive`)
  return n
}

/** A stacked board's face limits, checked field by field; nothing is defaulted. */
export function faceLimits(v: unknown, where: string): FaceLimits {
  if (!isRecord(v)) throw new Error(`${where} is not an object`)
  const above = v["above"]
  if (!isRecord(above)) throw new Error(`${where}.above is not an object: the room in front of the fitted face, which is not defaulted`)
  const leads = v["leads"]
  if (!isRecord(leads)) throw new Error(`${where}.leads is not an object: the lead trim past the other face, which is not defaulted`)
  const rects = list(above["where"], `${where}.above.where`).map((r, i): NamedRect => {
    const w = `${where}.above.where[${i}]`
    if (!isRecord(r)) throw new Error(`${w} is not a rectangle`)
    const rect = rectOf(r, w)
    if (!(rect.xMin < rect.xMax && rect.yMin < rect.yMax)) throw new Error(`${w} is empty (${JSON.stringify(rect)}): a board standing over this one covers some area`)
    return { name: str(r["name"], `${w}.name`), ...rect }
  })
  return {
    outline: points(v["outline"], `${where}.outline`),
    above: { limit: positive(above["limit"], `${where}.above.limit`), where: rects, source: str(above["source"], `${where}.above.source`) },
    leads: {
      limit: positive(leads["limit"], `${where}.leads.limit`),
      except: list(leads["except"], `${where}.leads.except`).map((f, i) => str(f, `${where}.leads.except[${i}]`)),
      source: str(leads["source"], `${where}.leads.source`),
    },
  }
}

function layoutBox(box: unknown, where: string): LayoutBox {
  if (!isRecord(box)) throw new Error(`${where}.box is not an object`)
  const bosses = list(box["bosses"], `${where}.box.bosses`).map((b, i) => {
    if (!isRecord(b)) throw new Error(`${where}.box.bosses[${i}] is not a point`)
    return { x: num(b["x"], `${where}.box.bosses[${i}].x`), y: num(b["y"], `${where}.box.bosses[${i}].y`) }
  })
  const corners = list(box["cornerAllowances"], `${where}.box.cornerAllowances`).map((c, i) => rectOf(c, `${where}.box.cornerAllowances[${i}]`))
  if (box["data"] === undefined) throw new Error(`${where}.box.data is missing; the box module's record is bound into every run`)
  return { inside: rectOf(box["inside"], `${where}.box.inside`), bosses, cornerAllowances: corners, data: box["data"] }
}

/** Checks the untyped export field by field; `box` or `bench`, exactly one, says which profile (CR-BENCH-PROFILE-SHAPE). */
export function layoutData(raw: unknown, where: string): LayoutData {
  if (!isRecord(raw)) throw new Error(`${where} is not an object`)
  const hasBox = raw["box"] !== undefined
  const hasBench = raw["bench"] !== undefined
  if (hasBox && hasBench) {
    throw new Error(`${where} carries both a "box" and a "bench": the profile is told by which one is present, so with both the checks cannot tell whether the box is to be judged (CR-BENCH-PROFILE-SHAPE, docs/h7-seed-bench/decisions.md). Remove the one that is not this board's.`)
  }
  if (!hasBox && !hasBench) {
    throw new Error(`${where} carries neither a "box" nor a "bench": a board in a box declares its box, a board on the bench its bench frame, and neither is defaulted (CR-BENCH-PROFILE-SHAPE, docs/h7-seed-bench/decisions.md).`)
  }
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
  for (const key of ["heights", "population"] as const) {
    if (raw[key] === undefined) throw new Error(`${where}.${key} is missing; it is bound into every layout run's input set and is not defaulted`)
  }
  const common = { volumes, outlines, heights: raw["heights"], population: raw["population"] }
  return hasBench ? { ...common, bench: benchFrame(raw["bench"], `${where}.bench`) } : { ...common, box: layoutBox(raw["box"], where) }
}

/** The board's layout data, from the module its `pcb-board.json` names, under its `geometryBoard`. */
export async function loadLayoutData(config: PcbBoardConfig): Promise<LayoutData> {
  const file = path.join(config.dir, PCB_BOARD_FILE)
  if (config.layoutData === undefined) {
    throw new Error(`${file} declares no "layoutData", so there are no volumes, heights, box or bench frame, or population manifest for this board. A board names the circuit module gathering them (see tools/pcb/layout-data.ts).`)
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
