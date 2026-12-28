/**
 * make/bom-set.mk: a set directory (one holding bom-set.json) gets `make bom`, which runs
 * the CLI's `bom` verb in that directory, and `make check`, which runs `bom --check` there.
 * Uses `make -n`, so nothing runs.
 */
import { test, expect } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

test("make/bom-set.mk gives a set directory `make bom` and `make check`, each running the CLI's bom verb there", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "bom-set-mk-"))
  try {
    const dir = fs.realpathSync(scratch)
    const makefile = path.resolve(import.meta.dir, "../../make/bom-set.mk")
    const cli = path.resolve(import.meta.dir, "../../tools/cli/perfboard.ts")
    const bom = spawnSync("make", ["-n", "-C", dir, "-f", makefile, "bom"], { encoding: "utf8" })
    expect(bom.status).toBe(0)
    expect(bom.stdout).toContain(`bun "${cli}" bom -C "${dir}"`)
    const check = spawnSync("make", ["-n", "-C", dir, "-f", makefile, "check"], { encoding: "utf8" })
    expect(check.status).toBe(0)
    expect(check.stdout).toContain(`bun "${cli}" bom --check -C "${dir}"`)
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
})

test("make/bom-set.mk gives a set directory `make select`, running the CLI's select verb there", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "bom-set-mk-"))
  try {
    const dir = fs.realpathSync(scratch)
    const makefile = path.resolve(import.meta.dir, "../../make/bom-set.mk")
    const cli = path.resolve(import.meta.dir, "../../tools/cli/perfboard.ts")
    const select = spawnSync("make", ["-n", "-C", dir, "-f", makefile, "select"], { encoding: "utf8" })
    expect(select.status).toBe(0)
    expect(select.stdout).toContain(`bun "${cli}" select -C "${dir}"`)
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
})

test("make/bom-set.mk gives a set directory `make availability`, running the CLI's availability verb there", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "bom-set-mk-"))
  try {
    const dir = fs.realpathSync(scratch)
    const makefile = path.resolve(import.meta.dir, "../../make/bom-set.mk")
    const cli = path.resolve(import.meta.dir, "../../tools/cli/perfboard.ts")
    const run = spawnSync("make", ["-n", "-C", dir, "-f", makefile, "availability"], { encoding: "utf8" })
    expect(run.status).toBe(0)
    expect(run.stdout).toContain(`bun "${cli}" availability -C "${dir}"`)
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
})
