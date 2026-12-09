/**
 * THE LAYOUT VERDICT RECORD (`tools/pcb/layout-approval.ts`, h7 Seed bench board plan Task 10): a verdict binds the
 * run's whole input set, the candidate board, its `run.json` and each render, so a candidate edited after approval and
 * a criterion edited with the board's bytes unchanged are both caught, each by its role.
 *
 * On pt2399-core's placed fixture staged as a board directory (`./run-layout-fixture.ts`), whose input set needs no
 * model, geometry or layout data; the "shown" candidate's files are scratch stand-ins, since only their bytes are bound.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig, type PcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { LAYOUT_APPROVAL_FILE, layoutApprovalRows, layoutApprovalTable, readLayoutApproval, verifyLayoutApproval, type ShownCandidate } from "../../tools/pcb/layout-approval.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import { PLACED_BOARD } from "./placed-board.ts"
import { stageRunBoard } from "./run-layout-fixture.ts"

afterAll(cleanUpTempScratch)

async function approved(tag: string): Promise<{ readonly config: PcbBoardConfig; readonly shown: ShownCandidate; readonly record: string }> {
  const config = loadPcbBoardConfig(stageRunBoard(path.join(freshTempScratch(`layout-approval-${tag}-`), "board")))
  const final = path.join(config.dir, "runs", "1", "final")
  fs.mkdirSync(final, { recursive: true })
  const board = path.join(final, "pt2399-core.kicad_pcb")
  fs.copyFileSync(PLACED_BOARD, board)
  const manifest = path.join(config.dir, "runs", "1", "run.json")
  fs.writeFileSync(manifest, '{ "stand-in": "a run manifest" }\n')
  const renders = path.join(config.dir, "runs", "1", "renders")
  fs.mkdirSync(renders, { recursive: true })
  for (const name of ["bench.png", "top.png"]) fs.writeFileSync(path.join(renders, name), `stand-in render ${name}\n`)
  const shown = { board, manifest, renders: ["bench.png", "top.png"].map((n) => path.join(renders, n)) }
  const record = path.join(config.dir, LAYOUT_APPROVAL_FILE)
  fs.writeFileSync(record, ["# test fixture layout verdict", "", "> (the owner's words would be here)", "", layoutApprovalTable(await layoutApprovalRows(config, shown))].join("\n"))
  return { config, shown, record }
}

test("the record binds every input role, the board, run.json and each render, and verifies clean as written", async () => {
  const { config, record } = await approved("clean")
  const approval = readLayoutApproval(record)
  const roles = approval.rows.map((r) => r.role)
  for (const role of ["model-partition", "kicad-pro", "kicad-dru", "fab-floor", "intent", "rules", "policy", "anchors", "keepouts", "volumes", "heights", "box", "population", "kicad-pcb", "run.json", "render:bench.png", "render:top.png"]) {
    expect({ role, bound: roles.includes(role) }).toEqual({ role, bound: true })
  }
  expect(await verifyLayoutApproval(config, approval)).toEqual([])
})

test("a candidate edited after approval is refused, naming kicad-pcb", async () => {
  const { config, shown, record } = await approved("board")
  fs.appendFileSync(shown.board, "\n")
  expect(await verifyLayoutApproval(config, readLayoutApproval(record))).toEqual(["kicad-pcb"])
})

test("a policy edit with the board bytes unchanged is refused, naming policy", async () => {
  const { config, shown, record } = await approved("policy")
  const before = fs.readFileSync(shown.board)
  fs.appendFileSync(path.join(config.dir, "placement-policy.json"), "\n")
  expect(fs.readFileSync(shown.board).equals(before)).toBe(true)
  expect(await verifyLayoutApproval(config, readLayoutApproval(record))).toEqual(["policy"])
})

test("an edited render and an edited run.json are each named", async () => {
  const { config, shown, record } = await approved("render")
  fs.appendFileSync(shown.manifest, "\n")
  const top = shown.renders[1]
  if (top === undefined) throw new Error("no second render")
  fs.appendFileSync(top, "\n")
  expect(await verifyLayoutApproval(config, readLayoutApproval(record))).toEqual(["run.json", "render:top.png"])
})
