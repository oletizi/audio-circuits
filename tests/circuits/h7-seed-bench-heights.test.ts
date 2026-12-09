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

describe("the heights after R8, R10 and R11", () => {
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

  test("a surface-mount footprint has no lead below the board, and a family bound says it is one", () => {
    const smd = Object.entries(PART_HEIGHTS).filter(([fp]) => /_SMD:|^Package_SO:|^Oscillator:/.test(fp))
    expect(smd.length).toBe(15)
    for (const [fp, h] of smd) expect({ fp, below: h.below }).toEqual({ fp, below: 0 })
    for (const fp of ["Capacitor_SMD:C_0603_1608Metric", "Capacitor_SMD:C_0805_2012Metric", "Capacitor_SMD:C_1206_3216Metric", "Resistor_SMD:R_0603_1608Metric", "Resistor_SMD:R_0805_2012Metric"]) {
      expect(PART_HEIGHTS[fp]?.source).toContain("UPPER BOUND")
    }
  })

  test("the figures R8 adds, each the maximum its cited document gives", () => {
    const above = (fp: string): number | undefined => PART_HEIGHTS[fp]?.above
    expect(above("Package_SO:TSSOP-28_4.4x9.7mm_P0.65mm")).toBe(1.2)
    expect(above("Package_TO_SOT_SMD:SOT-23-5")).toBe(1.45)
    expect(above("Package_TO_SOT_SMD:SOT-23-3")).toBe(1.12)
    expect(above("Package_TO_SOT_SMD:SOT-23")).toBe(1.25)
    expect(above("Package_SO:SSOP-8_2.95x2.8mm_P0.65mm")).toBe(1.3)
    expect(above("Package_SO:SOIC-8_3.9x4.9mm_P1.27mm")).toBe(1.75)
    expect(above("Package_SO:Texas_DGN0008D_VSSOP-8-1EP_3x3mm_P0.65mm_EP2x2.94mm_Mask1.57x1.89mm")).toBe(1.1)
    expect(above("Diode_SMD:D_SOD-323")).toBe(1.1)
    expect(above("Oscillator:Oscillator_SMD_SeikoEpson_SG210-4Pin_2.5x2.0mm")).toBe(0.9)
    expect(above("Capacitor_SMD:CP_Elec_4x5.8")).toBe(6.1)
    expect(above("Capacitor_SMD:C_0603_1608Metric")).toBe(0.9)
    expect(above("Capacitor_SMD:C_0805_2012Metric")).toBe(1.45)
    expect(above("Capacitor_SMD:C_1206_3216Metric")).toBe(1.8)
    expect(above("Resistor_SMD:R_0603_1608Metric")).toBe(0.55)
    expect(above("Resistor_SMD:R_0805_2012Metric")).toBe(0.65)
    expect(above("Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm")).toBe(15.49)
    expect(above("Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal")).toBe(2.6)
  })

  test("R10: the 0603 bound says the Murata part's own maximum is unread, its nominal is under it, and it is raised if more", () => {
    const source = PART_HEIGHTS["Capacitor_SMD:C_0603_1608Metric"]?.source ?? ""
    expect(source).toContain("GRM188R71H104KA93D")
    expect(source).toContain("OWN MAXIMUM IS UNREAD")
    expect(source).toContain("[doc:murata-part-numbering")
    expect(source).toContain("is raised")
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
