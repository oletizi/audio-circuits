/**
 * MODEL-PARITY DRC (`tools/pcb/drc.ts`, `parity: "model"`; plan 2 Task 9, the plan's ruling 2): the whole-board DRC
 * run WITHOUT `--schematic-parity`, and the board checked against the canonical model (`boardAgainstModel`) in its
 * place. The model's findings fill the report's parity slot, so a consumer counting parity findings counts them, and a
 * report from this mode never carries KiCad's empty parity list as though parity had run.
 *
 * On pt2399-core's routed fixture with pt2399-core's model, real kicad-cli, no skip.
 */
import { afterAll, describe, expect, test } from "bun:test"
import path from "node:path"
import { DESIGNATORS } from "../../circuits/pt2399-core/pt2399-core.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { runDrc, runKicadCli, verdictOf } from "../../tools/pcb/drc.ts"
import { ptModel, stageRouted } from "../../tests/pcb/layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

describe("model-parity DRC", () => {
  test("runs the whole-board DRC without schematic parity, and the model check in its place", () => {
    const board = stageRouted(path.join(freshTempScratch("drc-model-"), "board"))
    const seen: string[][] = []
    const report = runDrc(board, { parity: "model", model: ptModel(), invoke: (args) => (seen.push([...args]), runKicadCli(args)) })
    expect(report.parity).toBe("model")
    expect(seen.length).toBe(1)
    expect(seen[0]).not.toContain("--schematic-parity")
    expect(seen[0]?.slice(0, 2)).toEqual(["pcb", "drc"])
    expect(report.modelParts).toBe(Object.keys(DESIGNATORS).length)
    expect(report.counts.schematicParity).toBe(0)
    expect(verdictOf(report, { routed: true }).pass).toBe(true)
  }, 60_000)

  test("a board that breaks the model fails through the parity slot", () => {
    const board = stageRouted(path.join(freshTempScratch("drc-model-wrong-"), "board"))
    // The model with two capacitors' designators swapped: their footprints and nets no longer match the board's parts.
    const swapped = ptModel({ ...DESIGNATORS, supply_bypass_local: "C3", reference_bypass: "C1" })
    const report = runDrc(board, { parity: "model", model: swapped })
    expect(report.counts.schematicParity).toBeGreaterThan(0)
    expect(report.schematicParity.every((item) => item.type === "model_parity" && item.severity === "error")).toBe(true)
    expect(report.schematicParity.map((item) => item.description).join(" ")).toContain("C1")
    expect(verdictOf(report, { routed: true }).pass).toBe(false)
  }, 60_000)

  test("kicad mode still runs KiCad's own parity", () => {
    const board = stageRouted(path.join(freshTempScratch("drc-kicad-"), "board"))
    const seen: string[][] = []
    const report = runDrc(board, { parity: "kicad", schematicPath: board.replace(/\.kicad_pcb$/, ".kicad_sch"), invoke: (args) => (seen.push([...args]), runKicadCli(args)) })
    expect(report.parity).toBe("kicad")
    expect(seen.some((args) => args.includes("--schematic-parity"))).toBe(true)
    expect(report.netlistComponents).toBeGreaterThan(0)
  }, 60_000)
})
