/**
 * THE OUTLINE SEARCH DRIVER (owner decision G340), run on the committed runner with the engine half stubbed by a
 * size-to-verdict table, as `./size-search.test.ts` does: the order the sizes are probed, the stop when the largest
 * fails, a refusal stopping the search, and a relaunch replaying recorded verdicts without an engine run.
 */
import { afterAll, describe, expect, test } from "bun:test"
import path from "node:path"
import { OUTLINE_SEARCH } from "../../circuits/h7-seed-bench/layout/board-geometry.ts"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import type { CheckResult } from "../../tools/pcb/run-checks.ts"
import type { EngineHalf } from "../../tools/pcb/run-layout.ts"
import { outlineCandidates, SEARCH_STOPPED } from "../../tools/pcb/size-search.ts"
import { searchOutlineBisect } from "../../tools/pcb/size-search-bisect.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { copyBenchBoard } from "../../tests/pcb/bench-board-copy.ts"

afterAll(cleanUpTempScratch)

const { panelSide, maxDepth, stepMm } = OUTLINE_SEARCH.bench
const candidates = outlineCandidates(148.3 * 108, panelSide, maxDepth, stepMm)

/** Passes at every depth from `threshold` mm up; a depth in `dies` throws from the engine half. */
function stub(threshold: number, calls: string[], dies: readonly number[] = []): EngineHalf {
  return async (config, pre) => {
    const key = path.basename(config.dir)
    const depth = Number(key.split("x")[0])
    calls.push(key)
    if (dies.includes(depth)) throw new Error(`stub engine died at ${key}`)
    const pass = depth >= threshold
    const checks: readonly CheckResult[] = pass
      ? [{ name: "drc", status: "pass", detail: "stub" }]
      : [{ name: "drc", status: "fail", detail: "stub" }]
    return {
      schema: 1, board: config.dir, seed: pre.seed, dir: pre.dir, engineCommit: "stub", kicadCli: "stub", approval: pre.approval,
      seedInputBoard: pre.seedInputBoard, prepared: { ownerPlacedLocked: pre.prepared.ownerPlaced, flippedToBlockSide: pre.prepared.flipped },
      inputs: pre.inputs.roles, steps: [], placementGrade: null, stoppedAt: null, checks, verdict: pass ? "pass" : "fail", candidate: null, routeKeepouts: [], vias: null, viasNote: "a stub run", routeFlags: null,
    }
  }
}

describe("searchOutlineBisect", () => {
  test("probes the largest first, then halves, finds the threshold, and a relaunch replays without an engine run", async () => {
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(freshTempScratch("size-bisect-"), "board")))
    const calls: string[] = []
    const lines: string[] = []
    const outcome = await searchOutlineBisect(config, candidates, [1], { jobs: 1, run: { engineHalf: stub(280, calls) }, log: (l) => lines.push(l) })
    expect(calls).toEqual(["405x108", "275x108", "340x108", "305x108", "290x108", "280x108"])
    expect(new Set(calls).size).toBe(calls.length)
    expect(calls.length).toBeLessThanOrEqual(7)
    expect(outcome.kind).toBe("found")
    if (outcome.kind !== "found") throw new Error("not found")
    expect(candidates[outcome.answer]?.width).toBe(280)
    expect(lines.filter((l) => l.startsWith("PROBE ")).length).toBe(calls.length)
    expect(lines[0]).toMatch(/^PROBE 405x108: the largest candidate first/)
    expect(lines.some((l) => l.startsWith("BISECTED: 280x108"))).toBe(true)

    const again: string[] = []
    const replay = await searchOutlineBisect(config, candidates, [1], { jobs: 1, run: { engineHalf: stub(280, again) }, log: () => undefined })
    expect(again).toEqual([])
    expect(replay.kind === "found" && replay.answer).toBe(outcome.answer)
  }, 600_000)

  test("when the largest size fails, the search stops there and says what fails is not for want of room", async () => {
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(freshTempScratch("size-bisect-none-"), "board")))
    const calls: string[] = []
    const lines: string[] = []
    const outcome = await searchOutlineBisect(config, candidates, [1], { jobs: 1, run: { engineHalf: stub(9999, calls) }, log: (l) => lines.push(l) })
    expect(calls).toEqual(["405x108"])
    expect(outcome.kind).toBe("largest-fails")
    expect(lines.some((l) => l.startsWith("LARGEST FAILS: 405x108") && l.includes("not for want of room"))).toBe(true)
  }, 300_000)

  test("a size whose seed refused stops the search and is not taken for a fail or a pass", async () => {
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(freshTempScratch("size-bisect-refused-"), "board")))
    const calls: string[] = []
    await expect(searchOutlineBisect(config, candidates, [1], { jobs: 1, run: { engineHalf: stub(280, calls, [405]) }, log: () => undefined })).rejects.toThrow(SEARCH_STOPPED)
    expect(calls).toEqual(["405x108"])
  }, 300_000)

  test("a relaunch after SEARCH STOPPED at a later probe replays the earlier probes without an engine run and re-runs the refused seed", async () => {
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(freshTempScratch("size-bisect-relaunch-"), "board")))
    const first: string[] = []
    await expect(searchOutlineBisect(config, candidates, [1], { jobs: 1, run: { engineHalf: stub(280, first, [305]) }, log: () => undefined })).rejects.toThrow(SEARCH_STOPPED)
    expect(first).toEqual(["405x108", "275x108", "340x108", "305x108"])
    const second: string[] = []
    const outcome = await searchOutlineBisect(config, candidates, [1], { jobs: 1, run: { engineHalf: stub(280, second) }, log: () => undefined })
    expect(second).toEqual(["305x108", "290x108", "280x108"])
    expect(outcome.kind === "found" && candidates[outcome.answer]?.width).toBe(280)
  }, 600_000)

  test("an answer with no larger size left to run, and fewer than two sizes end to end, is found-unmet and says so", async () => {
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(freshTempScratch("size-bisect-unmet-"), "board")))
    const lines: string[] = []
    const only = candidates.slice(-1)
    const outcome = await searchOutlineBisect(config, only, [1], { jobs: 1, run: { engineHalf: stub(0, []) }, log: (l) => lines.push(l) })
    expect(outcome).toMatchObject({ kind: "found-unmet", answer: 0, endToEndSizes: 1 })
    expect(lines.some((l) => l.startsWith("END-TO-END RULE UNMET"))).toBe(true)
  }, 300_000)
})
