/**
 * Tests for the `bom` verb's dispatch (tools/cli/perfboard-bom-verb.ts), reached
 * through `runCli`. The circuit module, simulator, catalog and filesystem are
 * injected (tests/bom/run-fixture.ts); only the board's perfboard.json is real.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { runCli } from "../../tools/cli/perfboard.ts"
import { bomJson, demoDeps, memoryFs } from "../bom/run-fixture.ts"
import { memberFiles, SET_ROOT, setDeps, setJson } from "../bom/set-fixture.ts"
import { boardDir, tree } from "./perfboard-test-helpers.ts"

async function inTree(run: (root: string, dir: string) => Promise<void>): Promise<void> {
  const root = tree()
  try {
    await run(root, boardDir(root))
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

test("bom reports unchosen lines, writes BOM.md and exits 1", async () => {
  await inTree(async (_root, dir) => {
    const files = memoryFs({ [path.join(dir, "bom.json")]: bomJson() })
    const lines: string[] = []
    const errors: string[] = []
    const code = await runCli(["bom"], {
      cwd: dir, log: (line) => lines.push(line), error: (line) => errors.push(line), bomDeps: demoDeps(files),
    })
    expect(code).toBe(1)
    expect(errors).toEqual([])
    expect(lines.join("\n")).toContain("line(s) with no part chosen")
    expect(files.writes).toEqual([path.join(dir, "BOM.md")])
  })
})

test("bom refuses a board with no bom.json, naming the file", async () => {
  await inTree(async (_root, dir) => {
    const files = memoryFs({})
    const errors: string[] = []
    const code = await runCli(["bom"], {
      cwd: dir, log: () => {}, error: (line) => errors.push(line), bomDeps: demoDeps(files),
    })
    expect(code).toBe(1)
    expect(errors.join("\n")).toContain(path.join(dir, "bom.json"))
    expect(files.writes).toEqual([])
  })
})

test("bom refuses from a directory that declares no board", async () => {
  await inTree(async (root) => {
    const errors: string[] = []
    const code = await runCli(["bom"], {
      cwd: root, log: () => {}, error: (line) => errors.push(line), bomDeps: demoDeps(memoryFs({})),
    })
    expect(code).toBe(1)
    expect(errors.join("\n")).toContain('"bom" verb acts on exactly one declared board')
  })
})

test("bom takes no flags", async () => {
  await inTree(async (_root, dir) => {
    const errors: string[] = []
    const code = await runCli(["bom", "--force"], {
      cwd: dir, log: () => {}, error: (line) => errors.push(line), bomDeps: demoDeps(memoryFs({})),
    })
    expect(code).toBe(1)
    expect(errors.join("\n")).toContain('"--force"')
  })
})

test("bom in a directory holding bom-set.json runs the set and writes the set's BOM.md and upload files", async () => {
  const setDir = path.join(SET_ROOT, "demo-set")
  const files = memoryFs({
    [path.join(setDir, "bom-set.json")]: setJson(["board-a"]), ...memberFiles("board-a"),
  })
  const lines: string[] = []
  const errors: string[] = []
  const code = await runCli(["bom"], {
    cwd: setDir, log: (line) => lines.push(line), error: (line) => errors.push(line),
    bomDeps: setDeps(files, { "board-a": { resistors: 1 } }),
  })
  expect(errors).toEqual([])
  expect(code).toBe(0)
  expect(files.writes).toEqual([path.join(setDir, "BOM.md"), path.join(setDir, "mouser-upload.csv")])
  expect(lines.join("\n")).toContain(`wrote ${path.join(setDir, "BOM.md")}`)
})

test("bom --check in a set directory passes a fresh set, fails a stale upload file, and writes nothing", async () => {
  const setDir = path.join(SET_ROOT, "demo-set")
  const files = memoryFs({
    [path.join(setDir, "bom-set.json")]: setJson(["board-a"]), ...memberFiles("board-a"),
  })
  const bomDeps = setDeps(files, { "board-a": { resistors: 1 } })
  await runCli(["bom"], { cwd: setDir, log: () => {}, error: () => {}, bomDeps })
  const written = files.writes.length
  expect(await runCli(["bom", "--check"], { cwd: setDir, log: () => {}, error: () => {}, bomDeps })).toBe(0)

  const upload = path.join(setDir, "mouser-upload.csv")
  files.files.set(upload, "stale\n")
  const errors: string[] = []
  const code = await runCli(["bom", "--check"], {
    cwd: setDir, log: () => {}, error: (line) => errors.push(line), bomDeps,
  })
  expect(code).toBe(1)
  expect(errors.join("\n")).toContain(`${upload} is out of date`)
  expect(files.writes.length).toBe(written)
})

test("bom --check on a board passes a fresh BOM.md, fails a stale one, and writes nothing", async () => {
  await inTree(async (_root, dir) => {
    const files = memoryFs({ [path.join(dir, "bom.json")]: bomJson() })
    const bomDeps = demoDeps(files)
    await runCli(["bom"], { cwd: dir, log: () => {}, error: () => {}, bomDeps })
    const written = files.writes.length

    const lines: string[] = []
    const fresh = await runCli(["bom", "--check"], { cwd: dir, log: (line) => lines.push(line), error: () => {}, bomDeps })
    expect(fresh).toBe(0)
    expect(lines.join("\n")).toContain("BOM.md and upload files are current")

    files.files.set(path.join(dir, "BOM.md"), "stale\n")
    const errors: string[] = []
    const stale = await runCli(["bom", "--check"], { cwd: dir, log: () => {}, error: (line) => errors.push(line), bomDeps })
    expect(stale).toBe(1)
    expect(errors.join("\n")).toContain(`FAIL ${path.join(dir, "perfboard.json")}`)
    expect(errors.join("\n")).toContain("BOM.md")
    expect(files.writes.length).toBe(written)
    expect(files.removes).toEqual([])
  })
})

test("bom --check on a board with no bom.json passes untouched", async () => {
  await inTree(async (_root, dir) => {
    const files = memoryFs({})
    const lines: string[] = []
    const errors: string[] = []
    const code = await runCli(["bom", "--check"], {
      cwd: dir, log: (line) => lines.push(line), error: (line) => errors.push(line), bomDeps: demoDeps(files),
    })
    expect(code).toBe(0)
    expect(errors).toEqual([])
    expect(lines.join("\n")).toContain("no bom.json")
    expect(files.writes).toEqual([])
    expect(files.removes).toEqual([])
  })
})

test("bom refuses a set whose member is missing, naming the set file", async () => {
  const setDir = path.join(SET_ROOT, "demo-set")
  const files = memoryFs({ [path.join(setDir, "bom-set.json")]: setJson(["board-a"]) })
  const errors: string[] = []
  const code = await runCli(["bom"], {
    cwd: setDir, log: () => {}, error: (line) => errors.push(line), bomDeps: setDeps(files, {}),
  })
  expect(code).toBe(1)
  expect(errors.join("\n")).toContain(`FAIL ${path.join(setDir, "bom-set.json")}`)
  expect(files.writes).toEqual([])
})

test("bom --set-paths lists every bom-set.json directory beneath here, and none is exit 0", async () => {
  await inTree(async (root) => {
    const lines: string[] = []
    const errors: string[] = []
    const none = await runCli(["bom", "--set-paths"], {
      cwd: root, log: (line) => lines.push(line), error: (line) => errors.push(line),
    })
    expect(none).toBe(0)
    expect(lines).toEqual([])

    const setDir = path.join(root, "nested", "some-set")
    fs.mkdirSync(setDir, { recursive: true })
    fs.writeFileSync(path.join(setDir, "bom-set.json"), "{}\n")
    fs.writeFileSync(path.join(root, "not-a-set.bom-set.json"), "{}\n")
    const found = await runCli(["bom", "--set-paths"], {
      cwd: root, log: (line) => lines.push(line), error: (line) => errors.push(line),
    })
    expect(found).toBe(0)
    expect(errors).toEqual([])
    expect(lines).toEqual([setDir])
  })
})

test("bom --set-paths takes no other flag", async () => {
  await inTree(async (root) => {
    const errors: string[] = []
    const code = await runCli(["bom", "--set-paths", "--check"], {
      cwd: root, log: () => {}, error: (line) => errors.push(line),
    })
    expect(code).toBe(1)
    expect(errors.join("\n")).toContain('"--set-paths"')
  })
})

test("help lists the bom verb", async () => {
  const lines: string[] = []
  await runCli(["--help"], { log: (line) => lines.push(line) })
  expect(lines.join("\n")).toMatch(/\n {2}bom +/)
})
