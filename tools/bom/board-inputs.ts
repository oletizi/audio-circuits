/**
 * What `make bom` and `bom select` both read about one board before they look at its bom.json: the
 * circuit (imported ONCE, so the network, DESIGNATORS, PIN_NUMBERS and the conditions all come from
 * one import), its operating conditions, its declared requirements - held to their review record,
 * `boards/<board>/requirements-review.json` (spec Settled 4) - the lines those requirements derive,
 * and the shared catalog.
 *
 * `bomConditions` and `bomRequirements` come from the same module: the declaration's `bomConditions`
 * module when it names one, else the circuit module. Requirements that no longer match their review
 * refuse here, before any line is derived from them (Review Focus 1).
 */
import nodeFs from "node:fs"
import path from "node:path"
import type { Network } from "../../lib/model/types.ts"
import { loadCatalog, type CatalogEntry } from "./catalog.ts"
import { declaredBomConditions, highestRailVolts, type BomConditions, type SimulatedBomConditions } from "./conditions.ts"
import { resistorDissipation } from "./dissipation.ts"
import { localDate } from "./local-date.ts"
import { deriveRequiredNeeds, nothingToBuy } from "./needs.ts"
import { railBoundResistorWatts } from "./rail-bound.ts"
import { checkRequirementsReview } from "./requirements-review.ts"
import { declaredRequirements, type BoardRequirements } from "./requirements.ts"
import type { NothingToBuy, RequiredLine } from "./types.ts"
import { boardCircuitFrom } from "../perfboard/board-circuit.ts"
import { assertDesignators, assertPinNumbers } from "../perfboard/circuit-exports.ts"
import { boardName, type PerfboardDeclaration } from "../perfboard/declaration.ts"
import { circuitFromModule, importCircuitModule, importDeclaredModule } from "../perfboard/load.ts"
import { moduleRepoRoot } from "../perfboard/repo-root.ts"

export interface BomFs {
  readonly exists: (file: string) => boolean
  readonly readText: (file: string) => string
  readonly writeText: (file: string, text: string) => void
  readonly remove: (file: string) => void
}

export const REAL_BOM_FS: BomFs = {
  exists: (file) => nodeFs.existsSync(file),
  readText: (file) => nodeFs.readFileSync(file, "utf8"),
  writeText: (file, text) => nodeFs.writeFileSync(file, text),
  remove: (file) => nodeFs.rmSync(file),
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
  /** Today as "YYYY-MM-DD"; injected so tests do not depend on the clock. */
  readonly today?: () => string
  readonly repoRoot?: string
  /** Injected so set tests (tools/bom/run-set.ts) need no member perfboard.json on disk.
   * Called only for a set's members, with the member's perfboard.json path. */
  readonly loadDeclaration?: (file: string) => PerfboardDeclaration
  /** Every bom-set.json under the repository root, as absolute sorted paths (tools/bom/membership.ts).
   * Injected so tests walk no real directory; by default the walk `make check` finds sets with. */
  readonly discoverSets?: (repoRoot: string) => readonly string[]
}

export interface BoardInputs {
  readonly name: string
  readonly conditions: BomConditions
  readonly requirements: BoardRequirements
  /** The module `bomRequirements` came from, named in refusals. */
  readonly where: string
  readonly lines: readonly RequiredLine[]
  readonly nothingToBuy: readonly NothingToBuy[]
  readonly catalog: ReadonlyMap<string, CatalogEntry>
  readonly today: string
  /** Whether a repo-relative path exists (a simulation record an envelope check names). */
  readonly exists: (repoPath: string) => boolean
}

/** The module the board's conditions and requirements are declared in, with its path for refusals.
 * Declaring a `bomConditions` module AND exporting `bomConditions` from the circuit is refused
 * rather than resolved: two places for one fact is a question about which binds. */
async function declarationsModule(
  declaration: PerfboardDeclaration, circuitModule: Readonly<Record<string, unknown>>, deps: BomDeps,
): Promise<{ readonly module: Readonly<Record<string, unknown>>; readonly where: string }> {
  const conditionsPath = declaration.bomConditionsPath
  if (conditionsPath === undefined) return { module: circuitModule, where: declaration.circuitPath }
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
  return { module: await importConditions(conditionsPath, declaration), where: conditionsPath }
}

export async function loadBoardInputs(declaration: PerfboardDeclaration, deps: BomDeps): Promise<BoardInputs> {
  const fs = deps.fs ?? REAL_BOM_FS
  const repoRoot = deps.repoRoot ?? moduleRepoRoot()
  const resolve = (file: string): string => (path.isAbsolute(file) ? file : path.join(repoRoot, file))
  const exists = (repoPath: string): boolean => fs.exists(resolve(repoPath))

  const module = await (deps.importModule ?? importCircuitModule)(declaration)
  const network = circuitFromModule(module, declaration)
  const circuit = boardCircuitFrom(
    network,
    assertDesignators(module["DESIGNATORS"], declaration),
    assertPinNumbers(module["PIN_NUMBERS"], declaration),
  )
  const declared = await declarationsModule(declaration, module, deps)
  const conditions = await declaredBomConditions(declared.module, declared.where)
  const requirements = await declaredRequirements(declared.module, declared.where)
  const reviewFile = path.join(path.relative(repoRoot, declaration.dir), "requirements-review.json")
  checkRequirementsReview(requirements, reviewFile, { exists, readText: (file) => fs.readText(resolve(file)) })

  // The two arms of BomConditions, and the ONE place that chooses between them: a rail-bound board
  // bounds its resistor dissipation arithmetically (tools/bom/rail-bound.ts) and runs no simulation.
  const dissipation = conditions.railBound === undefined
    ? await (deps.dissipation ?? resistorDissipation)(network, conditions)
    : railBoundResistorWatts(network, conditions.railBound, declared.where)
  const lines = deriveRequiredNeeds(circuit, highestRailVolts(conditions), dissipation, requirements, declared.where)

  const catalog = (deps.loadCatalog ?? loadCatalog)(path.join(repoRoot, "parts"))
  const today = (deps.today ?? (() => localDate(new Date())))()
  return {
    name: boardName(declaration), conditions, requirements, where: declared.where, lines,
    nothingToBuy: nothingToBuy(circuit), catalog, today, exists,
  }
}
