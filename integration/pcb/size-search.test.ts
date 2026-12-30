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
import { builtCommitFile, venvPython } from "../../tools/krt/acquire.ts"
import { INVOCATIONS_FILE } from "../../tools/pcb/engine-invocations.ts"
import { stageCandidate } from "../../tools/pcb/candidate.ts"
import type { CheckResult, Verdict } from "../../tools/pcb/run-checks.ts"
import type { EngineHalf } from "../../tools/pcb/run-layout.ts"
import { fromRun, outlineCandidates, readSizeRecords, seedInProcess, SEARCH_STOPPED, searchOutline, SIZE_SEARCH_FILE, SIZE_SEARCH_RECORDS } from "../../tools/pcb/size-search.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { BENCH, copyBenchBoard } from "../../tests/pcb/bench-board-copy.ts"
import { OUTLINE_SIZE } from "../../circuits/h7-seed-bench/layout/outline-size.ts"
import { firstFitDepth, withRequiredRotations } from "../../circuits/h7-seed-bench/layout/zone-fit.ts"
import { partGapMm } from "../../circuits/h7-seed-bench/layout/part-gap.ts"
import { readBoardBodies } from "../../tools/pcb/board-bodies.ts"

afterAll(cleanUpTempScratch)

const { panelSide, maxDepth, stepMm } = OUTLINE_SEARCH.bench

/** A stub engine half: the verdict for the staged candidate's size (its directory's name), and every call recorded. */
function stub(table: Readonly<Record<string, Verdict>>, calls: string[], throwsAt: readonly string[] = []): EngineHalf {
  return async (config, pre) => {
    const key = path.basename(config.dir)
    const verdict = table[key]
    if (verdict === undefined) throw new Error(`the stub's table has no verdict for ${key}`)
    calls.push(`${key}/${pre.seed}`)
    // An environmental failure: the engine half throws, so no run judges this seed.
    if (throwsAt.includes(`${key}/${pre.seed}`)) throw new Error(`stub engine died at ${key} seed ${pre.seed}`)
    const checks: readonly CheckResult[] = verdict === "pass"
      ? [{ name: "drc", status: "pass", detail: "stub" }, { name: "volumes", status: "pass", detail: "stub" }]
      : [{ name: "drc", status: "fail", detail: "stub" }, { name: "volumes", status: "refused", detail: "stub" }]
    return {
      schema: 1, board: config.dir, seed: pre.seed, dir: pre.dir, engineCommit: "stub", kicadCli: "stub", approval: pre.approval,
      seedInputBoard: pre.seedInputBoard, prepared: { ownerPlacedLocked: pre.prepared.ownerPlaced, flippedToBlockSide: pre.prepared.flipped },
      inputs: pre.inputs.roles, steps: [], placementGrade: null, stoppedAt: null, checks, verdict, candidate: null, routeKeepouts: [], vias: null, viasNote: "a stub run", routeFlags: null,
    }
  }
}

describe("the candidate sizes", () => {
  test("candidates are 108 mm on the panel side and ascend in depth in 5 mm steps, none past 406.4 mm", () => {
    expect({ panelSide, maxDepth, stepMm }).toEqual({ panelSide: 108, maxDepth: 406.4, stepMm: 5 })
    // The approved intent's first fit as the CLI computes it (OUTLINE_SEARCH.bench.lowerBound on the committed board
    // and intent), not a typed figure (review m-7); tests/circuits/h7-seed-bench-zone-fit.test.ts holds it, and holds
    // OUTLINE_SIZE to its first 5 mm step. Asserted here against firstFitDepth, the derivation the CLI uses, so a change
    // of intent moves both together (G343 moved it from 139.7 to 137.3 while a typed figure stood here).
    const bound = OUTLINE_SEARCH.bench.lowerBound(path.join(BENCH, "h7-seed-bench.kicad_pcb"), path.join(BENCH, "floorplan-intent.json"))
    const rules = path.join(BENCH, "placement-rules.json")
    const fit = firstFitDepth(
      JSON.parse(fs.readFileSync(path.join(BENCH, "floorplan-intent.json"), "utf8")),
      withRequiredRotations(readBoardBodies(path.join(BENCH, "h7-seed-bench.kicad_pcb")), JSON.parse(fs.readFileSync(rules, "utf8")), rules),
      partGapMm(JSON.parse(fs.readFileSync(rules, "utf8")), rules),
    )
    expect(bound.area / panelSide).toBeCloseTo(fit.depth, 6)
    const sizes = outlineCandidates(bound.area, panelSide, maxDepth, stepMm)
    // the search starts at the first 5 mm step at or above the first fit, and OUTLINE_SIZE (that step while no search has run
    // on these criteria, the search's answer once one has) is one of its candidates
    expect(sizes[0]).toEqual({ width: Math.ceil(fit.depth / stepMm) * stepMm, height: 108 })
    expect(sizes).toContainEqual({ width: OUTLINE_SIZE.width, height: OUTLINE_SIZE.height })
    for (const s of sizes) expect(s.height).toBe(108)
    sizes.forEach((s, i) => {
      if (i > 0) expect(s.width - (sizes[i - 1]?.width ?? NaN)).toBeCloseTo(5, 9)
    })
    expect(sizes[sizes.length - 1]?.width).toBe(405)
    expect(sizes.every((s) => s.width <= 406.4)).toBe(true)
    // An exact multiple is its own first step.
    expect(outlineCandidates(150 * 108, 108, 406.4, 5)[0]?.width).toBe(150)
  }, 60_000)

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
    const records = await searchOutline(config, candidates, [1, 2], { jobs: 1, run: { engineHalf: stub(table, calls) }, log: (l) => lines.push(l) })
    expect(calls).toEqual(["150x108/1", "150x108/2", "155x108/1", "155x108/2", "160x108/1", "160x108/2"])
    expect(records.map((r) => `${r.width}x${r.height}`)).toEqual(["150x108", "155x108", "160x108"])
    const failing = ["drc", "volumes (refused)"]
    expect(records[0]?.seeds).toEqual([{ seed: 1, verdict: "fail", failing }, { seed: 2, verdict: "fail", failing }])
    // An "incomplete" run went through the engine: it is judged, recorded "fail" with its refused check named.
    expect(records[1]?.seeds).toEqual([{ seed: 1, verdict: "fail", failing }, { seed: 2, verdict: "fail", failing }])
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
    const [ran] = await searchOutline(config, only, [1], { jobs: 1, run: { engineHalf: stub(table, first) }, log: () => undefined })
    expect(first).toEqual(["150x108/1"])
    if (ran === undefined) throw new Error("the search recorded no size")

    // The same candidate again: its record's identity matches, so it is resumed and the engine half is not called.
    const resumed: string[] = []
    const resumeLog: string[] = []
    await searchOutline(config, only, [1], { jobs: 1, run: { engineHalf: stub(table, resumed) }, log: (l) => resumeLog.push(l) })
    expect(resumed).toEqual([])
    expect(resumeLog.some((l) => l.startsWith("RESUME 150x108"))).toBe(true)

    // A record for the size whose identity is not the candidate's: discarded, logged, and the candidate re-run.
    const file = path.join(config.dir, SIZE_SEARCH_FILE)
    const stale = "0".repeat(64)
    fs.writeFileSync(file, `${JSON.stringify({ schema: 1, records: [{ ...ran, identity: stale }] }, null, 2)}\n`)
    const rerun: string[] = []
    const lines: string[] = []
    const [after] = await searchOutline(config, only, [1], { jobs: 1, run: { engineHalf: stub(table, rerun) }, log: (l) => lines.push(l) })
    expect(rerun).toEqual(["150x108/1"])
    expect(lines.some((l) => l.startsWith("DISCARD 150x108") && l.includes(stale))).toBe(true)
    expect(after?.identity).toBe(ran.identity)
    expect(readSizeRecords(file).map((r) => r.identity)).toEqual([ran.identity])
  }, 300_000)

  test("a refused seed is never resumed as done, and a size no run judged stops the search loudly", async () => {
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(freshTempScratch("size-search-refused-"), "board")))
    const table = { "150x108": "fail", "155x108": "pass" } as const
    const sizes = [{ width: 150, height: 108 }, { width: 155, height: 108 }]
    const file = path.join(config.dir, SIZE_SEARCH_FILE)

    // Every seed at 150 throws: the search stops there, naming the size and each refusal, and does not try 155.
    const dead: string[] = []
    const stopped = searchOutline(config, sizes, [1, 2], { jobs: 1, run: { engineHalf: stub(table, dead, ["150x108/1", "150x108/2"]) }, log: () => undefined })
    await expect(stopped).rejects.toThrow(new RegExp(`${SEARCH_STOPPED} at 150x108[\\s\\S]*seed 1: the run refused: stub engine died at 150x108 seed 1[\\s\\S]*seed 2: the run refused`))
    expect(dead).toEqual(["150x108/1", "150x108/2"])
    // The record never says the size failed: both seeds are "refused".
    expect(readSizeRecords(file).map((r) => r.seeds.map((s) => s.verdict))).toEqual([["refused", "refused"]])

    // One seed refuses and the other is judged "fail": still not a size anyone can call failed, so it stops again.
    const partly: string[] = []
    await expect(searchOutline(config, sizes, [1, 2], { jobs: 1, run: { engineHalf: stub(table, partly, ["150x108/2"]) }, log: () => undefined })).rejects.toThrow(/SEARCH STOPPED at 150x108/)
    expect(partly).toEqual(["150x108/1", "150x108/2"])
    expect(readSizeRecords(file)[0]?.seeds.map((s) => [s.seed, s.verdict])).toEqual([[1, "fail"], [2, "refused"]])

    // Relaunched with the cause fixed: the judged seed is resumed, the refused one is run again, and the search moves on.
    const fixed: string[] = []
    const lines: string[] = []
    const records = await searchOutline(config, sizes, [1, 2], { jobs: 1, run: { engineHalf: stub(table, fixed) }, log: (l) => lines.push(l) })
    expect(fixed).toEqual(["150x108/2", "155x108/1", "155x108/2"])
    expect(lines.some((l) => l.startsWith("RESUME 150x108") && l.includes("run again: 2"))).toBe(true)
    expect(records.map((r) => r.seeds.map((s) => s.verdict))).toEqual([["fail", "fail"], ["pass", "pass"]])
  }, 300_000)

  test("R21: a record made against a different committed board or a different engine commit is discarded and re-run, logged", async () => {
    const root = freshTempScratch("size-search-r21-")
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(root, "board")))
    const table = { "150x108": "fail" } as const
    const only = [{ width: 150, height: 108 }]
    const calls: string[] = []
    const [first] = await searchOutline(config, only, [1], { jobs: 1, run: { engineHalf: stub(table, calls) }, log: () => undefined })
    if (first === undefined) throw new Error("the search recorded no size")

    // The committed board the candidates are staged from changes by one byte (its input set does not).
    fs.appendFileSync(path.join(config.dir, "h7-seed-bench.kicad_pcb"), "\n")
    const boardLines: string[] = []
    const [afterBoard] = await searchOutline(config, only, [1], { jobs: 1, run: { engineHalf: stub(table, calls) }, log: (l) => boardLines.push(l) })
    expect(calls).toEqual(["150x108/1", "150x108/1"])
    expect(boardLines.some((l) => l.startsWith("DISCARD 150x108") && l.includes(first.identity))).toBe(true)
    expect(afterBoard?.identity).not.toBe(first.identity)

    // Another engine: a repository root whose pinned engine stamp and invocation record name another commit.
    const other = path.join(root, "other-engine")
    const commit = "0123456789abcdef0123456789abcdef01234567"
    fs.mkdirSync(path.dirname(builtCommitFile(other)), { recursive: true })
    fs.writeFileSync(builtCommitFile(other), `${commit}\n`)
    fs.mkdirSync(path.dirname(venvPython(other)), { recursive: true })
    fs.writeFileSync(venvPython(other), "")
    fs.mkdirSync(path.dirname(path.join(other, INVOCATIONS_FILE)), { recursive: true })
    fs.writeFileSync(path.join(other, INVOCATIONS_FILE), JSON.stringify({ engineCommit: commit, operations: [] }))
    const engineLines: string[] = []
    const [afterEngine] = await searchOutline(config, only, [1], { jobs: 1, run: { engineHalf: stub(table, calls), repoRoot: other }, log: (l) => engineLines.push(l) })
    expect(calls.length).toBe(3)
    expect(engineLines.some((l) => l.startsWith("DISCARD 150x108") && l.includes(afterBoard?.identity ?? "none"))).toBe(true)
    expect(afterEngine?.identity).not.toBe(afterBoard?.identity)

    // An engine that cannot be read refuses the search loudly, before anything runs.
    const none = path.join(root, "no-engine")
    fs.mkdirSync(none, { recursive: true })
    await expect(searchOutline(config, only, [1], { jobs: 1, run: { engineHalf: stub(table, calls), repoRoot: none }, log: () => undefined })).rejects.toThrow(/make krt/)
    expect(calls.length).toBe(3)
  }, 300_000)

  test("R25: a size's seeds run at most --jobs at once, each in its own run directory, every record written whole", async () => {
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(freshTempScratch("size-search-jobs-"), "board")))
    let inFlight = 0
    let most = 0
    const calls: string[] = []
    const inner = stub({ "150x108": "fail" }, calls)
    const slow: EngineHalf = async (cfg, pre) => {
      inFlight += 1
      most = Math.max(most, inFlight)
      await new Promise((resolve) => setTimeout(resolve, 200))
      inFlight -= 1
      return inner(cfg, pre)
    }
    const [record] = await searchOutline(config, [{ width: 150, height: 108 }], [1, 2, 3, 4], { jobs: 2, run: { engineHalf: slow }, log: () => undefined })
    expect(most).toBe(2)
    expect(calls.sort()).toEqual(["150x108/1", "150x108/2", "150x108/3", "150x108/4"])
    expect(record?.seeds.map((s) => [s.seed, s.verdict])).toEqual([[1, "fail"], [2, "fail"], [3, "fail"], [4, "fail"]])
    expect(readSizeRecords(path.join(config.dir, SIZE_SEARCH_FILE))[0]?.seeds.length).toBe(4)
    expect(fs.existsSync(path.join(config.dir, `${SIZE_SEARCH_FILE}.writing`))).toBe(false)
    for (const seed of [1, 2, 3, 4]) {
      const manifest = path.join(config.dir, "size-search", "150x108", "runs", String(seed), "run.json")
      const run: unknown = JSON.parse(fs.readFileSync(manifest, "utf8"))
      expect(typeof run === "object" && run !== null ? Reflect.get(run, "seed") : undefined).toBe(seed)
      expect(fs.existsSync(path.join(config.dir, SIZE_SEARCH_RECORDS, "150x108", String(seed), "run.json"))).toBe(true)
    }
    await expect(searchOutline(config, [{ width: 150, height: 108 }], [1], { jobs: 0, log: () => undefined })).rejects.toThrow(/jobs 0 is not a positive integer[\s\S]*not defaulted/)
  }, 300_000)
})

describe("R24: what a finished run records", () => {
  const refused = (name: string) => ({ name, status: "refused" })
  test("fail only when something judged the seed failing; a run that judged nothing is refused", () => {
    // The 150x108 seed-1 shape: the placement grade failed on its merits (exit 4), the pour stopped, every check refused.
    const graded = { seed: 1, verdict: "fail", stoppedAt: "pour: ...", checks: [refused("drc-routed"), refused("policy")], placementGrade: { exit: 4, meaning: "graded successfully, error-severity violations found" }, refusedSteps: [] }
    expect(fromRun(graded)).toEqual({ seed: 1, verdict: "fail", failing: ["placement-grade (exit 4: graded successfully, error-severity violations found)", "stopped: pour: ...", "drc-routed (refused)", "policy (refused)"] })
    // The same run with a clean grade judged nothing: refused, which stops the search.
    expect(fromRun({ ...graded, placementGrade: { exit: 0, meaning: "graded, no error-severity violations" } }).verdict).toBe("refused")
    // An incomplete run (no failing check, one refused) is refused; with one failing check it is fail.
    const incomplete = { seed: 2, verdict: "incomplete", stoppedAt: null, checks: [{ name: "drc-routed", status: "pass" }, refused("policy")], placementGrade: { exit: 0, meaning: "ok" }, refusedSteps: [] }
    expect(fromRun(incomplete)).toEqual({ seed: 2, verdict: "refused", failing: ["policy (refused)"] })
    expect(fromRun({ ...incomplete, verdict: "fail", checks: [{ name: "drc-routed", status: "fail" }, refused("policy")] }).verdict).toBe("fail")
    expect(fromRun({ ...incomplete, verdict: "pass", checks: [{ name: "drc-routed", status: "pass" }] })).toEqual({ seed: 2, verdict: "pass", failing: [] })
    // n-2: a step refused by name is named in `failing`; with no check failing, the seed is "refused", as R24 rules.
    const closingRefused = { ...incomplete, verdict: "fail", checks: [{ name: "drc-routed", status: "pass" }], refusedSteps: ["route-closing: capped"] }
    expect(fromRun(closingRefused)).toEqual({ seed: 2, verdict: "refused", failing: ["refused step: route-closing: capped"] })
  })
})

describe("a seed in its own process", () => {
  test("a run-layout-cli process that refuses is a refusal carrying its REFUSED line", async () => {
    const root = freshTempScratch("size-search-process-")
    const config = loadPcbBoardConfig(copyBenchBoard(path.join(root, "board")))
    const staged = await stageCandidate(config, 150, 108, path.join(root, "candidate"))
    // A staged criterion edited by a byte: the child refuses at its approval check, before any engine step.
    fs.appendFileSync(path.join(staged.dir, "placement-rules.json"), " ")
    await expect(seedInProcess(staged, 1)).rejects.toThrow(/^REFUSED: [\s\S]*placement-rules\.json/)
    expect(fs.readFileSync(path.join(staged.dir, "seed-1.log"), "utf8")).toContain("REFUSED:")
    expect(fs.existsSync(path.join(staged.dir, "runs", "1"))).toBe(false)
  }, 120_000)
})
