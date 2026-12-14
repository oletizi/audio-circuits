// The band 2 evidence run's pre-registered parameters (docs/cat22/band2-evidence.md).
import { describe, expect, test } from "bun:test"
import { join } from "node:path"
import { FET_GRID, sameFet } from "../../tools/cat22-fit/select.ts"
import {
  heldBand2Gate, logSpace, MAP_EQUIVALENT_OHMS, MAP_FET, MAP_R217_OHMS, mapCells, REFINE_IDSS_MA, REFINE_STARTS, refineFet,
} from "../../tools/cat22-fit/evidence.ts"

const RESULT = join(import.meta.dir, "..", "..", "circuits/cat22/fit/cat35-fit-result.json")

describe("band 2 evidence run: pre-registered parameters", () => {
  test("refinement points are VTO -3 V at IDSS 1, 1.5, 2, 2.5, 3 mA, three starts each", () => {
    expect(REFINE_IDSS_MA).toEqual([1, 1.5, 2, 2.5, 3])
    expect(REFINE_STARTS).toEqual(["S1", "S2", "S3"])
    for (const ma of REFINE_IDSS_MA) {
      const fet = refineFet(ma)
      expect(fet.vto).toBe(-3)
      expect(fet.beta).toBeCloseTo(ma / 1000 / 9, 15)
    }
  })

  test("IDSS 1 and 3 mA are exactly the stage-b grid points, and the map is at the chosen one", () => {
    for (const ma of [1, 3]) {
      const grid = FET_GRID.find((g) => g.vto === -3 && g.idss === ma / 1000)
      if (grid === undefined) throw new Error(`no grid point at IDSS ${ma} mA`)
      expect(sameFet(refineFet(ma), { vto: grid.vto, beta: grid.beta })).toBe(true)
    }
    expect(sameFet(MAP_FET, refineFet(1))).toBe(true)
  })

  test("map axes: 10 log-spaced values, 50 ohm-5 Mohm and 100 ohm-10 Mohm", () => {
    expect(MAP_EQUIVALENT_OHMS).toHaveLength(10)
    expect(MAP_R217_OHMS).toHaveLength(10)
    expect(MAP_EQUIVALENT_OHMS[0]).toBeCloseTo(50, 9)
    expect(MAP_EQUIVALENT_OHMS[9]).toBeCloseTo(5e6, 3)
    expect(MAP_R217_OHMS[0]).toBeCloseTo(100, 9)
    expect(MAP_R217_OHMS[9]).toBeCloseTo(1e7, 3)
    const s = logSpace(1, 1000, 4)
    expect(s[1]).toBeCloseTo(10, 9)
    expect(s[2]).toBeCloseTo(100, 9)
  })

  test("map cells: 100, R201 = R202 = twice the equivalent, R211 and R212 held at stage c", () => {
    const held = heldBand2Gate(RESULT)
    const cells = mapCells(held)
    expect(cells).toHaveLength(100)
    for (const x of cells) {
      expect(x[0]).toBe(x[1])
      expect(x[2]).toBe(held[0])
      expect(x[3]).toBe(held[1])
    }
    const first = cells[0]
    if (first === undefined) throw new Error("no cells")
    expect(Math.exp(first[0])).toBeCloseTo(100, 6)
    expect(Math.exp(first[4])).toBeCloseTo(100, 6)
    const parallel = 1 / (1 / Math.exp(held[0]) + 1 / Math.exp(held[1]))
    expect(parallel).toBeGreaterThan(170)
    expect(parallel).toBeLessThan(172)
  })
})
