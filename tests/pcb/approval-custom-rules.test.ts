/**
 * A BOARD'S CUSTOM DESIGN RULES AS AN APPROVED CRITERION (h7 Seed bench board plan, Task 9 fix round 1, review I-1).
 *
 * A board may declare its `.kicad_dru` in pcb-board.json as `customRules`. When it does, the file is a criterion like
 * the intent, the rules, the policy and the fab floor: `verifyApproval` refuses a run unless APPROVAL.md carries a row
 * for it with its sha256. A board that declares none (the box version, pt2399-core) is held to its four files exactly
 * as before. The declared file must be the one KiCad loads, `<basename>.kicad_dru` beside the board.
 */
import { afterAll, expect, test } from "bun:test"
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { verifyApproval } from "../../tools/pcb/approval-record.ts"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const FILES: Readonly<Record<string, string>> = {
  "floorplan-intent.json": "{}\n", "placement-rules.json": "{}\n", "placement-policy.json": "{}\n", "floor.txt": "clearance = 0.25\n", "demo.kicad_dru": "(version 1)\n",
}
const sha = (text: string): string => createHash("sha256").update(text).digest("hex")

function board(customRules: string | undefined, rows: readonly string[]): string {
  const dir = freshTempScratch("approval-custom-rules-")
  for (const [name, text] of Object.entries(FILES)) fs.writeFileSync(path.join(dir, name), text)
  const config = {
    basename: "demo", fabFloor: "floor.txt", projectLibraries: {},
    intent: "floorplan-intent.json", rules: "placement-rules.json", policy: "placement-policy.json",
    ...(customRules !== undefined ? { customRules } : {}),
  }
  fs.writeFileSync(path.join(dir, "pcb-board.json"), JSON.stringify(config))
  const table = rows.map((name) => `| ${name} | \`${sha(FILES[name] ?? "")}\` |`)
  fs.writeFileSync(path.join(dir, "APPROVAL.md"), ["| file | sha256 |", "| --- | --- |", ...table, ""].join("\n"))
  return dir
}

const FOUR = ["floorplan-intent.json", "placement-rules.json", "placement-policy.json", "floor.txt"]

test("a declared .kicad_dru is resolved, and a board that declares none has no customRules", () => {
  expect(loadPcbBoardConfig(board("demo.kicad_dru", FOUR)).customRules).toMatch(/demo\.kicad_dru$/)
  expect(loadPcbBoardConfig(board(undefined, FOUR)).customRules).toBeUndefined()
})

test("a declared .kicad_dru with no row in APPROVAL.md refuses the run, naming it", () => {
  expect(() => verifyApproval(loadPcbBoardConfig(board("demo.kicad_dru", FOUR)))).toThrow(/demo\.kicad_dru \(customRules\) has no row/)
})

test("with its row the run is bound to it; without a declaration the four rows suffice, as before", () => {
  expect([...verifyApproval(loadPcbBoardConfig(board("demo.kicad_dru", [...FOUR, "demo.kicad_dru"]))).keys()]).toContain("demo.kicad_dru")
  expect([...verifyApproval(loadPcbBoardConfig(board(undefined, FOUR))).keys()].sort()).toEqual([...FOUR].sort())
})

test("a declared rules file that is not the board's own <basename>.kicad_dru is refused: KiCad would not load it", () => {
  expect(() => loadPcbBoardConfig(board("other.kicad_dru", FOUR))).toThrow(/customRules[\s\S]*demo\.kicad_dru/)
})
