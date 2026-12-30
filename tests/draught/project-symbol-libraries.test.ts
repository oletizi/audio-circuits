/**
 * A circuit may draw from SEVERAL project symbol libraries (design change C4, generalised in the h7 Seed bench plan's
 * Task 5; CR-BENCH-JUNCTION-SYMBOLS left it open). A circuit module exports either `PROJECT_SYMBOL_LIBRARY`, one absolute
 * path, or `PROJECT_SYMBOL_LIBRARIES`, a list of them, never both. An explicitly empty list is accepted (h7 Seed stack plan
 * 2, decision 10); the page tools still refuse a module that exports neither name. `projectSymbolLibrariesFor` (make draw) and
 * `loadBoard` (the page tools) read the same export through `projectSymbolLibrariesOf`, and `libraryPin` resolves a
 * project lib id by its nickname, the file stem, among them.
 *
 * The bench is the first circuit with two: the h7-platform library (the reused pedal parts) and its own junction library,
 * `h7_seed_bench`. The single-export boards (the carrier, the pedal) are held to what they gave before.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { boardSymbolLibraries, loadBoard } from "../../draughting/pages/board.ts"
import { libraryPin } from "../../draughting/pages/cross-page-drivers.ts"
import { projectSymbolLibrariesFor } from "../../tools/draught/draw-intent.ts"
import { loadDeclaration } from "../../tools/perfboard/declaration.ts"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"

const ROOT = moduleRepoRoot()
const PLATFORM = path.join(ROOT, "circuits/h7-platform/h7-platform.kicad_sym")
const BENCH = path.join(ROOT, "circuits/h7-seed-bench/h7_seed_bench.kicad_sym")

/** A scratch circuit module with `source` as its text, and its declaration. */
function scratchDeclaration(source: string): { declaration: ReturnType<typeof loadDeclaration>; dir: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "project-libs-"))
  const circuit = path.join(dir, "circuit.ts")
  fs.writeFileSync(circuit, source)
  fs.writeFileSync(path.join(dir, "perfboard.json"), JSON.stringify({ kind: "pcb", circuit, export: "x" }))
  return { declaration: loadDeclaration(path.join(dir, "perfboard.json")), dir }
}

describe("make draw reads several project symbol libraries from the circuit module", () => {
  test("the bench, which exports PROJECT_SYMBOL_LIBRARIES, drafts with both of its libraries, in order", async () => {
    const bench = loadDeclaration(path.join(ROOT, "boards/h7-seed-bench/perfboard.json"))
    expect(await projectSymbolLibrariesFor(bench)).toEqual([PLATFORM, BENCH])
  })

  test("a single PROJECT_SYMBOL_LIBRARY still gives that one library (the carrier, unchanged)", async () => {
    const carrier = loadDeclaration(path.join(ROOT, "boards/h7-carrier/perfboard.json"))
    expect(await projectSymbolLibrariesFor(carrier)).toEqual([PLATFORM])
  })

  const refusals: ReadonlyArray<readonly [string, string, RegExp]> = [
    ["both exports", `export const PROJECT_SYMBOL_LIBRARY = ${JSON.stringify(PLATFORM)}\nexport const PROJECT_SYMBOL_LIBRARIES = [${JSON.stringify(BENCH)}]\n`, /both PROJECT_SYMBOL_LIBRARY and PROJECT_SYMBOL_LIBRARIES/],
    ["a list that is not an array", `export const PROJECT_SYMBOL_LIBRARIES = ${JSON.stringify(PLATFORM)}\n`, /not an array/],
    ["a relative path in the list", `export const PROJECT_SYMBOL_LIBRARIES = [${JSON.stringify(PLATFORM)}, "relative/lib.kicad_sym"]\n`, /not an absolute path/],
    ["a missing file in the list", `export const PROJECT_SYMBOL_LIBRARIES = [${JSON.stringify(path.join(ROOT, "no-such.kicad_sym"))}]\n`, /does not exist/],
    ["two libraries with one nickname", `export const PROJECT_SYMBOL_LIBRARIES = [${JSON.stringify(PLATFORM)}, ${JSON.stringify(PLATFORM)}]\n`, /share the nickname "h7-platform"/],
  ]
  test("an explicitly empty list gives no library (h7 Seed stack plan 2, decision 10)", async () => {
    const { declaration, dir } = scratchDeclaration("export const PROJECT_SYMBOL_LIBRARIES = []\n")
    try {
      expect(await projectSymbolLibrariesFor(declaration)).toEqual([])
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  for (const [what, source, message] of refusals) {
    test(`${what} refuses`, async () => {
      const { declaration, dir } = scratchDeclaration(source)
      try {
        await expect(projectSymbolLibrariesFor(declaration)).rejects.toThrow(message)
      } finally {
        fs.rmSync(dir, { recursive: true, force: true })
      }
    })
  }
})

describe("the page tools resolve a project symbol from whichever of the circuit's libraries its nickname names", () => {
  test("the bench board carries both libraries, and a junction pin resolves from its own library", async () => {
    const board = await loadBoard(path.join(ROOT, "drafted/h7-seed-bench/h7-seed-bench"))
    expect(board.projectSymbolLibraries).toEqual([PLATFORM, BENCH])
    expect(libraryPin(board, "h7_seed_bench:Junction_1x02_P2.54mm_9V-GND", "+9V")?.name).toBe("+9V")
    expect(libraryPin(board, "h7_seed_bench:Junction_1x02_P2.54mm_9V-GND", "1")).toBeUndefined()
    expect(libraryPin(board, "h7-platform:TPS7A2433DBV", "5")?.name).toBe("OUT")
  })

  test("decision 10: a module exporting PROJECT_SYMBOL_LIBRARIES = [] is accepted with no library; one exporting neither name is refused", () => {
    expect(boardSymbolLibraries({ PROJECT_SYMBOL_LIBRARIES: [] }, "scratch.ts")).toEqual([])
    expect(() => boardSymbolLibraries({}, "scratch.ts")).toThrow(/scratch.ts exports no PROJECT_SYMBOL_LIBRARY/)
    expect(boardSymbolLibraries({ PROJECT_SYMBOL_LIBRARY: PLATFORM }, "scratch.ts")).toEqual([PLATFORM])
  })

  test("the pedal, with one library, loads as before", async () => {
    const board = await loadBoard(path.join(ROOT, "drafted/h7-platform/h7-pedal"))
    expect(board.projectSymbolLibraries).toEqual([PLATFORM])
    expect(libraryPin(board, "h7-platform:TPS7A2433DBV", "5")?.name).toBe("OUT")
  })
})
