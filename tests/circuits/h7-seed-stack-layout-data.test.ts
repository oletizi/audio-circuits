/**
 * The h7 Seed stack's layout data module (circuits/h7-seed-stack/layout/layout-data.ts), the parts that build no board
 * network: the face limits read from the approved rule's sources, the frame carried over from the bench, and the
 * population manifest cut to a board's parts. The integration test (integration/circuits/h7-seed-stack-layout-data.test.ts)
 * loads each board's data through its pcb-board.json and runs the height check on the boards.
 */
import { describe, expect, test } from "bun:test"
import { BENCH_FRAME } from "../../circuits/h7-seed-bench/layout/layout-data.ts"
import { MANIFEST } from "../../circuits/h7-seed-bench/manifest.ts"
import type { PopulationManifest } from "../../circuits/h7-seed-bench/population.ts"
import { MODULE_SIZES, moduleGeometry } from "../../circuits/h7-seed-stack/layout/board-geometry.ts"
import { heightLimit, LEAD_PROTRUSION } from "../../circuits/h7-seed-stack/layout/frame.ts"
import { STACK_THROUGH_FOOTPRINTS } from "../../circuits/h7-seed-stack/layout/heights.ts"
import { restrictManifest, stackFaceLimits, stackFrame } from "../../circuits/h7-seed-stack/layout/layout-data.ts"
import { LAID_OUT_BOARDS } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { faceLimits } from "../../tools/pcb/layout-data.ts"

describe("the stack's face limits", () => {
  test("13.6 on F under every other module board's rectangle, read from MODULE_SIZES; 1.4 on leads but the ESQ tails", () => {
    const io = stackFaceLimits("io", MODULE_SIZES)
    expect(io.above.limit).toBe(13.6)
    expect(io.above.limit).toBe(heightLimit())
    expect(io.above.where.map((r) => r.name)).toEqual(["the power board", "the bypass board", "the audio_in board", "the audio_out board", "the seed board"])
    for (const r of io.above.where) {
      const board = LAID_OUT_BOARDS.find((b) => r.name === `the ${b} board`)
      if (board === undefined) throw new Error(`no board named by ${r.name}`)
      expect(r).toEqual({ name: r.name, xMin: 0, xMax: MODULE_SIZES[board].width, yMin: 0, yMax: MODULE_SIZES[board].depth })
    }
    expect(io.leads).toMatchObject({ limit: LEAD_PROTRUSION.value, except: STACK_THROUGH_FOOTPRINTS })
    expect(io.leads.limit).toBe(1.4)
    expect(io.outline).toEqual(moduleGeometry("io").outline)
    // Valid as the shared tooling reads it.
    expect(faceLimits(io, "io")).toEqual(io)
  })

  test("the rectangles follow MODULE_SIZES, never a copy of it", () => {
    const wider = { ...MODULE_SIZES, power: { width: 70, depth: 106 } }
    expect(stackFaceLimits("io", wider).above.where.find((r) => r.name === "the power board")).toMatchObject({ xMax: 70, yMax: 106 })
  })

  test("the Seed board is the rearmost: the limit binds nowhere on it, and its leads are still held", () => {
    const seed = stackFaceLimits("seed", MODULE_SIZES)
    expect(seed.above.where).toEqual([])
    expect(seed.above.source).toContain("rearmost")
    expect(seed.leads.limit).toBe(1.4)
  })

  test("the frame is the bench's carried over, with the board's face limits", () => {
    const frame = stackFrame("power")
    expect(frame).toMatchObject({ thickness: BENCH_FRAME.thickness, tolerance: BENCH_FRAME.tolerance, fittedFace: "top" })
    expect(frame.thickness).toBe(1.6)
    expect(frame.faceLimits).toEqual(stackFaceLimits("power", MODULE_SIZES))
  })
})

describe("the population manifest cut to a board", () => {
  const manifest: PopulationManifest = {
    notFitted: { "seed-default": ["a_dnp", "b_dnp"] },
    alternatives: [
      { id: "fit1", options: { pot: [], button: ["a_pu"] } },
      { id: "fit2", options: { pot: [], button: ["b_pu"] } },
    ],
    choices: { "seed-default": { fit1: "button", fit2: "pot" } },
    selectors: { "seed-default": [{ header: "a_sel", side: "seed" }, { header: "b_sel", side: "seed" }] },
    usbLinks: { "seed-default": "off" },
  }

  test("keeps what names a part on the board and drops an alternative with no part there, with its choice", () => {
    const cut = restrictManifest(manifest, new Set(["a_dnp", "a_pu", "a_sel", "other"]))
    expect(cut).toEqual({
      notFitted: { "seed-default": ["a_dnp"] },
      alternatives: [{ id: "fit1", options: { pot: [], button: ["a_pu"] } }],
      choices: { "seed-default": { fit1: "button" } },
      selectors: { "seed-default": [{ header: "a_sel", side: "seed" }] },
      usbLinks: { "seed-default": "off" },
    })
  })

  test("the bench's control fits are pull-ups on the controls board, so a board without them keeps no alternative", () => {
    const cut = restrictManifest(MANIFEST, new Set(["audio_in_sel_in_l", "audio_in_sel_in_r"]))
    expect(cut.alternatives).toEqual([])
    expect(cut.choices).toEqual({ "seed-default": {} })
    expect(cut.selectors["seed-default"].map((s) => s.header)).toEqual(["audio_in_sel_in_l", "audio_in_sel_in_r"])
  })
})
