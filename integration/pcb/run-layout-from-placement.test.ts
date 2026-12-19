/**
 * Task 10 fix round 4: the fab-standard-keeping engine flags the approved policy lists (controller ruling R27), and the
 * runner's narrow option to run its steps after seeding on an already placed board (`RunOptions.fromPlacement`).
 *
 * The second test drives the pinned engine (grade, pour, route, refill, checks) on pt2399-core's placed fixture.
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { copperGeometry } from "../../tools/pcb/routed-survey.ts"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { sha256Text } from "../../tools/pcb/input-set.ts"
import { FAB_STANDARD_KEEPING_FLAGS, fabKeepingFlags, runLayout } from "../../tools/pcb/run-layout.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { PLACED_BOARD } from "../../tests/pcb/placed-board.ts"
import { stageRunBoard } from "../../tests/pcb/run-layout-fixture.ts"

afterAll(cleanUpTempScratch)

const REPO = path.resolve(import.meta.dir, "../..")
const policyOf = (dir: string): string => path.join(REPO, dir, "placement-policy.json")

describe("R27: the fab-standard-keeping flags come from the approved policy", () => {
  test("the bench's and the box's policies list --no-fix-drc-settings on route and zone-refill; pt2399-core's lists none", () => {
    expect(FAB_STANDARD_KEEPING_FLAGS).toEqual(["--no-fix-drc-settings"])
    for (const board of ["drafted/h7-seed-bench/h7-seed-bench", "drafted/h7-seed-prototype/h7-seed-prototype"]) {
      expect(fabKeepingFlags(policyOf(board), "route")).toEqual(["--no-fix-drc-settings"])
      expect(fabKeepingFlags(policyOf(board), "zone-refill")).toEqual(["--no-fix-drc-settings"])
    }
    expect(fabKeepingFlags(policyOf("circuits/pt2399-core"), "route")).toEqual([])
    expect(fabKeepingFlags(policyOf("circuits/pt2399-core"), "zone-refill")).toEqual([])
  })
})

describe("RunOptions.fromPlacement", () => {
  test("runs the steps after seeding on the given board, records it in the seeding step's place, and passes no flag the policy does not list", async () => {
    const config = loadPcbBoardConfig(stageRunBoard(path.join(freshTempScratch("run-layout-from-placement-"), "board")))
    const [run] = await runLayout(config, [1], { fromPlacement: PLACED_BOARD })
    if (run === undefined) throw new Error("runLayout returned no run")
    const [first, ...rest] = run.steps
    expect(first?.name).toBe("place-seed")
    expect(first?.exit).toBeNull()
    expect(first?.deviation ?? "").toContain(`NOT RUN: the placement was taken from ${PLACED_BOARD} (sha256 ${sha256Text(fs.readFileSync(PLACED_BOARD))})`)
    // R34f: the closing pass is recorded as not run - pt2399-core's policy states no --grid-step, or nothing is open.
    expect(rest.map((s) => s.name)).toEqual(["pour", "route", "route-closing", "refill"])
    const closing = rest.find((s) => s.name === "route-closing")
    expect(closing?.exit).toBeNull()
    expect(closing?.deviation ?? "").toStartWith("NOT RUN: ")
    for (const s of rest) expect({ step: s.name, flag: s.argv.includes("--no-fix-drc-settings") }).toEqual({ step: s.name, flag: false })
    expect(run.placementGrade).not.toBeNull()
    expect(run.checks.length).toBeGreaterThan(0)
    // G371: every run records its final board's via count, whatever its verdict.
    const route = rest.find((s) => s.name === "route")
    expect(run.vias).toBe(copperGeometry(path.join(run.dir, "final", `${config.basename}.kicad_pcb`)).vias.vias)
    expect(run.viasNote).toContain("copperGeometry")
    // pt2399-core's policy requires no literal route flag, so none is appended (the stack's --via-cost is unit-tested).
    expect(route?.argv.includes("--via-cost")).toBe(false)
    // G376: the effective route flags are recorded; pt2399-core's policy overrides nothing for it.
    expect(run.routeFlags).toEqual({ board: config.basename, perBoard: false, required: [], wholeBoard: [] })
  }, 600_000)

  test("is refused with more than one seed", async () => {
    const config = loadPcbBoardConfig(stageRunBoard(path.join(freshTempScratch("run-layout-from-placement-two-"), "board")))
    await expect(runLayout(config, [1, 2], { fromPlacement: PLACED_BOARD })).rejects.toThrow(/exactly one seed/)
  })
})
