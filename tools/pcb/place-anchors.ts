/**
 * ANCHORED FOOTPRINTS TO THEIR POSES, LOCKED; AND THE OTHER FOOTPRINT EDITS A FIXED GEOMETRY NEEDS.
 *
 * `placeAnchors(boardPath, anchors)` writes each anchored footprint at its pose (x, y, a quarter-turn angle, a side),
 * locked, through `./footprint-poses.py` (KiCad's own `pcbnew`, because putting a footprint on the underside is
 * KiCad's flip and is not re-implemented here). Then it re-reads the written file and refuses unless:
 * - every anchor is on the board exactly once, at its pose, on its side, locked (`anchorMismatches`);
 * - no footprint was added or lost (`./footprint-accounting.ts`, by uuid).
 * Only then is the board replaced. A designator missing from the board, or repeated on it, refuses before anything is
 * written: an anchor that cannot land is a defect in the anchor data or the board, never something to skip.
 *
 * `stripFootprintEdgeCuts` and `parkFootprints` are the same writer's other two operations, verified the same way.
 */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { defaultKicadPython } from "../../lib/kicad/install.ts"
import { child, parseSexpr } from "../../lib/kicad/sexpr.ts"
import type { AnchorPose, ParkGroup } from "./board-geometry.ts"
import { footprintEdgeCuts } from "./edge-cuts.ts"
import { footprintsOf, verifyFootprintAccounting } from "./footprint-accounting.ts"

const PYTHON_SCRIPT = path.join(import.meta.dir, "footprint-poses.py")

/** A footprint's pose as the board file states it. */
export interface WrittenPose {
  readonly ref: string
  readonly x: number
  readonly y: number
  readonly rotation: number
  readonly side: "top" | "bottom"
  readonly locked: boolean
}

/** Every footprint's written pose, in file order. */
export function writtenPoses(boardText: string, where: string): readonly WrittenPose[] {
  return parseSexpr(boardText).nodes.filter((n) => n.name === "footprint").map((fp) => {
    const ref = fp.nodes.find((n) => n.name === "property" && n.atoms[0] === "Reference")?.atoms[1] ?? "?"
    const at = child(fp, "at")
    const x = Number(at?.atoms[0])
    const y = Number(at?.atoms[1])
    const angle = Number(at?.atoms[2] ?? 0)
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(angle)) throw new Error(`${where}: footprint ${ref} has an unreadable (at ...)`)
    const layer = child(fp, "layer")?.atoms[0]
    if (layer !== "F.Cu" && layer !== "B.Cu") throw new Error(`${where}: footprint ${ref} is on layer ${String(layer)}, neither F.Cu nor B.Cu`)
    const locked = child(fp, "locked")?.atoms[0] === "yes" || fp.atoms.includes("locked")
    return { ref, x, y, rotation: ((angle % 360) + 360) % 360, side: layer === "B.Cu" ? "bottom" : "top", locked }
  })
}

/** Every way the board disagrees with the anchors: an absent or repeated ref, a pose off by any amount, or unlocked. */
export function anchorMismatches(boardText: string, where: string, anchors: readonly AnchorPose[]): readonly string[] {
  const poses = writtenPoses(boardText, where)
  const out: string[] = []
  for (const a of anchors) {
    const found = poses.filter((p) => p.ref === a.ref)
    if (found.length !== 1) {
      out.push(`${a.ref}: ${found.length} footprints on the board carry this reference, not one`)
      continue
    }
    const p = found[0]
    if (p === undefined) continue
    if (p.x !== a.x || p.y !== a.y || p.rotation !== a.rotation || p.side !== a.side) {
      out.push(`${a.ref}: at (${p.x}, ${p.y}) ${p.rotation} ${p.side}, not the anchor's (${a.x}, ${a.y}) ${a.rotation} ${a.side}`)
    }
    if (!p.locked) out.push(`${a.ref}: not locked`)
  }
  return out
}

/**
 * Every way the board disagrees with the poses a person placed by hand: an absent or repeated ref, or a pose off by
 * any amount. Whether such a footprint is locked is that person's choice, so it is not checked.
 */
export function ownerPlacedMismatches(boardText: string, where: string, placed: readonly AnchorPose[]): readonly string[] {
  const poses = writtenPoses(boardText, where)
  return placed.flatMap((a) => {
    const found = poses.filter((p) => p.ref === a.ref)
    const p = found[0]
    if (found.length !== 1 || p === undefined) return [`${a.ref}: ${found.length} footprints on the board carry this reference, not one`]
    if (p.x !== a.x || p.y !== a.y || p.rotation !== a.rotation || p.side !== a.side) {
      return [`${a.ref}: at (${p.x}, ${p.y}) ${p.rotation} ${p.side}, not where it was placed by hand, (${a.x}, ${a.y}) ${a.rotation} ${a.side}`]
    }
    return []
  })
}

/** Refuses, before anything is written, a board on which an owner-placed footprint has moved, or one that is also anchored. */
export function requireOwnerPlaced(boardText: string, where: string, anchors: readonly AnchorPose[], placed: readonly AnchorPose[]): void {
  const both = placed.filter((p) => anchors.some((a) => a.ref === p.ref)).map((p) => p.ref)
  if (both.length > 0) throw new Error(`${where}: ${both.join(", ")} both anchored and owner-placed; a part is one or the other`)
  const moved = ownerPlacedMismatches(boardText, where, placed)
  if (moved.length > 0) {
    throw new Error(
      `${where}: refused before writing anything - a footprint placed by hand is not where its recorded pose says:\n  ${moved.join("\n  ")}\n` +
        "The recorded pose is the read-back of that placement; a part that has moved since is either a new placement to read back again or an accident to undo, and which it is is not decided here.",
    )
  }
}

function interpreter(): string {
  const python = defaultKicadPython()
  try {
    fs.accessSync(python, fs.constants.X_OK)
  } catch {
    throw new Error(`no executable KiCad Python interpreter at ${python}. pcbnew ships only inside KiCad's bundled interpreter; set KICAD_PYTHON to one that can import it.`)
  }
  return python
}

interface PoseOps {
  readonly stripEdgeCuts?: boolean
  readonly anchors?: readonly AnchorPose[]
  readonly sides?: readonly { readonly ref: string; readonly side: "top" | "bottom" }[]
  readonly park?: { readonly origin: readonly [number, number]; readonly width: number; readonly gap: number; readonly groups: readonly (readonly AnchorPose[])[] }
}

/** Refs the ops name, each of which must be on the board exactly once. */
function requireRefs(boardText: string, where: string, refs: readonly string[]): void {
  const counts = new Map<string, number>()
  for (const p of writtenPoses(boardText, where)) counts.set(p.ref, (counts.get(p.ref) ?? 0) + 1)
  const seen = new Set<string>()
  const problems: string[] = []
  for (const ref of refs) {
    if (seen.has(ref)) problems.push(`${ref} is named twice in one edit`)
    seen.add(ref)
    const n = counts.get(ref) ?? 0
    if (n !== 1) problems.push(`${ref} is on the board ${n} times, not once`)
  }
  if (problems.length > 0) {
    throw new Error(`${where}: refused before writing anything:\n  ${problems.join("\n  ")}\nAn anchor or a parked part that cannot land is a defect in the geometry data or the board, never something to skip.`)
  }
}

/** Runs the pcbnew writer on a scratch copy, checks the result, and replaces the board only if every check holds. */
function writePoses(boardPath: string, ops: PoseOps, check: (written: string) => readonly string[]): string {
  const before = fs.readFileSync(boardPath, "utf8")
  requireRefs(before, boardPath, [
    ...(ops.anchors ?? []).map((a) => a.ref), ...(ops.sides ?? []).map((s) => s.ref), ...(ops.park?.groups ?? []).flat().map((m) => m.ref),
  ])
  const python = interpreter()
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "pcb-poses-"))
  try {
    const out = path.join(scratch, path.basename(boardPath))
    const file = path.join(scratch, "instructions.json")
    fs.writeFileSync(file, JSON.stringify({ boardIn: path.resolve(boardPath), boardOut: out, ...ops }))
    const run = spawnSync(python, [PYTHON_SCRIPT, file], { encoding: "utf8" })
    if (run.error !== undefined) throw new Error(`could not run ${python}: ${run.error.message}`)
    if (run.status !== 0) throw new Error(`${python} ${PYTHON_SCRIPT} exited ${run.status}; ${boardPath} is unchanged.\n${run.stderr.trim()}`)
    const written = fs.readFileSync(out, "utf8")
    verifyFootprintAccounting({ before: footprintsOf(before, boardPath), after: footprintsOf(written, out), removed: [], added: [], where: boardPath })
    const problems = check(written)
    if (problems.length > 0) throw new Error(`${boardPath}: the written board does not hold what was asked; it is unchanged.\n  ${problems.join("\n  ")}`)
    fs.writeFileSync(boardPath, written)
    return written
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}

/** Each anchored footprint at its pose, on its side, locked. */
export function placeAnchors(boardPath: string, anchors: readonly AnchorPose[]): void {
  writePoses(boardPath, { anchors }, (written) => anchorMismatches(written, boardPath, anchors))
}

/**
 * Each named footprint on its side, by KiCad's flip about its own position; nothing else about it changes but what the
 * flip itself changes (its angle and its layers). Refuses a locked one before anything is written: a locked footprint
 * is an anchor. Checked on the written file: every named footprint on its side, at its position, its lock unchanged.
 */
export function setSides(boardPath: string, sides: readonly { readonly ref: string; readonly side: "top" | "bottom" }[]): void {
  if (sides.length === 0) return
  const before = writtenPoses(fs.readFileSync(boardPath, "utf8"), boardPath)
  const locked = sides.filter((s) => before.some((p) => p.ref === s.ref && p.locked)).map((s) => s.ref)
  if (locked.length > 0) throw new Error(`${boardPath}: refused before writing anything - ${locked.join(", ")} locked, and a locked footprint is an anchor, never flipped`)
  writePoses(boardPath, { sides }, (written) => {
    const after = writtenPoses(written, boardPath)
    return sides.flatMap((s) => {
      const was = before.find((p) => p.ref === s.ref)
      const now = after.find((p) => p.ref === s.ref)
      if (was === undefined || now === undefined) return [`${s.ref}: not on the board`]
      const out: string[] = []
      if (now.side !== s.side) out.push(`${s.ref}: on the ${now.side}, not the ${s.side}`)
      if (now.x !== was.x || now.y !== was.y) out.push(`${s.ref}: moved from (${was.x}, ${was.y}) to (${now.x}, ${now.y}) by a flip`)
      if (now.locked !== was.locked) out.push(`${s.ref}: its lock changed`)
      return out
    })
  })
}

/**
 * Every Edge.Cuts graphic a footprint carries, removed from the footprint instances on this board (never from the
 * library), and which footprints had them. KiCad merges a footprint's Edge.Cuts into the board outline, so a board
 * with a declared outline of its own must carry none.
 */
export function stripFootprintEdgeCuts(boardPath: string): readonly { readonly ref: string; readonly count: number }[] {
  const had = footprintEdgeCuts(fs.readFileSync(boardPath, "utf8"))
  if (had.length === 0) return []
  writePoses(boardPath, { stripEdgeCuts: true }, (written) =>
    footprintEdgeCuts(written).map((f) => `${f.ref} still carries ${f.count} Edge.Cuts graphic(s)`))
  return had
}

/** Where the parked block goes and how it is laid out: off the board's right edge, level with its top. */
export interface ParkLayout {
  readonly parkFirst: readonly ParkGroup[]
  readonly outlineRight: number
  readonly outlineTop: number
  readonly margin: number
  readonly width: number
  readonly gap: number
}

function parkOps(boardText: string, where: string, anchored: readonly string[], layout: ParkLayout): NonNullable<PoseOps["park"]> {
  const grouped = new Set(layout.parkFirst.flatMap((g) => g.members.map((m) => m.ref)))
  const anchoredSet = new Set(anchored)
  for (const ref of grouped) if (anchoredSet.has(ref)) throw new Error(`${where}: ${ref} is both anchored and parked; a part is one or the other`)
  const natural = new Intl.Collator("en", { numeric: true })
  const rest = writtenPoses(boardText, where).map((p) => p.ref).filter((r) => !anchoredSet.has(r) && !grouped.has(r)).sort(natural.compare)
  const groups = [...layout.parkFirst.map((g) => g.members), ...rest.map((ref): readonly AnchorPose[] => [{ ref, x: 0, y: 0, rotation: 0, side: "top" }])]
  return { origin: [layout.outlineRight + layout.margin, layout.outlineTop], width: layout.width, gap: layout.gap, groups }
}

const parkedLocked = (written: string, where: string, park: NonNullable<PoseOps["park"]>): readonly string[] => {
  const order = new Set(park.groups.flat().map((m) => m.ref))
  return writtenPoses(written, where).filter((p) => order.has(p.ref) && p.locked).map((p) => `${p.ref}: parked but locked`)
}

/**
 * Every footprint that is not anchored, parked off the board, unlocked: the `parkFirst` groups first, in order, then
 * every other one by reference (natural order), each alone, top side, unrotated. The block starts `margin` to the
 * right of the outline's bounding box, level with its top, in rows `width` wide. Returns the parked refs in order.
 */
export function parkFootprints(boardPath: string, anchored: readonly string[], layout: ParkLayout): readonly string[] {
  const park = parkOps(fs.readFileSync(boardPath, "utf8"), boardPath, anchored, layout)
  writePoses(boardPath, { park }, (written) => parkedLocked(written, boardPath, park))
  return park.groups.flat().map((m) => m.ref)
}

/**
 * The three footprint edits a fixed geometry needs, in one pcbnew load and save: footprint Edge.Cuts stripped, the
 * anchors placed and locked, everything else parked - except the `ownerPlaced` footprints, which are left where a
 * person put them and checked before and after. Every check runs on the written file.
 */
export function footprintGeometry(
  boardPath: string,
  anchors: readonly AnchorPose[],
  layout: ParkLayout,
  ownerPlaced: readonly AnchorPose[],
): { readonly stripped: readonly { readonly ref: string; readonly count: number }[]; readonly parked: readonly string[] } {
  const before = fs.readFileSync(boardPath, "utf8")
  requireOwnerPlaced(before, boardPath, anchors, ownerPlaced)
  const stripped = footprintEdgeCuts(before)
  const park = parkOps(before, boardPath, [...anchors, ...ownerPlaced].map((a) => a.ref), layout)
  writePoses(boardPath, { stripEdgeCuts: true, anchors, park }, (written) => [
    ...footprintEdgeCuts(written).map((f) => `${f.ref} still carries ${f.count} Edge.Cuts graphic(s)`),
    ...anchorMismatches(written, boardPath, anchors),
    ...ownerPlacedMismatches(written, boardPath, ownerPlaced),
    ...parkedLocked(written, boardPath, park),
  ])
  return { stripped, parked: park.groups.flat().map((m) => m.ref) }
}
