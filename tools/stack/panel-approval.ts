/**
 * The owner's approval of the stack panel criteria (drafted/h7-seed-stack/panel/APPROVAL.md) as data: the files it binds
 * and their sha256, and a check that refuses to go on when any of them has changed (plan 3 Task 5: the arranger consumes
 * only approved inputs).
 */
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"

export const REPO_ROOT = path.resolve(import.meta.dir, "../..")
export const APPROVAL_PATH = path.join(REPO_ROOT, "drafted/h7-seed-stack/panel/APPROVAL.md")

export interface BoundFile {
  readonly file: string
  readonly sha256: string
}

export function boundFiles(approval: string = fs.readFileSync(APPROVAL_PATH, "utf8")): readonly BoundFile[] {
  const rows = [...approval.matchAll(/^\| (\S+) \| ([0-9a-f]{64}) \|$/gm)].map((m) => ({ file: m[1] ?? "", sha256: m[2] ?? "" }))
  if (rows.length === 0) throw new Error("panel-approval: APPROVAL.md binds no file; the criteria are not approved")
  return rows
}

export const sha256Of = (file: string): string => createHash("sha256").update(fs.readFileSync(path.join(REPO_ROOT, file))).digest("hex")

/** The bound files whose bytes differ from what the owner approved. */
export function changedSinceApproval(bound: readonly BoundFile[] = boundFiles()): readonly string[] {
  return bound.filter((b) => sha256Of(b.file) !== b.sha256).map((b) => b.file)
}

/** Refuses when any approved input has changed: the arrangement may be made only from what the owner approved. */
export function requireApprovedInputs(): void {
  const changed = changedSinceApproval()
  if (changed.length > 0) {
    throw new Error(
      `panel-approval: ${changed.join(", ")} changed since the owner approved the criteria (APPROVAL.md). ` +
        "The approval goes back through plan 3 Task 4 Steps 4 and 5 before any arrangement is made from them.",
    )
  }
}
