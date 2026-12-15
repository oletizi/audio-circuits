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
  /**
   * Set when the keep-out surrounds a drilled-hole FOOTPRINT on this side (a board-only mounting hole). A rule area that
   * forbids pads or footprints rejects the very hole it surrounds (measured: `items_not_allowed` on the hole's NPTH pad
   * and on the footprint, h7 Seed prototype plan 2 Task 6d; `./mounting-hardware-forms.ts` records the same on
   * pt2399-core). So pads are allowed in it, and footprints are forbidden only on the OTHER side: on the hole's own
   * side its courtyard does that job, and the washer courtyard must enclose the keep-out for that to hold
   * (`integration/circuits/h7-seed-prototype-geometry.test.ts` checks it).
   */
  readonly aroundHoleOn?: "top" | "bottom"
}

/** A round non-plated hole, ROUTED as an Edge.Cuts circle; a drilled hole is a `BoardOnlyFootprintSpec` (`./place-keepouts.ts` says why). */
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

/** An internal cut-out: a closed polygon on Edge.Cuts inside the outline (a panel's slot between two tabs). */
export interface CutoutSpec {
  readonly name: string
  /** Closed: the first point repeated at the end. */
  readonly polygon: readonly GeometryPoint[]
}

/**
 * A footprint that belongs to the board and to no schematic symbol: a drilled mounting hole, a panel's mouse bites.
 * Written from its library file's own bytes, locked, with KiCad's "Not in schematic" (`board_only`) attribute, which
 * is KiCad's own mechanism for a board-only footprint: schematic parity does not report it as extra.
 */
export interface BoardOnlyFootprintSpec {
  readonly ref: string
  /** `Library:Name`; the library nickname is one of the board's `projectLibraries`. */
  readonly footprint: string
  readonly x: number
  readonly y: number
  /** Why this footprint has no symbol; carried to the model check's exemption. */
  readonly reason: string
}

/**
 * Boards cut from one panel, and the nets that cross between them through something other than copper (a lead
 * soldered at assembly). DRC sees each such crossing as an unconnected item, because a tab is bare FR4; the DRC
 * policy (`./drc-policy.ts`) expects exactly these, named with their reason, and nothing else.
 */
export interface CrossBoardSpec {
  readonly boards: readonly { readonly name: string; readonly outline: readonly GeometryPoint[] }[]
  readonly nets: readonly { readonly net: string; readonly reason: string }[]
}

export interface BoardGeometry {
  /** Closed: the first point repeated at the end. */
  readonly outline: readonly GeometryPoint[]
  readonly cutouts: readonly CutoutSpec[]
  readonly anchors: readonly AnchorPose[]
  /**
   * Footprints a person placed by hand, at the poses read back from the board they returned (the h7 Seed prototype's
   * J1/J2, plan 2 Task 6b). The geometry step neither moves, locks nor parks them; it checks they are still where they
   * were placed and refuses the board, writing nothing, if one has moved. Absent when nobody has placed anything.
   */
  readonly ownerPlaced?: readonly AnchorPose[]
  readonly keepouts: readonly KeepoutSpec[]
  readonly holes: readonly HoleSpec[]
  readonly boardOnlyFootprints: readonly BoardOnlyFootprintSpec[]
  /** Parked first, in this order, at the front of the parked block; every other unanchored footprint follows by reference. */
  readonly parkFirst: readonly ParkGroup[]
  /** Where the parked block starts: this x and y (the right and top of the board the parked parts belong beside). */
  readonly parkOrigin: GeometryPoint
  /** Present for a panel of several boards; absent for a single board. */
  readonly crossBoard?: CrossBoardSpec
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
      ...(r["aroundHoleOn"] !== undefined ? { aroundHoleOn: side(r["aroundHoleOn"], `${at}.aroundHoleOn`) } : {}),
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

function cutoutSpecs(value: unknown, where: string): readonly CutoutSpec[] {
  return list(value, where).map((c, i) => {
    const r = record(c, `${where}[${i}]`)
    return { name: text(r["name"], `${where}[${i}].name`), polygon: closedPolygon(r["polygon"], `${where}[${i}].polygon`) }
  })
}

function boardOnlySpecs(value: unknown, where: string): readonly BoardOnlyFootprintSpec[] {
  return list(value, where).map((f, i) => {
    const at = `${where}[${i}]`
    const r = record(f, at)
    const footprint = text(r["footprint"], `${at}.footprint`)
    if (!/^[^:]+:[^:]+$/.test(footprint)) throw new Error(`${at}.footprint ${JSON.stringify(footprint)} is not Library:Name`)
    return { ref: text(r["ref"], `${at}.ref`), footprint, x: finite(r["x"], `${at}.x`), y: finite(r["y"], `${at}.y`), reason: text(r["reason"], `${at}.reason`) }
  })
}

function crossBoardSpec(value: unknown, where: string): CrossBoardSpec {
  const r = record(value, where)
  const boards = list(r["boards"], `${where}.boards`).map((b, i) => {
    const s = record(b, `${where}.boards[${i}]`)
    return { name: text(s["name"], `${where}.boards[${i}].name`), outline: closedPolygon(s["outline"], `${where}.boards[${i}].outline`) }
  })
  if (boards.length < 2) throw new Error(`${where}.boards: a panel has at least two boards, got ${boards.length}`)
  const nets = list(r["nets"], `${where}.nets`).map((n, i) => {
    const s = record(n, `${where}.nets[${i}]`)
    return { net: text(s["net"], `${where}.nets[${i}].net`), reason: text(s["reason"], `${where}.nets[${i}].reason`) }
  })
  return { boards, nets }
}

/** A whole `BoardGeometry`, checked field by field. */
export function boardGeometry(value: unknown, where: string): BoardGeometry {
  const r = record(value, where)
  return {
    outline: closedPolygon(r["outline"], `${where}.outline`),
    cutouts: cutoutSpecs(r["cutouts"], `${where}.cutouts`),
    anchors: anchorPoses(r["anchors"], `${where}.anchors`),
    ...(r["ownerPlaced"] !== undefined ? { ownerPlaced: anchorPoses(r["ownerPlaced"], `${where}.ownerPlaced`) } : {}),
    keepouts: keepoutSpecs(r["keepouts"], `${where}.keepouts`),
    holes: holeSpecs(r["holes"], `${where}.holes`),
    boardOnlyFootprints: boardOnlySpecs(r["boardOnlyFootprints"], `${where}.boardOnlyFootprints`),
    parkFirst: list(r["parkFirst"], `${where}.parkFirst`).map((g, i) => {
      const members = anchorPoses(record(g, `${where}.parkFirst[${i}]`)["members"], `${where}.parkFirst[${i}].members`)
      // footprint-poses.py measures a group's extent from its members; an empty group has none (review M7, Task 6).
      if (members.length === 0) throw new Error(`${where}.parkFirst[${i}].members: a park group with no members has no extent to park`)
      return { members }
    }),
    parkOrigin: point(r["parkOrigin"], `${where}.parkOrigin`),
    ...(r["crossBoard"] !== undefined ? { crossBoard: crossBoardSpec(r["crossBoard"], `${where}.crossBoard`) } : {}),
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
