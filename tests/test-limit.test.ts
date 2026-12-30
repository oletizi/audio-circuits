/**
 * The tiers' limits (tools/test/tiers.ts, G352, TESTING.md): the unit limit is the owner's second, run-tier.ts passes
 * each tier's limit as `bun test --timeout` (the only form that holds for every file), and no unit test raises its own
 * limit past the unit tier's.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { TIERS } from "../tools/test/tiers.ts"

const REPO = path.join(import.meta.dir, "..")

function testFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) return e.name === "fixtures" ? [] : testFiles(full)
    return e.name.endsWith(".test.ts") ? [full] : []
  })
}

describe("the tiers' limits", () => {
  test("the unit tier holds a test to one second and runs tests/; the integration tier runs integration/", () => {
    expect(TIERS.unit).toMatchObject({ dir: "./tests", perTestMs: 1_000 })
    expect(TIERS.integration.dir).toBe("./integration")
    expect(TIERS.integration.perTestMs).toBeGreaterThan(TIERS.unit.perTestMs)
  })

  test("run-tier.ts passes the per-test limit as bun test --timeout, which holds for every file", () => {
    const text = fs.readFileSync(path.join(REPO, "tools/test/run-tier.ts"), "utf8")
    expect(text).toContain('["test", "--timeout", String(tier.perTestMs), tier.dir')
  })

  test("package.json's test scripts go through run-tier.ts", () => {
    const pkg: unknown = JSON.parse(fs.readFileSync(path.join(REPO, "package.json"), "utf8"))
    const scripts = typeof pkg === "object" && pkg !== null && "scripts" in pkg ? pkg.scripts : undefined
    expect(scripts).toMatchObject({
      test: "bun run tools/test/run-tier.ts unit",
      "test:integration": "bun run tools/test/run-tier.ts integration",
    })
  })

  test("no file under tests/ gives a test its own timeout above the unit limit", () => {
    const raised: string[] = []
    for (const file of testFiles(path.join(REPO, "tests"))) {
      const text = fs.readFileSync(file, "utf8")
      // a test's own timeout is the number passed after its function, test(name, fn, ms). A `timeout:` option
      // is not matched: here it is a spawnSync's, which bounds the child, not the test.
      for (const m of text.matchAll(/\}\s*,\s*([0-9][0-9_]*)\s*\)/g)) {
        const ms = Number((m[1] ?? "0").replaceAll("_", ""))
        if (ms > TIERS.unit.perTestMs) raised.push(`${path.relative(REPO, file)}: ${ms} ms`)
      }
    }
    expect(raised, "a unit test that needs longer belongs in integration/ (TESTING.md)").toEqual([])
  })
})
