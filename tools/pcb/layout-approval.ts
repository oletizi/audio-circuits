/**
 * THE OWNER'S VERDICT ON A ROUTED CANDIDATE, BOUND TO EVERYTHING IT WAS GIVEN ON (h7 Seed bench board plan, Task 10
 * step 4). `LAYOUT-APPROVAL.md` beside the board carries the owner's words and a table `| role | path | sha256 |`:
 *
 * - every role of the run's input set (`./input-set.ts`): the model partition, the project and custom rules, the fab
 *   floor, the intent, rules and policy, the anchors, keep-outs, volumes, heights, bench frame or box, and population,
 *   each by its sha256 or `not-declared`;
 * - `kicad-pcb`, the candidate board shown, by its bytes;
 * - `run.json`, the run's manifest, by its bytes;
 * - `render:<name>`, each render shown, by its bytes.
 *
 * `verifyLayoutApproval` recomputes every row and returns each role whose sha256 differs, or that is missing on one
 * side, so a candidate edited after approval is caught by `kicad-pcb`, and a criterion edited with the board's bytes
 * unchanged by its own role. File rows are found by `path`, relative to the board directory.
 *
 * This reads the table and nothing else. It does not decide whether the words above it are an approval: they are the
 * owner's, recorded by the controller, and no check here may advance or infer them (EVALUATING-DRAWINGS.md §5).
 */
import fs from "node:fs"
import path from "node:path"
import type { PcbBoardConfig } from "./board-config.ts"
import { inputSet, sha256Text } from "./input-set.ts"

export const LAYOUT_APPROVAL_FILE = "LAYOUT-APPROVAL.md"
const NOT_DECLARED = "not-declared"
const ROW = /^\|\s*([^|`]+?)\s*\|\s*([^|]+?)\s*\|\s*`([0-9a-f]{64}|not-declared)`\s*\|\s*$/

export interface LayoutApprovalRow {
  readonly role: string
  /** Relative to the board directory for a file row; where the input set took the value from, for an input role. */
  readonly path: string
  readonly sha256: string
}

export interface LayoutApproval {
  readonly file: string
  readonly rows: readonly LayoutApprovalRow[]
}

/** The candidate a verdict was given on: its board, its `run.json` and the renders shown, as paths. */
export interface ShownCandidate {
  readonly board: string
  readonly manifest: string
  readonly renders: readonly string[]
}

export function readLayoutApproval(file: string): LayoutApproval {
  if (!fs.existsSync(file)) throw new Error(`${file} does not exist; a layout verdict is recorded there with the table it binds`)
  const rows: LayoutApprovalRow[] = []
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const match = line.match(ROW)
    if (match === null) continue
    const [, role, where, sha] = match
    if (role === undefined || where === undefined || sha === undefined) continue
    if (rows.some((r) => r.role === role)) throw new Error(`${file}: role ${role} has two rows; one role, one bound sha256`)
    rows.push({ role, path: where, sha256: sha })
  }
  if (rows.length === 0) throw new Error(`${file} carries no | role | path | sha256 | rows; there is nothing it binds`)
  return { file, rows }
}

const fileSha = (file: string): string | undefined => (fs.existsSync(file) ? sha256Text(fs.readFileSync(file)) : undefined)

/** The rows a verdict on `shown` binds, now. */
export async function layoutApprovalRows(config: PcbBoardConfig, shown: ShownCandidate): Promise<readonly LayoutApprovalRow[]> {
  const set = await inputSet(config)
  const rows: LayoutApprovalRow[] = Object.entries(set.roles).map(([role, entry]) =>
    entry.status === "present"
      ? { role, path: entry.form === "file" ? path.relative(config.dir, entry.path) : entry.path, sha256: entry.sha256 }
      : { role, path: entry.reason, sha256: NOT_DECLARED },
  )
  const fileRow = (role: string, file: string): LayoutApprovalRow => {
    const sha = fileSha(file)
    if (sha === undefined) throw new Error(`${file} (${role}) does not exist; a verdict binds only files that were shown`)
    return { role, path: path.relative(config.dir, file), sha256: sha }
  }
  rows.push(fileRow("kicad-pcb", shown.board), fileRow("run.json", shown.manifest))
  for (const render of shown.renders) rows.push(fileRow(`render:${path.basename(render)}`, render))
  return rows
}

/** The table `layoutApprovalRows` gives, as the markdown `readLayoutApproval` reads. */
export function layoutApprovalTable(rows: readonly LayoutApprovalRow[]): string {
  return ["| role | path | sha256 |", "| --- | --- | --- |", ...rows.map((r) => `| ${r.role} | ${r.path.split("|").join("/")} | \`${r.sha256}\` |`), ""].join("\n")
}

/** Each role whose sha256 now differs from the approval's, or that is on one side only; empty when all still bind. */
export async function verifyLayoutApproval(config: PcbBoardConfig, approval: LayoutApproval): Promise<readonly string[]> {
  const set = await inputSet(config)
  const now = new Map<string, string>()
  for (const [role, entry] of Object.entries(set.roles)) now.set(role, entry.status === "present" ? entry.sha256 : NOT_DECLARED)
  const differs: string[] = []
  for (const row of approval.rows) {
    const current = now.has(row.role) ? now.get(row.role) : fileSha(path.resolve(config.dir, row.path))
    if (current !== row.sha256) differs.push(row.role)
  }
  for (const role of now.keys()) if (!approval.rows.some((r) => r.role === role)) differs.push(role)
  return differs
}
