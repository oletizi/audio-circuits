/**
 * The parts pot-legs-at-seed.ts and usb-plug-at-seed.ts draw, read from the committed board and the layout modules.
 *
 * - Poses (x, y, angle, side) of J1, J2, J3, J4..J7, J16, J19, K1, K2: the board's own `(at ...)`, via `writtenPoses`.
 * - Body shapes: each footprint's F.Fab drawing read from the library file on disk (`readFootprintGeometry`), placed
 *   at that pose (`placeRect`), then CROSS-CHECKED against the board's own fabrication segments read with pcbnew
 *   (`./board-fab.py`): every placed F.Fab segment must be on the board. A disagreement throws.
 * - The pots: `readColumns` (`../pot-terminals/board-data.ts`, pcbnew).
 * - The Seed: `OWNER_SOCKETS` / `OWNER_SEED_VOLUMES` (circuits/h7-seed-prototype/layout/owner-placement.ts), held equal
 *   here to the board's J1/J2 poses.
 * Nothing positional is typed in. A figure that is missing throws, naming it.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { defaultFootprintDir, defaultKicadCli, defaultKicadPython } from "../../../lib/kicad/install.ts"
import { footprintFilePath } from "../../../lib/kicad/footprint-pads.ts"
import { h7SeedPrototype } from "../../../circuits/h7-seed-prototype/board.ts"
import { DESIGNATORS } from "../../../circuits/h7-seed-prototype/designators.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../../circuits/h7-seed-prototype/footprint-library.ts"
import { NMJ6_REAR_TAB } from "../../../circuits/h7-seed-prototype/layout/clearances.ts"
import { readFootprintGeometry, type Segment } from "../../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { OWNER_SOCKETS } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { placeLocal, placeRect, type Point, type Pose, type Rect, type Rotation } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { socketPad } from "../../../circuits/h7-seed-prototype/layout/seed.ts"
import { writtenPoses } from "../../../tools/pcb/place-anchors.ts"
import { BOARD_FILE } from "../pot-terminals/board-data.ts"

export const REPO = path.resolve(import.meta.dir, "..", "..", "..")

export function need<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new Error(`pot-legs-at-seed parts-data.ts: ${what} is missing; the drawing does not default it`)
  return v
}

const network = h7SeedPrototype()
const FP_DIR = defaultFootprintDir(defaultKicadCli())
const idOfRef = (ref: string): string => need(Object.entries(DESIGNATORS).find(([, r]) => r === ref)?.[0], `designator ${ref} in DESIGNATORS`)
export const fpidOf = (ref: string): string => need(network.components.find((c) => c.id === idOfRef(ref))?.part?.footprint, `the footprint of ${ref}`)
const geometryOf = (ref: string) => readFootprintGeometry(footprintFilePath(fpidOf(ref), FP_DIR, PROJECT_FOOTPRINT_LIBRARIES))

const ROTATIONS: readonly Rotation[] = [0, 90, 180, 270]
const boardText = fs.readFileSync(path.join(REPO, BOARD_FILE), "utf8")
const poses = writtenPoses(boardText, BOARD_FILE)
export function poseOf(ref: string): Pose {
  const found = poses.filter((p) => p.ref === ref)
  const p = found[0]
  if (found.length !== 1 || p === undefined) throw new Error(`${BOARD_FILE}: ${found.length} footprints carry ${ref}, not one`)
  const rotation = need(ROTATIONS.find((r) => r === p.rotation), `${ref} at a quarter turn (it is at ${p.rotation})`)
  return { x: p.x, y: p.y, rotation, side: p.side }
}

const REFS = ["J1", "J2", "J3", "J4", "J5", "J6", "J7", "J16", "J19", "K1", "K2"] as const
/** The board's fabrication segments per reference, read with pcbnew. */
function boardFab(): ReadonlyMap<string, readonly Segment[]> {
  const run = spawnSync(defaultKicadPython(), ["-I", path.join(import.meta.dir, "board-fab.py"), path.join(REPO, BOARD_FILE), ...REFS], { encoding: "utf8" })
  if (run.status !== 0) throw new Error(`board-fab.py exited ${String(run.status)}: ${run.stderr}`)
  const parsed: unknown = JSON.parse(run.stdout)
  if (typeof parsed !== "object" || parsed === null) throw new Error("board-fab.py did not print a JSON object")
  const out = new Map<string, readonly Segment[]>()
  for (const ref of REFS) {
    const entry: unknown = Reflect.get(parsed, ref)
    const segs: unknown = typeof entry === "object" && entry !== null ? Reflect.get(entry, "segments") : undefined
    if (!Array.isArray(segs)) throw new Error(`board-fab.py printed no segments for ${ref}`)
    out.set(ref, segs.map((s: unknown, i) => {
      if (!Array.isArray(s) || s.length !== 4 || !s.every((v) => typeof v === "number")) throw new Error(`board-fab.py ${ref} segment ${i} is not four numbers`)
      const [x1, y1, x2, y2] = s.map(Number)
      return { x1: need(x1, "x1"), y1: need(y1, "y1"), x2: need(x2, "x2"), y2: need(y2, "y2") }
    }))
  }
  return out
}
const FAB = boardFab()

const near = (a: Point, b: Point): boolean => Math.hypot(a.x - b.x, a.y - b.y) < 1e-3
/** Every library F.Fab segment, placed at the board pose, must be one of the board's fabrication segments. */
function crossCheck(ref: string, pose: Pose, local: readonly Segment[]): void {
  const onBoard = need(FAB.get(ref), `${ref}'s fabrication segments on the board`)
  for (const s of local) {
    const a = placeLocal(pose, { x: s.x1, y: s.y1 })
    const b = placeLocal(pose, { x: s.x2, y: s.y2 })
    const hit = onBoard.some((t) => (near(a, { x: t.x1, y: t.y1 }) && near(b, { x: t.x2, y: t.y2 })) || (near(b, { x: t.x1, y: t.y1 }) && near(a, { x: t.x2, y: t.y2 })))
    if (!hit) throw new Error(`${ref}: the library F.Fab segment (${s.x1}, ${s.y1})-(${s.x2}, ${s.y2}) placed at ${JSON.stringify(pose)} is not on the board; library and board disagree`)
  }
}

const boundsOf = (segs: readonly Segment[], what: string): Rect => {
  if (segs.length === 0) throw new Error(`${what}: no segments`)
  const xs = segs.flatMap((s) => [s.x1, s.x2])
  const ys = segs.flatMap((s) => [s.y1, s.y2])
  return { xMin: Math.min(...xs), xMax: Math.max(...xs), yMin: Math.min(...ys), yMax: Math.max(...ys) }
}

export interface Jack { readonly ref: string; readonly name: string; readonly pose: Pose; readonly body: Rect; readonly block: Rect; readonly bushing: Rect }
const JACK_NAMES: Readonly<Record<string, string>> = { J6: "J_OUT_L", J7: "J_OUT_R", J16: "J_EXP", J4: "J_IN_L", J5: "J_IN_R" }

/**
 * The NMJ6HCD2's F.Fab drawing has three parts: the main body, the bushing (the segments reaching the largest local x)
 * and the small rear block (the segments reaching the smallest local x). The rear block's bounds are held to
 * NMJ6_REAR_TAB (clearances.ts), the rear tab read from Neutrik's STEP model.
 */
function readJack(ref: string): Jack {
  const g = geometryOf(ref)
  const segs = g.fabSegments
  const minX = Math.min(...segs.flatMap((s) => [s.x1, s.x2]))
  const maxX = Math.max(...segs.flatMap((s) => [s.x1, s.x2]))
  const blockSegs = segs.filter((s) => Math.min(s.x1, s.x2) === minX)
  const bushSegs = segs.filter((s) => Math.max(s.x1, s.x2) === maxX)
  const bodySegs = segs.filter((s) => !blockSegs.includes(s) && !bushSegs.includes(s))
  const blockLocal = boundsOf(blockSegs, `${ref} rear block`)
  const bodyLocal = boundsOf(bodySegs, `${ref} body`)
  const front = bodyLocal.xMax
  const axis = (bodyLocal.yMin + bodyLocal.yMax) / 2
  const tab = NMJ6_REAR_TAB
  const ok = Math.abs(front - blockLocal.xMin - tab.behindFront.max) < 1e-6 && Math.abs(front - blockLocal.xMax - tab.behindFront.min) < 1e-6 &&
    Math.abs(blockLocal.yMax - blockLocal.yMin - 2 * tab.halfWidth) < 1e-6
  if (!ok) throw new Error(`${ref}: the F.Fab rear block ${JSON.stringify(blockLocal)} does not match NMJ6_REAR_TAB (clearances.ts); axis ${axis}`)
  const pose = poseOf(ref)
  crossCheck(ref, pose, segs)
  return { ref, name: need(JACK_NAMES[ref], `${ref}'s net name`), pose, body: placeRect(pose, bodyLocal), block: placeRect(pose, blockLocal), bushing: placeRect(pose, boundsOf(bushSegs, `${ref} bushing`)) }
}
export const JACKS: readonly Jack[] = ["J6", "J7", "J16", "J4", "J5"].map(readJack)
export const jack = (ref: string): Jack => need(JACKS.find((j) => j.ref === ref), `jack ${ref}`)

/** A part whose whole F.Fab drawing is one body: its placed bounds, cross-checked against the board. */
export function bodyOf(ref: string): { readonly pose: Pose; readonly body: Rect } {
  const g = geometryOf(ref)
  const pose = poseOf(ref)
  crossCheck(ref, pose, g.fabSegments)
  return { pose, body: placeRect(pose, g.fabBounds) }
}

export interface Sockets { readonly J1: Pose; readonly J2: Pose; readonly bodies: readonly Rect[]; readonly pads: readonly Point[] }
/** J1/J2 from the board, held equal to OWNER_SOCKETS (owner-placement.ts), with their pads and F.Fab bodies. */
export function readSockets(): Sockets {
  const out: Pose[] = []
  for (const ref of ["J1", "J2"] as const) {
    const p = poseOf(ref)
    const o = OWNER_SOCKETS[ref]
    if (p.x !== o.x || p.y !== o.y || p.rotation !== o.rotation || p.side !== o.side) {
      throw new Error(`${ref} on the board ${JSON.stringify(p)} is not OWNER_SOCKETS.${ref} ${JSON.stringify(o)}; owner-placement.ts and the board disagree`)
    }
    out.push(p)
  }
  const [J1, J2] = [need(out[0], "J1"), need(out[1], "J2")]
  return {
    J1, J2,
    bodies: [bodyOf("J1").body, bodyOf("J2").body],
    pads: [J1, J2].flatMap((pose) => Array.from({ length: 20 }, (_, i) => socketPad(pose, i + 1))),
  }
}

/** Signed distance from a point to a rectangle: negative inside (the depth to the nearest edge), positive outside. */
export function pointToRect(p: Point, r: Rect): number {
  const dx = Math.max(r.xMin - p.x, 0, p.x - r.xMax)
  const dy = Math.max(r.yMin - p.y, 0, p.y - r.yMax)
  if (dx === 0 && dy === 0) return -Math.min(p.x - r.xMin, r.xMax - p.x, p.y - r.yMin, r.yMax - p.y)
  return Math.hypot(dx, dy)
}

/** Whether a point is inside a closed polygon (even-odd). */
export function inPolygon(p: Point, poly: readonly Point[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = need(poly[i], "polygon point")
    const b = need(poly[j], "polygon point")
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}
