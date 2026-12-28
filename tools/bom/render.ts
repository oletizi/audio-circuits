/**
 * `BOM.md`: the shopping list, one markdown table per section (on the
 * board, off the board, extras), then a totals table per supplier and
 * currency, then - in prototype mode, when any `stock` part was considered for
 * a bulk buy - a "Bulk buys" note saying which were taken and which were not,
 * and why, then the "Upload files" section (tools/bom/upload.ts). Buy quantities come from the board-wide plan (tools/bom/bulk.ts). Committed, so it must be byte-for-byte deterministic for the
 * same inputs - the only date anywhere in it is each source's own
 * `checked` (Decisions; controller ruling,
 * .superpowers/sdd/2026-09-30-bom/task-4-brief.md).
 *
 * Every line's row states what it needs ("Needs", tools/bom/needs-text.ts),
 * picked or not. Its part columns are the recorded pick at its site, priced from the recorded order
 * (tools/bom/picked.ts) - the plan the upload files are written from, so the totals here are the sum
 * of the buys written. A part several lines share is bought once: its first line carries the buy and
 * the others say which line bought it. Rendering never dies on a part that cannot (yet) be bought:
 * an unpicked line renders its part columns as "not chosen", a picked id absent from the catalog as
 * "unknown part", and a pick at a site its entry has no source for says so - the report
 * (tools/bom/report.ts), not this file, is where those states are flagged as problems.
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md
 */
import type { NothingToBuy, RequiredLine } from "./types.ts"
import { excludedKeys, type BoardBom, type Extra } from "./board-bom.ts"
import type { CatalogEntry, Source } from "./catalog.ts"
import type { BuySuggestion } from "./quantity.ts"
import type { BulkDecision } from "./bulk.ts"
import { bulkDecisionText } from "./bulk-text.ts"
import { renderUploadNote, type UploadGate } from "./upload.ts"
import { sortLines } from "./ordering.ts"
import { needsText } from "./needs-text.ts"
import { ALLOWANCE_HEADER, allowanceCells } from "./allowance-text.ts"
import { pickedPart, type PickedOrder } from "./picked.ts"
import { requirementCell, selectionSections, type SelectionNotes } from "./render-selection.ts"

const NOT_CHOSEN = "not chosen"
const TABLE_HEADER = [
  "Designators", "Needs", "Requirement", "Qty", "Buy", "Description", "Manufacturer / MPN", "Links", "Unit price", "Line price",
] as const

const MICROS_PER_CURRENCY_UNIT = 1_000_000

export function escapeCell(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\n/g, "<br>")
}

/** Several per-source values in one cell, one per line, in the same order the
 * sources are listed in - so a viewer can match a "Links" line to the "Buy" /
 * "Unit price" / "Line price" line beside it. */
export function joinPerSource(cells: readonly string[]): string {
  return cells.length === 0 ? "-" : cells.join("<br>")
}

/** Two decimals, always - for a line price or a supplier's total. */
function formatAmount(amount: number): string {
  return amount.toFixed(2)
}

/** Two decimals ordinarily; up to four when the amount is under 0.10 (e.g. a
 * fraction-of-a-cent unit price, "0.012"), trimmed of trailing zeros beyond the
 * two that currency always shows. */
function formatUnitAmount(amount: number): string {
  if (amount >= 0.1) return formatAmount(amount)
  let text = amount.toFixed(4)
  while (text.endsWith("0") && !text.endsWith(".0")) {
    text = text.slice(0, -1)
  }
  return text
}

function formatMoney(amount: number, currency: string): string {
  return `${formatAmount(amount)} ${currency}`
}

function formatUnitPrice(amount: number, currency: string): string {
  return `${formatUnitAmount(amount)} ${currency}`
}

export function manufacturerCell(entry: CatalogEntry): string {
  if (entry.manufacturer !== undefined && entry.mpn !== undefined) return `${entry.manufacturer} ${entry.mpn}`
  if (entry.manufacturer !== undefined) return entry.manufacturer
  if (entry.mpn !== undefined) return entry.mpn
  return "-"
}

/** One supplier+currency running total - currencies are never added together (Decisions). */
export interface Total {
  readonly supplier: string
  readonly currency: string
  totalMicros: number
}

export function addToTotal(totals: Map<string, Total>, supplier: string, currency: string, amount: number): void {
  const key = `${supplier}\u0000${currency}`
  const micros = Math.round(amount * MICROS_PER_CURRENCY_UNIT)
  const existing = totals.get(key)
  if (existing === undefined) {
    totals.set(key, { supplier, currency, totalMicros: micros })
    return
  }
  existing.totalMicros += micros
}

export interface SourceCells {
  readonly link: string
  readonly buy: string
  readonly unit: string
  readonly line: string
  /** The line price to fold into this source's supplier+currency total. */
  readonly linePrice: number
}

/** One source's row-within-a-cell: its link (with its own `checked` date - the one
 * date `BOM.md` is allowed to carry), and its buy quantity and prices at the
 * planned quantity (tools/bom/bulk.ts). */
export function sourceCells(source: Source, suggestion: BuySuggestion): SourceCells {
  const link = `[${source.supplier} (${source.use})](${source.url}) (checked ${source.checked})`
  return {
    link,
    buy: String(suggestion.quantity),
    unit: formatUnitPrice(suggestion.unitPrice, source.currency),
    line: formatMoney(suggestion.linePrice, source.currency),
    linePrice: suggestion.linePrice,
  }
}

interface RenderedRow {
  readonly designators: string
  /** The line's requirement in plain words (`needsText`); "-" for an extra, which has no line. */
  readonly needs: string
  /** The line's requirement label and height-bound status; "-" for an extra. */
  readonly requirement: string
  readonly need: string
  readonly buy: string
  readonly description: string
  readonly manufacturer: string
  readonly links: string
  readonly unit: string
  readonly linePrice: string
}

function rowForUnchosen(label: readonly string[], needs: string, requirement: string, need: number): RenderedRow {
  return {
    designators: label.join(", "), needs, requirement, need: String(need),
    buy: NOT_CHOSEN, description: NOT_CHOSEN, manufacturer: NOT_CHOSEN, links: NOT_CHOSEN,
    unit: NOT_CHOSEN, linePrice: NOT_CHOSEN,
  }
}

function rowForUnknownPart(label: readonly string[], needs: string, requirement: string, need: number, partId: string): RenderedRow {
  const message = `unknown part "${partId}"`
  return {
    designators: label.join(", "), needs, requirement, need: String(need),
    buy: message, description: message, manufacturer: message, links: message,
    unit: message, linePrice: message,
  }
}

function rowForNoSource(label: readonly string[], needs: string, requirement: string, need: number, entry: CatalogEntry, site: string): RenderedRow {
  const message = `no ${site} source in ${entry.id}`
  return {
    designators: label.join(", "), needs, requirement, need: String(need),
    buy: message, description: entry.description, manufacturer: manufacturerCell(entry), links: message,
    unit: message, linePrice: message,
  }
}

/** A picked part's row. Its first line carries the part's buy from the recorded order; a later line
 * sharing the part says which line bought it, so the part is counted once in the totals. */
function rowForPicked(
  label: readonly string[], needs: string, requirement: string, need: number, pick: { readonly part: string; readonly site: string },
  context: RenderContext,
): RenderedRow {
  const entry = context.catalog.get(pick.part)
  if (entry === undefined) return rowForUnknownPart(label, needs, requirement, need, pick.part)
  const part = pickedPart(context.order, pick)
  const source = part?.entry.sources[0]
  if (part === undefined || source === undefined) return rowForNoSource(label, needs, requirement, need, entry, pick.site)
  const base = {
    designators: label.join(", "), needs, requirement, need: String(need), description: entry.description,
    manufacturer: manufacturerCell(entry),
  }
  const firstLabel = context.shown.get(part.entry.id)
  if (firstLabel !== undefined) {
    const shared = `bought with ${firstLabel} (this line needs ${need} of ${part.total})`
    return { ...base, buy: shared, links: shared, unit: shared, linePrice: shared }
  }
  context.shown.set(part.entry.id, label.join(", "))
  const cells = sourceCells(source, context.order.cost.plan.buy(part.item.id, 0))
  addToTotal(context.totals, source.supplier, source.currency, cells.linePrice)
  return { ...base, buy: cells.buy, links: cells.link, unit: cells.unit, linePrice: cells.line }
}

function renderTable(rows: readonly RenderedRow[]): string {
  const headerLine = `| ${TABLE_HEADER.join(" | ")} |`
  const separator = `| ${TABLE_HEADER.map(() => "---").join(" | ")} |`
  const body = rows.map((row) => {
    const cells = [
      row.designators, row.needs, row.requirement, row.need, row.buy, row.description, row.manufacturer, row.links, row.unit, row.linePrice,
    ]
    return `| ${cells.map(escapeCell).join(" | ")} |`
  })
  return [headerLine, separator, ...body].join("\n")
}

export function renderTotalsTable(totals: ReadonlyMap<string, Total>): string {
  const rows = [...totals.values()]
    .sort((a, b) => a.supplier.localeCompare(b.supplier) || a.currency.localeCompare(b.currency))
  const header = "| Supplier | Currency | Total |"
  const separator = "| --- | --- | --- |"
  const body = rows.map(
    (row) => `| ${escapeCell(row.supplier)} | ${escapeCell(row.currency)} | ${formatAmount(row.totalMicros / MICROS_PER_CURRENCY_UNIT)} |`,
  )
  return [header, separator, ...body].join("\n")
}

/** Extras sorted by catalog id. */
function sortExtras(extras: readonly Extra[]): readonly Extra[] {
  return [...extras].sort((a, b) => a.part.localeCompare(b.part))
}

interface RenderContext {
  readonly bom: BoardBom
  readonly catalog: ReadonlyMap<string, CatalogEntry>
  readonly order: PickedOrder
  /** Whether the board declares a body-height bound (BoardRequirements `bodyHeightMaxMm`). */
  readonly boundDeclared: boolean
  readonly totals: Map<string, Total>
  /** Bought part id -> the label of the first row that carried its buy. */
  readonly shown: Map<string, string>
}

function rowForLine(line: RequiredLine, context: RenderContext): RenderedRow {
  const needs = needsText(line)
  const pick = context.bom.lines[line.key]
  const requirement = requirementCell(line, context.boundDeclared)
  if (pick === undefined) return rowForUnchosen(line.designators, needs, requirement, line.quantity)
  return rowForPicked(line.designators, needs, requirement, line.quantity, pick, context)
}

/** An extra is not derived from the circuit, so it has no requirement to state: "-". */
const EXTRA_NEEDS = "-"

function rowForExtra(extra: Extra, context: RenderContext): RenderedRow {
  return rowForPicked([extra.why], EXTRA_NEEDS, EXTRA_NEEDS, extra.quantity, extra, context)
}

/** The "Nothing to buy" section: designators on the board whose footprint is the board's own
 * copper (a bare test pad), so every model part is on the sheet. Empty (no section) when none. */
function renderNothingToBuy(groups: readonly NothingToBuy[]): readonly string[] {
  if (groups.length === 0) return []
  const rows = groups.map((group) =>
    `| ${[group.designators.join(", "), group.what, group.footprintName].map(escapeCell).join(" | ")} |`)
  return ["", "## Nothing to buy", "", "| Designators | What | Footprint |", "| --- | --- | --- |", ...rows]
}

/** The "Not bought here" section: derived lines the board excludes, with the reason each is
 * sourced elsewhere. Empty (no section) when none. */
function renderNotBoughtHere(lines: readonly RequiredLine[], bom: BoardBom): readonly string[] {
  const byKey = new Map(lines.map((line) => [line.key, line]))
  const rows = sortLines(
    bom.excluded.flatMap((exclusion) => byKey.get(exclusion.line) ?? []),
  ).map((line) => {
    const why = bom.excluded.find((exclusion) => exclusion.line === line.key)?.why ?? ""
    return `| ${[line.designators.join(", "), needsText(line), why].map(escapeCell).join(" | ")} |`
  })
  if (rows.length === 0) return []
  return ["", "## Not bought here", "", "| Designators | Needs | Why |", "| --- | --- | --- |", ...rows]
}

/** The "Body allowances" section: lines whose body may exceed the footprint's D, by the board's
 * measured allowance, with the reason. Empty (no section) when none. */
function renderAllowances(lines: readonly RequiredLine[], bom: BoardBom): readonly string[] {
  const rows = allowanceCells(lines, bom).map((cells) => `| ${cells.map(escapeCell).join(" | ")} |`)
  if (rows.length === 0) return []
  return [
    "", "## Body allowances", "",
    `| ${ALLOWANCE_HEADER.join(" | ")} |`, `| ${ALLOWANCE_HEADER.map(() => "---").join(" | ")} |`, ...rows,
  ]
}

/** The "Bulk buys" note under the totals: which prototype `stock` parts are bought in
 * bulk, and which are not and why. Empty (no section) when no bulk buy was considered. */
export function renderBulkNote(decisions: readonly BulkDecision[]): readonly string[] {
  if (decisions.length === 0) return []
  const taken = decisions.filter((decision) => decision.outcome === "bulk")
  const dropped = decisions.filter((decision) => decision.outcome !== "bulk")
  const list = (items: readonly BulkDecision[]): string =>
    items.length === 0 ? "- none" : items.map((decision) => `- ${escapeCell(bulkDecisionText(decision))}`).join("\n")
  return [
    "", "## Bulk buys", "",
    "Bought in bulk:", "", list(taken), "",
    "Not bought in bulk:", "", list(dropped),
  ]
}

/**
 * The shopping list for one board: a title, its one-line operating conditions, a
 * table per non-empty section (on-board lines, off-board lines, extras) and a
 * totals table per supplier and currency. Deterministic for the same inputs - no
 * date anywhere but each source's own `checked`.
 */
export function renderBomMarkdown(input: {
  readonly boardName: string
  readonly conditions: string
  readonly lines: readonly RequiredLine[]
  /** Designators with nothing to buy (`nothingToBuy`, tools/bom/needs.ts). Required, not
   * defaulted: an omitted list would drop those parts from the sheet without a word. */
  readonly nothingToBuy: readonly NothingToBuy[]
  /** Whether the list is complete and live-checked enough to have upload files (tools/bom/upload.ts). */
  readonly uploadGate: UploadGate
  readonly bom: BoardBom
  readonly catalog: ReadonlyMap<string, CatalogEntry>
  /** The recorded picks priced as one order (tools/bom/picked.ts). */
  readonly order: PickedOrder
  /** What was chosen and why: the order site, flags, live check and operating conditions (tools/bom/render-selection.ts). */
  readonly selection: SelectionNotes
  /** Whether the board declares a body-height bound, so a line it is not applied to says why. */
  readonly boundDeclared: boolean
}): string {
  const { boardName, conditions, lines, bom, catalog, order } = input
  const plan = order.cost.plan
  const context: RenderContext = { bom, catalog, order, boundDeclared: input.boundDeclared, totals: new Map<string, Total>(), shown: new Map() }

  const excluded = excludedKeys(bom)
  const bought = lines.filter((line) => !excluded.has(line.key))
  const onBoardRows = sortLines(bought.filter((line) => line.placement === "on-board"))
    .map((line) => rowForLine(line, context))
  const offBoardRows = sortLines(bought.filter((line) => line.placement === "off-board"))
    .map((line) => rowForLine(line, context))
  const extraRows = sortExtras(bom.extras).map((extra) => rowForExtra(extra, context))

  const output: string[] = [`# ${boardName} bill of materials`, "", conditions]

  if (onBoardRows.length > 0) {
    output.push("", "## On the board", "", renderTable(onBoardRows))
  }
  if (offBoardRows.length > 0) {
    output.push("", "## Off the board", "", renderTable(offBoardRows))
  }
  if (extraRows.length > 0) {
    output.push("", "## Extras", "", renderTable(extraRows))
  }

  output.push(...renderNotBoughtHere(lines, bom))
  output.push(...renderAllowances(lines, bom))
  output.push(...renderNothingToBuy(input.nothingToBuy))

  output.push("", "## Totals", "", renderTotalsTable(context.totals), ...renderBulkNote(plan.decisions))
  output.push(...selectionSections(input.selection))
  output.push(...renderUploadNote(order.cost.parts.map((part) => part.item), plan, input.uploadGate))

  return `${output.join("\n")}\n`
}
