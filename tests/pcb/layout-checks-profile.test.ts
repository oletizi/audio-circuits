/**
 * WHICH LAYOUT CHECKS A RUN LISTS, BY PROFILE (h7 Seed bench board plan, Task 6 fix round 1: review I-1 and I-2,
 * controller ruling R7).
 *
 * - `layoutChecks` lists the box profile's six checks under the box, unchanged, and seven under the bench, `faces`
 *   after `volumes`. A bench board whose other inputs refuse (here, a heights record carrying `throughPanel`) still
 *   lists `faces`, refused: a refused input shows as a refused check, never as an absent one. Only a board whose layout
 *   data cannot be read at all, so that its profile is unknown, lists the box's six.
 * - a STOPPED run lists the same names, each refused (R7): `faces` among them on a bench board.
 * - the refusals of `layoutCheckInputsFrom` name the file where the missing thing is fixed (I-2): the model module for a
 *   designator, the geometry module for a panel with no "main" board.
 *
 * Every board here is pt2399-core's board directory staged from git (`./box-profile-golden.ts`), with the box test
 * data or the bench test data as its layout-data module (`../fixtures/pcb/layout-checks/`, test figures).
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import type { PcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { layoutCheckInputsFrom } from "../../tools/pcb/layout-check-inputs.ts"
import { layoutData } from "../../tools/pcb/layout-data.ts"
import { stoppedChecks, TASK_9_CHECKS, type CheckContext } from "../../tools/pcb/run-checks.ts"
import { BENCH_LAYOUT_CHECKS, layoutCheckNames, layoutChecks } from "../../tools/pcb/run-checks-layout.ts"
import { ptBoxSource, stagePtConfig } from "./box-profile-golden.ts"
import { ptModel, ROUTED_BOARD } from "./layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

const REPO = path.resolve(import.meta.dir, "../..")
const BENCH_DATA = path.join(REPO, "tests/fixtures/pcb/layout-checks/bench-layout-data.json")

function benchRaw(): Record<string, unknown> {
  const raw: unknown = JSON.parse(fs.readFileSync(BENCH_DATA, "utf8"))
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error(`${BENCH_DATA} is not an object`)
  return { ...raw }
}

/** pt2399's staged board directory with `source` as its layout data under "board", and no policy (so no grader runs). */
function staged(tag: string, source: string): PcbBoardConfig {
  const dir = path.join(freshTempScratch(`layout-checks-${tag}-`), "pt")
  const config = stagePtConfig(dir)
  const module = path.join(dir, "board-layout-data.ts")
  fs.writeFileSync(module, `export const LAYOUT_DATA_SOURCE = { board: ${source} }\n`)
  const { policy: _policy, ...rest } = config
  return { ...rest, layoutData: module, geometryBoard: "board" }
}

const context = (config: PcbBoardConfig): CheckContext => ({
  config, repoRoot: REPO, final: ROUTED_BOARD, placement: ROUTED_BOARD, panel: undefined, logDir: config.dir,
  engineProjects: [], engineLogs: [], enginePython: "", engineDir: "",
})

const names = (checks: readonly { readonly name: string }[]): readonly string[] => checks.map((c) => c.name)

describe("the layout checks a run lists", () => {
  test("the box profile lists its six checks, unchanged; the bench profile lists seven, faces after volumes", async () => {
    const box = staged("box", JSON.stringify(ptBoxSource()))
    expect(names(await layoutChecks(context(box)))).toEqual([...TASK_9_CHECKS])
    expect(await layoutCheckNames(box)).toEqual([...TASK_9_CHECKS])

    const bench = staged("bench", JSON.stringify(benchRaw()))
    const checks = await layoutChecks(context(bench))
    expect(names(checks)).toEqual([...BENCH_LAYOUT_CHECKS])
    expect(BENCH_LAYOUT_CHECKS).toEqual(["anchors-unmoved", "kept-parts", "heights", "volumes", "faces", "orientations", "policy", "model-parity-drc"])
    expect(await layoutCheckNames(bench)).toEqual([...BENCH_LAYOUT_CHECKS])
  }, 120_000)

  test("a bench board whose heights refuse still lists faces, refused, never absent", async () => {
    const raw = benchRaw()
    const heights = raw["heights"]
    if (typeof heights !== "object" || heights === null) throw new Error("no heights")
    const refusing = { ...raw, heights: { ...heights, throughPanel: [{ footprint: "Package_DIP:DIP-16_W7.62mm", source: "test figure" }] } }
    const checks = await layoutChecks(context(staged("refusing", JSON.stringify(refusing))))
    expect(names(checks)).toEqual([...BENCH_LAYOUT_CHECKS])
    const faces = checks.find((c) => c.name === "faces")
    expect(faces?.status).toBe("refused")
    expect(checks.find((c) => c.name === "heights")?.status).toBe("refused")
  }, 120_000)

  test("a board whose layout data cannot be read lists the box's six, each layout check refused with the reason", async () => {
    const unreadable = { ...benchRaw(), box: { inside: { xMin: 0, xMax: 1, yMin: 0, yMax: 1 }, bosses: [], cornerAllowances: [], data: {} } }
    const config = staged("unreadable", JSON.stringify(unreadable))
    expect(await layoutCheckNames(config)).toEqual([...TASK_9_CHECKS])
    const checks = await layoutChecks(context(config))
    expect(names(checks)).toEqual([...TASK_9_CHECKS])
    expect(checks.find((c) => c.name === "heights")?.detail).toContain("CR-BENCH-PROFILE-SHAPE")
  }, 120_000)

  test("a stopped bench run lists faces among its refused checks (R7)", async () => {
    const bench = staged("stopped", JSON.stringify(benchRaw()))
    const stopped = stoppedChecks("the router failed", await layoutCheckNames(bench))
    const faces = stopped.find((c) => c.name === "faces")
    expect(faces).toEqual({ name: "faces", status: "refused", detail: "not run: the router failed" })
    for (const name of BENCH_LAYOUT_CHECKS) expect(stopped.find((c) => c.name === name)?.status).toBe("refused")
    expect(stopped.filter((c) => c.name === "faces").length).toBe(1)
  })
})

describe("the layout inputs' refusals name where to fix them (I-2)", () => {
  test("a designator the model lacks names the model module; a panel with no main board names the geometry module", () => {
    const data = layoutData(benchRaw(), BENCH_DATA)
    const sources = { layoutData: BENCH_DATA, model: "circuits/example/model-boards.ts" }
    const model = ptModel({})
    expect(() => layoutCheckInputsFrom(data, model, sources)).toThrow(/no designator in the model \(circuits\/example\/model-boards\.ts\)/)
    const panel = { geometry: "circuits/example/board-geometry.ts", boards: [{ name: "fsw", outline: [] }] }
    expect(() => layoutCheckInputsFrom(data, ptModel(), sources, panel)).toThrow(/^circuits\/example\/board-geometry\.ts: a panel whose crossBoard names no board "main"/)
  })
})
