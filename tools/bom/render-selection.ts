/**
 * The sections of a BOM.md that say what was chosen and why (spec section 5 and 6): the site the
 * order goes to and each line sent to the other, what a split order would save, the search guarantee,
 * the last live check, the flags (an nrnd pick; every pin with its why), and the operating
 * conditions the requirements hold under. Plus the requirement a line states, and where the board's
 * height bound applies to it.
 *
 * Every name shown is a catalog id and a site, never the internal cost key `<id>@<site>` that
 * tools/bom/plan-cost.ts builds. Nothing here reads the network or a clock; the sections are
 * derived from the recorded picks and the offline search, so BOM.md stays byte-for-byte reproducible.
 */
import type { LiveCheck } from "./board-bom.ts"
import type { CatalogEntry } from "./catalog.ts"
import { isUpright } from "./needs.ts"
import { liveCheckNote, type OfflineSitePlan } from "./order-notes.ts"
import type { PickedBoard, PickedOrder } from "./picked.ts"
import type { PlanCost } from "./plan-cost.ts"
import { fromMicros, toMicros } from "./quantity.ts"
import { requirementLabel, type BoardRequirements } from "./requirements.ts"
import type { RequiredLine } from "./types.ts"

/** The search guarantee, as the spec and the global constraints state it. */
export const SEARCH_GUARANTEE =
  "No single line change and no consolidation lowers this order's cost. " +
  "This is not a claim that it is the cheapest possible order among the catalog's candidates."

export interface AwayRow {
  readonly line: string
  readonly part: string
  readonly site: string
  readonly why: string
}

export interface CurrencySaving {
  readonly currency: string
  readonly oneSiteMicros: number
  readonly splitMicros: number
}

export type SavingNote =
  | { readonly computed: true; readonly byCurrency: readonly CurrencySaving[] }
  | { readonly computed: false; readonly reason: string }

export type OrderSiteNotes =
  | { readonly primary: undefined }
  | {
      readonly primary: string
      readonly away: readonly AwayRow[]
      readonly saving: SavingNote
    }

export interface FlagRow {
  readonly flag: "nrnd" | "pin"
  readonly line: string
  readonly part: string
  readonly site: string
  readonly why: string
}

export interface OperatingEntry {
  readonly board: string
  readonly operating: BoardRequirements["operating"]
}

/** The facts the selection sections are written from. */
export interface SelectionNotes {
  readonly liveCheck: LiveCheck | undefined
  readonly orderSite: OrderSiteNotes
  readonly flags: readonly FlagRow[]
  readonly operating: readonly OperatingEntry[]
}

/** A plan's cost in each currency, in micros, from each bought part's own source. */
function costByCurrency(cost: PlanCost): ReadonlyMap<string, number> {
  const totals = new Map<string, number>()
  for (const part of cost.parts) {
    const source = part.entry.sources[0]
    if (source === undefined) throw new Error(`costByCurrency: ${part.entry.id} lost its source - a bug in plan-cost.ts.`)
    const buy = cost.plan.buy(part.item.id, 0)
    totals.set(source.currency, (totals.get(source.currency) ?? 0) + buy.quantity * toMicros(buy.unitPrice))
  }
  return totals
}

function savingNote(offline: OfflineSitePlan): SavingNote {
  if (!offline.ok) return { computed: false, reason: offline.reason }
  const oneSite = costByCurrency(offline.plan.cost)
  const split = costByCurrency(offline.plan.splitCost)
  const currencies = [...new Set([...oneSite.keys(), ...split.keys()])].sort()
  return {
    computed: true,
    byCurrency: currencies.map((currency) => ({
      currency, oneSiteMicros: oneSite.get(currency) ?? 0, splitMicros: split.get(currency) ?? 0,
    })),
  }
}

/** The site most recorded lines are picked at (ties to the first by name), and the lines picked elsewhere. */
export function orderSiteNotes(order: PickedOrder, offline: OfflineSitePlan): OrderSiteNotes {
  const counts = new Map<string, number>()
  for (const line of order.lines) {
    const site = order.assignment.get(line.id)?.site
    if (site === undefined) throw new Error(`orderSiteNotes: line "${line.id}" has no recorded pick - a bug in picked.ts.`)
    counts.set(site, (counts.get(site) ?? 0) + 1)
  }
  const ranked = [...counts].sort(([siteA, a], [siteB, b]) => b - a || (siteA < siteB ? -1 : siteA > siteB ? 1 : 0))
  const primary = ranked[0]?.[0]
  if (primary === undefined) return { primary: undefined }
  const away: AwayRow[] = []
  for (const line of order.lines) {
    const pick = order.assignment.get(line.id)
    if (pick === undefined || pick.site === primary) continue
    const offlineLine = offline.ok ? offline.selection.lines.find((candidate) => candidate.id === line.id) : undefined
    const why = !offline.ok
      ? `${primary} was not checked for this line: ${offline.reason}`
      : offlineLine?.candidates.some((candidate) => candidate.site === primary)
        ? `a qualifying part at ${primary} is now in the catalog (run make select)`
        : `no qualifying part at ${primary}`
    away.push({ line: line.label, part: pick.entry.id, site: pick.site, why })
  }
  return { primary, away, saving: savingNote(offline) }
}

/** An nrnd pick, and every pin with its why, across the boards of one order. */
export function flagRows(boards: readonly PickedBoard[], withBoard: boolean): readonly FlagRow[] {
  const rows: FlagRow[] = []
  for (const { board, lines, bom, catalog } of boards) {
    for (const line of lines) {
      const pick = bom.lines[line.key]
      if (pick === undefined || bom.excluded.some((exclusion) => exclusion.line === line.key)) continue
      const label = line.designators.join(", ")
      const at = withBoard ? `${board}: ${label}` : label
      if (pick.by === "pin") rows.push({ flag: "pin", line: at, part: pick.part, site: pick.site, why: pick.why })
      if (isNrnd(catalog, pick)) rows.push({ flag: "nrnd", line: at, part: pick.part, site: pick.site, why: NRND_WHY })
    }
    for (const extra of bom.extras) {
      if (isNrnd(catalog, extra)) rows.push({ flag: "nrnd", line: withBoard ? `${board}: ${extra.why}` : extra.why, part: extra.part, site: extra.site, why: NRND_WHY })
    }
  }
  return rows
}

const NRND_WHY = "not recommended for new designs; chosen only because no active part fits the line"

function isNrnd(catalog: ReadonlyMap<string, CatalogEntry>, pick: { readonly part: string; readonly site: string }): boolean {
  const source = catalog.get(pick.part)?.sources.find((candidate) => candidate.supplier === pick.site)
  return source?.status?.lifecycle === "nrnd"
}

/** The Requirement column: the line's requirement label, and where the board's height bound stands. */
export function requirementCell(line: RequiredLine, boardHasBound: boolean): string {
  const label = requirementLabel(line.requirement)
  if (line.bodyHeightMaxMm !== undefined) return `${label}; height <= ${line.bodyHeightMaxMm} mm`
  if (boardHasBound && !isUpright(line.physical)) return `${label}; height bound not applied (laid down)`
  return label
}

function row(cells: readonly string[]): string {
  return `| ${cells.map((cell) => cell.replace(/\|/g, "\\|").replace(/\n/g, "<br>")).join(" | ")} |`
}

function table(header: readonly string[], rows: readonly string[]): readonly string[] {
  return [row(header), row(header.map(() => "---")), ...rows]
}

function money(micros: number, currency: string): string {
  return `${fromMicros(micros).toFixed(2)} ${currency}`
}

function orderSiteSection(notes: OrderSiteNotes): readonly string[] {
  if (notes.primary === undefined) return ["", "## Order site", "", "No part is picked yet, so no order site is chosen."]
  const out = ["", "## Order site", "", `Primary site: ${notes.primary}.`, ""]
  if (notes.away.length === 0) out.push("Every line is bought at the primary site.")
  else {
    out.push("Lines sent to the other site:", "", ...table(
      ["Line", "Part", "Site", "Why"], notes.away.map((away) => row([away.line, away.part, away.site, away.why])),
    ))
  }
  out.push("")
  if (!notes.saving.computed) {
    out.push(`Split-order saving not computed: ${notes.saving.reason}.`)
  } else {
    out.push("Split-order saving (the same search with every line free to go to either site):", "", ...table(
      ["Currency", "One-site order", "Split order", "Saving"],
      notes.saving.byCurrency.map((entry) => row([
        entry.currency, money(entry.oneSiteMicros, entry.currency), money(entry.splitMicros, entry.currency),
        entry.oneSiteMicros > entry.splitMicros ? money(entry.oneSiteMicros - entry.splitMicros, entry.currency) : "none",
      ])),
    ))
  }
  return out
}

function flagsSection(flags: readonly FlagRow[]): readonly string[] {
  if (flags.length === 0) return ["", "## Flags", "", "No nrnd pick and no pin."]
  return ["", "## Flags", "", ...table(
    ["Flag", "Line", "Part", "Site", "Why"], flags.map((flag) => row([flag.flag, flag.line, flag.part, flag.site, flag.why])),
  )]
}

function operatingSection(entries: readonly OperatingEntry[]): readonly string[] {
  const only = entries.length === 1 ? entries[0] : undefined
  if (only !== undefined) {
    const { min, max } = only.operating.ambientC
    return ["", "## Operating conditions", "", `Ambient range: ${min} to ${max} C.`, "", only.operating.statement]
  }
  return ["", "## Operating conditions", "", ...table(
    ["Board", "Ambient range", "Statement"],
    entries.map((entry) => row([
      entry.board, `${entry.operating.ambientC.min} to ${entry.operating.ambientC.max} C`, entry.operating.statement,
    ])),
  )]
}

/** The five sections, in the order BOM.md shows them. */
export function selectionSections(notes: SelectionNotes): readonly string[] {
  return [
    ...orderSiteSection(notes.orderSite),
    "", "## Search note", "", SEARCH_GUARANTEE,
    "", "## Live check", "", liveCheckNote(notes.liveCheck),
    ...flagsSection(notes.flags),
    ...operatingSection(notes.operating),
  ]
}
