/**
 * The h7 Seed stack panel's release record (drafted/h7-seed-stack/panel/RELEASE.md, plan 3 Task 8): every file it binds
 * still has the bytes the owner's two verdicts were given on. A change to any of them is a change to what was released.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { REPO_ROOT, boundFiles, changedSinceApproval } from "../../tools/stack/panel-approval.ts"

const RELEASE = fs.readFileSync(path.join(REPO_ROOT, "drafted/h7-seed-stack/panel/RELEASE.md"), "utf8")
const RELEASED = boundFiles(RELEASE)

describe("the panel's release record", () => {
  test("binds every approved input, at the bytes APPROVAL.md binds, and the arrangement and every drawing file", () => {
    for (const a of boundFiles()) expect(RELEASED).toContainEqual(a)
    const files = RELEASED.map((b) => b.file)
    for (const f of [
      "circuits/h7-seed-stack/panel/arrangement.ts",
      "drafted/h7-seed-stack/panel/h7-seed-stack-panel.kicad_pcb",
      "drafted/h7-seed-stack/panel/h7-seed-stack-panel-template.pdf",
      "drafted/h7-seed-stack/panel/h7-seed-stack-panel.dxf",
      "drafted/h7-seed-stack/panel/renders/panel.png",
    ]) expect(files).toContain(f)
  })

  test("every released file still has its recorded bytes", () => {
    expect(changedSinceApproval(RELEASED)).toEqual([])
  })

  test("names what plan 4 must establish: board spacing and the USB-C lead's reach within its bend", () => {
    expect(RELEASE).toContain("OPEN for the controls-board layout")
    expect(RELEASE).toMatch(/USB-C lead reaches J19 within its stated bend/)
  })
})
