/**
 * Where `make draw` gets a board's copperhead intent - one of exactly two
 * declared sources, never both and never a guess:
 *
 *   - `COMMITTED_INTENT` (`./draw-draft.ts`): an intent FILE already on disk
 *     from an earlier run. The Pultec boards' path - that circuit is
 *     schematic-authoritative, and its intents were transcribed by hand.
 *   - a `drawingIntent()` export on the circuit module the board's
 *     `perfboard.json` names: an intent GENERATED from the model
 *     (`./intent-from-network.ts`). The model-authoritative path.
 *
 * A board with both refuses: two declarations of one board's drawing input
 * are two places for one fact to be wrong. A board with neither refuses,
 * naming both, rather than inventing an intent.
 *
 * A generated intent is written to `derivedIntentPath` on every run, so the
 * file copperhead reads is the one this run derived - a derived artifact,
 * regenerated every run and never committed (`CLAUDE.md`).
 */
import fs from "node:fs"
import path from "node:path"
import type { PerfboardDeclaration } from "../perfboard/declaration.ts"
import { importCircuitModule } from "../perfboard/load.ts"
import { moduleRepoRoot } from "../perfboard/repo-root.ts"
import { COMMITTED_INTENT, parseIntent, type Intent } from "./draw-draft.ts"
import type { DrawingPage } from "./drawing-pages.ts"

export type DrawIntent = {
  readonly source: "committed" | "override" | "derived"
  readonly path: string
  readonly intent: Intent
}

export type DrawIntentResolution = DrawIntent | { readonly refusal: string }

export async function resolveDrawIntent(opts: {
  readonly board: string
  readonly declaration: PerfboardDeclaration
  /** Test-only: draft from this file, bypassing both sources. */
  readonly override: string | undefined
  readonly derivedIntentPath: string
  /** Test-only: replaces COMMITTED_INTENT. */
  readonly committed?: Readonly<Record<string, string>>
}): Promise<DrawIntentResolution> {
  if (opts.override !== undefined) {
    const abs = path.resolve(opts.override)
    if (!fs.existsSync(abs)) return { refusal: `--intent override ${opts.override} does not exist.` }
    return { source: "override", path: abs, intent: parseIntent(abs) }
  }

  const registry = opts.committed ?? COMMITTED_INTENT
  const committed = registry[opts.board]
  const module = await importCircuitModule(opts.declaration)
  const exported = module["drawingIntent"]
  const circuit = opts.declaration.circuitPath

  if (committed !== undefined && exported !== undefined) {
    return {
      refusal:
        `${opts.board} declares a copperhead intent from both sources: COMMITTED_INTENT in ` +
        `tools/draught/draw-draft.ts names ${committed}, and ${circuit} exports drawingIntent. A board ` +
        "with both refuses: two declarations of one board's drawing input are two places for one fact " +
        "to be wrong - remove one. A model-authoritative circuit keeps the export; a " +
        "schematic-authoritative one keeps the committed file.",
    }
  }

  if (committed !== undefined) {
    const abs = path.join(moduleRepoRoot(), committed)
    return { source: "committed", path: abs, intent: parseIntent(abs) }
  }

  if (exported === undefined) {
    const known = Object.keys(registry).sort().join(", ")
    return {
      refusal:
        `no copperhead intent is declared for board "${opts.board}". Either add it to COMMITTED_INTENT in ` +
        `tools/draught/draw-draft.ts, pointing at a committed intent file (boards with one: [${known}]), ` +
        `or export drawingIntent() from ${circuit}, generated from the model by ` +
        "tools/draught/intent-from-network.ts. Neither is guessed.",
    }
  }
  if (typeof exported !== "function") {
    return { refusal: `${circuit} exports drawingIntent as a ${typeof exported}, not a function returning an intent.` }
  }

  const generated: unknown = exported()
  fs.mkdirSync(path.dirname(opts.derivedIntentPath), { recursive: true })
  fs.writeFileSync(opts.derivedIntentPath, JSON.stringify(generated, null, 2) + "\n")
  return { source: "derived", path: opts.derivedIntentPath, intent: parseIntent(opts.derivedIntentPath) }
}

/**
 * The project symbol libraries a board's drawing needs (spec C4), read from the board's circuit
 * module: an exported `PROJECT_SYMBOL_LIBRARY`, the absolute path of a committed `.kicad_sym`, or an
 * exported `PROJECT_SYMBOL_LIBRARIES`, a list of such paths, possibly empty (`projectSymbolLibrariesOf`
 * below says which refuse). A module that exports neither needs none, and the draft runs exactly as
 * it does for every stock-symbol board. `draftWithCopperhead` names each library, in order, in the
 * draft's `sym-lib-table`.
 *
 * Read from the module, never written here: which library a circuit draws from is a fact about
 * the circuit, so this file holds no path of its own.
 */
export async function projectSymbolLibrariesFor(declaration: PerfboardDeclaration): Promise<readonly string[]> {
  return projectSymbolLibrariesOf(await importCircuitModule(declaration), declaration.circuitPath)
}

/** One exported library path, checked: absolute, a `.kicad_sym`, on disk. */
function checkedLibrary(exported: unknown, circuit: string, name: string): string {
  if (typeof exported !== "string") {
    throw new Error(`${circuit} exports ${name} as a ${typeof exported}; it must be the absolute path of a .kicad_sym.`)
  }
  if (!path.isAbsolute(exported) || !exported.endsWith(".kicad_sym")) {
    throw new Error(`${circuit} exports ${name} "${exported}", which is not an absolute path to a .kicad_sym.`)
  }
  if (!fs.existsSync(exported)) {
    throw new Error(`${circuit} exports ${name} "${exported}", which does not exist; the drawing names symbols in it.`)
  }
  return exported
}

/**
 * The project symbol libraries a loaded circuit module declares (design change C4): its
 * `PROJECT_SYMBOL_LIBRARY`, one absolute path, or its `PROJECT_SYMBOL_LIBRARIES`, a non-empty list of
 * them in the order the draft's `sym-lib-table` names them (a circuit drawing from two libraries, as
 * the h7 Seed bench's reused pedal parts and its own junctions do; CR-BENCH-JUNCTION-SYMBOLS). Both
 * exported refuses: two declarations of one fact. Two libraries with one file stem refuse, because the
 * stem is the nickname a lib id names and one would shadow the other. Neither exported is `[]`, and so
 * is an explicitly empty `PROJECT_SYMBOL_LIBRARIES` (h7 Seed stack plan 2, decision 10): a statement that
 * the circuit draws from no project library, which the page tools accept where they refuse a module
 * exporting neither name (`boardSymbolLibraries`, draughting/pages/board.ts).
 *
 * Shared by `make draw` (`projectSymbolLibrariesFor`) and the page tools (`draughting/pages/board.ts`),
 * so the two never read a circuit's libraries differently.
 */
export function projectSymbolLibrariesOf(module: Readonly<Record<string, unknown>>, circuit: string): readonly string[] {
  const one = module["PROJECT_SYMBOL_LIBRARY"]
  const several = module["PROJECT_SYMBOL_LIBRARIES"]
  if (one !== undefined && several !== undefined) {
    throw new Error(
      `${circuit} exports both PROJECT_SYMBOL_LIBRARY and PROJECT_SYMBOL_LIBRARIES; export one: a single library as the first, ` +
        "or every library as the second. Not resolved by merging, because two declarations of one circuit's libraries are two places for it to be wrong.",
    )
  }
  if (one !== undefined) return [checkedLibrary(one, circuit, "PROJECT_SYMBOL_LIBRARY")]
  if (several === undefined) return []
  if (!Array.isArray(several)) {
    throw new Error(`${circuit} exports PROJECT_SYMBOL_LIBRARIES as a ${typeof several}, not an array of absolute .kicad_sym paths.`)
  }
  const libraries = several.map((entry: unknown, i) => checkedLibrary(entry, circuit, `PROJECT_SYMBOL_LIBRARIES[${i}]`))
  const seen = new Map<string, string>()
  for (const library of libraries) {
    const nickname = path.basename(library, ".kicad_sym")
    const earlier = seen.get(nickname)
    if (earlier !== undefined) {
      throw new Error(
        `${circuit} exports PROJECT_SYMBOL_LIBRARIES where ${earlier} and ${library} share the nickname "${nickname}"; ` +
          "a lib id names its library by that nickname, so one would shadow the other.",
      )
    }
    seen.set(nickname, library)
  }
  return libraries
}

/**
 * A MULTI-PAGE board's pages (design change C3), read from its circuit module's `drawingPages()`
 * export - never guessed from its declaration or its files. `undefined` when the module exports
 * none: the board is one page, and resolves through `resolveDrawIntent` exactly as before.
 *
 * A module exporting `drawingPages` beside `drawingIntent`, or a board also named in
 * `COMMITTED_INTENT`, refuses for the reason `resolveDrawIntent` refuses two sources: two
 * declarations of one board's drawing are two places for one fact to be wrong. A test-only intent
 * override refuses too - it names one sheet, and a multi-page board has several.
 */
export async function resolveDrawingPages(opts: {
  readonly board: string
  readonly declaration: PerfboardDeclaration
  readonly override: string | undefined
  readonly committed?: Readonly<Record<string, string>>
}): Promise<{ readonly pages: readonly DrawingPage[] } | { readonly refusal: string } | undefined> {
  // Known limitation (H7 module plan, Task 5 review): the circuit module is imported even on the
  // test-only `--intent` override path, which then refuses for a multi-page board. The import is
  // wasted work there, not a wrong answer; the refusal still names the reason.
  const module = await importCircuitModule(opts.declaration)
  const exported = module["drawingPages"]
  if (exported === undefined) return undefined
  const circuit = opts.declaration.circuitPath
  const others = [
    ...(module["drawingIntent"] !== undefined ? [`${circuit} also exports drawingIntent`] : []),
    ...((opts.committed ?? COMMITTED_INTENT)[opts.board] !== undefined ? ["COMMITTED_INTENT in tools/draught/draw-draft.ts names it"] : []),
    ...(opts.override !== undefined ? [`an intent override (${opts.override}) was given`] : []),
  ]
  if (others.length > 0) {
    return {
      refusal:
        `${opts.board} declares a multi-page drawing (${circuit} exports drawingPages) and ${others.join(", and ")}. ` +
        "Two declarations of one board's drawing are two places for one fact to be wrong: a multi-page board " +
        "exports drawingPages() and nothing else.",
    }
  }
  if (typeof exported !== "function") {
    return { refusal: `${circuit} exports drawingPages as a ${typeof exported}, not a function returning the pages.` }
  }
  const pages: unknown = exported()
  if (!Array.isArray(pages) || pages.length === 0 || !pages.every(isDrawingPage)) {
    return {
      refusal:
        `${circuit}'s drawingPages() did not return a non-empty array of { block, intent, ports } - build it with ` +
        "drawingPagesFromNetwork (tools/draught/drawing-pages.ts).",
    }
  }
  return { pages }
}

// Known limitation (H7 module plan, Task 5 review): a second DrawingPage shape guard, `isPage`, lives in
// tools/draught/hierarchical-labels.ts and checks less (keys only). Consolidate the two when either is next touched.
function isDrawingPage(value: unknown): value is DrawingPage {
  if (typeof value !== "object" || value === null) return false
  const block: unknown = Reflect.get(value, "block")
  const intent: unknown = Reflect.get(value, "intent")
  const ports: unknown = Reflect.get(value, "ports")
  return typeof block === "string" && typeof intent === "object" && intent !== null && Array.isArray(ports)
}
