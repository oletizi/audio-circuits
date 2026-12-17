/**
 * EVERY ZONE OF EVERY STACK MODULE BOARD CAN HOLD ITS PARTS (plan 4 Task 5, criteria review round 4, finding 1). Area
 * alone misled: round 3's audio-out strip had room by area and none for its 8.5 mm radial caps, because under the bus
 * header a courtyard starts at the header's courtyard plus G315's 2.0. So each zone is checked by SHAPE, two ways:
 *
 * 1. Each part's narrow courtyard dimension against the zone's usable height (and its long one against the usable width):
 *    the zone less, where it lies beside the header, the header's courtyard plus the part gap.
 * 2. A constructive packing, the sufficient condition: the zone's parts are set one by one (largest first, both quarter
 *    turns, bottom-left first fit on a 0.25 grid) with every courtyard at least the part gap (placement-rules.json
 *    separation.part_to_part.min_gap_mm) from every other, from the locked parts' courtyards (the header, the Seed's
 *    sockets) and from each standoff hole's courtyard circle, and inside the board's edge clearance (the fab floor's
 *    board_edge). A zone edge shared with another zone is drawn in by half the part gap, so two zones packed this way
 *    are legal side by side. THE ZONE TOLERANCE (0.5) IS NOT USED, so this is stricter than the grader: a zone that
 *    packs here holds its parts with room the grader would also accept.
 * Courtyards are boxes (a circle by its square), as tools/pcb/board-outline.ts placedCourtyards reads them.
 *
 * It does not place a board: it keeps no decoupling distance and no net in mind, and the engine's placement is still to
 * be run. It shows that no zone is too small or the wrong shape for what it holds. Each zone's fill (courtyards grown
 * by half the gap a side, over the usable area) is printed.
 *
 * NEGATIVE CONTROL: round 3's audio-out strip (south edge at y 18) is refused, C23 and C27 unplaced.
 *
 * AND IT SETS EACH BOARD'S DEPTH (round 5, the owner's G358: each board sized to its own parts). Each board's depth,
 * circuits/h7-seed-stack/layout/board-geometry.ts MODULE_SIZES (depth), is the least whole mm at or above MIN_DEPTH at which this
 * packing packs every zone (placement-rules.json board_depths). The first describe shows it packs at that depth; the
 * second resolves a scratch copy of each board above MIN_DEPTH one mm shallower (its outline and its intent's declared
 * size both moved, the zones re-resolved) and shows some zone no longer packs, so the depth is the least, not merely
 * enough. The packing is greedy, so "least" is the least at which THIS packing packs, not a bound on the engine.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { boardBasename, druPath, RULES_PATH } from "../../circuits/h7-seed-stack/layout/drc-rules.ts"
import { MIN_DEPTH } from "../../circuits/h7-seed-stack/layout/anchors.ts"
import { MODULE_SIZES } from "../../circuits/h7-seed-stack/layout/board-geometry.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { placedCourtyards } from "../../tools/pcb/board-outline.ts"
import { outlineBounds, type Bounds } from "../../tools/pcb/resolve-intent-zones.ts"
import { resolveToFile } from "../../tools/pcb/resolved-intent.ts"

const RULES: unknown = JSON.parse(fs.readFileSync(RULES_PATH, "utf8"))
const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)
const STEP = 0.25
/** The only block a stack intent may leave without a zone (the generator's HEADER_BLOCK: J38 J39, locked anchors). */
const ZONELESS_BLOCK = "bus_header"

function partGap(): number {
  const sep = isRecord(RULES) ? RULES["separation"] : undefined
  const p2p = isRecord(sep) ? sep["part_to_part"] : undefined
  const gap = isRecord(p2p) ? p2p["min_gap_mm"] : undefined
  if (typeof gap !== "number") throw new Error(`${RULES_PATH}: no separation.part_to_part.min_gap_mm`)
  return gap
}

function boardEdge(): number {
  const floor = fs.readFileSync(path.join(path.dirname(RULES_PATH), "route-fab-floor.txt"), "utf8")
  const m = /^board_edge\s*=\s*([0-9.]+)/m.exec(floor)
  if (m === null) throw new Error("route-fab-floor.txt: no board_edge")
  return Number(m[1])
}

const GAP = partGap()
const EDGE = boardEdge()

interface Zone { readonly name: string; readonly rect: Bounds; readonly refs: readonly string[] }
interface Board { readonly zones: readonly Zone[]; readonly outline: Bounds; readonly obstacles: readonly Bounds[]; readonly holes: readonly { readonly x: number; readonly y: number; readonly r: number }[]; readonly courtyards: ReadonlyMap<string, Bounds> }

function asBounds(z: unknown, where: string): Bounds {
  if (Array.isArray(z) && z.length === 4 && z.every((v): v is number => typeof v === "number")) return { x0: z[0], y0: z[1], x1: z[2], y1: z[3] }
  throw new Error(`${where}: zone ${JSON.stringify(z)} is not [x0, y0, x1, y1]`)
}

const pcbOf = (board: LaidOutBoard): string => path.join(path.dirname(druPath(board)), `${boardBasename(board)}.kicad_pcb`)

/** Resolves `intentPath` against the board (the committed one unless `pcb` names a scratch copy) and reads what the packing needs. */
function loadBoard(board: LaidOutBoard, intentPath: string, pcb: string = pcbOf(board)): Board {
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
    const obstacles = [...locked].filter((r) => !r.startsWith("MH")).map(box)
    return { zones, outline: outlineBounds(fs.readFileSync(pcb, "utf8"), pcb), obstacles, holes, courtyards }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

/** The zone drawn in by half the gap where it meets another zone, and to the board's edge clearance. */
function usable(z: Zone, b: Board): Bounds {
  const meets = (edge: "x0" | "y0" | "x1" | "y1"): boolean => b.zones.some((o) => o !== z && (
    edge === "x0" ? Math.abs(o.rect.x1 - z.rect.x0) < 1e-6 && o.rect.y0 < z.rect.y1 && o.rect.y1 > z.rect.y0
      : edge === "x1" ? Math.abs(o.rect.x0 - z.rect.x1) < 1e-6 && o.rect.y0 < z.rect.y1 && o.rect.y1 > z.rect.y0
        : edge === "y0" ? Math.abs(o.rect.y1 - z.rect.y0) < 1e-6 && o.rect.x0 < z.rect.x1 && o.rect.x1 > z.rect.x0
          : Math.abs(o.rect.y0 - z.rect.y1) < 1e-6 && o.rect.x0 < z.rect.x1 && o.rect.x1 > z.rect.x0))
  const h = GAP / 2
  return {
    x0: Math.max(z.rect.x0 + (meets("x0") ? h : 0), b.outline.x0 + EDGE),
    y0: Math.max(z.rect.y0 + (meets("y0") ? h : 0), b.outline.y0 + EDGE),
    x1: Math.min(z.rect.x1 - (meets("x1") ? h : 0), b.outline.x1 - EDGE),
    y1: Math.min(z.rect.y1 - (meets("y1") ? h : 0), b.outline.y1 - EDGE),
  }
}

const near = (a: Bounds, c: Bounds): boolean => a.x0 < c.x1 + GAP && c.x0 < a.x1 + GAP && a.y0 < c.y1 + GAP && c.y0 < a.y1 + GAP

function clear(r: Bounds, placed: readonly Bounds[], b: Board): boolean {
  if (placed.some((p) => near(r, p)) || b.obstacles.some((o) => near(r, o))) return false
  return b.holes.every((h) => Math.hypot(Math.min(Math.max(h.x, r.x0), r.x1) - h.x, Math.min(Math.max(h.y, r.y0), r.y1) - h.y) >= h.r + GAP)
}

const size = (c: Bounds): readonly [number, number] => [c.x1 - c.x0, c.y1 - c.y0]

/** The refs the packing could not set. */
function pack(z: Zone, b: Board): readonly string[] {
  const u = usable(z, b)
  const placed: Bounds[] = []
  const missed: string[] = []
  const parts = z.refs.map((ref) => ({ ref, wh: size(courtyardOf(b, ref)) })).sort((p, q) => q.wh[0] * q.wh[1] - p.wh[0] * p.wh[1])
  for (const { ref, wh } of parts) {
    let done = false
    for (const [w, h] of [wh, [wh[1], wh[0]]]) {
      for (let y = u.y0; !done && y + h <= u.y1 + 1e-9; y += STEP) {
        for (let x = u.x0; x + w <= u.x1 + 1e-9; x += STEP) {
          const r = { x0: x, y0: y, x1: x + w, y1: y + h }
          if (clear(r, placed, b)) { placed.push(r); done = true; break }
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
function courtyardOf(b: Board, ref: string): Bounds {
  const c = b.courtyards.get(ref)
  if (c === undefined) throw new Error(`zone-fit: ${ref} has no courtyard on the board, so its fit cannot be measured`)
  return c
}

function tooBig(z: Zone, b: Board): readonly string[] {
  const u = usable(z, b)
  const over = b.obstacles.filter((o) => o.x0 - GAP < u.x1 && o.x1 + GAP > u.x0 && o.y0 - GAP < u.y1 && o.y1 + GAP > u.y0)
  const below = over.reduce((t, o) => Math.max(t, o.y1 + GAP), u.y0)
  const regions: (readonly [number, number])[] = [[u.x1 - u.x0, u.y1 - below]]
  let x = u.x0
  for (const o of [...over].sort((p, q) => p.x0 - q.x0)) {
    if (o.x0 - GAP > x) regions.push([o.x0 - GAP - x, u.y1 - u.y0])
    x = Math.max(x, o.x1 + GAP)
  }
  if (u.x1 > x) regions.push([u.x1 - x, u.y1 - u.y0])
  return z.refs.filter((ref) => {
    const [w, h] = size(courtyardOf(b, ref))
    return !regions.some(([rw, rh]) => (w <= rw && h <= rh) || (h <= rw && w <= rh))
  })
}

const intentOf = (board: LaidOutBoard): string => path.join(path.dirname(druPath(board)), "floorplan-intent.json")

describe("every zone holds its parts at G315's spacing, by shape", () => {
  for (const board of LAID_OUT_BOARDS) {
    test(board, () => {
      const b = loadBoard(board, intentOf(board))
      for (const z of b.zones) {
        const u = usable(z, b)
        const grown = z.refs.reduce((s, ref) => { const [w, h] = size(courtyardOf(b, ref)); return s + (w + GAP) * (h + GAP) }, 0)
        console.log(`${board} ${z.name}: usable x ${u.x0.toFixed(2)}-${u.x1.toFixed(2)}, y ${u.y0.toFixed(2)}-${u.y1.toFixed(2)}; ${z.refs.length} parts, fill ${(100 * grown / ((u.x1 - u.x0) * (u.y1 - u.y0))).toFixed(0)} % (gross of the header and holes)`)
        expect({ zone: z.name, tooBig: tooBig(z, b) }).toEqual({ zone: z.name, tooBig: [] })
        expect({ zone: z.name, unplaced: pack(z, b) }).toEqual({ zone: z.name, unplaced: [] })
      }
    }, 120_000)
  }
})

test("NEGATIVE CONTROL: round 3's audio-out strip, its south edge at y 18, cannot hold the 8.5 mm caps C23 C27", () => {
  const text = fs.readFileSync(intentOf("audio_out"), "utf8")
  const r3 = text.split('"mm": 20.0').join('"mm": 18.0')
  expect(r3).not.toBe(text)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-fit-r3-"))
  try {
    const intent = path.join(tmp, "floorplan-intent.json")
    fs.writeFileSync(intent, r3)
    const b = loadBoard("audio_out", intent)
    const strip = b.zones.find((z) => z.name === "seed_coupling")
    if (strip === undefined) throw new Error("no seed_coupling zone")
    expect(strip.rect.y1).toBe(18)
    expect([...pack(strip, b)].sort()).toEqual(["C23", "C27"])
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}, 120_000)

/** A scratch copy of `board` one mm shallower: its outline's south edge and its intent's declared size moved together. */
function shallower(board: LaidOutBoard, dir: string): { readonly pcb: string; readonly intent: string } {
  const depth = MODULE_SIZES[board].depth
  const text = fs.readFileSync(pcbOf(board), "utf8")
  const south = new RegExp(`\\(xy (0|108) ${depth}\\)`, "g")
  const moved = text.replace(south, (_m, x: string) => `(xy ${x} ${depth - 1})`)
  expect(moved.match(new RegExp(`\\(xy (0|108) ${depth - 1}\\)`, "g"))?.length).toBe(2)
  const pcb = path.join(dir, path.basename(pcbOf(board)))
  fs.writeFileSync(pcb, moved)
  const intent: unknown = JSON.parse(fs.readFileSync(intentOf(board), "utf8"))
  if (!isRecord(intent) || !isRecord(intent["envelope"])) throw new Error(`${board}: the intent has no envelope`)
  const file = path.join(dir, "floorplan-intent.json")
  fs.writeFileSync(file, JSON.stringify({ ...intent, envelope: { ...intent["envelope"], size_mm: [108, depth - 1] } }))
  return { pcb, intent: file }
}

describe("each board's depth is the least at which its zones pack (G358)", () => {
  const above = LAID_OUT_BOARDS.filter((b) => MODULE_SIZES[b].depth > MIN_DEPTH)
  // refuses to be empty: with every board at MIN_DEPTH this block would test nothing and still read as a pass
  test("at least one board is deeper than MIN_DEPTH, so the controls below run", () => {
    expect(above.length).toBeGreaterThan(0)
  })
  for (const board of above) {
    test(`${board}: at ${MODULE_SIZES[board].depth - 1} some zone does not pack`, () => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-fit-depth-"))
      try {
        const copy = shallower(board, tmp)
        const b = loadBoard(board, copy.intent, copy.pcb)
        expect(b.outline.y1).toBe(MODULE_SIZES[board].depth - 1)
        const missed = b.zones.flatMap((z) => [...tooBig(z, b), ...pack(z, b)].map((ref) => `${z.name} ${ref}`))
        console.log(`${board} at ${MODULE_SIZES[board].depth - 1}: unplaced ${missed.join(", ")}`)
        expect(missed.length).toBeGreaterThan(0)
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true })
      }
    }, 120_000)
  }
})
