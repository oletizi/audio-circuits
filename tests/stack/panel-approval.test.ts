/**
 * The owner approved the stack panel criteria against exact bytes (drafted/h7-seed-stack/panel/APPROVAL.md). This test
 * recomputes every bound file's sha256: a change to any of them is a change to what he approved, and sends the approval
 * back through plan 3 Task 4 Steps 4 and 5. It is not a guard to edit.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import { APPROVAL_PATH, boundFiles, changedSinceApproval } from "../../tools/stack/panel-approval.ts"

describe("the owner's approval of the panel criteria", () => {
  test("records his words and binds every file the plan names", () => {
    expect(fs.readFileSync(APPROVAL_PATH, "utf8")).toContain('> *"approved."*')
    const files = boundFiles().map((b) => b.file)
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
    expect(changedSinceApproval()).toEqual([])
  })

  test("an approval that binds nothing is refused", () => {
    expect(() => boundFiles("# no table\n")).toThrow(/binds no file/)
  })
})
