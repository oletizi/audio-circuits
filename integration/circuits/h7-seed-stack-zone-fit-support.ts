/**
 * THE ZONE-FIT PACKING SHARED BY integration/circuits/h7-seed-stack-zone-fit.test.ts AND h7-seed-stack-zone-fit-io.test.ts:
 * the board loader (the intent resolved against the committed board, the header from anchors.ts), the gaps the zones are
 * checked at, and the constructive packing and shape check. Moved out of the first file unchanged when it passed 500
 * lines; the method is described in that file's header.
 */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { boardBasename, druPath, RULES_PATH } from "../../circuits/h7-seed-stack/layout/drc-rules.ts"
import { partCourtyard } from "../../circuits/h7-seed-stack/layout/anchors.ts"
import type { LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { placedCourtyards } from "../../tools/pcb/board-outline.ts"
import { outlineBounds, type Bounds } from "../../tools/pcb/resolve-intent-zones.ts"
import { resolveToFile } from "../../tools/pcb/resolved-intent.ts"

export const RULES: unknown = JSON.parse(fs.readFileSync(RULES_PATH, "utf8"))
export const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)
export const STEP = 0.25
/** The only block a stack intent may leave without a zone (the generator's HEADER_BLOCK: J38 J39, locked anchors). */
export const ZONELESS_BLOCK = "bus_header"

export function partGap(): number {
  const sep = isRecord(RULES) ? RULES["separation"] : undefined
  const p2p = isRecord(sep) ? sep["part_to_part"] : undefined
  const gap = isRecord(p2p) ? p2p["min_gap_mm"] : undefined
  if (typeof gap !== "number") throw new Error(`${RULES_PATH}: no separation.part_to_part.min_gap_mm`)
  return gap
}

export function boardEdge(): number {
  const floor = fs.readFileSync(path.join(path.dirname(RULES_PATH), "route-fab-floor.txt"), "utf8")
  const m = /^board_edge\s*=\s*([0-9.]+)/m.exec(floor)
  if (m === null) throw new Error("route-fab-floor.txt: no board_edge")
  return Number(m[1])
}

export const GAP = partGap()
/**
 * G315's 2.0, the part gap at which the drafter's search found each board's size and the zones were drawn
 * (placement-rules.json board_sizes.what). G369 replaced it as the rule and kept the sizes, so the size controls are held
 * at the figure the sizes were found at, not at the rules' gap. It is not a criterion: nothing placed is held to it.
 */
export const SIZED_AT_GAP_MM = 2.0

/** The placer's required --clearance (placement-policy.json operations.place.required), its courtyard gap. */
export function placerGap(): number {
  const policyPath = path.join(path.dirname(RULES_PATH), "placement-policy.json")
  const policy: unknown = JSON.parse(fs.readFileSync(policyPath, "utf8"))
  const ops = isRecord(policy) ? policy["operations"] : undefined
  const place = isRecord(ops) ? ops["place"] : undefined
  const required = isRecord(place) && Array.isArray(place["required"]) ? place["required"] : []
  const flag = required.find((r: unknown) => isRecord(r) && r["flag"] === "--clearance")
  const value = isRecord(flag) ? Number(flag["value"]) : Number.NaN
  if (!Number.isFinite(value)) throw new Error(`${policyPath}: no numeric --clearance in operations.place.required`)
  return value
}

/** The gap the zones are checked at: the placer's, when it is stricter than the rules' (G369: 0.25 against 0). */
export const CHECK_GAP = Math.max(GAP, placerGap())
export const EDGE = boardEdge()

export interface Zone { readonly name: string; readonly rect: Bounds; readonly refs: readonly string[] }
export interface Board { readonly zones: readonly Zone[]; readonly outline: Bounds; readonly obstacles: readonly Bounds[]; readonly holes: readonly { readonly x: number; readonly y: number; readonly r: number }[]; readonly courtyards: ReadonlyMap<string, Bounds> }

export function asBounds(z: unknown, where: string): Bounds {
  if (Array.isArray(z) && z.length === 4 && z.every((v): v is number => typeof v === "number")) return { x0: z[0], y0: z[1], x1: z[2], y1: z[3] }
  throw new Error(`${where}: zone ${JSON.stringify(z)} is not [x0, y0, x1, y1]`)
}

export const pcbOf = (board: LaidOutBoard): string => path.join(path.dirname(druPath(board)), `${boardBasename(board)}.kicad_pcb`)

/** Resolves `intentPath` against the board (the committed one unless `pcb` names a scratch copy) and reads what the packing needs. */
export function loadBoard(board: LaidOutBoard, intentPath: string, pcb: string = pcbOf(board)): Board {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-fit-"))
  try {
    const out = resolveToFile(pcb, intentPath, path.join(tmp, "resolved.json"), RULES_PATH)
    const resolved: unknown = JSON.parse(fs.readFileSync(out, "utf8"))
    if (!isRecord(resolved) || !Array.isArray(resolved["blocks"]) || !Array.isArray(resolved["must_lock"])) throw new Error(`${out}: no blocks or must_lock`)
    const locked = new Set(resolved["must_lock"].filter((r): r is string => typeof r === "string"))
    const courtyards = new Map(placedCourtyards(fs.readFileSync(pcb, "utf8"), pcb).map((c) => [c.ref, c.box]))
    const zones: Zone[] = []
    for (const b of resolved["blocks"]) {
      if (!isRecord(b)) throw new Error(`${out}: a block that is not an object`)
      if (b["zone"] === undefined || b["zone"] === null) {
        // THE ONE BLOCK ALLOWED NO ZONE: the bus header, whose parts are locked anchors placed by the geometry step. Any
        // other zoneless block would hold parts this test never packs, so it refuses rather than skipping them.
        if (b["name"] === ZONELESS_BLOCK) continue
        throw new Error(`${board}: block ${JSON.stringify(b["name"])} has no zone; only ${ZONELESS_BLOCK} may (its parts are anchors), so its parts' fit cannot be checked`)
      }
      const refs = Array.isArray(b["refs"]) ? b["refs"].filter((r): r is string => typeof r === "string" && !locked.has(r)) : []
      zones.push({ name: String(b["name"]), rect: asBounds(b["zone"], `${board} ${String(b["name"])}`), refs })
    }
    const box = (ref: string): Bounds => {
      const c = courtyards.get(ref)
      if (c === undefined) throw new Error(`${board}: no courtyard for ${ref}`)
      return c
    }
    const holes = [...locked].filter((r) => r.startsWith("MH")).map((r) => {
      const c = box(r)
      return { x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2, r: (c.x1 - c.x0) / 2 }
    })
    // THE HEADER FROM THE ANCHORS MODULE, NOT THE BOARD (G360, G361): the committed boards still carry the 2 x 20 / 2 x 19
    // stand-in footprints of their old pages until the page redraws land, so their J38 / J39 courtyards are not the 2 x 14
    // / 2 x 32 sockets' and would let a zone pack where the real socket stands. Every other locked part is read off the board.
    const header = [1, 2].map((part) => {
      const [x0, y0, x1, y1] = partCourtyard(part)
      return { x0, y0, x1, y1 }
    })
    if (!locked.has("J38") || !locked.has("J39")) throw new Error(`${board}: J38 and J39 are not both locked in the resolved intent`)
    const obstacles = [...header, ...[...locked].filter((r) => !r.startsWith("MH") && r !== "J38" && r !== "J39").map(box)]
    return { zones, outline: outlineBounds(fs.readFileSync(pcb, "utf8"), pcb), obstacles, holes, courtyards }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

/** The zone drawn in by half the gap where it meets another zone, and to the board's edge clearance. */
export function usable(z: Zone, b: Board, gap: number): Bounds {
  const meets = (edge: "x0" | "y0" | "x1" | "y1"): boolean => b.zones.some((o) => o !== z && (
    edge === "x0" ? Math.abs(o.rect.x1 - z.rect.x0) < 1e-6 && o.rect.y0 < z.rect.y1 && o.rect.y1 > z.rect.y0
      : edge === "x1" ? Math.abs(o.rect.x0 - z.rect.x1) < 1e-6 && o.rect.y0 < z.rect.y1 && o.rect.y1 > z.rect.y0
        : edge === "y0" ? Math.abs(o.rect.y1 - z.rect.y0) < 1e-6 && o.rect.x0 < z.rect.x1 && o.rect.x1 > z.rect.x0
          : Math.abs(o.rect.y0 - z.rect.y1) < 1e-6 && o.rect.x0 < z.rect.x1 && o.rect.x1 > z.rect.x0))
  const h = gap / 2
  return {
    x0: Math.max(z.rect.x0 + (meets("x0") ? h : 0), b.outline.x0 + EDGE),
    y0: Math.max(z.rect.y0 + (meets("y0") ? h : 0), b.outline.y0 + EDGE),
    x1: Math.min(z.rect.x1 - (meets("x1") ? h : 0), b.outline.x1 - EDGE),
    y1: Math.min(z.rect.y1 - (meets("y1") ? h : 0), b.outline.y1 - EDGE),
  }
}

export const near = (a: Bounds, c: Bounds, gap: number): boolean => a.x0 < c.x1 + gap && c.x0 < a.x1 + gap && a.y0 < c.y1 + gap && c.y0 < a.y1 + gap

export function clear(r: Bounds, placed: readonly Bounds[], b: Board, gap: number): boolean {
  if (placed.some((p) => near(r, p, gap)) || b.obstacles.some((o) => near(r, o, gap))) return false
  return b.holes.every((h) => Math.hypot(Math.min(Math.max(h.x, r.x0), r.x1) - h.x, Math.min(Math.max(h.y, r.y0), r.y1) - h.y) >= h.r + gap)
}

export const size = (c: Bounds): readonly [number, number] => [c.x1 - c.x0, c.y1 - c.y0]

/** The refs the packing could not set. */
export function pack(z: Zone, b: Board, gap: number): readonly string[] {
  const u = usable(z, b, gap)
  const placed: Bounds[] = []
  const missed: string[] = []
  const parts = z.refs.map((ref) => ({ ref, wh: size(courtyardOf(b, ref)) })).sort((p, q) => q.wh[0] * q.wh[1] - p.wh[0] * p.wh[1])
  for (const { ref, wh } of parts) {
    let done = false
    for (const [w, h] of [wh, [wh[1], wh[0]]]) {
      for (let y = u.y0; !done && y + h <= u.y1 + 1e-9; y += STEP) {
        for (let x = u.x0; x + w <= u.x1 + 1e-9; x += STEP) {
          const r = { x0: x, y0: y, x1: x + w, y1: y + h }
          if (clear(r, placed, b, gap)) { placed.push(r); done = true; break }
        }
      }
      if (done) break
    }
    if (!done) missed.push(ref)
  }
  return missed
}

/**
 * Each part's narrow and long courtyard dimensions against the zone's usable regions: its full width below the locked
 * parts' courtyards plus the gap, and each stretch of its width clear of them at its full height. A part that fits none,
 * in either quarter turn, is too big for the zone whatever else is in it. It ignores the standoff holes; the packing
 * below takes them, and is the check that binds.
 */
/** A part's courtyard, refused when the board has none: a part counted as zero-sized would always "fit". */
export function courtyardOf(b: Board, ref: string): Bounds {
  const c = b.courtyards.get(ref)
  if (c === undefined) throw new Error(`zone-fit: ${ref} has no courtyard on the board, so its fit cannot be measured`)
  return c
}

export function tooBig(z: Zone, b: Board, gap: number): readonly string[] {
  const u = usable(z, b, gap)
  const over = b.obstacles.filter((o) => o.x0 - gap < u.x1 && o.x1 + gap > u.x0 && o.y0 - gap < u.y1 && o.y1 + gap > u.y0)
  const below = over.reduce((t, o) => Math.max(t, o.y1 + gap), u.y0)
  const regions: (readonly [number, number])[] = [[u.x1 - u.x0, u.y1 - below]]
  let x = u.x0
  for (const o of [...over].sort((p, q) => p.x0 - q.x0)) {
    if (o.x0 - gap > x) regions.push([o.x0 - gap - x, u.y1 - u.y0])
    x = Math.max(x, o.x1 + gap)
  }
  if (u.x1 > x) regions.push([u.x1 - x, u.y1 - u.y0])
  return z.refs.filter((ref) => {
    const [w, h] = size(courtyardOf(b, ref))
    return !regions.some(([rw, rh]) => (w <= rw && h <= rh) || (h <= rw && w <= rh))
  })
}

export const intentOf = (board: LaidOutBoard): string => path.join(path.dirname(druPath(board)), "floorplan-intent.json")
