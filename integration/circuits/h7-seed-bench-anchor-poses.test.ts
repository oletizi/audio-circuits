/**
 * Every candidate size of the bench board's outline search (Task 10) must be able to WRITE its anchors: J1, J2 and the
 * USB-C receptacle J19, whose pose is a function of the outline (circuits/h7-seed-bench/layout/usb-receptacle.ts).
 *
 * The defect this holds: at 270 x 108 J19's anchor is x = 263.9, and `pcbnew.FromMM` is `int(mm * IU_PER_MM)` - it
 * TRUNCATES. 263.9 * 1e6 is 263899999.99999997 in binary floating point, so the writer stored 263899999 nm and the
 * read-back check (tools/pcb/place-anchors.ts anchorMismatches) refused "263.899999, not the anchor's 263.9". The
 * search reached that size only after passing at 405 x 108, so this walks every candidate the search itself derives,
 * from the committed board and the approved intent, rather than a typed list of sizes.
 *
 * Each candidate is written through KiCad's real pcbnew on a scratch copy of the committed board, and the read-back
 * check is the exact one place-anchors.ts applies: no tolerance is introduced here.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { OUTLINE_SEARCH, benchGeometry } from "../../circuits/h7-seed-bench/layout/board-geometry.ts"
import { outlineCandidates } from "../../tools/pcb/size-search.ts"
import { anchorMismatches, placeAnchors } from "../../tools/pcb/place-anchors.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")
const BOARD = path.join(DIR, "h7-seed-bench.kicad_pcb")
const INTENT = path.join(DIR, "floorplan-intent.json")

test("every candidate size's anchors survive the write exactly, 270 x 108 among them", () => {
  const search = OUTLINE_SEARCH.bench
  const { area } = search.lowerBound(BOARD, INTENT)
  const sizes = outlineCandidates(area, search.panelSide, search.maxDepth, search.stepMm)
  expect(sizes.some((s) => s.width === 270 && s.height === 108)).toBe(true)
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "bench-anchor-poses-"))
  try {
    const refused: string[] = []
    for (const { width, height } of sizes) {
      const board = path.join(scratch, `${width}x${height}.kicad_pcb`)
      fs.copyFileSync(BOARD, board)
      const anchors = benchGeometry(width, height).anchors
      try {
        placeAnchors(board, anchors)
        refused.push(...anchorMismatches(fs.readFileSync(board, "utf8"), board, anchors).map((m) => `${width}x${height} ${m}`))
      } catch (e) {
        refused.push(`${width}x${height} ${e instanceof Error ? e.message : String(e)}`)
      }
    }
    expect(refused).toEqual([])
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}, 600000)
