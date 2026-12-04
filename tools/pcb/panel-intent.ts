/**
 * ONE BOARD OF A PANEL AS THE OUTLINE AN INTENT RESOLVES AGAINST (plan 2 Task 7, controller ruling R22 in
 * docs/h7-seed-prototype/decisions.md, CR-SEED-INTENT-PANEL-BOARD).
 *
 * WHY THIS EXISTS. `./resolve-intent-zones.ts` resolves an intent's fractions against the bounding box of EVERY
 * Edge.Cuts shape on the board, and `requireDeclaredPolygon` holds a board to ONE Edge.Cuts polygon. A snap-off panel
 * has neither: the h7 Seed prototype's board is one ring holding three boards (the main board and two hung footswitch
 * boards joined through mouse-bite tabs, `circuits/h7-seed-prototype/layout/panel.ts`) plus the slots between the tabs.
 * Its main board's intent must resolve against the MAIN board's outline, and nothing on the board says which part of
 * the ring that is - the panel model does (`crossBoard.boards` in the board's `BoardGeometry`).
 *
 * So an intent names the panel board it is for (`envelope.panel_board`), and the board is selected BY NAME from the
 * geometry module the board directory's `pcb-board.json` declares. Never "the largest" and never "the first": a
 * selection by shape would quietly pick another board the day the panel changes. It refuses unless the model yields
 * exactly one board of that name, and unless every vertex of that board's outline is a vertex of the board's own
 * Edge.Cuts, so a model and a board that disagree refuse instead of resolving against an outline the board does not
 * have.
 *
 * WHAT ELSE IT DERIVES, AND WHY FROM THE SAME PLACE. A panel board's mounting holes are fixed by the geometry, not
 * derived from four corners (`./mounting-hardware.ts`'s rule is pt2399-core's and cannot describe them), so its
 * hardware keep-outs and its locked parts come from the same `BoardGeometry`: each keep-out that forbids footprints
 * and lies on the selected board, as the circle that contains its polygon; and every anchor and board-only footprint
 * on the selected board, for `must_lock`. Nothing here is authored; the approved intent declares none of it.
 */
import path from "node:path"
import type { BoardGeometry, GeometryPoint } from "./board-geometry.ts"
import { loadPcbBoardConfig } from "./board-config.ts"
import { edgeCutsShapes } from "./edge-cuts.ts"
import { loadBoardGeometry } from "./geometry-source.ts"

/** How far a model vertex may sit from a board vertex and still be the same point, as `POLYGON_TOLERANCE_MM`. */
export const PANEL_VERTEX_TOLERANCE_MM = 0.001

/** A keep-out in the engine's own form (`check_floorplan.py` reads `circle` as [x, y, radius]). */
export interface PanelKeepout {
  readonly name: string
  readonly circle: readonly [number, number, number]
  readonly sides: readonly ("F" | "B")[]
  readonly allow: readonly string[]
  readonly note: string
}

/** The selected board of a panel, and what its intent derives from the geometry. */
export interface PanelSelection {
  readonly board: string
  /** The board's outline, closed (first point repeated), as the panel model states it. */
  readonly outline: readonly GeometryPoint[]
  readonly keepouts: readonly PanelKeepout[]
  readonly mustLock: readonly string[]
}

interface Record_ {
  [key: string]: unknown
}

function isRecord(value: unknown): value is Record_ {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function asRecord(value: unknown, where: string): Record_ {
  if (!isRecord(value)) throw new Error(`${where}: expected a JSON object`)
  return value
}

/**
 * The panel board an intent is for (`envelope.panel_board`), or `undefined` when it names none. Refuses a name that is
 * not a non-empty string, and an envelope that ALSO declares a size or a polygon: those are two more statements of the
 * one outline, and the resolver will not choose between them.
 */
export function declaredPanelBoard(intent: unknown, where: string): string | undefined {
  const envelope = asRecord(intent, where)["envelope"]
  if (envelope === undefined) return undefined
  const spec = asRecord(envelope, `${where}: envelope`)
  const name = spec["panel_board"]
  if (name === undefined) return undefined
  if (typeof name !== "string" || name === "") {
    throw new Error(`${where}: envelope.panel_board is ${JSON.stringify(name)}, not the name of a board in the panel model`)
  }
  for (const other of ["size_mm", "polygon", "rect"]) {
    if (spec[other] !== undefined) {
      throw new Error(
        `${where}: envelope declares both panel_board and ${other}. The panel board's outline comes from the panel model; ` +
          `a second statement of it here is a second place for one fact to be wrong. Remove ${other}.`,
      )
    }
  }
  return name
}

/** Ray-cast point-in-polygon on a closed ring. */
function inside(ring: readonly GeometryPoint[], p: GeometryPoint): boolean {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]
    const b = ring[j]
    if (a === undefined || b === undefined) continue
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

const up4 = (v: number): number => Math.ceil(v * 1e4 - 1e-9) / 1e4
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4

/** The board named `name` in `geometry.crossBoard.boards`; refuses unless exactly one board carries the name. */
export function selectPanelBoard(geometry: BoardGeometry, name: string, where: string): readonly GeometryPoint[] {
  if (geometry.crossBoard === undefined) {
    throw new Error(
      `${where}: the intent names panel board "${name}", but the board's geometry declares no crossBoard, so there is no panel model to ` +
        "select it from. A board that is not a panel declares envelope.size_mm or envelope.polygon instead.",
    )
  }
  const found = geometry.crossBoard.boards.filter((b) => b.name === name)
  const one = found[0]
  if (found.length !== 1 || one === undefined) {
    throw new Error(
      `${where}: the panel model has ${found.length} boards named "${name}" (its boards: ${geometry.crossBoard.boards.map((b) => b.name).join(", ")}), ` +
        "not one. The board is selected by name and only by name - never the largest or the first - so a missing or repeated name refuses.",
    )
  }
  return one.outline
}

/** Refuses unless every vertex of `outline` is a vertex of one and the same Edge.Cuts polygon of the board. */
function requireOnBoard(outline: readonly GeometryPoint[], boardText: string, name: string, boardWhere: string): void {
  // ONE polygon must carry every vertex: vertices scattered over several Edge.Cuts polygons are not one outline.
  const polys = edgeCutsShapes(boardText, boardWhere).flatMap((s) => (s.kind === "poly" ? [s.points] : []))
  const missingOn = (vertices: readonly GeometryPoint[]) =>
    outline.filter((p) => !vertices.some((q) => Math.hypot(p.x - q.x, p.y - q.y) <= PANEL_VERTEX_TOLERANCE_MM))
  const fewest = polys.map(missingOn).sort((a, b) => a.length - b.length)[0] ?? outline
  const missing = fewest
  if (missing.length > 0) {
    throw new Error(
      `${boardWhere}: ${missing.length} vertex/vertices of panel board "${name}"'s outline are not on the board's Edge.Cuts ` +
        `(first: (${missing[0]?.x}, ${missing[0]?.y})). The panel model and the board disagree; regenerate the board's geometry ` +
        "(make pcb-geometry) rather than resolving against an outline the board does not have.",
    )
  }
}

/** Everything the selected board's intent derives from the geometry. */
export function panelSelection(geometry: BoardGeometry, name: string, boardText: string, boardWhere: string): PanelSelection {
  const outline = selectPanelBoard(geometry, name, boardWhere)
  requireOnBoard(outline, boardText, name, boardWhere)
  const on = (p: GeometryPoint): boolean => inside(outline, p)
  const keepouts: PanelKeepout[] = []
  for (const k of geometry.keepouts) {
    if (!k.forbids.includes("footprints")) continue
    const ring = k.polygon.slice(0, -1)
    const cx = ring.reduce((s, p) => s + p.x, 0) / ring.length
    const cy = ring.reduce((s, p) => s + p.y, 0) / ring.length
    if (!on({ x: cx, y: cy })) continue
    const radius = up4(Math.max(...ring.map((p) => Math.hypot(p.x - cx, p.y - cy))))
    const sides: ("F" | "B")[] = []
    if (k.layers.includes("F.Courtyard")) sides.push("F")
    if (k.layers.includes("B.Courtyard")) sides.push("B")
    if (sides.length === 0) {
      throw new Error(`${boardWhere}: keep-out "${k.name}" forbids footprints on no courtyard layer (${k.layers.join(", ")}), so it names no side to keep parts off`)
    }
    const allow = geometry.boardOnlyFootprints.filter((f) => Math.hypot(f.x - cx, f.y - cy) <= radius).map((f) => f.ref).sort()
    keepouts.push({
      name: k.name, circle: [r4(cx), r4(cy), radius], sides, allow,
      note:
        `The geometry's keep-out "${k.name}" (a ${ring.length}-gon) as the circle that contains it, derived by tools/pcb/panel-intent.ts. ` +
        (allow.length === 0 ? "No board-only footprint sits in it." : `\`allow\` names ${allow.join(", ")}, the hole it surrounds, which rule_keepout would otherwise flag.`),
    })
  }
  const mustLock = [...new Set([
    ...geometry.anchors.filter((a) => on(a)).map((a) => a.ref),
    ...geometry.boardOnlyFootprints.filter((f) => on(f)).map((f) => f.ref),
  ])].sort()
  return { board: name, outline, keepouts, mustLock }
}

/**
 * The selection for the panel board `intent` names, read from the geometry module the board directory declares, or
 * `undefined` when the intent names none. Async because the geometry module is loaded by path.
 */
export async function loadPanelSelection(boardPath: string, intent: unknown, intentWhere: string, boardText: string): Promise<PanelSelection | undefined> {
  const name = declaredPanelBoard(intent, intentWhere)
  if (name === undefined) return undefined
  const config = loadPcbBoardConfig(path.dirname(boardPath))
  const geometry = await loadBoardGeometry(config)
  return panelSelection(geometry, name, boardText, boardPath)
}
