/**
 * A BOARD'S FIXED GEOMETRY, as the PCB tooling takes it: the outline polygon, the anchored footprints' poses,
 * the board keep-outs, the non-plated holes, and where the footprints nobody has placed yet are parked. Nothing here
 * is a board's; a circuit module supplies the values (for the h7 Seed prototype,
 * `circuits/h7-seed-prototype/layout/board-geometry.ts`, named by the board directory's `pcb-board.json` as
 * `geometry` and `geometryBoard`), and `make -C <board-dir> pcb-geometry` (`./pcb-geometry-cli.ts`) writes them with
 * `./place-anchors.ts`, `./board-outline.ts`'s `withOutlinePolygon` and `./place-keepouts.ts`.
 *
 * The frame is the board's own KiCad frame, x right and y down the screen. A circuit whose design frame differs
 * maps it before the values reach here; this module applies no transform, so a coordinate is what lands.
 *
 * The values arrive untyped, from a module loaded by path (`./geometry-source.ts`) or from a JSON file
 * (`./board-outline.ts --write-polygon`), so every reader below checks the shape field by field and refuses by name:
 * a value that arrived as the wrong shape is a defect upstream, not something to coerce.
 */
import { createHash } from "node:crypto"

export interface GeometryPoint {
  readonly x: number
  readonly y: number
}

export type QuarterTurn = 0 | 90 | 180 | 270

/** A footprint-origin pose in KiCad's convention (`circuits/h7-seed-prototype/layout/pose.ts` states it). */
export interface AnchorPose {
  readonly ref: string
  readonly x: number
  readonly y: number
  readonly rotation: QuarterTurn
  readonly side: "top" | "bottom"
}

export type KeepoutLayer = "F.Cu" | "B.Cu" | "F.Courtyard" | "B.Courtyard"
export type KeepoutForbid = "copper" | "footprints" | "vias"

export interface KeepoutSpec {
  readonly name: string
  /** Closed: the first point repeated at the end. */
  readonly polygon: readonly GeometryPoint[]
  readonly layers: readonly KeepoutLayer[]
  readonly forbids: readonly KeepoutForbid[]
}

/** A round non-plated hole, cut as an Edge.Cuts circle (see `./place-keepouts.ts` for why not a footprint). */
export interface HoleSpec {
  readonly name: string
  readonly x: number
  readonly y: number
  readonly diameter: number
}

/**
 * Footprints parked together, off the board, at fixed poses relative to one another: a pair that must keep its
 * relative pose (the h7 Seed prototype's two Seed sockets) moves as one group. A footprint in no group is parked on
 * its own, top side, unrotated.
 */
export interface ParkGroup {
  readonly members: readonly AnchorPose[]
}

export interface BoardGeometry {
  /** Closed: the first point repeated at the end. */
  readonly outline: readonly GeometryPoint[]
  readonly anchors: readonly AnchorPose[]
  readonly keepouts: readonly KeepoutSpec[]
  readonly holes: readonly HoleSpec[]
  /** Parked first, in this order, at the front of the parked block; every other unanchored footprint follows by reference. */
  readonly parkFirst: readonly ParkGroup[]
}

/**
 * A uuid derived from `seed`, so a re-run writes the same bytes. The version and variant nibbles are set to a
 * v4 uuid's, which is the form KiCad itself writes; the rest is the seed's sha256.
 */
export function derivedUuid(seed: string): string {
  const h = createHash("sha256").update(seed).digest("hex")
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function finite(value: unknown, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${where}: expected a finite number, got ${JSON.stringify(value)}`)
  return value
}

function text(value: unknown, where: string): string {
  if (typeof value !== "string" || value === "") throw new Error(`${where}: expected a non-empty string, got ${JSON.stringify(value)}`)
  return value
}

function list(value: unknown, where: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`${where}: expected an array`)
  return value
}

function record(value: unknown, where: string): Readonly<Record<string, unknown>> {
  if (!isRecord(value)) throw new Error(`${where}: expected an object`)
  return value
}

function point(value: unknown, where: string): GeometryPoint {
  const r = record(value, where)
  return { x: finite(r["x"], `${where}.x`), y: finite(r["y"], `${where}.y`) }
}

/**
 * A closed polygon: at least three distinct vertices and the first repeated at the end. Refused otherwise,
 * because an open list written as an outline would close itself along an edge nobody drew.
 */
export function closedPolygon(value: unknown, where: string): readonly GeometryPoint[] {
  const pts = list(value, where).map((p, i) => point(p, `${where}[${i}]`))
  const first = pts[0]
  const last = pts[pts.length - 1]
  if (first === undefined || last === undefined || pts.length < 4) {
    throw new Error(`${where}: a closed polygon needs at least three vertices and the first repeated at the end; got ${pts.length} point(s)`)
  }
  if (first.x !== last.x || first.y !== last.y) {
    throw new Error(`${where}: the polygon is not closed - (${first.x}, ${first.y}) is not repeated at the end. It is not closed here, because the edge that closes it is a decision`)
  }
  return pts
}

const ROTATIONS: readonly QuarterTurn[] = [0, 90, 180, 270]

function quarterTurn(value: unknown, where: string): QuarterTurn {
  const found = ROTATIONS.find((r) => r === value)
  if (found === undefined) throw new Error(`${where}: rotation ${JSON.stringify(value)} is not a quarter turn (0, 90, 180, 270)`)
  return found
}

function side(value: unknown, where: string): "top" | "bottom" {
  if (value === "top" || value === "bottom") return value
  throw new Error(`${where}: side ${JSON.stringify(value)} is neither "top" nor "bottom"`)
}

export function anchorPoses(value: unknown, where: string): readonly AnchorPose[] {
  return list(value, where).map((a, i) => {
    const r = record(a, `${where}[${i}]`)
    return {
      ref: text(r["ref"], `${where}[${i}].ref`),
      x: finite(r["x"], `${where}[${i}].x`),
      y: finite(r["y"], `${where}[${i}].y`),
      rotation: quarterTurn(r["rotation"], `${where}[${i}].rotation`),
      side: side(r["side"], `${where}[${i}].side`),
    }
  })
}

const LAYERS: readonly KeepoutLayer[] = ["F.Cu", "B.Cu", "F.Courtyard", "B.Courtyard"]
const FORBIDS: readonly KeepoutForbid[] = ["copper", "footprints", "vias"]

function oneOf<T extends string>(allowed: readonly T[], value: unknown, where: string): T {
  const found = allowed.find((a) => a === value)
  if (found === undefined) throw new Error(`${where}: ${JSON.stringify(value)} is not one of ${allowed.join(", ")}`)
  return found
}

export function keepoutSpecs(value: unknown, where: string): readonly KeepoutSpec[] {
  return list(value, where).map((k, i) => {
    const at = `${where}[${i}]`
    const r = record(k, at)
    return {
      name: text(r["name"], `${at}.name`),
      polygon: closedPolygon(r["polygon"], `${at}.polygon`),
      layers: list(r["layers"], `${at}.layers`).map((l, j) => oneOf(LAYERS, l, `${at}.layers[${j}]`)),
      forbids: list(r["forbids"], `${at}.forbids`).map((f, j) => oneOf(FORBIDS, f, `${at}.forbids[${j}]`)),
    }
  })
}

export function holeSpecs(value: unknown, where: string): readonly HoleSpec[] {
  return list(value, where).map((h, i) => {
    const at = `${where}[${i}]`
    const r = record(h, at)
    const diameter = finite(r["diameter"], `${at}.diameter`)
    if (diameter <= 0) throw new Error(`${at}.diameter: ${diameter} is not a positive diameter`)
    return { name: text(r["name"], `${at}.name`), x: finite(r["x"], `${at}.x`), y: finite(r["y"], `${at}.y`), diameter }
  })
}

/** A whole `BoardGeometry`, checked field by field. */
export function boardGeometry(value: unknown, where: string): BoardGeometry {
  const r = record(value, where)
  return {
    outline: closedPolygon(r["outline"], `${where}.outline`),
    anchors: anchorPoses(r["anchors"], `${where}.anchors`),
    keepouts: keepoutSpecs(r["keepouts"], `${where}.keepouts`),
    holes: holeSpecs(r["holes"], `${where}.holes`),
    parkFirst: list(r["parkFirst"], `${where}.parkFirst`).map((g, i) => ({
      members: anchorPoses(record(g, `${where}.parkFirst[${i}]`)["members"], `${where}.parkFirst[${i}].members`),
    })),
  }
}

/** The outline file `./board-outline.ts --write-polygon` reads: the polygon and the uuid its form carries. */
export interface OutlineFile {
  readonly uuid: string
  readonly points: readonly GeometryPoint[]
}

export function outlineFile(value: unknown, where: string): OutlineFile {
  const r = record(value, where)
  return { uuid: text(r["uuid"], `${where}.uuid`), points: closedPolygon(r["points"], `${where}.points`) }
}
