/**
 * The `bom` command and the `check` hook: derive what a board needs from its declared requirements,
 * re-derive the order its bom.json's recorded picks make, and either write `BOM.md` and its upload
 * files (`runBom`) or compare fresh renderings with the committed ones (`checkBoardBom`).
 *
 * WHAT IT READS: the board's circuit, conditions and requirements (tools/bom/board-inputs.ts), the
 * board's `bom.json`, and every `<repo>/parts/*.json`.
 *
 * WHAT IT WRITES: `runBom` writes the board's `BOM.md` and its supplier upload files
 * (tools/bom/upload.ts; a known upload file the order no longer needs is removed), and nothing
 * else. It never writes `bom.json` or the catalog and never touches the network: a pick is made by
 * `bom select` (tools/bom/select.ts) or pinned by a person. `checkBoardBom` writes nothing at all.
 *
 * Each prints when select last ran its live check, and whether the same search, offline, now finds
 * cheaper qualifying parts in the catalog - without changing anything (tools/bom/order-notes.ts).
 * A member of a set whose picks the set's select chose (`chosenFor`; tools/bom/membership.ts) prints
 * neither, and its BOM.md states no search guarantee and no split figure of its own: those belong to
 * the set's order, and its BOM.md and upload files are where they are stated (final review I2).
 *
 * Today's date matters only for which prices are reported stale, on the console;
 * `BOM.md` carries no date (tools/bom/render.ts), so `check` can compare it.
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md ("The command");
 * docs/superpowers/specs/2026-12-27-part-selection-design.md (Settled 1 and 3).
 */
import path from "node:path"
import { staleArtifacts, writeArtifacts } from "./artifacts.ts"
import { parseBoardBom, type BoardBom } from "./board-bom.ts"
import { loadBoardInputs, REAL_BOM_FS, type BoardInputs, type BomDeps, type BomFs } from "./board-inputs.ts"
import type { CatalogEntry } from "./catalog.ts"
import type { BomConditions } from "./conditions.ts"
import { chosenForSet } from "./membership.ts"
import { selectWouldRefuse } from "./select-preview.ts"
import { isRecord } from "../perfboard/guards.ts"
import { cheaperNote, liveCheckNote, offlineSitePlan, type CheaperInput, type OfflineSitePlan } from "./order-notes.ts"
import { pickedOrder, type PickedOrder } from "./picked.ts"
import { renderBomMarkdown } from "./render.ts"
import { flagRows, heightWaiver, orderSiteNotes } from "./render-selection.ts"
import { enforcedHeightMaxMm } from "./requirements.ts"
import { checkAllowances, compareBom, isComplete, reportText, unmetText, type BomReport } from "./report.ts"
import { selectionInputFromBom } from "./selection.ts"
import type { NothingToBuy, RequiredLine } from "./types.ts"
import { boardUploadGate, gatedUploadFiles, withheldOutput, type UploadGate } from "./upload.ts"
import type { PerfboardDeclaration } from "../perfboard/declaration.ts"

export { REAL_BOM_FS, type BomDeps, type BomFs } from "./board-inputs.ts"

/** A price whose `checked` date is more than this many days old is reported stale. */
export const STALE_PRICE_DAYS = 45

/** What a board's `bom.json` must hold at minimum; quoted in the refusal. */
export const MINIMAL_BOM_JSON =
  '{ "purchasing": { "mode": "prototype", "shrinkage": 0.1, "stockQuantity": 100, "maxStockUnitPrice": 0.15, "maxStockOverage": 0.5 }, "lines": {}, "extras": [] }'

export function bomJsonPath(declaration: PerfboardDeclaration): string {
  return path.join(declaration.dir, "bom.json")
}

/** One board as `make bom` evaluates it: what it needs, what it picked, and its rendering. */
export interface Evaluation {
  readonly conditions: BomConditions
  readonly inputs: BoardInputs
  readonly report: BomReport
  readonly markdown: string
  readonly lines: readonly RequiredLine[]
  readonly bom: BoardBom
  readonly catalog: ReadonlyMap<string, CatalogEntry>
  readonly nothingToBuy: readonly NothingToBuy[]
  /** The recorded picks priced as one order (tools/bom/picked.ts). */
  readonly order: PickedOrder
  /** Supplier upload file name -> CSV text (tools/bom/upload.ts). */
  readonly uploads: ReadonlyMap<string, string>
  readonly uploadGate: UploadGate
  /** The offline search select runs, with nothing struck (tools/bom/order-notes.ts). */
  readonly offline: OfflineSitePlan
  /** What the offline search was given, so the cheaper-parts note reads the same search. */
  readonly cheaper: CheaperInput
  /** The set whose select chose this board's picks (repo-relative), when one did. */
  readonly chosenFor?: string
}

export function readBoardBom(file: string, fs: BomFs): BoardBom {
  return parseBoardBom(readJson(file, fs), file)
}

export function readJson(file: string, fs: BomFs): unknown {
  const text = fs.readText(file)
  try {
    return JSON.parse(text)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`${file}: could not parse as JSON: ${detail}`)
  }
}

export function requireBomJson(declaration: PerfboardDeclaration, fs: BomFs): string {
  const bomFile = bomJsonPath(declaration)
  if (!fs.exists(bomFile)) {
    throw new Error(
      `${bomFile}: this board has no bom.json, so there is nothing to compare its needs with. ` +
        `Create it with at least: ${MINIMAL_BOM_JSON}`,
    )
  }
  return bomFile
}

/** Whether a bom.json still holds a line in the old string form, which only select rewrites. */
function holdsOldForm(raw: unknown): boolean {
  const lines = isRecord(raw) ? raw["lines"] : undefined
  return isRecord(lines) && Object.values(lines).some((pick) => typeof pick === "string")
}

/** The board's bom.json; a file select has not yet written is refused, naming any line select itself
 * would refuse for want of a candidate, so "run make select" does not send the reader the wrong way. */
async function readOrExplain(declaration: PerfboardDeclaration, bomFile: string, deps: BomDeps): Promise<BoardBom> {
  const raw = readJson(bomFile, deps.fs ?? REAL_BOM_FS)
  try {
    return parseBoardBom(raw, bomFile)
  } catch (error) {
    if (!holdsOldForm(raw)) throw error
    const more = selectWouldRefuse(raw, await loadBoardInputs(declaration, deps), bomFile)
    if (more.length === 0) throw error
    throw new Error([error instanceof Error ? error.message : String(error), ...more].join("\n"), { cause: error })
  }
}

export async function evaluate(declaration: PerfboardDeclaration, deps: BomDeps): Promise<Evaluation> {
  const fs = deps.fs ?? REAL_BOM_FS
  const bomFile = requireBomJson(declaration, fs)
  const bom = await readOrExplain(declaration, bomFile, deps)
  const inputs = await loadBoardInputs(declaration, deps)
  const { lines, catalog, name } = inputs

  checkAllowances(lines, bom, bomFile)
  const chosenFor = chosenForSet(bom, declaration.dir, bomFile, deps)
  const order = pickedOrder([{ board: name, lines, bom, catalog }], bom.purchasing, 1)
  const report = compareBom(lines, bom, catalog, {
    today: inputs.today, staleDays: STALE_PRICE_DAYS, bulkDecisions: order.cost.plan.decisions, exists: inputs.exists,
    heightMaxMm: enforcedHeightMaxMm(inputs.requirements),
  })
  const cheaper: CheaperInput = {
    inputs: [selectionInputFromBom(name, lines, inputs.requirements, bom, inputs.where)],
    catalog, exists: inputs.exists, purchasing: bom.purchasing, sets: 1, recorded: order, complete: isComplete(report),
    liveCheck: bom.liveCheck,
  }
  const offline: OfflineSitePlan = chosenFor === undefined
    ? offlineSitePlan(cheaper)
    : { ok: false, reason: `this board's parts were chosen for the order in ${chosenFor}, which is compared there` }
  const uploadGate = boardUploadGate(report, bom.liveCheck, chosenFor)
  const uploads = gatedUploadFiles(order.cost.parts.map((part) => part.item), order.cost.plan, uploadGate)
  return {
    conditions: inputs.conditions, inputs, report,
    markdown: renderBomMarkdown({
      boardName: name, conditions: inputs.conditions.description, lines, bom, catalog,
      nothingToBuy: inputs.nothingToBuy, uploadGate, order,
      boundDeclared: inputs.requirements.bodyHeightMaxMm !== undefined,
      selection: {
        liveCheck: bom.liveCheck, chosenFor, orderSite: orderSiteNotes({ order, offline, boards: [{ board: name, lines, bom, catalog }], purchasing: bom.purchasing, sets: 1 }),
        flags: flagRows([{ board: name, lines, bom, catalog, heightWaiver: heightWaiver(inputs.requirements) }], false, offline),
        operating: [{ board: name, operating: inputs.requirements.operating }],
      },
    }),
    lines, bom, catalog, nothingToBuy: inputs.nothingToBuy, order, uploads, uploadGate, offline, cheaper,
    ...(chosenFor === undefined ? {} : { chosenFor }),
  }
}

/** The live-check and cheaper-parts lines for one board's evaluation (tools/bom/order-notes.ts). */
function orderNotes(evaluation: Evaluation): readonly string[] {
  if (evaluation.chosenFor !== undefined) {
    return [
      `parts chosen for the order in ${evaluation.chosenFor}: its live check, order site and cheaper-part comparison ` +
        `are reported by make bom there, and make select runs there`,
    ]
  }
  return [liveCheckNote(evaluation.bom.liveCheck), ...cheaperNote(evaluation.cheaper, evaluation.offline)]
}

export interface BomRun {
  /** 0 when the list is complete, 1 when anything is unpicked, removed, unmet or unknown. */
  readonly exitCode: 0 | 1
  readonly output: string
  /** Every file written, absolute. */
  readonly written: readonly string[]
}

/**
 * Compare, report and rewrite `BOM.md`. `BOM.md` is written whether or not the list is complete, so
 * an incomplete list is visible in the file as well as in the exit code. The upload files are written
 * only for a complete, live-checked list (tools/bom/upload.ts), and any left from before are removed
 * otherwise. Throws (writing nothing) for a board with no `bom.json`, or one in the old string form.
 */
export async function runBom(declaration: PerfboardDeclaration, deps: BomDeps = {}): Promise<BomRun> {
  const evaluation = await evaluate(declaration, deps)
  const { conditions, report, markdown, uploads, uploadGate } = evaluation
  const written = writeArtifacts(declaration.dir, markdown, uploads, deps.fs ?? REAL_BOM_FS)
  return {
    exitCode: isComplete(report) ? 0 : 1,
    output: [
      `Conditions: ${conditions.description}`, "", reportText(report), "", ...orderNotes(evaluation),
      ...withheldOutput(uploadGate), ...written.map((file) => `wrote ${file}`),
    ].join("\n"),
    written,
  }
}

export type BomCheck =
  | { readonly applies: false }
  | { readonly applies: true; readonly ok: boolean; readonly report: string; readonly notes: readonly string[] }

/**
 * The `check` hook. A board with no `bom.json` is untouched. Otherwise it fails when the committed
 * `BOM.md` or an upload file is missing or differs from a fresh in-memory rendering (or an upload
 * file the order no longer needs is still there), when a pick no longer fits or qualifies - naming
 * the line and, for a pin, its why - or when a picked catalog id does not exist. Unpicked lines and
 * stale prices do not fail it: those are `make bom`'s to report. Writes nothing.
 */
export async function checkBoardBom(declaration: PerfboardDeclaration, deps: BomDeps = {}): Promise<BomCheck> {
  const fs = deps.fs ?? REAL_BOM_FS
  if (!fs.exists(bomJsonPath(declaration))) return { applies: false }

  const evaluation = await evaluate(declaration, deps)
  const { report, markdown, uploads } = evaluation
  const problems: string[] = [...staleArtifacts(declaration.dir, markdown, uploads, fs)]
  for (const item of report.unmet) problems.push(`${unmetText(item)} - the pick no longer fits or qualifies.`)
  for (const item of report.unmetExtras) {
    problems.push(`extras[${item.index}] (${item.why}): "${item.part}" at ${item.site} no longer meets its requirement or qualifies.`)
  }
  for (const id of report.unknownParts) {
    problems.push(`bom.json names catalog id "${id}", which does not exist in parts/.`)
  }
  return { applies: true, ok: problems.length === 0, report: problems.join("\n"), notes: orderNotes(evaluation) }
}
