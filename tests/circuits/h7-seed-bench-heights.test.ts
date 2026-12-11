/**
 * THE BENCH BOARD'S PART HEIGHTS (h7 Seed bench board plan, Task 7 fix round 1; controller ruling R8 in
 * docs/h7-seed-bench/decisions.md, CR-BENCH-HEIGHTS-R8).
 *
 * The height check refuses while any body on the board has an open height (tools/pcb/height-check.ts), so the footprints
 * still open are named here exactly: a footprint that leaves the list must gain a cited figure, and one that joins it
 * fails this test by name. Every figure cites a document in the bench's registry, and a figure that is a family bound
 * rather than a fitted part's own says so.
 */
import { describe, expect, test } from "bun:test"
import path from "node:path"
import { BENCH_HEIGHTS, OPEN_HEIGHTS, PART_HEIGHTS } from "../../circuits/h7-seed-bench/layout/heights.ts"
import { citedDocuments, FETCHED_DOCUMENTS } from "../../circuits/h7-seed-bench/layout/sources.ts"
import { GROUND_LOOP } from "../../circuits/h7-seed-bench/parts.ts"
import { boardPath, loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { readBoardFootprints } from "../../tools/pcb/board-model-check.ts"
import { heightRules } from "../../tools/pcb/height-rules.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")
const BOARD = boardPath(loadPcbBoardConfig(DIR))

/**
 * The footprints whose height stays open, each for the reason its OPEN_HEIGHTS entry gives. None since controller rulings
 * R10 (the 0603 capacitors' family bound) and R11 (the ground loop re-chosen as Keystone 5001), Task 7 fix round 2.
 */
const STILL_OPEN: readonly string[] = []

describe("the heights after R8, R10, R11 and G343", () => {
  test("the only open footprints the populated board carries are the ones named here", () => {
    const onBoard = new Set(readBoardFootprints(BOARD).map((f) => f.fpid))
    expect(Object.keys(OPEN_HEIGHTS).filter((fp) => onBoard.has(fp)).sort()).toEqual([...STILL_OPEN].sort())
    expect(Object.keys(OPEN_HEIGHTS).sort()).toEqual([...STILL_OPEN].sort())
    const bodies = readBoardFootprints(BOARD).filter((f) => STILL_OPEN.includes(f.fpid)).map((f) => f.ref).sort()
    expect(bodies).toEqual([])
  })

  test("every recorded figure cites a fetched document (the bare test pad excepted, which has no body)", () => {
    for (const [fp, h] of Object.entries(PART_HEIGHTS)) {
      if (fp === "TestPoint:TestPoint_THTPad_D2.0mm_Drill1.0mm") continue
      const cited = citedDocuments(h.source)
      expect({ fp, cited: cited.length > 0 }).toEqual({ fp, cited: true })
      for (const id of cited) expect({ fp, id, fetched: FETCHED_DOCUMENTS[id] !== undefined }).toEqual({ fp, id, fetched: true })
    }
  })

  test("no surface-mount footprint has a height: the board codec's 15 (R8, R10) went with its path (G343)", () => {
    expect(Object.keys(PART_HEIGHTS).filter((fp) => /_SMD:|^Package_SO:|^Oscillator:/.test(fp))).toEqual([])
  })

  test("the THT figures R8 adds, each the maximum its cited document gives", () => {
    const above = (fp: string): number | undefined => PART_HEIGHTS[fp]?.above
    expect(above("Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm")).toBe(15.49)
    expect(above("Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal")).toBe(2.6)
  })

  test("R11: the ground loop is Keystone 5001, its printed height and lead, and its hole the footprint's drill", () => {
    const loop = PART_HEIGHTS["TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm"]
    expect(loop?.above).toBe(4.6)
    expect(loop?.below).toBe(1.4)
    expect(loop?.source).toContain("[doc:keystone-k75-p62")
    expect(loop?.source).toContain("Mtg. Hole .040 (1.0)")
    expect(GROUND_LOOP.mpn).toBe("5001")
  })

  test("the heights still read as the shared checks' data", () => {
    expect(() => heightRules(BENCH_HEIGHTS, "BENCH_HEIGHTS")).not.toThrow()
  })
})
