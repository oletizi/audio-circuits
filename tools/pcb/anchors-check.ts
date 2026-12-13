/**
 * ANCHORS SURVIVE THE RUN (plan 2 Task 9, Review Focus 1): every anchor and every owner-placed part on a board is at
 * its recorded pose, exactly. An engine that moves a locked part by a rounding step, turns it, or flips it to the
 * other face fails here.
 *
 * WHAT IS COMPARED (controller ruling R37, docs/h7-seed-prototype/decisions.md CR-SEED-CHECK-ANCHORS): position,
 * rotation and side, read off the board file's `(at x y angle)` and `(layer ...)` and compared with `!==` - no
 * tolerance, because the poses are recorded as exact decimals (`circuits/h7-seed-prototype/layout/anchors.ts` rounds
 * to 0.1 um) and KiCad writes the bytes it was given back. The owner-placed Seed sockets J1 and J2 are held exactly
 * like the enclosure anchors (R37). Whether a part is locked is not this check's question: a run locks them before
 * seeding (R30, `requireSeedLocks`), and a pose that survived is what this check is for.
 *
 * A reference absent from the board, or on it twice, is a finding: an anchor that cannot be found has not survived.
 *
 * `bun tools/pcb/anchors-check.ts <board-dir> [<board.kicad_pcb>]` checks the board (default: the directory's own
 * `<basename>.kicad_pcb`) against the anchors and owner-placed parts its `pcb-board.json`'s geometry declares.
 */
import fs from "node:fs"
import path from "node:path"
import type { AnchorPose } from "./board-geometry.ts"
import { loadPcbBoardConfig } from "./board-config.ts"
import { loadBoardGeometry } from "./geometry-source.ts"
import { writtenPoses } from "./place-anchors.ts"

/** Every way the board's poses disagree with `anchors`; empty when each anchor is on the board once, at its pose. */
export function anchorsUnmoved(boardPath: string, anchors: readonly AnchorPose[]): string[] {
  if (anchors.length === 0) {
    throw new Error(`anchorsUnmoved(${boardPath}): no anchors were given. A check over nothing passes on nothing; a board with no anchors is refused by the caller, not passed here.`)
  }
  const poses = writtenPoses(fs.readFileSync(boardPath, "utf8"), boardPath)
  const out: string[] = []
  for (const a of anchors) {
    const found = poses.filter((p) => p.ref === a.ref)
    const p = found[0]
    if (found.length !== 1 || p === undefined) {
      out.push(`${a.ref}: ${found.length} footprints on the board carry this reference, not one`)
      continue
    }
    const moved: string[] = []
    if (p.x !== a.x || p.y !== a.y) moved.push(`position (${p.x}, ${p.y}), recorded (${a.x}, ${a.y})`)
    if (p.rotation !== a.rotation) moved.push(`rotation ${p.rotation}, recorded ${a.rotation}`)
    if (p.side !== a.side) moved.push(`side ${p.side}, recorded ${a.side}`)
    if (moved.length > 0) out.push(`${a.ref}: ${moved.join("; ")}`)
  }
  return out
}

/** The anchors and owner-placed parts a board's geometry declares, or a refusal naming what is missing. */
export async function declaredAnchors(boardDir: string): Promise<readonly AnchorPose[]> {
  const config = loadPcbBoardConfig(boardDir)
  if (config.geometry === undefined) {
    throw new Error(`${boardDir}/pcb-board.json declares no "geometry", so this board records no anchors to hold. A board whose parts are fixed by an enclosure declares them there (tools/pcb/board-geometry.ts).`)
  }
  const geometry = await loadBoardGeometry(config)
  return [...geometry.anchors, ...(geometry.ownerPlaced ?? [])]
}

if (import.meta.main) {
  const [dir, boardArg] = process.argv.slice(2)
  if (dir === undefined) {
    console.error("usage: bun tools/pcb/anchors-check.ts <board-dir> [<board.kicad_pcb>]")
    process.exit(2)
  }
  const config = loadPcbBoardConfig(path.resolve(dir))
  const board = boardArg ?? path.join(config.dir, `${config.basename}.kicad_pcb`)
  const anchors = await declaredAnchors(config.dir)
  const problems = anchorsUnmoved(board, anchors)
  for (const p of problems) console.log(`  MOVED: ${p}`)
  console.log(problems.length === 0 ? `${anchors.length} anchor(s) and owner-placed part(s) at their recorded poses` : `${problems.length} of ${anchors.length} moved`)
  process.exit(problems.length === 0 ? 0 : 1)
}
