/**
 * The sections of a BOM.md that say what was chosen and why (spec section 5 and 6): the site the
 * order goes to and each line sent to the other, what a split order would save, the search guarantee,
 * the last live check, the flags (an nrnd pick; every pin with its why; every line met only on an owner
 * acceptance that holds for a prototype and not for production, G402), and the operating
 * conditions the requirements hold under. Plus the requirement a line states, and where the board's
 * height bound applies to it.
 *
 * Every name shown is a catalog id and a site, never the internal cost key `<id>@<site>` that
 * tools/bom/plan-cost.ts builds. Nothing here reads the network or a clock; the sections are
 * derived from the recorded picks and the offline search, so BOM.md stays byte-for-byte reproducible.
 */
import type { LiveCheck, Purchasing } from "./board-bom.ts"
import type { CatalogEntry } from "./catalog.ts"
import { isUprightRequirement } from "./extra-candidates.ts"
import { isUpright } from "./needs.ts"
import { liveCheckNote, type OfflineSitePlan } from "./order-notes.ts"
import type { PickedBoard, PickedOrder } from "./picked.ts"
import { assignmentCost, type PlanCost, type SelectionLine } from "./plan-cost.ts"
import { fromMicros, toMicros } from "./quantity.ts"
import { requirementLabel, type BoardRequirements } from "./requirements.ts"
import { escapeCell } from "./markdown-cell.ts"
import { extraSelectionId, lineSelectionId } from "./selection.ts"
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
  /** This order, from the recorded picks; undefined when it buys nothing in this currency. */
  readonly thisOrderMicros: number | undefined
  /** The offline search with every line free to go to either site; undefined when it buys nothing in this currency. */
  readonly freeMicros: number | undefined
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
  readonly flag: "nrnd" | "pin" | "prototype only"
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
  /** The set whose select chose these picks (repo-relative): the order site, search note and live
   * check are that set's, stated on its BOM.md, so this page states none of its own. */
  readonly chosenFor?: string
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
    const micros = buy.quantity * toMicros(buy.unitPrice)
    const soFar = totals.get(source.currency)
    totals.set(source.currency, soFar === undefined ? micros : soFar + micros)
  }
  return totals
}

/** This order's cost, from the recorded picks, against the offline search with every line free to go to either site. */
function savingNote(order: PickedOrder, offline: OfflineSitePlan): SavingNote {
  if (!offline.ok) return { computed: false, reason: offline.reason }
  const thisOrder = costByCurrency(order.cost)
  const free = costByCurrency(offline.plan.splitCost)
  const currencies = [...new Set([...thisOrder.keys(), ...free.keys()])].sort()
  return {
    computed: true,
    byCurrency: currencies.map((currency) => ({ currency, thisOrderMicros: thisOrder.get(currency), freeMicros: free.get(currency) })),
  }
}

export interface OrderSiteInput {
  readonly order: PickedOrder
  readonly offline: OfflineSitePlan
  /** The boards the order was priced from: a pin is found on its board's bom.json. */
  readonly boards: readonly PickedBoard[]
  readonly purchasing: Purchasing
  readonly sets: number
}

/** Each pinned line's selection id -> the pin's why. */
function pinWhys(boards: readonly PickedBoard[]): ReadonlyMap<string, string> {
  const whys = new Map<string, string>()
  for (const { board, bom } of boards) {
    for (const [key, pick] of Object.entries(bom.lines)) if (pick.by === "pin") whys.set(lineSelectionId(board, key), pick.why)
  }
  return whys
}

/** Whether moving one line to a qualifying candidate at `primary` makes the recorded order cost more, in one currency. */
function primaryCostsMore(input: OrderSiteInput, line: SelectionLine, primary: string, offlineLine: SelectionLine): boolean {
  const here = offlineLine.candidates.filter((candidate) => candidate.site === primary)
  const currencies = new Set(input.order.cost.parts.flatMap((part) => part.entry.sources.map((source) => source.currency)))
  if (here.length === 0 || currencies.size !== 1) return false
  return here.every((alternative) => {
    const lines = input.order.lines.map((item) => item.id === line.id ? { ...item, candidates: [alternative] } : item)
    const assignment = new Map(input.order.assignment)
    assignment.set(line.id, alternative)
    return assignmentCost(lines, assignment, input.purchasing, input.sets).totalMicros > input.order.cost.totalMicros
  })
}

function awayWhy(input: OrderSiteInput, line: SelectionLine, pins: ReadonlyMap<string, string>, primary: string, picked: string): string {
  const pinned = pins.get(line.id)
  if (pinned !== undefined) return `pinned: ${pinned}`
  const { offline } = input
  if (!offline.ok) return `${primary} was not checked for this line: ${offline.reason}`
  const offlineLine = offline.selection.lines.find((candidate) => candidate.id === line.id)
  if (offlineLine === undefined) throw new Error(`orderSiteNotes: line "${line.id}" is not in the offline selection - a bug in selection.ts.`)
  if (!offlineLine.candidates.some((candidate) => candidate.site === primary)) return `no qualifying part at ${primary}`
  // Evaluated only for a single-currency order (primaryCostsMore returns false otherwise): costs in two
  // currencies cannot be compared, so a mixed-currency order falls through to the generic wording below.
  if (primaryCostsMore(input, line, primary, offlineLine)) return `${picked} was cheaper for this order`
  return `a qualifying part at ${primary} is in the catalog; make select would reconsider it`
}

/** The site most recorded lines are picked at (ties to the first by name), the lines picked elsewhere, and the saving. */
export function orderSiteNotes(input: OrderSiteInput): OrderSiteNotes {
  const { order } = input
  const counts = new Map<string, number>()
  for (const line of order.lines) {
    const site = order.assignment.get(line.id)?.site
    if (site === undefined) throw new Error(`orderSiteNotes: line "${line.id}" has no recorded pick - a bug in picked.ts.`)
    counts.set(site, (counts.get(site) ?? 0) + 1)
  }
  const ranked = [...counts].sort(([siteA, a], [siteB, b]) => b - a || (siteA < siteB ? -1 : siteA > siteB ? 1 : 0))
  const primary = ranked[0]?.[0]
  if (primary === undefined) return { primary: undefined }
  const pins = pinWhys(input.boards)
  const away: AwayRow[] = []
  for (const line of order.lines) {
    const pick = order.assignment.get(line.id)
    if (pick === undefined || pick.site === primary) continue
    away.push({ line: line.label, part: pick.entry.id, site: pick.site, why: awayWhy(input, line, pins, primary, pick.site) })
  }
  return { primary, away, saving: savingNote(order, input.offline) }
}

const NRND_WHY = "not recommended for new designs (NRND)"
const ACTIVE_NOW = "an active part now qualifies (run make select)"

/** An nrnd pick, and every pin with its why, across the boards of one order. */
/** A picked board whose lines carry their requirements, which the prototype-only flag reads, and the
 * board's height bound where the owner waived it for a prototype (G403), which its upright extras read. */
export type FlaggedBoard = Omit<PickedBoard, "lines"> & {
  readonly lines: readonly RequiredLine[]
  readonly heightWaiver?: HeightWaiver
}

export interface HeightWaiver {
  readonly maxMm: number
  readonly acceptance: string
}

/** The board's height bound, when the owner waived it for a prototype (G403); undefined otherwise. */
export function heightWaiver(requirements: BoardRequirements): HeightWaiver | undefined {
  const bound = requirements.bodyHeightMaxMm
  if (bound?.waivedForPrototype === undefined) return undefined
  return { maxMm: bound.value, acceptance: bound.waivedForPrototype }
}

/** Why a pick under a waived height bound is prototype only: it is taller than the bound, or states no
 * height. Undefined when its stated height is within the bound. */
function heightOverWaiver(waiver: HeightWaiver, entry: CatalogEntry | undefined): string | undefined {
  const found = entry?.parameters["body-height-mm"]
  const tail = `taller than the stack's height bound would allow is accepted for the prototype only: ${waiver.acceptance}. ` +
    "A board built with it may not fit in the stack; resolve before any production PCB or BOM"
  if (typeof found !== "number") return `the part states no body height, so a body ${tail}`
  return found > waiver.maxMm ? `its body is ${found} mm against the ${waiver.maxMm} mm bound; a body ${tail}` : undefined
}

export function flagRows(boards: readonly FlaggedBoard[], withBoard: boolean, offline: OfflineSitePlan): readonly FlagRow[] {
  const rows: FlagRow[] = []
  const nrndWhy = (id: string): string => {
    if (!offline.ok) return `${NRND_WHY}; whether an active part now qualifies was not checked: ${offline.reason}`
    const offlineLine = offline.selection.lines.find((line) => line.id === id)
    if (offlineLine === undefined) throw new Error(`flagRows: line "${id}" is not in the offline selection - a bug in selection.ts.`)
    return offlineLine.candidates.some((candidate) => !candidate.nrnd) ? `${NRND_WHY}; ${ACTIVE_NOW}` : NRND_WHY
  }
  for (const { board, lines, bom, catalog, heightWaiver: waiver } of boards) {
    for (const line of lines) {
      const pick = bom.lines[line.key]
      if (pick === undefined || bom.excluded.some((exclusion) => exclusion.line === line.key)) continue
      const label = line.designators.join(", ")
      const at = withBoard ? `${board}: ${label}` : label
      if (pick.by === "pin") rows.push({ flag: "pin", line: at, part: pick.part, site: pick.site, why: pick.why })
      const acceptance = prototypeAcceptance(line)
      if (acceptance !== undefined) {
        rows.push({ flag: "prototype only", line: at, part: pick.part, site: pick.site, why: acceptance })
      }
      const tall = line.prototypeHeightBound === undefined ? undefined : heightOverWaiver(line.prototypeHeightBound, catalog.get(pick.part))
      if (tall !== undefined) rows.push({ flag: "prototype only", line: at, part: pick.part, site: pick.site, why: tall })
      if (isNrnd(catalog, pick)) {
        rows.push({ flag: "nrnd", line: at, part: pick.part, site: pick.site, why: nrndWhy(lineSelectionId(board, line.key)) })
      }
    }
    bom.extras.forEach((extra, index) => {
      const upright = extra.requirement !== undefined && isUprightRequirement(extra.requirement)
      const tall = waiver === undefined || !upright ? undefined : heightOverWaiver(waiver, catalog.get(extra.part))
      if (tall !== undefined) {
        rows.push({ flag: "prototype only", line: withBoard ? `${board}: ${extra.why}` : extra.why, part: extra.part, site: extra.site, why: tall })
      }
      if (!isNrnd(catalog, extra)) return
      rows.push({
        flag: "nrnd", line: withBoard ? `${board}: ${extra.why}` : extra.why, part: extra.part, site: extra.site,
        why: nrndWhy(extraSelectionId(board, index)),
      })
    })
  }
  return rows
}

/** Why a line's pick is met only on an owner acceptance that a production PCB or BOM must not inherit
 * (G402): an esr constraint whose minimum a stated maximum is allowed to show (minShownByStatedMax).
 * Undefined for every other line. */
function prototypeAcceptance(line: RequiredLine): string | undefined {
  if (line.requirement.kind !== "role") return undefined
  for (const constraint of line.requirement.constraints) {
    if (constraint.kind === "esr" && constraint.minShownByStatedMax !== undefined) {
      return `the ESR minimum (>= ${String(constraint.minOhms)} ohm) is taken on the stated maximum alone: ` +
        `${constraint.minShownByStatedMax}. Resolve before any production PCB or BOM (docs/known-gaps.md G402)`
    }
  }
  return undefined
}

function isNrnd(catalog: ReadonlyMap<string, CatalogEntry>, pick: { readonly part: string; readonly site: string }): boolean {
  const source = catalog.get(pick.part)?.sources.find((candidate) => candidate.supplier === pick.site)
  return source?.status?.lifecycle === "nrnd"
}

/** The Requirement column: the line's requirement label, and where the board's height bound stands. */
export function requirementCell(line: RequiredLine, boardHasBound: boolean): string {
  const label = requirementLabel(line.requirement)
  if (line.bodyHeightMaxMm !== undefined) return `${label}; height <= ${line.bodyHeightMaxMm} mm`
  if (line.prototypeHeightBound !== undefined) return `${label}; height bound (<= ${line.prototypeHeightBound.maxMm} mm) waived for the prototype`
  if (!boardHasBound || isUpright(line.physical)) return label
  const { physical } = line
  if ("mounting" in physical && physical.mounting === "laid-down") return `${label}; height bound not applied (laid down)`
  if (physical.kind === "axial-resistor" || physical.kind === "axial-diode") {
    return `${label}; height bound not applied (axial, lies flat)`
  }
  return `${label}; height bound does not apply to this part`
}

function row(cells: readonly string[]): string {
  return `| ${cells.map(escapeCell).join(" | ")} |`
}

function table(header: readonly string[], rows: readonly string[]): readonly string[] {
  return [row(header), row(header.map(() => "---")), ...rows]
}

function money(micros: number | undefined, currency: string): string {
  return micros === undefined ? "nothing bought" : `${fromMicros(micros).toFixed(2)} ${currency}`
}

function savingCell(entry: CurrencySaving): string {
  const { thisOrderMicros: now, freeMicros: free, currency } = entry
  if (now === undefined || free === undefined) return "not comparable: one side buys nothing in this currency"
  return now > free ? money(now - free, currency) : "none"
}

function orderSiteSection(notes: OrderSiteNotes): readonly string[] {
  if (notes.primary === undefined) return ["", "## Order site", "", "No part is picked yet, so no order site is chosen."]
  const out = [
    "", "## Order site", "",
    `Primary site: ${notes.primary}, the site most of this order's recorded picks are at.`, "",
  ]
  if (notes.away.length === 0) out.push("Every line of this order is bought at the primary site.")
  else {
    out.push("Lines of this order bought at the other site:", "", ...table(
      ["Line", "Part", "Site", "Why"], notes.away.map((away) => row([away.line, away.part, away.site, away.why])),
    ))
  }
  out.push("")
  if (!notes.saving.computed) {
    out.push(`Saving if every line could go to either site not computed: ${notes.saving.reason}.`)
  } else {
    out.push("This order is priced from the recorded picks. The other column is the offline search run with every line free to go to either site:", "", ...table(
      ["Currency", "This order", "If every line could go to either site", "Saving"],
      notes.saving.byCurrency.map((entry) => row([
        entry.currency, money(entry.thisOrderMicros, entry.currency), money(entry.freeMicros, entry.currency), savingCell(entry),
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

/** Mouser states no stocking flag (tools/suppliers/status-map.ts), which a reader of "regularly stocked" needs to know. */
export const MOUSER_STOCKING =
  "Mouser states no regularly-stocked flag: a Mouser part counts as regularly stocked when Mouser shows stock of it " +
  "at the check, so this is inferred from current stock; Digi-Key's is its own normally-stocking flag."

function liveCheckSection(liveCheck: LiveCheck | undefined): readonly string[] {
  const out = ["", "## Live check", "", liveCheckNote(liveCheck)]
  // An unrecorded `struck` is stated by liveCheckNote; only a recorded, non-empty one has rows.
  const struck = liveCheck?.struck
  if (struck !== undefined && struck.length > 0) {
    out.push("", "Struck at that check, and left out of the cheaper-part comparison until the next make select:", "", ...table(
      ["Part", "Site", "Why"], struck.map((record) => row([record.entry, record.site, record.reason])),
    ))
  }
  return [...out, "", MOUSER_STOCKING]
}

/** A member's three order sections, which defer to the set that chose its picks (final review I2). */
function chosenForSections(set: string): readonly string[] {
  return [
    "", "## Order site", "",
    `This board's parts were chosen for the order in ${set}, at that set's quantities, not for this board alone. ` +
      "That set's BOM.md says which site the order goes to, which lines are bought at the other site, and what a " +
      "split order would save.",
    "", "## Search note", "",
    `The search ran on the order in ${set}; that set's BOM.md states what it guarantees.`,
    "", "## Live check", "",
    `The live check is recorded for the order in ${set}; that set's BOM.md states it.`,
  ]
}

/** The five sections, in the order BOM.md shows them. */
export function selectionSections(notes: SelectionNotes): readonly string[] {
  const order = notes.chosenFor === undefined
    ? [...orderSiteSection(notes.orderSite), "", "## Search note", "", SEARCH_GUARANTEE, ...liveCheckSection(notes.liveCheck)]
    : chosenForSections(notes.chosenFor)
  return [...order, ...flagsSection(notes.flags), ...operatingSection(notes.operating)]
}
