/**
 * A BOARD DIRECTORY FOR THE LAYOUT RUNNER'S TESTS, built in scratch from pt2399-core's committed placed fixture
 * (`./placed-board.ts`, `../fixtures/pcb/pt2399-core-placed/`): its `pcb-board.json`, the fixture board under the
 * circuit's basename, the project, custom rules, schematic, library table and project library beside it, the four
 * approved criteria files, and an `APPROVAL.md` whose `| file | sha256 |` table this helper writes from the files it
 * just copied.
 *
 * WHY THE APPROVAL IS WRITTEN HERE. pt2399-core's approval predates the record format the runner reads (plan 2 Task
 * 7's `APPROVAL.md`); its criteria were approved in that plan's own record. This table is a TEST FIXTURE standing in
 * for an owner's record, so the runner's binding can be exercised both ways - matching, and stale. It never leaves
 * scratch, and nothing outside a test reads it.
 *
 * `editIntent` lets a test change the intent BEFORE the approval is written (so the record matches the edit), which
 * is how the side-B test declares a block on the underside without touching the circuit's own intent.
 */
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { PLACED_BOARD } from "./placed-board.ts"

const CIRCUIT = path.resolve(import.meta.dir, "../../circuits/pt2399-core")
const CRITERIA = ["floorplan-intent.json", "placement-rules.json", "placement-policy.json", "route-fab-floor.txt"] as const

export const sha256 = (file: string): string => createHash("sha256").update(fs.readFileSync(file)).digest("hex")

export function approvalTable(dir: string): string {
  const rows = CRITERIA.map((name) => `| ${name} | \`${sha256(path.join(dir, name))}\` |`)
  return ["# test fixture approval", "", "| file | sha256 |", "| --- | --- |", ...rows, ""].join("\n")
}

export function stageRunBoard(dir: string, editIntent?: (intent: Record<string, unknown>) => void): string {
  fs.mkdirSync(dir, { recursive: true })
  for (const file of ["pcb-board.json", "pt2399-core.kicad_pro", "pt2399-core.kicad_dru", "pt2399-core.kicad_sch", "fp-lib-table", ...CRITERIA]) {
    fs.copyFileSync(path.join(CIRCUIT, file), path.join(dir, file))
  }
  fs.copyFileSync(PLACED_BOARD, path.join(dir, "pt2399-core.kicad_pcb"))
  fs.cpSync(path.join(CIRCUIT, "pt2399-core.pretty"), path.join(dir, "pt2399-core.pretty"), { recursive: true })
  if (editIntent !== undefined) {
    const file = path.join(dir, "floorplan-intent.json")
    const intent: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
    if (typeof intent !== "object" || intent === null || Array.isArray(intent)) throw new Error(`${file} is not a JSON object`)
    const editable: Record<string, unknown> = { ...intent }
    editIntent(editable)
    fs.writeFileSync(file, `${JSON.stringify(editable, null, 2)}\n`)
  }
  fs.writeFileSync(path.join(dir, "APPROVAL.md"), approvalTable(dir))
  return dir
}
