/**
 * The owner approved the stack panel criteria against exact bytes (drafted/h7-seed-stack/panel/APPROVAL.md). This test
 * recomputes every bound file's sha256: a change to any of them is a change to what he approved, and sends the approval
 * back through plan 3 Task 4 Steps 4 and 5. It is not a guard to edit.
 */
import { describe, expect, test } from "bun:test"
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const ROOT = path.resolve(import.meta.dir, "../..")
const APPROVAL = fs.readFileSync(path.join(ROOT, "drafted/h7-seed-stack/panel/APPROVAL.md"), "utf8")
const BOUND = [...APPROVAL.matchAll(/^\| (\S+) \| ([0-9a-f]{64}) \|$/gm)].map((m) => ({ file: m[1] ?? "", sha: m[2] ?? "" }))

describe("the owner's approval of the panel criteria", () => {
  test("records his words and binds every file the plan names", () => {
    expect(APPROVAL).toContain('> *"approved."*')
    const files = BOUND.map((b) => b.file)
    for (const f of [
      "drafted/h7-seed-stack/panel/panel-rules.json",
      "drafted/h7-seed-stack/panel/panel-intent.json",
      "circuits/h7-seed-stack/panel/case.ts",
      "circuits/h7-seed-stack/panel/inventory.ts",
      "circuits/h7-seed-stack/panel/part-fronts.ts",
      "tools/stack/panel-rules.ts",
      "tools/stack/panel-check.ts",
      "docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel-execution/task-4-criteria-review.md",
      "drafted/h7-seed-stack/panel/renders/intent.png",
    ]) expect(files).toContain(f)
  })

  test("every bound file still has the bytes he approved", () => {
    const changed = BOUND.filter((b) => createHash("sha256").update(fs.readFileSync(path.join(ROOT, b.file))).digest("hex") !== b.sha).map((b) => b.file)
    expect(changed).toEqual([])
  })
})
