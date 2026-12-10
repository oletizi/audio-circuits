/**
 * THE APPROVAL RECORD A LAYOUT RUN IS BOUND BY: `APPROVAL.md` beside the board, carrying the owner's words and a
 * markdown table `| file | sha256 |`, one row per approved criteria file, the hash in backticks (plan 2 Task 7, step
 * 3). The criteria bind only while their bytes are the bytes he approved, so a run refuses, before it writes anything,
 * when any of the board's declared criteria - the intent, the rules, the policy and the fab floor - has no row, or a
 * row whose hash is not the file's.
 *
 * This reads the table and nothing else. It does not decide whether the words above it are an approval: that is the
 * owner's text, recorded by the controller, and no check here may advance or infer it (EVALUATING-DRAWINGS.md §5).
 */
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import type { PcbBoardConfig } from "./board-config.ts"

export const APPROVAL_FILE = "APPROVAL.md"

const ROW = /^\|\s*([^|`]+?)\s*\|\s*`([0-9a-f]{64})`\s*\|\s*$/

/** The table's rows, file name to sha256. A file named twice refuses. */
export function approvalRows(text: string, where: string): ReadonlyMap<string, string> {
  const rows = new Map<string, string>()
  for (const line of text.split("\n")) {
    const match = line.match(ROW)
    if (match === null) continue
    const [, name, sha] = match
    if (name === undefined || sha === undefined) continue
    if (rows.has(name)) throw new Error(`${where}: ${name} has two rows in the approval table; one file, one approved hash`)
    rows.set(name, sha)
  }
  return rows
}

/** The criteria files this board declares, by role. The four are what plan 2 Task 7's approval covers. */
function criteria(config: PcbBoardConfig): readonly { readonly role: string; readonly file: string }[] {
  const out: { role: string; file: string }[] = []
  for (const role of ["intent", "rules", "policy"] as const) {
    const file = config[role]
    if (file === undefined) {
      throw new Error(`${config.dir}/pcb-board.json declares no "${role}". A layout run places and grades against the approved intent, rules and policy; there is nothing approved to run against.`)
    }
    out.push({ role, file })
  }
  out.push({ role: "fabFloor", file: config.fabFloor })
  // A board that declares its .kicad_dru (pcb-board.json customRules) has it approved like the four.
  if (config.customRules !== undefined) out.push({ role: "customRules", file: config.customRules })
  return out
}

/** Refuses unless every declared criteria file has a row in `APPROVAL.md` whose sha256 is the file's. */
export function verifyApproval(config: PcbBoardConfig): ReadonlyMap<string, string> {
  const record = path.join(config.dir, APPROVAL_FILE)
  if (!fs.existsSync(record)) {
    throw new Error(
      `${record} does not exist. A layout run works to the intent, rules, policy and fab floor only after the owner has approved them, ` +
        "and the approval is recorded there as a `| file | sha256 |` table. Nothing is run against criteria nobody approved.",
    )
  }
  const rows = approvalRows(fs.readFileSync(record, "utf8"), record)
  const problems: string[] = []
  const bound = new Map<string, string>()
  for (const { role, file } of criteria(config)) {
    const name = path.relative(config.dir, file)
    const approved = rows.get(name)
    const actual = fs.existsSync(file) ? createHash("sha256").update(fs.readFileSync(file)).digest("hex") : undefined
    if (actual === undefined) problems.push(`${name} (${role}) does not exist`)
    else if (approved === undefined) problems.push(`${name} (${role}) has no row in the approval table`)
    else if (approved !== actual) problems.push(`${name} (${role}) is ${actual}, and the approval binds ${approved}`)
    else bound.set(name, actual)
  }
  if (problems.length > 0) {
    throw new Error(
      `${record} does not match the input files, so the approval is stale and no run starts:\n  ${problems.join("\n  ")}\n` +
        "A changed criterion goes back to the owner; the table is rewritten only when his approval of the new bytes is recorded.",
    )
  }
  return bound
}
