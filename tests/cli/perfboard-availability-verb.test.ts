/**
 * The `availability` verb's dispatch (tools/cli/perfboard-availability-verb.ts), reached through `runCli`.
 * The circuit module, catalog, filesystem and supplier clients are injected; no test touches the network
 * and every price and stock figure is invented. Exit codes: 0 all available, 1 some are not, 2 the check
 * did not complete.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { runCli } from "../../tools/cli/perfboard.ts"
import type { SupplierClients } from "../../tools/suppliers/refresh.ts"
import { bomJson, boardFs, demoDeps, DEMO_LINE_KEY, fittingResistor, rulePick } from "../bom/run-fixture.ts"
import { memberFiles, SET_ROOT, setDeps, setJson } from "../bom/set-fixture.ts"
import { fakeClient, offer } from "../bom/supplier-fakes.ts"
import { boardDir, tree } from "./perfboard-test-helpers.ts"

const CATALOG = new Map([[fittingResistor().id, fittingResistor()]])
const PICKED = bomJson({ [DEMO_LINE_KEY]: rulePick(fittingResistor().id) })

function stocked(stock: number, lookups: string[] = []): SupplierClients {
  return { Mouser: { kind: "ready", client: fakeClient("Mouser", lookups, (sku) => offer({ sku, stock })) } }
}

async function inTree(run: (dir: string) => Promise<void>): Promise<void> {
  const root = tree()
  try {
    await run(boardDir(root))
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

test("a board whose picks are all available exits 0 and writes nothing", async () => {
  await inTree(async (dir) => {
    const files = boardFs(dir, PICKED)
    const lines: string[] = []
    const errors: string[] = []
    const before = fs.readdirSync(dir).map((name) => [name, fs.readFileSync(path.join(dir, name), "utf8")])
    const code = await runCli(["availability"], {
      cwd: dir, log: (line) => lines.push(line), error: (line) => errors.push(line),
      availabilityDeps: { ...demoDeps(files, CATALOG), clients: stocked(1000) },
    })
    expect(errors).toEqual([])
    expect(code).toBe(0)
    expect(lines.join("\n")).toContain("every pick is still available")
    expect(files.writes).toEqual([])
    expect(fs.readdirSync(dir).map((name) => [name, fs.readFileSync(path.join(dir, name), "utf8")])).toEqual(before)
  })
})

test("a pick short of stock exits 1, one line naming line, part, site and why", async () => {
  await inTree(async (dir) => {
    const files = boardFs(dir, PICKED)
    const lines: string[] = []
    const code = await runCli(["availability"], {
      cwd: dir, log: (line) => lines.push(line), error: () => {},
      availabilityDeps: { ...demoDeps(files, CATALOG), clients: stocked(0) },
    })
    expect(code).toBe(1)
    const unavailable = lines.filter((line) => line.startsWith("UNAVAILABLE"))
    expect(unavailable).toHaveLength(1)
    expect(unavailable[0]).toContain(DEMO_LINE_KEY)
    expect(unavailable[0]).toContain(`${fittingResistor().id} at Mouser`)
    expect(unavailable[0]).toContain("below the buy quantity")
    expect(files.writes).toEqual([])
  })
})

test("a refused lookup exits 2, says the check did not complete, and never says available", async () => {
  await inTree(async (dir) => {
    const refusing: SupplierClients = {
      Mouser: { kind: "ready", client: fakeClient("Mouser", [], () => { throw new Error("HTTP 429") }) },
    }
    const lines: string[] = []
    const errors: string[] = []
    const code = await runCli(["availability"], {
      cwd: dir, log: (line) => lines.push(line), error: (line) => errors.push(line),
      availabilityDeps: { ...demoDeps(boardFs(dir, PICKED), CATALOG), clients: refusing },
    })
    expect(code).toBe(2)
    expect(errors.join("\n")).toContain("DID NOT COMPLETE")
    expect(errors.join("\n")).toContain("HTTP 429")
    expect(lines.join("\n")).not.toContain("still available")
  })
})

test("a missing key exits 2", async () => {
  await inTree(async (dir) => {
    const errors: string[] = []
    const code = await runCli(["availability"], {
      cwd: dir, log: () => {}, error: (line) => errors.push(line),
      availabilityDeps: { ...demoDeps(boardFs(dir, PICKED), CATALOG), clients: { Mouser: { kind: "missing-credentials", message: "no key file" } } },
    })
    expect(code).toBe(2)
    expect(errors.join("\n")).toContain("no supplier client (no key file)")
  })
})

test("in a set's directory every member is checked at the set's combined buy quantity", async () => {
  const setDir = path.join(SET_ROOT, "demo-set")
  const files = boardFs("/repo/boards/demo", PICKED, {
    [path.join(setDir, "bom-set.json")]: setJson(["board-a", "board-b"], 1),
    ...memberFiles("board-a"), ...memberFiles("board-b"),
  })
  const shapes = { "board-a": { resistors: 1 }, "board-b": { resistors: 1 } }
  const lookups: string[] = []
  const enough = await runCli(["availability"], {
    cwd: setDir, log: () => {}, error: () => {},
    availabilityDeps: { ...setDeps(files, shapes), clients: stocked(1000, lookups) },
  })
  expect(enough).toBe(0)
  expect(lookups).toHaveLength(2)
  // One member alone buys fewer than the two together: stock of 1 holds for neither at the combined order.
  const lines: string[] = []
  const short = await runCli(["availability"], {
    cwd: setDir, log: (line) => lines.push(line), error: () => {},
    availabilityDeps: { ...setDeps(files, shapes), clients: stocked(1) },
  })
  expect(short).toBe(1)
  expect(lines.filter((line) => line.startsWith("UNAVAILABLE board-"))).toHaveLength(2)
  expect(files.writes).toEqual([])
})

test("availability takes no flags", async () => {
  await inTree(async (dir) => {
    const errors: string[] = []
    const code = await runCli(["availability", "--force"], {
      cwd: dir, log: () => {}, error: (line) => errors.push(line),
      availabilityDeps: { ...demoDeps(boardFs(dir, PICKED)), clients: {} },
    })
    expect(code).toBe(2)
    expect(errors.join("\n")).toContain('"--force"')
  })
})

test("an unpicked required line exits 2 before any lookup, naming the line and pointing at make bom", async () => {
  await inTree(async (dir) => {
    const lookups: string[] = []
    const errors: string[] = []
    const lines: string[] = []
    const code = await runCli(["availability"], {
      cwd: dir, log: (line) => lines.push(line), error: (line) => errors.push(line),
      availabilityDeps: { ...demoDeps(boardFs(dir, bomJson()), CATALOG), clients: stocked(1000, lookups) },
    })
    expect(code).toBe(2)
    expect(lookups).toEqual([])
    expect(errors.join("\n")).toContain("not an approved, complete order")
    expect(errors.join("\n")).toContain("make bom")
    expect(errors.join("\n")).toContain(DEMO_LINE_KEY)
    expect(lines.join("\n")).not.toContain("still available")
  })
})

test("a bom.json line the circuit no longer has exits 2 before any lookup, naming the line", async () => {
  await inTree(async (dir) => {
    const lookups: string[] = []
    const errors: string[] = []
    const stale = "resistor 1K [control]"
    const bom = bomJson({ [DEMO_LINE_KEY]: rulePick(fittingResistor().id), [stale]: rulePick(fittingResistor().id) })
    const code = await runCli(["availability"], {
      cwd: dir, log: () => {}, error: (line) => errors.push(line),
      availabilityDeps: { ...demoDeps(boardFs(dir, bom), CATALOG), clients: stocked(1000, lookups) },
    })
    expect(code).toBe(2)
    expect(lookups).toEqual([])
    expect(errors.join("\n")).toContain(stale)
    expect(errors.join("\n")).toContain("make bom")
  })
})

test("in a set, a member with an unpicked line exits 2 before any lookup, naming the member", async () => {
  const setDir = path.join(SET_ROOT, "demo-set")
  const files = boardFs("/repo/boards/demo", PICKED, {
    [path.join(setDir, "bom-set.json")]: setJson(["board-a"], 1), ...memberFiles("board-a", { lines: {} }),
  })
  const lookups: string[] = []
  const errors: string[] = []
  const code = await runCli(["availability"], {
    cwd: setDir, log: () => {}, error: (line) => errors.push(line),
    availabilityDeps: { ...setDeps(files, { "board-a": { resistors: 1 } }), clients: stocked(1000, lookups) },
  })
  expect(code).toBe(2)
  expect(lookups).toEqual([])
  expect(errors.join("\n")).toContain("board-a: the BOM is not an approved, complete order")
})
