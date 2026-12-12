import { test, expect, beforeAll, afterAll } from "bun:test"
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { tmpdir } from "node:os"
import { join } from "node:path"

// make/bench-packet.mk is included at the root, so its tool resolution must not spawn bun for
// targets that do not use it. A shim bun records every resolver call and delegates to the real one.
const WORK = mkdtempSync(join(tmpdir(), "bench-make-test-"))
const LOG = join(WORK, "bun.log")
afterAll(() => rmSync(WORK, { recursive: true, force: true }))

beforeAll(() => {
  const which = spawnSync("which", ["bun"], { encoding: "utf8" }).stdout.trim()
  if (which === "") throw new Error("bun is not on PATH; this test needs the real bun to delegate to.")
  const shim = join(WORK, "bun")
  writeFileSync(shim, `#!/bin/sh\necho "$@" >> "${LOG}"\nexec "${which}" "$@"\n`)
  chmodSync(shim, 0o755)
})

function resolverCalls(args: readonly string[]): string[] {
  rmSync(LOG, { force: true })
  const env: Record<string, string | undefined> = { ...process.env, PATH: `${WORK}:${process.env["PATH"] ?? ""}` }
  for (const name of ["KICAD_CLI", "HTML_TO_PDF", "PDF_MERGE"]) delete env[name]
  const run = spawnSync("make", [...args], { env, encoding: "utf8" })
  if (run.status !== 0) throw new Error(`make ${args.join(" ")} exited ${String(run.status)}: ${run.stderr}`)
  if (!existsSync(LOG)) return []
  return readFileSync(LOG, "utf8").split("\n").filter((l) => l.includes("resolved-default.ts")).map((l) => l.split(" ").pop() ?? "")
}

test("a root target that does not use the packet's tools resolves none of them", () => {
  expect(resolverCalls(["help"])).toEqual([])
  expect(resolverCalls(["-n", "typecheck"])).toEqual([])
})

test("the packet target resolves all three, and each only when the recipe is reached", () => {
  expect(resolverCalls(["-n", "bench-packet"]).sort()).toEqual(["html-to-pdf", "kicad-cli", "pdf-merge"])
})
