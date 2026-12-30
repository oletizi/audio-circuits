/**
 * Runs the project's two approval checks on the six stack boards: tools/pcb/approval-record.ts verifyApproval (the
 * criteria, APPROVAL.md) and tools/pcb/layout-approval.ts verifyLayoutApproval (the layout, LAYOUT-APPROVAL.md). Exits 1
 * naming every board and role that no longer binds.
 *
 *     bun docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/layout-approvals/verify.ts
 */
import path from "node:path"
import { verifyApproval } from "../../../../../tools/pcb/approval-record.ts"
import { loadPcbBoardConfig } from "../../../../../tools/pcb/board-config.ts"
import { LAYOUT_APPROVAL_FILE, readLayoutApproval, verifyLayoutApproval } from "../../../../../tools/pcb/layout-approval.ts"

const REPO = path.resolve(import.meta.dir, "../../../../..")
let failed = false
for (const board of ["power", "seed", "audio-in", "audio-out", "bypass", "io"]) {
  const dir = path.join(REPO, "drafted/h7-seed-stack", `h7-seed-stack-${board}`)
  const config = loadPcbBoardConfig(dir)
  // verifyApproval throws, naming each file, when any criterion does not bind; it returns the files that do.
  let criteria: string
  try {
    criteria = `${verifyApproval(config).size} criteria files bind`
  } catch (e) {
    failed = true
    criteria = `CRITERIA DO NOT BIND: ${e instanceof Error ? e.message : String(e)}`
  }
  const layout = await verifyLayoutApproval(config, readLayoutApproval(path.join(dir, LAYOUT_APPROVAL_FILE)))
  if (layout.length > 0) failed = true
  console.log(`${board}: ${criteria}; layout rows ${layout.length === 0 ? "bind" : `DIFFER: ${layout.join(", ")}`}`)
}
process.exit(failed ? 1 : 0)
