import { describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const SCRIPT = "tools/cat22-fit/evidence-run.sh"

function runScript(command: string): { status: number; stdout: string } {
  const dir = mkdtempSync(join(tmpdir(), "cat22-evidence-run-"))
  try {
    const result = Bun.spawnSync(["bash", SCRIPT], {
      env: { ...process.env, EVIDENCE_COMMAND: command, EVIDENCE_FIT_DIR: dir },
    })
    return { status: result.exitCode, stdout: result.stdout.toString() }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe("evidence-run.sh job lines", () => {
  test("a failing job prints FAILED and never finished", () => {
    const { status, stdout } = runScript("false")
    expect(stdout).toContain("FAILED: map")
    expect(stdout).toContain("FAILED: refine 1 1 S1")
    expect(stdout).not.toContain("finished:")
    expect(stdout).toContain("all done")
    expect(status).toBe(0)
  })

  test("a succeeding job prints finished and never FAILED", () => {
    const { stdout } = runScript("true")
    expect(stdout).toContain("finished: map")
    expect(stdout).toContain("finished: refine 1 1 S1")
    expect(stdout).not.toContain("FAILED:")
  })
})
