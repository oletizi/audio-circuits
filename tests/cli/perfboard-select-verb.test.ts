/**
 * Tests for the `select` verb's dispatch (tools/cli/perfboard-select-verb.ts), reached through
 * `runCli`. The circuit module, catalog, filesystem and supplier clients are injected
 * (tests/bom/run-fixture.ts, tests/bom/supplier-fakes.ts); only the board's perfboard.json is real.
 * No test touches the network, and every price and stock figure is invented.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { runCli } from "../../tools/cli/perfboard.ts"
import type { SupplierClients } from "../../tools/suppliers/refresh.ts"
import { bomJson, boardFs, demoDeps, fittingResistor } from "../bom/run-fixture.ts"
import { memberFiles, SET_ROOT, setDeps, setJson } from "../bom/set-fixture.ts"
import { fakeClient, offer } from "../bom/supplier-fakes.ts"
import { boardDir, tree } from "./perfboard-test-helpers.ts"

async function inTree(run: (dir: string) => Promise<void>): Promise<void> {
  const root = tree()
  try {
    await run(boardDir(root))
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

const STOCKED: SupplierClients = { Mouser: { kind: "ready", client: fakeClient("Mouser", [], (sku) => offer({ sku, stock: 1000 })) } }
const CATALOG = new Map([[fittingResistor().id, fittingResistor()]])

test("select on a board picks, checks live, writes bom.json, BOM.md and the upload file, and says what it chose", async () => {
  await inTree(async (dir) => {
    const files = boardFs(dir, bomJson())
    const lines: string[] = []
    const errors: string[] = []
    const code = await runCli(["select"], {
      cwd: dir, log: (line) => lines.push(line), error: (line) => errors.push(line),
      selectDeps: { ...demoDeps(files, CATALOG), clients: STOCKED },
    })
    expect(errors).toEqual([])
    expect(code).toBe(0)
    expect(files.writes).toEqual([path.join(dir, "bom.json"), path.join(dir, "BOM.md"), path.join(dir, "mouser-upload.csv")])
    const output = lines.join("\n")
    expect(output).toContain("primary site: Mouser")
    expect(output).toContain("live check: 2026-09-30 (Mouser), nothing struck")
  })
})

test("select refuses a failed live check with exit 1, naming the supplier, and writes nothing", async () => {
  await inTree(async (dir) => {
    const files = boardFs(dir, bomJson())
    const errors: string[] = []
    const refusing: SupplierClients = { Mouser: { kind: "missing-credentials", message: "no key file" } }
    const code = await runCli(["select"], {
      cwd: dir, log: () => {}, error: (line) => errors.push(line), selectDeps: { ...demoDeps(files, CATALOG), clients: refusing },
    })
    expect(code).toBe(1)
    expect(errors.join("\n")).toContain("Mouser: no supplier client (no key file)")
    expect(errors.join("\n")).toContain("Nothing was written")
    expect(files.writes).toEqual([])
  })
})

test("select in a set's directory selects the set", async () => {
  const setDir = path.join(SET_ROOT, "demo-set")
  const files = boardFs("/repo/boards/demo", bomJson(), {
    [path.join(setDir, "bom-set.json")]: setJson(["board-a"], 1, false), ...memberFiles("board-a", { lines: {} }),
  })
  const errors: string[] = []
  const code = await runCli(["select"], {
    cwd: setDir, log: () => {}, error: (line) => errors.push(line),
    selectDeps: { ...setDeps(files, { "board-a": { resistors: 1 } }), clients: STOCKED },
  })
  expect(errors).toEqual([])
  expect(code).toBe(0)
  expect(files.writes).toContain(path.join(setDir, "bom-set.json"))
  expect(files.writes).toContain(path.join(setDir, "mouser-upload.csv"))
})

test("select takes no flags", async () => {
  await inTree(async (dir) => {
    const errors: string[] = []
    const code = await runCli(["select", "--force"], {
      cwd: dir, log: () => {}, error: (line) => errors.push(line), selectDeps: { ...demoDeps(boardFs(dir, bomJson())), clients: {} },
    })
    expect(code).toBe(1)
    expect(errors.join("\n")).toContain('"--force"')
  })
})
