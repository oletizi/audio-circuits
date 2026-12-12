/**
 * THE BOX PROFILE'S RESULTS, CAPTURED BEFORE THE BENCH PROFILE WAS ADDED (h7 Seed bench board plan, Task 6 step 1).
 *
 *     bun tests/pcb/box-profile-golden.ts
 *
 * writes `../fixtures/pcb/box-profile-golden/{pt2399,h7-prototype}.json`: on each of two boards, the height, volume
 * and kept-parts findings and the input set's role names and sha256s, as the shared layout tooling (`tools/pcb/`)
 * gave them at commit 46e7eee3, before any change for the bench profile. `../pcb/mechanical-profile.test.ts`
 * recomputes them through the tooling as it now is and holds them equal, so the box profile's results are proven
 * unchanged rather than asserted unchanged.
 *
 * THE TWO BOARDS:
 * - pt2399-core's routed fixture (`ROUTED_BOARD`) under the test layout data
 *   (`../fixtures/pcb/layout-checks/pt2399-layout-data.json`, test figures) with one test volume over U1, so the
 *   volume check has a finding to hold; its input set from a board directory staged from git at `PT_COMMIT`, with the
 *   same layout data as a module.
 * - a scratch copy of the h7 Seed prototype's committed board under its own layout data, model and geometry; its
 *   input set from its own `pcb-board.json` with the project file taken from git at the fork point `H7_COMMIT`
 *   (the worktree's copy carries the owner's uncommitted edits and is not ours to bind), and with the model's
 *   partition REGENERATED into the staged directory: the committed `model-partition.json` is stale against the model
 *   since the pot swap, so `inputSet` refuses the committed directory outright (one of the baseline failures, in
 *   `run-layout.test.ts`), and a refusal would hold none of the roles this golden exists to hold. The committed file
 *   is only read, never written.
 *
 * Every path a scratch directory puts into a finding is replaced by `<scratch>`, so the results compare across runs.
 * Only an input's role, status, form and sha256 are kept; its path is where it was staged.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { DESIGNATORS } from "../../circuits/pt2399-core/pt2399-core.ts"
import { loadPcbBoardConfig, type PcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { loadBoardGeometry } from "../../tools/pcb/geometry-source.ts"
import { heightsFit } from "../../tools/pcb/height-check.ts"
import { boxRules, heightRules } from "../../tools/pcb/height-rules.ts"
import { inputSet, type InputEntry } from "../../tools/pcb/input-set.ts"
import { keptRefs, notFittedKept, population } from "../../tools/pcb/kept-parts-check.ts"
import { loadLayoutData } from "../../tools/pcb/layout-data.ts"
import { MODEL_PARTITION_FILE, modelPartitionJson } from "../../tools/pcb/model-partition.ts"
import { loadModelBoardInputs } from "../../tools/pcb/model-source.ts"
import { volumesClear } from "../../tools/pcb/volume-check.ts"
import { H7_BOARD, H7_DIR, PT_LAYOUT_DATA, ptModel, ROUTED_BOARD, testVolume } from "./layout-checks-fixture.ts"

const REPO = path.resolve(import.meta.dir, "../..")
export const GOLDEN_DIR = path.join(REPO, "tests/fixtures/pcb/box-profile-golden")
/** The commit whose pt2399-core board-directory files the pt2399 input set is staged from. */
export const PT_COMMIT = "46e7eee3287de76d5cee4ab64528a45f996131cf"
/** The fork point: the h7 prototype is frozen at it, and its project file is taken from it. */
export const H7_COMMIT = "62f46517e8093e3b5d06081dac45eee3868fcfa8"
const PT_FILES = ["pcb-board.json", "pt2399-core.kicad_pro", "pt2399-core.kicad_dru", "floorplan-intent.json", "placement-rules.json", "placement-policy.json", "route-fab-floor.txt"] as const
const H7_PROJECT = "drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro"

export interface GoldenInput {
  readonly role: string
  readonly status: string
  readonly form?: string
  readonly sha256?: string
}

export interface GoldenResults {
  readonly board: string
  readonly heights: readonly unknown[]
  readonly volumes: readonly unknown[]
  readonly keptParts: readonly string[]
  readonly inputs: readonly GoldenInput[]
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function gitShow(commit: string, file: string): Buffer {
  const run = spawnSync("git", ["-C", REPO, "show", `${commit}:${file}`], { maxBuffer: 1 << 28 })
  if (run.error !== undefined || run.status !== 0) throw new Error(`git show ${commit}:${file} failed: ${run.error?.message ?? run.stderr.toString()}`)
  return run.stdout
}

/** The value as JSON data, every occurrence of a scratch directory in its strings replaced by `<scratch>`. */
export function scrub(value: unknown, scratch: string): unknown {
  const parsed: unknown = JSON.parse(JSON.stringify(value).split(scratch).join("<scratch>"))
  return parsed
}

export function goldenInputs(roles: Readonly<Record<string, InputEntry>>): readonly GoldenInput[] {
  return Object.values(roles).map((e) => (e.status === "present" ? { role: e.role, status: e.status, form: e.form, sha256: e.sha256 } : { role: e.role, status: e.status }))
}

/** The pt2399 test layout data, shaped as a board's raw `LAYOUT_DATA_SOURCE` entry, with the one golden volume. */
export function ptBoxSource(): Readonly<Record<string, unknown>> {
  const raw: unknown = JSON.parse(fs.readFileSync(PT_LAYOUT_DATA, "utf8"))
  if (!isRecord(raw) || !isRecord(raw["box"])) throw new Error(`${PT_LAYOUT_DATA} has no box object`)
  const box = raw["box"]
  return {
    volumes: [testVolume("over U1", 84, 92, 58, 80, 4.5, 12)],
    outlines: [],
    box: { inside: box["inside"], bosses: [], cornerAllowances: [], data: box["data"] },
    heights: raw["heights"],
    population: raw["population"],
  }
}

/** pt2399-core's board directory from git at `PT_COMMIT`, with `layout-data.ts` exporting the golden layout data under "pt". */
export function stagePtConfig(dir: string): PcbBoardConfig {
  fs.mkdirSync(dir, { recursive: true })
  for (const file of PT_FILES) fs.writeFileSync(path.join(dir, file), gitShow(PT_COMMIT, `circuits/pt2399-core/${file}`))
  const module = path.join(dir, "layout-data.ts")
  fs.writeFileSync(module, `export const LAYOUT_DATA_SOURCE = { pt: ${JSON.stringify(ptBoxSource())} }\n`)
  return { ...loadPcbBoardConfig(dir), layoutData: module, geometryBoard: "pt" }
}

/** The h7 prototype's board directory as committed at the fork point, staged where the project file can be the committed one. */
export async function stageH7Config(dir: string): Promise<{ readonly config: PcbBoardConfig; readonly board: string }> {
  fs.mkdirSync(dir, { recursive: true })
  const committed = loadPcbBoardConfig(H7_DIR)
  fs.writeFileSync(path.join(dir, "h7-seed-prototype.kicad_pro"), gitShow(H7_COMMIT, H7_PROJECT))
  fs.copyFileSync(path.join(H7_DIR, "h7-seed-prototype.kicad_dru"), path.join(dir, "h7-seed-prototype.kicad_dru"))
  const model = await loadModelBoardInputs(committed)
  fs.writeFileSync(path.join(dir, MODEL_PARTITION_FILE), modelPartitionJson(model.network, model.designators, model.refs, model.context))
  const board = path.join(dir, "h7-seed-prototype.kicad_pcb")
  fs.copyFileSync(H7_BOARD, board)
  return { config: { ...committed, dir }, board }
}

/** The box profile's results on pt2399-core's routed fixture, through the tooling as it was at `PT_COMMIT`; scrub before writing. */
export async function ptResults(scratch: string): Promise<GoldenResults> {
  const config = stagePtConfig(path.join(scratch, "pt"))
  const data = await loadLayoutData(config)
  const rules = heightRules(data.heights, "golden heights")
  const box = boxRules(data.box, "golden box")
  const manifest = population(data.population, "golden population")
  const set = await inputSet(config)
  return {
    board: "pt2399-core routed fixture",
    heights: heightsFit(ROUTED_BOARD, rules, box, data.volumes, { related: [] }),
    volumes: volumesClear(ROUTED_BOARD, data.volumes, rules, box, {}),
    keptParts: notFittedKept(ROUTED_BOARD, keptRefs(manifest, DESIGNATORS), ptModel(), manifest),
    inputs: goldenInputs(set.roles),
  }
}

/** The box profile's results on a scratch copy of the h7 prototype's committed board, as its run's checks call them. */
export async function h7Results(scratch: string): Promise<GoldenResults> {
  const { config, board } = await stageH7Config(path.join(scratch, "h7"))
  const data = await loadLayoutData(config)
  const model = await loadModelBoardInputs(config)
  const manifest = population(data.population, "golden population")
  const related = manifest.alternatives.map((a) => Object.values(a.options).map((ids) => ids.map((id) => {
    const ref = model.designators[id]
    if (ref === undefined) throw new Error(`golden: ${id} has no designator`)
    return ref
  })))
  const boards = (await loadBoardGeometry(config)).crossBoard?.boards
  const main = boards?.find((b) => b.name === "main")?.outline
  if (boards === undefined || main === undefined) throw new Error("golden: the h7 prototype's geometry names no main board")
  const rules = heightRules(data.heights, "golden heights")
  const box = boxRules(data.box, "golden box")
  const set = await inputSet(config)
  return {
    board: "h7 Seed prototype committed board (scratch copy)",
    heights: heightsFit(board, rules, box, data.volumes, { related, mainBoard: main }),
    volumes: volumesClear(board, data.volumes, rules, box, { mainBoard: main }),
    keptParts: notFittedKept(board, keptRefs(manifest, model.designators), model, manifest, { boards }),
    inputs: goldenInputs(set.roles),
  }
}

export const GOLDEN_FILES = { pt: "pt2399.json", h7: "h7-prototype.json" } as const

if (import.meta.main) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "box-profile-golden-"))
  try {
    fs.mkdirSync(GOLDEN_DIR, { recursive: true })
    for (const [key, compute] of [["pt", ptResults], ["h7", h7Results]] as const) {
      const results = await compute(scratch)
      const file = path.join(GOLDEN_DIR, GOLDEN_FILES[key])
      fs.writeFileSync(file, `${JSON.stringify(scrub(results, scratch), null, 2)}\n`)
      console.log(`wrote ${file}: ${results.heights.length} height, ${results.volumes.length} volume, ${results.keptParts.length} kept-parts finding(s); ${results.inputs.length} input role(s)`)
    }
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}
