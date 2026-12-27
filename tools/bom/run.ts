/**
 * The `bom` command and the `check` hook: derive what a board needs, compare it
 * with the board's `bom.json` and the shared catalog, and either write `BOM.md`
 * and its upload files (`runBom`) or compare fresh renderings with the committed ones
 * (`checkBoardBom`).
 *
 * WHAT IT READS: the board's circuit module (imported ONCE, so the network,
 * DESIGNATORS, PIN_NUMBERS and bomConditions all come from one import), the
 * board's `bom.json`, and every `<repo>/parts/*.json`. A board whose
 * `perfboard.json` names a `bomConditions` module reads its conditions from that
 * module instead (`boardConditions` below).
 *
 * WHAT IT WRITES: `runBom` writes the board's `BOM.md` and its supplier upload files
 * (tools/bom/upload.ts; a known upload file the order no longer needs is removed), and
 * nothing else. It never
 * edits `bom.json` or the catalog - a choice is made by a person or by the
 * researcher agent, never here. `checkBoardBom` writes nothing at all.
 *
 * Today's date matters only for which prices are reported stale, on the console;
 * `BOM.md` carries no date (tools/bom/render.ts), so `check` can compare it.
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md ("The command")
 */
import nodeFs from "node:fs"
import path from "node:path"
import type { Network } from "../../lib/model/types.ts"
import { staleArtifacts, writeArtifacts } from "./artifacts.ts"
import { parseBoardBom, type BoardBom } from "./board-bom.ts"
import { buyItems, planBuys } from "./bulk.ts"
import { loadCatalog, type CatalogEntry } from "./catalog.ts"
import { declaredBomConditions, highestRailVolts, type BomConditions, type SimulatedBomConditions } from "./conditions.ts"
import { resistorDissipation } from "./dissipation.ts"
import { localDate } from "./local-date.ts"
import { deriveNeeds, nothingToBuy } from "./needs.ts"
import { railBoundResistorWatts } from "./rail-bound.ts"
import { renderBomMarkdown } from "./render.ts"
import type { BomLine, NothingToBuy } from "./types.ts"
import { checkAllowances, compareBom, isComplete, reportText, type BomReport } from "./report.ts"
import { checkSubstitutions } from "./substitution.ts"
import { boardUploadGate, boardUploadItems, gatedUploadFiles, withheldOutput, type UploadGate } from "./upload.ts"
import { boardCircuitFrom } from "../perfboard/board-circuit.ts"
import { assertDesignators, assertPinNumbers } from "../perfboard/circuit-exports.ts"
import { boardName, type PerfboardDeclaration } from "../perfboard/declaration.ts"
import { circuitFromModule, importCircuitModule, importDeclaredModule } from "../perfboard/load.ts"
import { moduleRepoRoot } from "../perfboard/repo-root.ts"

/** A price whose `checked` date is more than this many days old is reported stale. */
export const STALE_PRICE_DAYS = 45

/** What a board's `bom.json` must hold at minimum; quoted in the refusal. */
export const MINIMAL_BOM_JSON =
  '{ "purchasing": { "mode": "prototype", "shrinkage": 0.1, "stockQuantity": 100, "maxStockUnitPrice": 0.15, "maxStockOverage": 0.5 }, "lines": {}, "extras": [] }'

export interface BomFs {
  readonly exists: (file: string) => boolean
  readonly readText: (file: string) => string
  readonly writeText: (file: string, text: string) => void
  readonly remove: (file: string) => void
}

export interface BomDeps {
  readonly fs?: BomFs
  /** Injected so tests need no circuit module on disk. */
  readonly importModule?: (declaration: PerfboardDeclaration) => Promise<Readonly<Record<string, unknown>>>
  /** Injected so tests need no `bomConditions` module on disk. Called only for a board
   * whose declaration names one, with that module's absolute path. */
  readonly importConditionsModule?: (
    file: string,
    declaration: PerfboardDeclaration,
  ) => Promise<Readonly<Record<string, unknown>>>
  /** Injected so tests run no operating-point simulation. The simulated arm only: a
   * rail-bound board has no simulation to stand in for, and its check is the point. */
  readonly dissipation?: (
    network: Network,
    conditions: SimulatedBomConditions,
  ) => Promise<ReadonlyMap<string, number>>
  /** Injected so tests read no real `parts/` directory. */
  readonly loadCatalog?: (dir: string) => ReadonlyMap<string, CatalogEntry>
  /** Today as "YYYY-MM-DD"; injected so staleness tests do not depend on the clock. */
  readonly today?: () => string
  readonly repoRoot?: string
  /** Injected so set tests (tools/bom/run-set.ts) need no member perfboard.json on disk.
   * Called only for a set's members, with the member's perfboard.json path. */
  readonly loadDeclaration?: (file: string) => PerfboardDeclaration
}

export const REAL_BOM_FS: BomFs = {
  exists: (file) => nodeFs.existsSync(file),
  readText: (file) => nodeFs.readFileSync(file, "utf8"),
  writeText: (file, text) => nodeFs.writeFileSync(file, text),
  remove: (file) => nodeFs.rmSync(file),
}

export function bomJsonPath(declaration: PerfboardDeclaration): string {
  return path.join(declaration.dir, "bom.json")
}

/** One board as `make bom` evaluates it: what it needs, what it chose, and its rendering. */
export interface Evaluation {
  readonly conditions: BomConditions
  readonly report: BomReport
  readonly markdown: string
  readonly lines: readonly BomLine[]
  readonly bom: BoardBom
  readonly catalog: ReadonlyMap<string, CatalogEntry>
  readonly nothingToBuy: readonly NothingToBuy[]
  /** Supplier upload file name -> CSV text (tools/bom/upload.ts). */
  readonly uploads: ReadonlyMap<string, string>
  readonly uploadGate: UploadGate
}

function readBoardBom(file: string, fs: BomFs) {
  const text = fs.readText(file)
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`${file}: could not parse as JSON: ${detail}`)
  }
  return parseBoardBom(json, file)
}

/**
 * The board's operating conditions: from the circuit module, or - when the declaration
 * names one - from its `bomConditions` module, whose path every refusal then names.
 *
 * Declaring the module AND exporting `bomConditions` from the circuit is refused rather
 * than resolved: two places for one fact is a question about which binds, and picking
 * either would be a guess the next edit to the other silently contradicts.
 */
async function boardConditions(
  declaration: PerfboardDeclaration,
  circuitModule: Readonly<Record<string, unknown>>,
  deps: BomDeps,
): Promise<BomConditions> {
  const conditionsPath = declaration.bomConditionsPath
  if (conditionsPath === undefined) return declaredBomConditions(circuitModule, declaration.circuitPath)
  if (circuitModule["bomConditions"] !== undefined) {
    throw new Error(
      `${declaration.file}: declares a bomConditions module at ${conditionsPath}, and the circuit ` +
        `module ${declaration.circuitPath} exports "bomConditions" too, so the board's operating ` +
        "conditions are in both places and nothing decides which binds. Keep exactly one: remove " +
        '"bomConditions" from perfboard.json, or remove the export from the circuit module.',
    )
  }
  const importConditions = deps.importConditionsModule
    ?? ((file: string, board: PerfboardDeclaration) => importDeclaredModule(file, "the bomConditions module", board))
  return declaredBomConditions(await importConditions(conditionsPath, declaration), conditionsPath)
}

export async function evaluate(declaration: PerfboardDeclaration, deps: BomDeps): Promise<Evaluation> {
  const fs = deps.fs ?? REAL_BOM_FS
  const bomFile = bomJsonPath(declaration)
  if (!fs.exists(bomFile)) {
    throw new Error(
      `${bomFile}: this board has no bom.json, so there is nothing to compare its needs with. ` +
        `Create it with at least: ${MINIMAL_BOM_JSON}`,
    )
  }
  const bom = readBoardBom(bomFile, fs)

  const module = await (deps.importModule ?? importCircuitModule)(declaration)
  const network = circuitFromModule(module, declaration)
  const circuit = boardCircuitFrom(
    network,
    assertDesignators(module["DESIGNATORS"], declaration),
    assertPinNumbers(module["PIN_NUMBERS"], declaration),
  )
  const conditions = await boardConditions(declaration, module, deps)
  // The two arms of BomConditions, and the ONE place that chooses between them. A board
  // declaring `railBound` has its resistor dissipation bounded arithmetically by its rail
  // (tools/bom/rail-bound.ts) and runs no simulation; every other board is simulated
  // exactly as before. `deps.dissipation` injects a stub for the simulated path only -
  // the rail-bound path has no simulation to stand in for.
  const dissipation = conditions.railBound === undefined
    ? await (deps.dissipation ?? resistorDissipation)(network, conditions)
    : railBoundResistorWatts(network, conditions.railBound, declaration.bomConditionsPath ?? declaration.circuitPath)
  const lines = deriveNeeds(circuit, highestRailVolts(conditions), dissipation)

  const catalogDir = path.join(deps.repoRoot ?? moduleRepoRoot(), "parts")
  const catalog = (deps.loadCatalog ?? loadCatalog)(catalogDir)
  const today = (deps.today ?? (() => localDate(new Date())))()

  const noPart = nothingToBuy(circuit)
  checkAllowances(lines, bom, bomFile)
  checkSubstitutions(lines, bom, bomFile)
  const report = compareBom(lines, bom, catalog, today, STALE_PRICE_DAYS)
  const uploadGate = boardUploadGate(report)
  const items = boardUploadItems(boardName(declaration), buyItems(lines, bom, catalog))
  const uploads = gatedUploadFiles(items, planBuys(items, bom.purchasing), uploadGate)
  return {
    conditions,
    report,
    markdown: renderBomMarkdown({
      boardName: boardName(declaration), conditions: conditions.description, lines, bom, catalog,
      nothingToBuy: noPart, uploadGate,
    }),
    lines, bom, catalog, nothingToBuy: noPart, uploads, uploadGate,
  }
}

export interface BomRun {
  /** 0 when the list is complete, 1 when anything is unchosen, removed, unmet or unknown. */
  readonly exitCode: 0 | 1
  readonly output: string
}

/**
 * Compare, report and rewrite `BOM.md`. `BOM.md` is written whether or not the list is
 * complete, so an incomplete list is visible in the file as well as in the exit code. The
 * upload files are written only for a complete list (tools/bom/upload.ts), and any left
 * from before are removed otherwise.
 * Throws (writing nothing) for a board with no `bom.json`.
 */
export async function runBom(declaration: PerfboardDeclaration, deps: BomDeps = {}): Promise<BomRun> {
  const { conditions, report, markdown, uploads, uploadGate } = await evaluate(declaration, deps)
  const written = writeArtifacts(declaration.dir, markdown, uploads, deps.fs ?? REAL_BOM_FS)
  return {
    exitCode: isComplete(report) ? 0 : 1,
    output: [
      `Conditions: ${conditions.description}`, "", reportText(report), "", ...withheldOutput(uploadGate),
      ...written.map((file) => `wrote ${file}`),
    ].join("\n"),
  }
}

export type BomCheck =
  | { readonly applies: false }
  | { readonly applies: true; readonly ok: boolean; readonly report: string }

/**
 * The `check` hook. A board with no `bom.json` is untouched. Otherwise it fails when
 * the committed `BOM.md` or an upload file is missing or differs from a fresh in-memory
 * rendering (or an upload file the order no longer needs is still there), when
 * a chosen part no longer meets its line, or when a chosen catalog id does not exist
 * (such a part cannot meet its line). Unchosen lines and stale prices do not fail it:
 * those are `make bom`'s to report. Writes nothing.
 */
export async function checkBoardBom(declaration: PerfboardDeclaration, deps: BomDeps = {}): Promise<BomCheck> {
  const fs = deps.fs ?? REAL_BOM_FS
  if (!fs.exists(bomJsonPath(declaration))) return { applies: false }

  const { report, markdown, uploads } = await evaluate(declaration, deps)
  const problems: string[] = [...staleArtifacts(declaration.dir, markdown, uploads, fs)]
  for (const item of report.unmet) {
    const fields = item.misfits.map((misfit) => `${misfit.field}: needed ${misfit.needed}, found ${misfit.found}`)
    problems.push(`${item.line.key}: "${item.part}" no longer meets its line (${fields.join("; ")}).`)
  }
  for (const id of report.unknownParts) {
    problems.push(`bom.json names catalog id "${id}", which does not exist in parts/.`)
  }
  return { applies: true, ok: problems.length === 0, report: problems.join("\n") }
}
