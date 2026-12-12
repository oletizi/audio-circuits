import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { assertBound, boundFiles } from "../../tools/bench-packet/verdict.ts"

const VERDICTS = readFileSync("docs/schematic/verdicts.md", "utf8")
const FILES = boundFiles(VERDICTS)

// The reader is injected, so bytes are doctored here without any file under drafted/ being touched.
const doctored = (path: string): ((p: string) => Buffer) => (p) => {
  const real = readFileSync(p)
  return p === path ? Buffer.concat([real, Buffer.from(" ")]) : real
}

test("positive control: the real reader over the real bound files passes", () => {
  expect(FILES.length).toBe(4)
  expect(() => assertBound(FILES, readFileSync)).not.toThrow()
})

test.each(FILES.map((f) => f.path))("one altered byte stream for %s refuses, naming that path and the mismatch", (path) => {
  const file = FILES.find((f) => f.path === path)
  expect(() => assertBound(FILES, doctored(path))).toThrow(
    new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} no longer matches the identity recorded in .*recorded ${file?.sha256}`),
  )
})

test("an altered file other than the first is still found", () => {
  const last = FILES[FILES.length - 1]
  if (last === undefined) throw new Error("test helper: no bound files")
  expect(() => assertBound(FILES, doctored(last.path))).toThrow(last.path)
})
