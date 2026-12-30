/**
 * make/board.mk: a pcb board's `make check` runs the parts-list hook (`pcb-bom`, the CLI's
 * `bom --check` on the board), as a VeroRoute board's `perfboard.ts check` does. Uses
 * `make -n` on a scratch pcb board, so nothing runs; what the hook does is tested through the
 * CLI in tests/cli/perfboard-bom-verb.test.ts.
 */
import { test, expect } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const REPO = path.resolve(import.meta.dir, "../..")
const CLI = path.join(REPO, "tools/cli/perfboard.ts")

function makeDryRun(kind: string, target: string): { status: number | null; stdout: string } {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "pcb-bom-mk-"))
  try {
    const dir = fs.realpathSync(scratch)
    fs.writeFileSync(
      path.join(dir, "perfboard.json"),
      JSON.stringify({ kind, circuit: path.join(REPO, "circuits/pt2399-core/pt2399-core.ts"), export: "pt2399Core" }),
    )
    const result = spawnSync("make", ["-n", "-C", dir, "-f", path.join(REPO, "make/perfboard.mk"), target], {
      encoding: "utf8",
    })
    return { status: result.status, stdout: result.stdout }
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}

test("a pcb board's make check runs the board's bom --check", () => {
  const run = makeDryRun("pcb", "check")
  expect(run.status).toBe(0)
  expect(run.stdout).toContain(`bun "${CLI}" bom --check -C `)
})

test("a perfboard board's make check does not run pcb-bom (perfboard.ts check carries the hook)", () => {
  const run = makeDryRun("perfboard", "check")
  expect(run.stdout).toContain(`bun "${CLI}" check -C `)
  expect(run.stdout).not.toContain("bom --check")
})

for (const kind of ["pcb", "perfboard"]) {
  test(`a ${kind} board's make select runs the CLI's select verb`, () => {
    const run = makeDryRun(kind, "select")
    expect(run.status).toBe(0)
    expect(run.stdout).toContain(`bun "${CLI}" select -C `)
  })
}
