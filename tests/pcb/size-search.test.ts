/**
 * THE OUTLINE SIZE SEARCH (h7 Seed bench board plan, Task 10, step 1): its candidate sizes, its refusals, where it
 * stops, what it records, and resuming by identity.
 *
 * The search runs the committed runner (`runLayout`) on candidates staged from a scratch copy of the h7 Seed bench
 * board, with the ENGINE HALF replaced by a stub that reads a size-to-verdict table (`RunOptions.engineHalf`): staging,
 * approval, the seed input's preparation and the input set are the runner's own, and only the placement engine's call
 * and what follows it are not run (the brief, "Why the engine is not in bun test").
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { OUTLINE_SEARCH } from "../../circuits/h7-seed-bench/layout/board-geometry.ts"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { stageCandidate } from "../../tools/pcb/candidate.ts"
import type { CheckResult, Verdict } from "../../tools/pcb/run-checks.ts"
import type { EngineHalf } from "../../tools/pcb/run-layout.ts"
import { outlineCandidates, readSizeRecords, searchOutline, SIZE_SEARCH_FILE, SIZE_SEARCH_RECORDS } from "../../tools/pcb/size-search.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import { copyBenchBoard } from "./bench-board-copy.ts"

afterAll(cleanUpTempScratch)

const { panelSide, maxDepth, stepMm } = OUTLINE_SEARCH.bench

/** A stub engine half: the verdict for the staged candidate's size (its directory's name), and every call recorded. */
function stub(table: Readonly<Record<string, Verdict>>, calls: string[]): EngineHalf {
  return async (config, pre) => {
    const key = path.basename(config.dir)
    const verdict = table[key]
    if (verdict === undefined) throw new Error(`the stub's table has no verdict for ${key}`)
    calls.push(`${key}/${pre.seed}`)
    const checks: readonly CheckResult[] = verdict === "pass"
      ? [{ name: "drc", status: "pass", detail: "stub" }, { name: "volumes", status: "pass", detail: "stub" }]
      : [{ name: "drc", status: "fail", detail: "stub" }, { name: "volumes", status: "refused", detail: "stub" }]
    return {
      schema: 1, board: config.dir, seed: pre.seed, dir: pre.dir, engineCommit: "stub", kicadCli: "stub", approval: pre.approval,
      seedInputBoard: pre.seedInputBoard, prepared: { ownerPlacedLocked: pre.prepared.ownerPlaced, flippedToBlockSide: pre.prepared.flipped },
      inputs: pre.inputs.roles, steps: [], placementGrade: null, stoppedAt: null, checks, verdict, candidate: null,
    }
  }
}

describe("the candidate sizes", () => {
  test("candidates are 108 mm on the panel side and ascend in depth in 5 mm steps, none past 406.4 mm", () => {
    expect({ panelSide, maxDepth, stepMm }).toEqual({ panelSide: 108, maxDepth: 406.4, stepMm: 5 })
    // The approved intent's first fit, 148.3 mm (tests/circuits/h7-seed-bench-zone-fit.test.ts), as an area.
    const sizes = outlineCandidates(148.3 * panelSide, panelSide, maxDepth, stepMm)
    expect(sizes[0]).toEqual({ width: 150, height: 108 })
    for (const s of sizes) expect(s.height).toBe(108)
    sizes.forEach((s, i) => {
      if (i > 0) expect(s.width - (sizes[i - 1]?.width ?? NaN)).toBeCloseTo(5, 9)
    })
    expect(sizes[sizes.length - 1]?.width).toBe(405)
    expect(sizes.every((s) => s.width <= 406.4)).toBe(true)
    // An exact multiple is its own first step.
    expect(outlineCandidates(150 * 108, 108, 406.4, 5)[0]?.width).toBe(150)
  })

  test("a lower bound needing more than 406.4 mm of depth is refused, naming both figures", () => {
    expect(() => outlineCandidates(407 * 108, 108, 406.4, 5)).toThrow(/410 mm[\s\S]*406\.4 mm/)
  })
})

describe("staging", () => {
  test("a geometry module without CANDIDATE_INPUTS_FOR_SIZE is refused", async () => {
    const dir = freshTempScratch("size-search-no-export-")
    const module = path.join(dir, "geometry-without-candidates.ts")
    fs.writeFileSync(module, 'export { BOARD_GEOMETRY_SOURCE } from "' + path.resolve(import.meta.dir, "../../circuits/h7-seed-bench/layout/board-geometry.ts") + '"\n')
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(dir, "board"), module))
    await expect(stageCandidate(config, 150, 108, path.join(dir, "candidate"))).rejects.toThrow(/exports no CANDIDATE_INPUTS_FOR_SIZE/)
    expect(fs.existsSync(path.join(dir, "candidate"))).toBe(false)
  })
})

describe("the search", () => {
  test("the search stops at the first passing size and records every failing size's failing checks", async () => {
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(freshTempScratch("size-search-stop-"), "board")))
    const calls: string[] = []
    const table = { "150x108": "fail", "155x108": "incomplete", "160x108": "pass", "165x108": "pass" } as const
    const candidates = outlineCandidates(148.3 * 108, 108, 406.4, 5)
    const lines: string[] = []
    const records = await searchOutline(config, candidates, [1, 2], { run: { engineHalf: stub(table, calls) }, log: (l) => lines.push(l) })
    expect(calls).toEqual(["150x108/1", "150x108/2", "155x108/1", "155x108/2", "160x108/1", "160x108/2"])
    expect(records.map((r) => `${r.width}x${r.height}`)).toEqual(["150x108", "155x108", "160x108"])
    const failing = ["drc", "volumes (refused)"]
    expect(records[0]?.seeds).toEqual([{ seed: 1, verdict: "fail", failing }, { seed: 2, verdict: "fail", failing }])
    expect(records[1]?.seeds).toEqual([{ seed: 1, verdict: "refused", failing }, { seed: 2, verdict: "refused", failing }])
    expect(records[2]?.seeds).toEqual([{ seed: 1, verdict: "pass", failing: [] }, { seed: 2, verdict: "pass", failing: [] }])
    // The committed record is what was returned, and every seed's run.json is copied beside it.
    expect(readSizeRecords(path.join(config.dir, SIZE_SEARCH_FILE))).toEqual(records)
    for (const r of records) {
      for (const s of r.seeds) expect(fs.existsSync(path.join(config.dir, SIZE_SEARCH_RECORDS, `${r.width}x${r.height}`, String(s.seed), "run.json"))).toBe(true)
    }
    expect(new Set(records.map((r) => r.identity)).size).toBe(3)
    expect(lines.some((l) => l.startsWith("PASS   160x108"))).toBe(true)
  }, 300_000)

  test("a record whose identity does not match is re-run, not resumed", async () => {
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(freshTempScratch("size-search-identity-"), "board")))
    const table = { "150x108": "fail" } as const
    const only = [{ width: 150, height: 108 }]
    const first: string[] = []
    const [ran] = await searchOutline(config, only, [1], { run: { engineHalf: stub(table, first) }, log: () => undefined })
    expect(first).toEqual(["150x108/1"])
    if (ran === undefined) throw new Error("the search recorded no size")

    // The same candidate again: its record's identity matches, so it is resumed and the engine half is not called.
    const resumed: string[] = []
    const resumeLog: string[] = []
    await searchOutline(config, only, [1], { run: { engineHalf: stub(table, resumed) }, log: (l) => resumeLog.push(l) })
    expect(resumed).toEqual([])
    expect(resumeLog.some((l) => l.startsWith("RESUME 150x108"))).toBe(true)

    // A record for the size whose identity is not the candidate's: discarded, logged, and the candidate re-run.
    const file = path.join(config.dir, SIZE_SEARCH_FILE)
    const stale = "0".repeat(64)
    fs.writeFileSync(file, `${JSON.stringify({ schema: 1, records: [{ ...ran, identity: stale }] }, null, 2)}\n`)
    const rerun: string[] = []
    const lines: string[] = []
    const [after] = await searchOutline(config, only, [1], { run: { engineHalf: stub(table, rerun) }, log: (l) => lines.push(l) })
    expect(rerun).toEqual(["150x108/1"])
    expect(lines.some((l) => l.startsWith("DISCARD 150x108") && l.includes(stale))).toBe(true)
    expect(after?.identity).toBe(ran.identity)
    expect(readSizeRecords(file).map((r) => r.identity)).toEqual([ran.identity])
  }, 300_000)
})
