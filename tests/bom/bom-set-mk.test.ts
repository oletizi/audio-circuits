/**
 * make/bom-set.mk: a set directory (one holding bom-set.json) gets `make bom`, which runs
 * the CLI's `bom` verb in that directory, and nothing else. Uses `make -n`, so nothing runs.
 */
import { test, expect } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

test("make/bom-set.mk gives a set directory `make bom`, which runs the CLI's bom verb there, and nothing else", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "bom-set-mk-"))
  try {
    const dir = fs.realpathSync(scratch)
    const makefile = path.resolve(import.meta.dir, "../../make/bom-set.mk")
    const cli = path.resolve(import.meta.dir, "../../tools/cli/perfboard.ts")
    const bom = spawnSync("make", ["-n", "-C", dir, "-f", makefile, "bom"], { encoding: "utf8" })
    expect(bom.status).toBe(0)
    expect(bom.stdout).toContain(`bun "${cli}" bom -C "${dir}"`)
    const check = spawnSync("make", ["-n", "-C", dir, "-f", makefile, "check"], { encoding: "utf8" })
    expect(check.status).not.toBe(0)
    expect(check.stderr).toContain("No rule to make target")
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
})
