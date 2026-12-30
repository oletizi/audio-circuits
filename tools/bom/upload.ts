/**
 * Supplier upload files: one CSV per supplier with a BOM upload, written beside a board's
 * or a set's `BOM.md` (`digikey-upload.csv`, `mouser-upload.csv`), and the "Upload files"
 * section of `BOM.md` that says what each holds and what that supplier does not carry.
 *
 * WHAT EACH FILE IS: the WHOLE order at that supplier - every bought item whose recorded pick is
 * at that site (tools/bom/picked.ts), at the quantity the buy plan (tools/bom/bulk.ts) sets, with
 * the source's supplier part number (`sku`), the entry's manufacturer part number, and a
 * customer reference naming the board(s) and designators (the item's label). A file is
 * written only when at least one item has a source at that supplier.
 *
 * ONLY A COMPLETE, LIVE-CHECKED LIST GETS UPLOAD FILES. Without a `liveCheck` recorded by `bom select`
 * (spec section 6) no file is written: stock and status were not confirmed for the buy quantities.
 * And only a complete list (controller ruling, Task 5 fix round 1): a person
 * uploads a file without reading BOM.md, so a partial order must not exist as one: while a
 * board has an unchosen, removed, unmet or unknown line - or a set has an incomplete
 * member - no upload file is written, `make bom` removes any left from before, BOM.md and
 * the command's output say they are withheld and why, and `check` reports a leftover one
 * (`UploadGate`, tools/bom/artifacts.ts).
 *
 * REFUSALS, rather than a file the supplier would misread: a source at the supplier with
 * no `sku` (a line written without one would be matched on the MPN alone, or not at all),
 * and an entry with two sources at the same supplier (which one is ordered is a choice,
 * and the tool does not make choices).
 *
 * WHERE THE FORMAT COMES FROM - read this before trusting the header names. Neither site
 * documents a fixed header row; both take an uploaded list and have the user MAP its
 * columns to their fields on the upload screen:
 *
 * - Digi-Key, myLists (which replaced BOM Manager; the old BOM Manager page,
 *   https://www.digikey.com/en/resources/bom-manager, answered 404 on 2026-12-25):
 *   https://www.digikey.com/en/help-support/place-an-order/request-quote-online, read
 *   2026-12-25, says only that you can "upload a parts list directly from the My Lists
 *   page, map the columns". It names no columns. The field meanings come from Digi-Key's
 *   FastAdd guide, a Digi-Key staff post of 2025-10-17, read 2026-12-25:
 *   https://forum.digikey.com/t/digikey-fastadd-bulk-add-parts-into-a-digikey-cart-via-third-party-tooling-and-urls/61356/1
 *   - a DigiKey part number, a quantity, and a "Customer Reference ... often used for
 *   customer internal part numbers, line item notes, or PCB reference designators". That
 *   guide is for a cart URL, not a file. Forum posts say about 48 characters of the
 *   customer reference print on the label, so the reference is capped at that length
 *   (`customerReference`, below).
 * - Mouser, BOM Tool: https://www.mouser.com/create-bom/ (and its .ca, .in and eu mirrors)
 *   could NOT be read from here on 2026-12-25 - the fetches timed out and a direct request
 *   got Mouser's automation block page. Search-result summaries of those pages say an
 *   upload is XLS, XLSX or CSV under 4 MB, one part number and one quantity per line,
 *   either the Mouser or the manufacturer part number, with the columns mapped after
 *   upload.
 * - The header NAMES below are not from either supplier's documentation. The Digi-Key
 *   names are the mapper's field choices as two third-party projects report reading them
 *   off the upload screen ("Digi-Key Part Number", "Manufacturer Part Number", "Quantity
 *   1", "Customer Reference"): https://github.com/gchen19/SilkRein/pull/672 and
 *   https://github.com/noahdgrant/netsmith/issues/1498. The Mouser names are the
 *   matching plain names. They are chosen so an automatic mapper has the best chance and
 *   a person mapping by hand cannot misread a column, which is why `BOM.md` tells the
 *   reader to check the mapping on the upload screen (controller ruling, Task 5 of the
 *   plan "Parts lists for every board").
 *
 * THE CUSTOMER REFERENCE IS CAPPED AT 48 CHARACTERS (`CUSTOMER_REFERENCE_LIMIT`). A set's
 * reference names every board and designator a part covers, and an extra's carries its whole
 * reason: one ran to 938 characters. Neither site documents its field limit; the one figure
 * on record is Digi-Key's label printing about 48 characters (above), and a longer
 * reference is cut by the supplier where nobody sees it, or rejected. So a reference over
 * the limit is cut HERE, at a word, and ends "... see BOM.md": the cut is marked, and the
 * full designator list for every line is in BOM.md, whose upload section says so. The row's
 * identity is its supplier part number, not the reference, so a cut reference cannot make
 * the file order the wrong part.
 *
 * CSV: RFC 4180 quoting (a field with a comma, a double quote or a line break is quoted,
 * its quotes doubled), LF line ends, a trailing newline. Deterministic for the same
 * inputs, so `check` can compare a committed file with a fresh rendering.
 */
import { escapeCell } from "./markdown-cell.ts"
import type { LiveCheck } from "./board-bom.ts"
import type { BuyItem, BuyPlan } from "./bulk.ts"
import type { BomReport } from "./report.ts"
import type { Source } from "./catalog.ts"
import { fromMicros, toMicros, type BuySuggestion } from "./quantity.ts"

export interface UploadFormat {
  /** The supplier as catalog sources spell it (parts/*.json `sources[].supplier`). */
  readonly supplier: string
  readonly file: string
  /** Supplier part number, manufacturer part number, quantity, customer reference. */
  readonly header: readonly [string, string, string, string]
}

export const UPLOAD_FORMATS: readonly UploadFormat[] = [
  {
    supplier: "Digi-Key", file: "digikey-upload.csv",
    header: ["Digi-Key Part Number", "Manufacturer Part Number", "Quantity 1", "Customer Reference"],
  },
  {
    supplier: "Mouser", file: "mouser-upload.csv",
    header: ["Mouser Part Number", "Manufacturer Part Number", "Quantity", "Customer Reference"],
  },
]

export const UPLOAD_FILE_NAMES: readonly string[] = UPLOAD_FORMATS.map((format) => format.file)

/** Whether a list may have upload files: only when it is complete, else what it lacks. */
export type UploadGate =
  | { readonly complete: true }
  | {
      readonly complete: false; readonly until: string; readonly why: string
      /** What BOM.md says after "Withheld until ..." in place of the general rule, when it does not apply. */
      readonly instead?: string
    }

export const COMPLETE: UploadGate = { complete: true }

function counted(count: number, what: string): readonly string[] {
  return count === 0 ? [] : [`${count} ${what}`]
}

const NO_LIVE_CHECK: UploadGate = {
  complete: false, until: "make select has run its live stock check",
  why: "no live check is recorded, so stock and status were never confirmed for these buy quantities",
}

/** A board's gate: complete exactly when tools/bom/report.ts `isComplete` is and a live check is recorded.
 * A member whose picks a set's select chose (`chosenFor`) never has upload files of its own: the set's
 * are the order, checked at the set's quantities. */
export function boardUploadGate(report: BomReport, liveCheck: LiveCheck | undefined, chosenFor?: string): UploadGate {
  if (chosenFor !== undefined) {
    return {
      complete: false, until: `the order is placed from ${chosenFor}`,
      why: `this board's parts were chosen for the order in ${chosenFor}, whose upload files are that order`,
      instead: "Order this board's parts from the set's upload files; a file for this board alone would be a second order " +
        "that no live check covered.",
    }
  }
  const gaps = [
    ...counted(report.unchosen.length, "line(s) with no part picked"),
    ...counted(report.removed.length, "picked line(s) no longer in the circuit"),
    ...counted(report.unmet.length, "picked part(s) that no longer fit or qualify"),
    ...counted(report.unmetExtras.length, "extra(s) whose part no longer meets its requirement or qualifies"),
    ...counted(report.unknownParts.length, "catalog id(s) not in parts/"),
  ]
  if (gaps.length > 0) return { complete: false, until: "the list is complete", why: gaps.join("; ") }
  return liveCheck === undefined ? NO_LIVE_CHECK : COMPLETE
}

/** A set's gate: complete only when every member is and the set records a live check. */
export function setUploadGate(incompleteMembers: readonly string[], liveCheck: LiveCheck | undefined): UploadGate {
  if (incompleteMembers.length === 0) return liveCheck === undefined ? NO_LIVE_CHECK : COMPLETE
  const verb = incompleteMembers.length === 1 ? "is" : "are"
  return { complete: false, until: "every member is complete", why: `${incompleteMembers.join(", ")} ${verb} incomplete` }
}

/** The line `make bom` prints when the gate withholds the files; empty when it does not. */
export function withheldOutput(gate: UploadGate): readonly string[] {
  return gate.complete ? [] : [`Upload files withheld until ${gate.until}: ${gate.why}.`]
}

/** `uploadFiles`, or no files at all while the gate is shut. */
export function gatedUploadFiles(items: readonly BuyItem[], plan: BuyPlan, gate: UploadGate): ReadonlyMap<string, string> {
  return gate.complete ? uploadFiles(items, plan) : new Map()
}

/** The longest customer reference written; see the module comment for the figure's source. */
export const CUSTOMER_REFERENCE_LIMIT = 48
const CUT_MARK = " ... see BOM.md"

/** An item's label as its customer reference: verbatim when it fits the limit, else cut at a
 * word with CUT_MARK appended, so the result is never longer than CUSTOMER_REFERENCE_LIMIT. */
export function customerReference(label: string): string {
  if (label.length <= CUSTOMER_REFERENCE_LIMIT) return label
  const budget = CUSTOMER_REFERENCE_LIMIT - CUT_MARK.length
  const head = label.slice(0, budget + 1)
  const boundary = head.lastIndexOf(" ")
  const kept = boundary > 0 ? head.slice(0, boundary) : label.slice(0, budget)
  return `${kept.replace(/[\s,;:(]+$/, "")}${CUT_MARK}`
}

export function csvField(text: string): string {
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function csvLine(cells: readonly string[]): string {
  return cells.map(csvField).join(",")
}

/** The position of the item's one source at `supplier`, or undefined when it has none. */
function sourceIndexAt(item: BuyItem, supplier: string): number | undefined {
  const indices = item.entry.sources.flatMap((source, index) => (source.supplier === supplier ? [index] : []))
  if (indices.length > 1) {
    throw new Error(
      `catalog entry "${item.entry.id}" (parts/${item.entry.id}.json) lists two ${supplier} sources, so the ` +
        `${supplier} upload file cannot say which one to order. Keep one ${supplier} source in the entry.`,
    )
  }
  return indices[0]
}

interface OrderLine {
  readonly item: BuyItem
  readonly source: Source
  readonly suggestion: BuySuggestion
}

interface SupplierOrder {
  readonly format: UploadFormat
  readonly lines: readonly OrderLine[]
  readonly notCarried: readonly BuyItem[]
}

function orderAt(format: UploadFormat, items: readonly BuyItem[], plan: BuyPlan): SupplierOrder {
  const lines: OrderLine[] = []
  const notCarried: BuyItem[] = []
  for (const item of items) {
    const index = sourceIndexAt(item, format.supplier)
    if (index === undefined) {
      notCarried.push(item)
      continue
    }
    const source = item.entry.sources[index]
    lines.push({ item, source, suggestion: plan.buy(item.id, index) })
  }
  return { format, lines, notCarried }
}

function requireSku(line: OrderLine, supplier: string): string {
  const sku = line.source.sku
  if (sku === undefined) {
    throw new Error(
      `catalog entry "${line.item.entry.id}" (parts/${line.item.entry.id}.json) has a ${supplier} source with no ` +
        `"sku", so its line in the ${supplier} upload file would have no ${supplier} part number. Add the ` +
        `source's "sku" from its product page (${line.source.url}).`,
    )
  }
  return sku
}

/**
 * Supplier file name -> CSV text, for each supplier in `UPLOAD_FORMATS` that carries at least
 * one item. `items` are what `plan` was made from; each item's `label` is its customer
 * reference, so it must already name the board(s) (`boardUploadItems` for one board; a set's
 * items name theirs, tools/bom/set.ts).
 */
export function uploadFiles(items: readonly BuyItem[], plan: BuyPlan): ReadonlyMap<string, string> {
  const files = new Map<string, string>()
  for (const format of UPLOAD_FORMATS) {
    const order = orderAt(format, items, plan)
    if (order.lines.length === 0) continue
    const rows = order.lines.map((line) => csvLine([
      requireSku(line, format.supplier), line.item.entry.mpn ?? "", String(line.suggestion.quantity),
      customerReference(line.item.label),
    ]))
    files.set(format.file, `${[csvLine(format.header), ...rows].join("\n")}\n`)
  }
  return files
}

/** One board's items, each label prefixed with the board's name so the customer reference
 * says which board a part is for. */
export function boardUploadItems(boardName: string, items: readonly BuyItem[]): readonly BuyItem[] {
  return items.map((item) => ({ ...item, label: `${boardName}: ${item.label}` }))
}

function orderTotal(lines: readonly OrderLine[]): string {
  const byCurrency = new Map<string, number>()
  for (const line of lines) {
    const micros = line.suggestion.quantity * toMicros(line.suggestion.unitPrice)
    byCurrency.set(line.source.currency, (byCurrency.get(line.source.currency) ?? 0) + micros)
  }
  return [...byCurrency.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, micros]) => `${fromMicros(micros).toFixed(2)} ${currency}`)
    .join(", ")
}

/** The site a not-carried item is picked at: its one source, which this supplier's file does not carry. */
function notCarriedSite(item: BuyItem): string {
  const source = item.entry.sources[0]
  if (source === undefined) throw new Error(`renderUploadNote: item "${item.id}" has no source to say where it is picked.`)
  return source.supplier
}

const WITHHELD_RULE = "A partial or unchecked order is not written as an upload file; make bom writes the files " +
  "once nothing is missing and make select has recorded its live check."

/**
 * The "Upload files" section of BOM.md: per supplier, its file, how many items it holds,
 * its order total, and the items it does not carry - so the owner can order from one site
 * or split. A supplier with no item writes no file and the row says so. While the gate is
 * shut the section says the files are withheld, and why, instead.
 */
export function renderUploadNote(items: readonly BuyItem[], plan: BuyPlan, gate: UploadGate): readonly string[] {
  if (!gate.complete) {
    return [
      "", "## Upload files", "",
      `Withheld until ${gate.until}: ${gate.why}. ${gate.instead === undefined ? WITHHELD_RULE : gate.instead}`,
    ]
  }
  const rows = UPLOAD_FORMATS.map((format) => {
    const order = orderAt(format, items, plan)
    if (order.lines.length === 0) {
      return `| ${format.supplier} | none: no item is picked at ${format.supplier} | - | - | - |`
    }
    const missing = order.notCarried.map((item) => `${item.label} (${item.catalogId}, picked at ${notCarriedSite(item)})`)
    const cells = [
      format.supplier, format.file, String(order.lines.length), orderTotal(order.lines),
      missing.length === 0 ? "-" : missing.join("\n"),
    ]
    return `| ${cells.map(escapeCell).join(" | ")} |`
  })
  return [
    "", "## Upload files", "",
    "Each file is the whole order at that supplier, at the buy quantities above. Neither site reads a fixed " +
      "header: check the column mapping on the upload screen before you submit. A customer reference longer " +
      `than ${CUSTOMER_REFERENCE_LIMIT} characters is cut and ends "${CUT_MARK.trim()}": the full designator ` +
      "list for every line is in this file.",
    "",
    "| Supplier | File | Items | Order total | Not in this file |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
  ]
}
