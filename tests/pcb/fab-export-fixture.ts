/**
 * AN APPROVED BOARD DIRECTORY FOR THE FAB EXPORT'S TESTS (`tools/pcb/fab-export.ts`, h7 Seed bench board plan Task 11).
 *
 * pt2399-core's board directory staged in scratch (`./run-layout-fixture.ts`), made into one every box-profile check can
 * run on, with pt2399-core's ROUTED fixture (`../fixtures/pcb/pt2399-core-routed/`) as the candidate shown under
 * `runs/1/final/`, and a fixture `LAYOUT-APPROVAL.md` written from it by `layoutApprovalRows`. What is added to the
 * staged directory, every piece of it a TEST FIXTURE in scratch that never stands for an owner's record:
 * - `placement-policy.json` given the h7 Seed prototype's approved acceptance predicate with its rule count set to
 *   pt2399-core's five, as `./policy-check.test.ts` does and for the reason it gives (pt2399-core's own policy
 *   predates the predicate);
 * - `model-boards.ts`: pt2399-core's model as `./layout-checks-fixture.ts` `ptModel` reads it, every part on board "pt",
 *   and the `model-partition.json` regenerated from it;
 * - `board-geometry.ts`: the 150 x 100 mm outline at (10, 10) the routed fixture carries, with no anchors, keep-outs or
 *   holes (the routed fixture's holes are already on it; nothing here writes geometry);
 * - `layout-data.ts`: the box-profile test layout data (`./box-profile-golden.ts` `ptBoxSource`) with no volume;
 * - stand-ins for the shown run's `run.json` (verdict "pass", one stand-in check) and one render.
 *
 * `beforeApproval` edits the staged directory before the record is written, so the record binds the edit: that is how
 * a test makes a board whose approval verifies and whose profile check then fails.
 *
 * The record is written by this file run as a child process (`--write-record`), never by the test's own process: bun
 * serves a re-imported module from its cache (measured: import, rewrite, re-import returns the first value), so a
 * layout-data module imported here to write the record would hide an edit made to it after approval.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig, PCB_BOARD_FILE, type PcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { LAYOUT_APPROVAL_FILE, layoutApprovalRows, layoutApprovalTable } from "../../tools/pcb/layout-approval.ts"
import { MODEL_PARTITION_FILE, modelPartitionJson } from "../../tools/pcb/model-partition.ts"
import { ptModel, ROUTED_BOARD } from "./layout-checks-fixture.ts"
import { ptBoxSource } from "./box-profile-golden.ts"
import { stageRunBoard } from "./run-layout-fixture.ts"

const REPO = path.resolve(import.meta.dir, "../..")
const H7_POLICY = path.join(REPO, "drafted/h7-seed-prototype/h7-seed-prototype/placement-policy.json")
const BOARD = "pt"
/** The routed fixture's outline (its Edge.Cuts rectangle), closed. */
const OUTLINE = [{ x: 10, y: 10 }, { x: 160, y: 10 }, { x: 160, y: 110 }, { x: 10, y: 110 }, { x: 10, y: 10 }]
/**
 * J1, the intent's one must_lock part, at its pose on the routed fixture (read off it with `partPoses`): the anchor the
 * `anchors-unmoved` check holds, which refuses a board that declares none.
 */
const J1_ANCHOR = { ref: "J1", x: 85, y: 96.07, rotation: 0, side: "top" }

export interface ApprovedFixture {
  readonly config: PcbBoardConfig
  /** The approved candidate: `runs/1/final/pt2399-core.kicad_pcb`. */
  readonly board: string
  readonly record: string
}

export const readObject = (file: string): Record<string, unknown> => {
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error(`${file} is not a JSON object`)
  return { ...raw }
}

/** h7's approved predicate with the rule count set to pt2399-core's five (`./policy-check.test.ts` says why). */
function ptPredicate(): unknown {
  const text = JSON.stringify(readObject(H7_POLICY)["acceptance_predicate"])
  if (!text.includes("`rules_run` is less than 7")) throw new Error("the h7 predicate no longer reads '`rules_run` is less than 7'; re-read it before adapting it")
  return JSON.parse(text.split("`rules_run` is less than 7").join("`rules_run` is less than 5"))
}

/** The layout-data module's text: the box-profile test data under board "pt", with `volumes`. */
export function layoutDataModule(volumes: readonly unknown[] = []): string {
  return `export const LAYOUT_DATA_SOURCE = { ${BOARD}: ${JSON.stringify({ ...ptBoxSource(), volumes })} }\n`
}

function writeModules(dir: string): void {
  const fixture = path.join(REPO, "tests/pcb/layout-checks-fixture.ts")
  fs.writeFileSync(path.join(dir, "model-boards.ts"), [
    `import { ptModel } from ${JSON.stringify(fixture)}`,
    "const model = ptModel()",
    `export const MODEL_BOARD_SOURCE = { network: () => model.network, designators: model.designators, partition: { ${BOARD}: model.refs }, context: model.context }`,
    "",
  ].join("\n"))
  const geometry = { outline: OUTLINE, cutouts: [], anchors: [J1_ANCHOR], keepouts: [], holes: [], boardOnlyFootprints: [], parkFirst: [], parkOrigin: { x: 170, y: 10 } }
  fs.writeFileSync(path.join(dir, "board-geometry.ts"), `export const BOARD_GEOMETRY_SOURCE = { ${BOARD}: ${JSON.stringify(geometry)} }\n`)
  fs.writeFileSync(path.join(dir, "layout-data.ts"), layoutDataModule())
  const model = ptModel()
  fs.writeFileSync(path.join(dir, MODEL_PARTITION_FILE), modelPartitionJson(model.network, model.designators, model.refs, model.context))
}

export async function approvedPtBoard(dir: string, beforeApproval?: (config: PcbBoardConfig) => void): Promise<ApprovedFixture> {
  stageRunBoard(dir)
  const policy = path.join(dir, "placement-policy.json")
  fs.writeFileSync(policy, `${JSON.stringify({ ...readObject(policy), acceptance_predicate: ptPredicate() }, null, 2)}\n`)
  writeModules(dir)
  const json = path.join(dir, PCB_BOARD_FILE)
  const declared = { ...readObject(json), model: "model-boards.ts", modelBoard: BOARD, geometry: "board-geometry.ts", geometryBoard: BOARD, layoutData: "layout-data.ts" }
  fs.writeFileSync(json, `${JSON.stringify(declared, null, 2)}\n`)
  const config = loadPcbBoardConfig(dir)

  const run = path.join(dir, "runs", "1")
  fs.mkdirSync(path.join(run, "final"), { recursive: true })
  fs.mkdirSync(path.join(run, "render"), { recursive: true })
  const board = path.join(run, "final", "pt2399-core.kicad_pcb")
  fs.copyFileSync(ROUTED_BOARD, board)
  const manifest = path.join(run, "run.json")
  fs.writeFileSync(manifest, `${JSON.stringify({ "stand-in": "a run manifest", verdict: "pass", checks: [{ name: "stand-in", status: "pass" }] })}\n`)
  const render = path.join(run, "render", "bench-view.png")
  fs.writeFileSync(render, "stand-in render\n")

  beforeApproval?.(config)
  // The record is written in a CHILD process, as a verdict is recorded in another session than the export's: the
  // layout data, geometry and model are modules, and a module this process had imported to write the record would be
  // served from bun's module cache afterwards, so an edit to it after approval would go unseen by this process alone.
  const child = spawnSync(process.execPath, [import.meta.path, RECORD_FLAG, dir, board, manifest, render], { encoding: "utf8" })
  if (child.status !== 0) throw new Error(`writing the fixture record failed: ${child.stderr}`)
  return { config, board, record: path.join(dir, LAYOUT_APPROVAL_FILE) }
}

const RECORD_FLAG = "--write-record"

async function writeRecord(dir: string, board: string, manifest: string, render: string): Promise<void> {
  const rows = await layoutApprovalRows(loadPcbBoardConfig(dir), { board, manifest, renders: [render] })
  fs.writeFileSync(path.join(dir, LAYOUT_APPROVAL_FILE), ["# test fixture layout verdict", "", "> (the owner's words would be here)", "", layoutApprovalTable(rows)].join("\n"))
}

if (import.meta.main) {
  const [flag, dir, board, manifest, render] = process.argv.slice(2)
  if (flag !== RECORD_FLAG || dir === undefined || board === undefined || manifest === undefined || render === undefined) {
    throw new Error(`usage: bun tests/pcb/fab-export-fixture.ts ${RECORD_FLAG} <board-dir> <board> <run.json> <render>`)
  }
  await writeRecord(dir, board, manifest, render)
}

/** Every file under `dir`, relative, sorted: what a refusal must leave exactly as it found it. */
export function listing(dir: string): readonly string[] {
  return fs.readdirSync(dir, { recursive: true, encoding: "utf8" }).sort()
}
