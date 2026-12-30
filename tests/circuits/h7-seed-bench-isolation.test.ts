/**
 * The bench board's code and tests do not import from, or read, the box version (CR-BENCH-FORK; the plan's Global
 * Constraints). The four prototype path prefixes are `circuits/`, `drafted/`, `docs/` and `boards/` under the prototype's
 * name.
 *
 * THE SCAN (`isolationFindings`), run over the real tree and, by the negative control, over a scratch tree:
 * 1. EVERY file under the bench's directories (`circuits/`, `drafted/`, `boards/` under the bench's name) and every
 *    `tests/circuits/h7-seed-bench*` or `integration/circuits/h7-seed-bench*` file, whatever its type, is read.
 * 2. ANY occurrence of a prototype prefix, or of the prototype's name in an import specifier, that is not inside a comment
 *    is a finding, whether or not a file read is near it. A comment citing a prototype document is allowed, so a copied
 *    module can say where a figure came from. `.md` files are prose and are all comment, except that nothing reads them.
 * 3. THE IMPORT GRAPH is followed transitively from the bench's entry modules through relative imports, and no module
 *    reached may lie under a prototype directory.
 *
 * The prefixes are built from parts below so this file does not carry them whole: the scan reads this file too.
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const ROOT = path.resolve(import.meta.dir, "../..")
const PROTO = ["h7", "seed", "prototype"].join("-")
const BENCH = ["h7", "seed", "bench"].join("-")
const AREAS = ["circuits", "drafted", "docs", "boards"] as const
const PREFIXES: readonly string[] = AREAS.map((d) => `${d}/${PROTO}`)
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'`]([^"'`\n]+)["'`]/g

/**
 * Non-comment occurrences allowed by exception, as `<file relative to root>|<substring>`. Empty: nothing in the bench
 * names a prototype path outside a comment. An entry here needs its reason beside it.
 */
const EXCEPTIONS: readonly string[] = []

/** The code of a line: nothing for a comment-only line, and no trailing `//` comment. */
function codeOf(line: string): string {
  const t = line.trim()
  if (t.startsWith("*") || t.startsWith("//") || t.startsWith("/*")) return ""
  const at = line.search(/\s\/\/\s/)
  return at < 0 ? line : line.slice(0, at)
}

function filesUnder(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...filesUnder(full))
    else out.push(full)
  }
  return out
}

/** Every file the scan reads: the bench's directories, whatever the type, and the bench's tests in both tiers (G352). */
function benchFiles(root: string): string[] {
  const dirs = ["circuits", "drafted", "boards"].map((d) => path.join(root, d, BENCH))
  const own = ["tests/circuits", "integration/circuits"].flatMap((rel) => {
    const tests = path.join(root, rel)
    return fs.existsSync(tests) ? fs.readdirSync(tests).filter((f) => f.startsWith(BENCH)).map((f) => path.join(tests, f)) : []
  })
  return [...dirs.flatMap(filesUnder), ...own]
}

function underPrototype(root: string, file: string): boolean {
  const rel = path.relative(root, file).split(path.sep).join("/")
  return PREFIXES.some((p) => rel === p || rel.startsWith(`${p}/`) || rel.startsWith(`${p}.`))
}

function textFindings(root: string, file: string): string[] {
  const rel = path.relative(root, file)
  if (file.endsWith(".md")) return []
  const found: string[] = []
  fs.readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    const code = codeOf(line)
    const hit = PREFIXES.find((p) => code.includes(p))
    if (hit !== undefined && !EXCEPTIONS.includes(`${rel}|${hit}`)) found.push(`${rel}:${i + 1}: names ${hit} outside a comment`)
  })
  const text = codeText(file)
  for (const m of text.matchAll(SPECIFIER)) {
    const spec = m[1] ?? ""
    if (spec.includes(PROTO)) found.push(`${rel}: imports ${spec}`)
  }
  return found
}

/** The file's code with comment-only lines blanked, for import matching across lines. */
function codeText(file: string): string {
  return fs.readFileSync(file, "utf8").split("\n").map(codeOf).join("\n")
}

/** The relative imports of a module, resolved to files; a specifier that resolves to no file is reported by name. */
function relativeImports(file: string): { readonly resolved: string[]; readonly missing: string[] } {
  const resolved: string[] = []
  const missing: string[] = []
  if (!file.endsWith(".ts")) return { resolved, missing }
  for (const m of codeText(file).matchAll(SPECIFIER)) {
    const spec = m[1] ?? ""
    // a template literal (this file's planted fixtures) is not a module specifier
    if (!spec.startsWith(".") || spec.includes("${")) continue
    const target = path.resolve(path.dirname(file), spec)
    if (fs.existsSync(target) && fs.statSync(target).isFile()) resolved.push(target)
    else missing.push(`${path.relative(path.dirname(file), target)} from ${file}`)
  }
  return { resolved, missing }
}

function graphFindings(root: string, entries: readonly string[]): string[] {
  const seen = new Set<string>()
  const found: string[] = []
  const queue = [...entries]
  while (queue.length > 0) {
    const file = queue.pop()
    if (file === undefined || seen.has(file)) continue
    seen.add(file)
    if (underPrototype(root, file)) {
      found.push(`the import graph reaches ${path.relative(root, file)}`)
      continue
    }
    const { resolved, missing } = relativeImports(file)
    for (const m of missing) found.push(`unresolvable relative import: ${m}`)
    queue.push(...resolved)
  }
  return found
}

/** The whole scan over a tree rooted at `root`; empty means isolated. */
export function isolationFindings(root: string): string[] {
  const files = benchFiles(root)
  const entries = files.filter((f) => f.endsWith(".ts"))
  return [...files.flatMap((f) => textFindings(root, f)), ...graphFindings(root, entries)]
}

describe("the bench is isolated from the box version", () => {
  test("no bench file, of any type, names a prototype path outside a comment, and no import chain from the bench reaches one", () => {
    expect(benchFiles(ROOT).length).toBeGreaterThan(40)
    expect(isolationFindings(ROOT)).toEqual([])
  })
})

describe("negative control: the real scan, over a scratch tree holding one planted violation of each kind", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "bench-isolation-"))
  afterAll(() => fs.rmSync(scratch, { recursive: true, force: true }))
  const write = (rel: string, text: string): void => {
    const full = path.join(scratch, rel)
    fs.mkdirSync(path.dirname(full), { recursive: true })
    fs.writeFileSync(full, text)
  }
  const bench = `circuits/${BENCH}`
  const proto = `circuits/${PROTO}`

  write(`${proto}/board.ts`, "export const x = 1\n")
  write(`${bench}/clean.ts`, `// transcribed from docs/${PROTO}/decisions.md\n/** see ${proto}/board.ts */\nexport const ok = 1\n`)
  write(`${bench}/direct-import.ts`, `import { x } from "../${PROTO}/board.ts"\nexport const y = x\n`)
  write(`${bench}/multi-line-import.ts`, `import {\n  x,\n} from\n  "../${PROTO}/board.ts"\nexport const z = x\n`)
  write(`${bench}/string-path.ts`, `const where = "drafted/${PROTO}/h.kicad_pcb"\n\n\n\nexport const read = (fs: { readFileSync(p: string): string }) => fs.readFileSync(where)\n`)
  write(`${bench}/boards-path.ts`, `export const p = "boards/${PROTO}/perfboard.json"\n`)
  write(`${bench}/data.json`, `{ "source": "docs/${PROTO}/decisions.md" }\n`)
  write(`${bench}/via-helper.ts`, `import { h } from "../shared/${"helper"}.ts"\nexport const v = h\n`)
  write("circuits/shared/helper.ts", `import { x } from "../${PROTO}/board.ts"\nexport const h = x\n`)

  const findings = isolationFindings(scratch)
  const reportedFor = (file: string): boolean => findings.some((f) => f.includes(file))

  test("the clean file, which only cites in comments, is not reported", () => {
    expect(reportedFor("clean.ts")).toBe(false)
  })
  test("an import is reported, on one line and across several", () => {
    expect(reportedFor("direct-import.ts")).toBe(true)
    expect(reportedFor("multi-line-import.ts")).toBe(true)
  })
  test("a string literal path is reported with no file read nearby, and a boards path too", () => {
    expect(reportedFor("string-path.ts")).toBe(true)
    expect(reportedFor("boards-path.ts")).toBe(true)
  })
  test("a non-.ts file is reported", () => {
    expect(reportedFor("data.json")).toBe(true)
  })
  test("a transitive import through a shared module is reported by the import graph", () => {
    expect(findings.some((f) => f.includes("the import graph reaches") && f.includes(`${proto}/board.ts`))).toBe(true)
    // via-helper.ts names no prototype path itself: only the graph can catch it
    expect(findings.filter((f) => f.startsWith(`${bench}/via-helper.ts`))).toEqual([])
  })
})
