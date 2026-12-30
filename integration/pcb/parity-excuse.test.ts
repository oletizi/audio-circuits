/**
 * KiCad SCHEMATIC PARITY JUDGED PER FINDING (`tools/pcb/parity-excuse.ts`; controller ruling R40,
 * CR-SEED-PARITY-PER-FINDING). A `net_conflict` is excused only when, for that exact pad, the model check shows the
 * pad's board net is the model net's; the excuse is written into the finding. Every other parity finding fails, and so
 * does a net_conflict whose pad disagrees with the model. Never a blanket ignore by type or count.
 *
 * On pt2399-core's routed fixture with hand-made report items, and on the h7 Seed prototype's committed board with
 * the installed KiCad's own report, real kicad-cli.
 */
import { afterAll, describe, expect, test } from "bun:test"
import path from "node:path"
import { DESIGNATORS } from "../../circuits/pt2399-core/pt2399-core.ts"
import { MODEL_BOARD_SOURCE } from "../../circuits/h7-seed-prototype/layout/model-boards.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { readBoardFootprints } from "../../tools/pcb/board-model-check.ts"
import { runDrc } from "../../tools/pcb/drc.ts"
import type { ReportItem } from "../../tools/pcb/drc-report.ts"
import { excuseParity } from "../../tools/pcb/parity-excuse.ts"
import { H7_BOARD, H7_DIR, ptModel, stageRouted } from "../../tests/pcb/layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

const conflict = (pad: string, net: string, ref: string): ReportItem => ({
  description: "No corresponding pin found in schematic", severity: "warning", type: "net_conflict",
  items: [{ description: `PTH pad ${pad} [${net}] of ${ref}` }],
})

describe("schematic parity judged per finding (R40)", () => {
  test("a false net_conflict is excused by model parity; a real one fails", () => {
    const board = stageRouted(path.join(freshTempScratch("parity-"), "board"))
    const c1 = readBoardFootprints(board).find((f) => f.ref === "C1")
    const net = c1?.pads.find((p) => p.number === "1")?.net
    if (net === undefined || net === "") throw new Error("C1 pad 1 carries no net on the routed fixture")

    const falseOne = conflict("1", net, "C1")
    const result = excuseParity([falseOne], board, ptModel())
    expect(result.unexcused).toEqual([])
    expect(result.excused).toHaveLength(1)
    const why = result.excused[0]?.reason ?? ""
    for (const part of ["C1 pad 1", `board net "${net}"`, 'model net "', "excused by model parity", "CR-SEED-PARITY-PER-FINDING"]) expect(why).toContain(part)

    // The same pad under a model that disagrees with the board (two capacitors' designators swapped): not excused.
    const swapped = ptModel({ ...DESIGNATORS, supply_bypass_local: "C3", reference_bypass: "C1" })
    expect(excuseParity([falseOne], board, swapped).unexcused).toEqual([falseOne])

    // A net_conflict naming a net the pad is not on, and any finding of another type: not excused.
    const wrongNet = conflict("1", "GND-not-this-pad", "C1")
    const other: ReportItem = { description: "Missing footprint", severity: "warning", type: "missing_footprint", items: [{ description: "C1" }] }
    const mixed = excuseParity([falseOne, wrongNet, other], board, ptModel())
    expect(mixed.excused.map((e) => e.item)).toEqual([falseOne])
    expect(mixed.unexcused).toEqual([wrongNet, other])
  })

  // KiCad 10.0.5 reported false net_conflicts here ("No corresponding pin found in schematic"), each excused by the
  // model; 10.0.9 reports none (measured 2026-12-14). Requiring at least one demanded KiCad's false positive, so the
  // property held is the one R40 is for: whatever KiCad inside the lock's range reports, every finding agrees with the
  // model. The excuse itself is held on hand-made findings in the test above, which needs no KiCad version.
  test("on the h7 board every net_conflict the installed KiCad reports agrees with the model, pad by pad", () => {
    const report = runDrc(H7_BOARD, { parity: "kicad", schematicPath: path.join(H7_DIR, "h7-seed-prototype.kicad_sch") })
    const model = { network: MODEL_BOARD_SOURCE.network(), designators: MODEL_BOARD_SOURCE.designators, refs: MODEL_BOARD_SOURCE.partition["panel"] ?? [], context: MODEL_BOARD_SOURCE.context }
    expect(model.refs.length).toBeGreaterThan(0)
    const result = excuseParity(report.schematicParity, H7_BOARD, model)
    expect(result.unexcused).toEqual([])
    expect(result.excused.length).toBe(report.schematicParity.length)
  }, 180_000)
})
