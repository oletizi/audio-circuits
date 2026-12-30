/**
 * Nothing but tools/suppliers/access/ may reach a supplier API (G388). This test reads every
 * git-tracked .ts file and fails on a bare call of the global fetch, a supplier API host outside
 * tests, or an import of the layer's send, sites or limiter modules from outside the layer and its tests.
 * The patterns are assembled from pieces so this file does not match its own rules.
 *
 * This checks SPELLINGS, not reachability: code that obtains a fetch some other way (an alias, a
 * re-export, a library's own client) is not seen here. The supplier-host rule is the backstop,
 * since a request to a supplier needs the host named somewhere outside the layer.
 */
import { describe, expect, test } from "bun:test"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"

interface SourceFile {
  readonly path: string
  readonly text: string
}

const LAYER_DIR = "tools/suppliers/access/"
const LAYER_TESTS_DIR = "tests/suppliers/access/"
const BARE_FETCH = /(?<![\w.$])fetch\s*\(/
const GLOBAL_FETCH = new RegExp("globalThis" + "\\." + "fetch")
const BUN_FETCH = new RegExp("Bun" + "\\." + "fetch\\s*\\(")
const HTTP_IMPORT = new RegExp("(?:from|import)\\s*\\(?\\s*[\"'](?:node:)?" + "https?" + "[\"']")
const API_HOST = new RegExp("api\\.(mouser|digikey)\\.com")
const INTERNAL_IMPORT = new RegExp("access/(send|sites|limiter)\\.ts")

export function directCalls(files: readonly SourceFile[]): string[] {
  const found: string[] = []
  for (const file of files) {
    if (file.path.startsWith(LAYER_DIR)) continue
    const inTests = file.path.startsWith("tests/")
    const mayImportInternals = file.path.startsWith(LAYER_TESTS_DIR)
    file.text.split("\n").forEach((line, index) => {
      const where = `${file.path}:${index + 1}`
      if (BUN_FETCH.test(line)) {
        found.push(`${where}: calls Bun's fetch; go through tools/suppliers/access/`)
      }
      if (HTTP_IMPORT.test(line)) {
        found.push(`${where}: imports an http or https module; go through tools/suppliers/access/`)
      }
      if (BARE_FETCH.test(line) || GLOBAL_FETCH.test(line)) {
        found.push(`${where}: calls the global fetch; go through tools/suppliers/access/`)
      }
      if (!inTests && API_HOST.test(line)) {
        found.push(`${where}: names a supplier API host; only tools/suppliers/access/ may`)
      }
      if (!mayImportInternals && /\bimport\b|\bfrom\b/.test(line) && INTERNAL_IMPORT.test(line)) {
        found.push(`${where}: imports the access layer's send, sites or limiter module; use access.ts`)
      }
    })
  }
  return found
}

function trackedTypeScript(): SourceFile[] {
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim()
  const listed = execFileSync("git", ["ls-files", "*.ts"], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  return listed.split("\n").filter((path) => path !== "").map((path) => ({
    path,
    text: readFileSync(join(root, path), "utf8"),
  }))
}

describe("no direct supplier calls", () => {
  test("the repository has no direct calls", () => {
    expect(directCalls(trackedTypeScript())).toEqual([])
  })

  test("a planted direct call is caught", () => {
    const planted: SourceFile[] = [
      { path: "tools/bom/planted-fetch.ts", text: "const r = await fetch" + "(url)\n" },
      { path: "tools/bom/planted-host.ts", text: "const u = \"https://api.mou" + "ser.com/x\"\n" },
      { path: "tools/bom/planted-import.ts", text: "import { x } from \"../suppliers/access/se" + "nd.ts\"\n" },
      { path: "tools/bom/planted-limiter.ts", text: "import { x } from \"../suppliers/access/lim" + "iter.ts\"\n" },
      { path: "tools/bom/planted-bun.ts", text: "const r = await Bun.fe" + "tch(url)\n" },
      { path: "tools/bom/planted-node-http.ts", text: "import { request } from \"node:ht" + "tp\"\n" },
      { path: "tools/bom/planted-node-https.ts", text: "import https from \"node:ht" + "tps\"\n" },
      { path: "tools/bom/planted-http.ts", text: "import { get } from 'ht" + "tp'\n" },
      { path: "tools/bom/planted-https.ts", text: "const h = await import(\"ht" + "tps\")\n" },
      { path: "tools/suppliers/access/inside.ts", text: "const r = await fetch" + "(url)\nimport http from \"node:ht" + "tp\"\n" },
      { path: "tests/suppliers/access/ok.ts", text: "import { x } from \"../../../tools/suppliers/access/si" + "tes.ts\"\n" },
    ]
    const lines = directCalls(planted)
    expect(lines).toHaveLength(9)
    const paths = lines.map((line) => line.split(":")[0])
    expect(paths).toEqual([
      "tools/bom/planted-fetch.ts",
      "tools/bom/planted-host.ts",
      "tools/bom/planted-import.ts",
      "tools/bom/planted-limiter.ts",
      "tools/bom/planted-bun.ts",
      "tools/bom/planted-node-http.ts",
      "tools/bom/planted-node-https.ts",
      "tools/bom/planted-http.ts",
      "tools/bom/planted-https.ts",
    ])
  })
})
