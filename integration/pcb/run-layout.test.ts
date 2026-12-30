/**
 * THE COMMITTED LAYOUT RUNNER (`tools/pcb/run-layout.ts`, plan 2 Task 8), on pt2399-core's committed placed fixture
 * staged as a board directory (`./run-layout-fixture.ts`), and on the h7 Seed prototype's committed board for the two
 * controller rulings that are about that board (R30, R33).
 *
 * The first test drives the pinned engine end to end - seed, grade, pour, route, refill, checks - on one seed, which
 * takes some tens of seconds; the engine and kicad-cli are required, and a missing one fails here rather than skips.
 */
import { afterAll, describe, expect, test } from "bun:test"
import { pausedBoxTest } from "../../tests/support/box-paused.ts"
import fs from "node:fs"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { inputSet, INPUT_ROLES } from "../../tools/pcb/input-set.ts"
import { writtenPoses } from "../../tools/pcb/place-anchors.ts"
import { prepareSeedInput, requireSeedLocks, runLayout, seedPlacement, TASK_9_CHECKS } from "../../tools/pcb/run-layout.ts"
import { isolatedCopper, PORTED_PROBE_CHECKS, pourMeasurement } from "../../tools/pcb/run-checks.ts"
import { PLACED_BOARD } from "../../tests/pcb/placed-board.ts"
import { sha256, stageRunBoard } from "../../tests/pcb/run-layout-fixture.ts"

const REPO = path.resolve(import.meta.dir, "../..")
const H7_DIR = path.join(REPO, "drafted/h7-seed-prototype/h7-seed-prototype")
const scratch = (tag: string): string => freshTempScratch(`run-layout-${tag}-`)

afterAll(cleanUpTempScratch)

describe("the layout runner", () => {
  test("a run writes a manifest naming every input's sha256", async () => {
    const config = loadPcbBoardConfig(stageRunBoard(path.join(scratch("manifest"), "board")))
    const [run] = await runLayout(config, [1])
    if (run === undefined) throw new Error("runLayout returned no run for seed 1")
    const manifestPath = path.join(config.dir, "runs", "1", "run.json")
    expect(fs.existsSync(manifestPath)).toBe(true)
    const manifest: unknown = JSON.parse(fs.readFileSync(manifestPath, "utf8"))
    if (typeof manifest !== "object" || manifest === null) throw new Error("run.json is not an object")

    const set = await inputSet(config)
    expect(Object.keys(set.roles).sort()).toEqual([...INPUT_ROLES].sort())
    const inputs: unknown = Reflect.get(manifest, "inputs")
    if (typeof inputs !== "object" || inputs === null) throw new Error("run.json carries no inputs")
    for (const role of INPUT_ROLES) {
      expect(Reflect.get(inputs, role)).toEqual(set.roles[role])
    }
    // The candidate's board joins the set once it exists, under its own role, hashed as written.
    const board: unknown = Reflect.get(inputs, "kicad-pcb")
    if (typeof board !== "object" || board === null) throw new Error("run.json names no kicad-pcb input")
    const boardFile = String(Reflect.get(board, "path"))
    expect(Reflect.get(board, "sha256")).toBe(sha256(boardFile))

    expect(Reflect.get(manifest, "engineCommit")).toBe(fs.readFileSync(path.join(REPO, ".tools/krt/.built-commit"), "utf8").trim())
    // Every Task 9 check runs through the one registry and records a real result (R31, plan 2 Task 9). pt2399-core
    // declares no geometry, layout data, model or acceptance predicate, so each refuses by name - and a refusal is
    // never a pass.
    const checks = run.checks
    const task9 = TASK_9_CHECKS.map((name) => checks.find((c) => c.name === name))
    expect(task9.map((c) => c?.status)).toEqual(TASK_9_CHECKS.map(() => "refused"))
    expect(task9.find((c) => c?.name === "anchors-unmoved")?.detail).toContain('declares no "geometry"')
    expect(task9.find((c) => c?.name === "policy")?.detail).toContain("acceptance_predicate")
    expect(task9.find((c) => c?.name === "model-parity-drc")?.detail).toContain('"model"')
    for (const c of checks) expect({ name: c.name, real: ["pass", "fail", "refused"].includes(c.status) }).toEqual({ name: c.name, real: true })
    expect(run.verdict).not.toBe("pass")

    // Every check the phase-1 probe ran on a final board runs here and records a real result (review I1): a check
    // dropped from the registry fails this, by name.
    for (const name of PORTED_PROBE_CHECKS) {
      const entry = checks.find((c) => c.name === name)
      expect({ name, ran: entry !== undefined }).toEqual({ name, ran: true })
    }
    expect(checks.find((c) => c.name === "pour")?.status).toBe("pass")

    // The refill's template flag the policy does not list is a named deviation on that step, never null (review I2).
    const refill = run.steps.find((s) => s.name === "refill")
    expect(refill?.deviation ?? "").toContain("OUT OF POLICY: --output is neither required nor allowed")
  }, 600_000)

  test("the probe's board-failing checks fail a board here: dead copper, and a pour that refuses measurement", () => {
    const dir = scratch("negative")
    const report = path.join(dir, "refill-drc.rpt")
    fs.writeFileSync(report, "** Found 1 DRC violations **\n[isolated_copper]: Isolated copper fill\n")
    expect(isolatedCopper(report).status).toBe("fail")
    fs.writeFileSync(report, "** Found 0 DRC violations **\n")
    expect(isolatedCopper(report).status).toBe("pass")
    expect(isolatedCopper(path.join(dir, "absent.rpt")).status).toBe("refused")

    const config = loadPcbBoardConfig(stageRunBoard(path.join(dir, "board")))
    // The placed fixture carries no ground pour: the measurement refuses it, and that fails the board as in the probe.
    expect(pourMeasurement(config, PLACED_BOARD).status).toBe("fail")
    const { pourSubject: _unused, ...noSubject } = config
    expect(pourMeasurement(noSubject, PLACED_BOARD).status).toBe("refused")
  })

  test("a run refuses a stale approval", async () => {
    const config = loadPcbBoardConfig(stageRunBoard(path.join(scratch("stale"), "board")))
    fs.appendFileSync(path.join(config.dir, "placement-rules.json"), "\n")
    await expect(runLayout(config, [1])).rejects.toThrow(/placement-rules\.json[\s\S]*APPROVAL\.md|APPROVAL\.md[\s\S]*placement-rules\.json/)
    expect(fs.existsSync(path.join(config.dir, "runs"))).toBe(false)
  })

  test("a run refuses when the engine stamp is missing, naming make krt", async () => {
    const config = loadPcbBoardConfig(stageRunBoard(path.join(scratch("stamp"), "board")))
    const emptyRoot = scratch("no-engine")
    await expect(runLayout(config, [1], { repoRoot: emptyRoot })).rejects.toThrow(/make krt/)
    expect(fs.existsSync(path.join(config.dir, "runs"))).toBe(false)
  })
})

describe("controller ruling R30: an owner-placed part is an anchor when a run starts", () => {
  pausedBoxTest("the seed input locks J1 and J2 at their recorded poses, and nothing else about any footprint changes", async () => {
    const config = loadPcbBoardConfig(H7_DIR)
    const before = writtenPoses(fs.readFileSync(path.join(H7_DIR, "h7-seed-prototype.kicad_pcb"), "utf8"), "committed board")
    const prepared = await prepareSeedInput(config, scratch("r30"), REPO)
    const after = writtenPoses(fs.readFileSync(prepared.board, "utf8"), prepared.board)
    expect(prepared.ownerPlaced.sort()).toEqual(["J1", "J2"])
    const byRef = new Map(before.map((p) => [p.ref, p]))
    const lockChanged: string[] = []
    for (const p of after) {
      const was = byRef.get(p.ref)
      if (was === undefined) throw new Error(`${p.ref} is on the seed input and not on the committed board`)
      if (prepared.flipped.includes(p.ref)) continue
      expect({ ref: p.ref, x: p.x, y: p.y, rotation: p.rotation, side: p.side }).toEqual({ ref: was.ref, x: was.x, y: was.y, rotation: was.rotation, side: was.side })
      if (p.locked !== was.locked) lockChanged.push(p.ref)
    }
    expect(after.length).toBe(before.length)
    expect(lockChanged.sort()).toEqual(["J1", "J2"])
    for (const ref of ["J1", "J2"]) expect(after.find((p) => p.ref === ref)?.locked).toBe(true)
  }, 120_000)

  test("a run refuses to start from a board on which an owner-placed part is unlocked", async () => {
    const config = loadPcbBoardConfig(H7_DIR)
    const committed = fs.readFileSync(path.join(H7_DIR, "h7-seed-prototype.kicad_pcb"), "utf8")
    await expect(requireSeedLocks(config, committed, "the committed board")).rejects.toThrow(/J1[\s\S]*not locked|not locked[\s\S]*J1/)
  })
})

describe("controller ruling R33: a part in an underside block is on B.Cu after seeding", () => {
  test("place_seed leaves the underside block's parts on B.Cu", async () => {
    const config = loadPcbBoardConfig(stageRunBoard(path.join(scratch("r33"), "board"), (intent) => {
      const blocks = intent["blocks"]
      if (!Array.isArray(blocks)) throw new Error("pt2399-core's intent carries no blocks array")
      intent["blocks"] = blocks.map((b: unknown) =>
        typeof b === "object" && b !== null && Reflect.get(b, "name") === "opamp_feedback" ? { ...b, side: "B" } : b)
    }))
    const work = scratch("r33-seed")
    const prepared = await prepareSeedInput(config, work, REPO)
    expect(prepared.flipped.sort()).toEqual(["C13", "C14"])
    const seeded = await seedPlacement(config, prepared, 1, work, REPO)
    if ("refused" in seeded) throw new Error(`place_seed refused: ${seeded.refused}`)
    const poses = writtenPoses(fs.readFileSync(seeded.board, "utf8"), seeded.board)
    for (const ref of ["C13", "C14"]) expect(poses.find((p) => p.ref === ref)?.side).toBe("bottom")
  }, 300_000)
})

describe("the input set", () => {
  pausedBoxTest("the h7 Seed prototype's board declares every role", async () => {
    const set = await inputSet(loadPcbBoardConfig(H7_DIR))
    const absent = Object.values(set.roles).filter((e) => e.status !== "present").map((e) => e.role)
    expect(absent).toEqual([])
  }, 120_000)
})
