/**
 * The bench board's code and tests do not import from, or read, the box version (CR-BENCH-FORK; the plan's Global
 * Constraints). The three prototype path prefixes are `circuits/`, `drafted/` and `docs/` under the prototype's
 * name. A CITATION in a comment is allowed (a copied module says where it came from); an import specifier, or a
 * string literal passed to a file read, is not.
 *
 * The prefixes are built from parts below so this file does not carry them whole: the scan reads this file too.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"

const ROOT = path.resolve(import.meta.dir, "../..")
const NAME = ["h7", "seed", "prototype"].join("-")
const PREFIXES: readonly string[] = ["circuits", "drafted", "docs"].map((d) => `${d}/${NAME}`)
const FS_READ = /\b(readFileSync|readFile|readdirSync|existsSync|statSync|copyFileSync|openSync|Bun\.file|readdir|stat)\b/
const IMPORT_SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'`]([^"'`]+)["'`]/g

/** The code lines of a source, with comment-only lines blanked and numbering kept. */
function codeLines(text: string): readonly string[] {
  return text.split("\n").map((line) => {
    const t = line.trim()
    return t.startsWith("*") || t.startsWith("//") || t.startsWith("/*") ? "" : line
  })
}

/** What a source does with a prototype path: an import of one, or a fs read in whose statement one is named. */
export function prototypeReferences(text: string): readonly string[] {
  const lines = codeLines(text)
  const found: string[] = []
  lines.forEach((line, i) => {
    for (const m of line.matchAll(IMPORT_SPECIFIER)) {
      const spec = m[1] ?? ""
      if (PREFIXES.some((p) => spec.includes(p)) || spec.includes(NAME)) found.push(`line ${i + 1}: import of ${spec}`)
    }
    if (PREFIXES.some((p) => line.includes(p))) {
      // the read may be on the same line or the two before it (a path built across lines)
      const window = lines.slice(Math.max(0, i - 2), i + 1).join("\n")
      if (FS_READ.test(window)) found.push(`line ${i + 1}: a prototype path beside a file read: ${line.trim()}`)
    }
  })
  return found
}

function sourcesUnder(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...sourcesUnder(full))
    else if (entry.name.endsWith(".ts")) out.push(full)
  }
  return out
}

describe("the bench is isolated from the box version", () => {
  test("no bench source or test imports or reads a prototype path", () => {
    const files = [
      ...sourcesUnder(path.join(ROOT, "circuits/h7-seed-bench")),
      ...fs.readdirSync(path.join(ROOT, "tests/circuits"))
        .filter((f) => f.startsWith("h7-seed-bench") && f.endsWith(".ts"))
        .map((f) => path.join(ROOT, "tests/circuits", f)),
    ]
    expect(files.length).toBeGreaterThan(10)
    const offences = files.flatMap((f) => prototypeReferences(fs.readFileSync(f, "utf8")).map((o) => `${path.relative(ROOT, f)}: ${o}`))
    expect(offences).toEqual([])
  })

  test("negative control: an import of, and a file read of, a prototype path are each caught; a comment citation is not", () => {
    const circuitsPath = `circuits/${NAME}/board.ts`
    const docsPath = `docs/${NAME}/decisions.md`
    expect(prototypeReferences(`import { x } from "../../${circuitsPath}"`)).toHaveLength(1)
    expect(prototypeReferences(`const t = fs.readFileSync(path.join(root, "${docsPath}"), "utf8")`)).toHaveLength(1)
    expect(prototypeReferences(`const m = await import("../../${circuitsPath}")`)).toHaveLength(1)
    expect(prototypeReferences(` * transcribed from ${docsPath}\n// see ${circuitsPath}`)).toEqual([])
  })
})
