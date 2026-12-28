/**
 * A set's `BOM.md`: one order for several boards (tools/bom/set.ts).
 *
 * One row per bought part across the whole set - a catalog part at its picked site, its catalog id
 * and its site in two columns - with the total need, every board and designator (or extra) it
 * covers with the requirement that line states (an extra says "extra"), and the
 * buy from the set's recorded order (tools/bom/picked.ts), the plan its upload files are written
 * from - so a part on three boards is one row bought once. Then, naming the board, every member part that is
 * NOT bought on a row: lines not yet chosen (or naming an unknown catalog id), lines a
 * member excludes with its reason, and designators with nothing to buy. Together the
 * sections account for every member's model part (Review Focus 1, at the set level).
 *
 * Deterministic for the same inputs, like a board's BOM.md (tools/bom/render.ts), whose
 * cell, totals and bulk-note helpers this reuses: no date but each source's `checked`.
 */
import { excludedKeys } from "./board-bom.ts"
import type { BuyPlan } from "./bulk.ts"
import { needsText } from "./needs-text.ts"
import { ALLOWANCE_HEADER, allowanceCells } from "./allowance-text.ts"
import { sortLines } from "./ordering.ts"
import type { PickedOrder } from "./picked.ts"
import { escapeCell } from "./markdown-cell.ts"
import { selectionSections, type SelectionNotes } from "./render-selection.ts"
import {
  addToTotal, joinPerSource, manufacturerCell, renderBulkNote, renderTotalsTable, sourceCells, type Total,
} from "./render.ts"
import type { BomSet, SetMember, SetPart } from "./set.ts"
import { requirementLabel } from "./requirements.ts"
import type { NothingToBuy, RequiredLine } from "./types.ts"
import { renderUploadNote, type UploadGate } from "./upload.ts"

/** A member as the set renders it: its evaluation, plus whether its own list is complete. */
export interface RenderedMember extends SetMember {
  /** The member's derived lines, each with the requirement it states (shown on the Covers rows). */
  readonly lines: readonly RequiredLine[]
  readonly nothingToBuy: readonly NothingToBuy[]
  readonly complete: boolean
}

const PART_HEADER = [
  "Part", "Site", "Covers", "Total", "Buy", "Description", "Manufacturer / MPN", "Links", "Unit price", "Line price",
] as const

function row(cells: readonly string[]): string {
  return `| ${cells.map(escapeCell).join(" | ")} |`
}

function table(header: readonly string[], rows: readonly string[]): readonly string[] {
  return [`| ${header.join(" | ")} |`, `| ${header.map(() => "---").join(" | ")} |`, ...rows]
}

/** Board -> cover label (a line's designators) -> the requirement label that line states. */
type CoverRequirements = ReadonlyMap<string, ReadonlyMap<string, string>>

function coverRequirements(members: readonly RenderedMember[]): CoverRequirements {
  return new Map(members.map((member) => [
    member.name, new Map([
      ...member.lines.map((line): [string, string] => [line.designators.join(", "), requirementLabel(line.requirement)]),
      ...member.bom.extras.map((extra): [string, string] => [extra.why, "extra"]),
    ]),
  ]))
}

/** One Covers row: the board, how many, the requirement its line states, and what it covers. Two rows
 * of one board buying one part are two lines with different requirements, which the label shows. */
function coverText(cover: SetPart["covers"][number], requirements: CoverRequirements): string {
  const requirement = requirements.get(cover.board)?.get(cover.label)
  if (requirement === undefined) {
    throw new Error(`renderSetMarkdown: ${cover.board} has no line or extra "${cover.label}" - a bug in picked.ts.`)
  }
  return `${cover.board} (${cover.count}) [${requirement}]: ${cover.label}`
}

function partRow(part: SetPart, plan: BuyPlan, totals: Map<string, Total>, requirements: CoverRequirements): string {
  const cells = part.entry.sources.map((source, sourceIndex) => {
    const result = sourceCells(source, plan.buy(part.item.id, sourceIndex))
    addToTotal(totals, source.supplier, source.currency, result.linePrice)
    return result
  })
  const covers = part.covers.map((cover) => coverText(cover, requirements)).join("\n")
  const site = part.entry.sources[0]?.supplier
  if (site === undefined || part.entry.sources.length !== 1) {
    throw new Error(`renderSetMarkdown: ${part.item.catalogId} is not narrowed to its one picked source - a bug in plan-cost.ts.`)
  }
  return row([
    part.item.catalogId, site, covers, String(part.total),
    joinPerSource(cells.map((c) => c.buy)), part.entry.description, manufacturerCell(part.entry),
    joinPerSource(cells.map((c) => c.link)), joinPerSource(cells.map((c) => c.unit)),
    joinPerSource(cells.map((c) => c.line)),
  ])
}

/** Lines a member neither buys nor excludes: unchosen, or chosen as an id the catalog lacks. */
function notChosenRows(members: readonly RenderedMember[]): readonly string[] {
  return members.flatMap((member) => {
    const excluded = excludedKeys(member.bom)
    return sortLines(member.lines.filter((line) => !excluded.has(line.key))).flatMap((line) => {
      const partId = member.bom.lines[line.key]?.part
      if (partId !== undefined && member.catalog.has(partId)) return []
      const state = partId === undefined ? "not chosen" : `unknown part "${partId}"`
      return [row([member.name, line.designators.join(", "), needsText(line), state])]
    })
  })
}

function notBoughtRows(members: readonly RenderedMember[]): readonly string[] {
  return members.flatMap((member) => {
    const why = new Map(member.bom.excluded.map((exclusion) => [exclusion.line, exclusion.why]))
    return sortLines(member.lines.filter((line) => why.has(line.key))).map((line) =>
      row([member.name, line.designators.join(", "), needsText(line), why.get(line.key) ?? ""]))
  })
}

function allowanceRows(members: readonly RenderedMember[]): readonly string[] {
  return members.flatMap((member) => allowanceCells(member.lines, member.bom).map((cells) => row([member.name, ...cells])))
}

function nothingToBuyRows(members: readonly RenderedMember[]): readonly string[] {
  return members.flatMap((member) => member.nothingToBuy.map((group) =>
    row([member.name, group.designators.join(", "), group.what, group.footprintName])))
}

function section(heading: string, header: readonly string[], rows: readonly string[]): readonly string[] {
  return rows.length === 0 ? [] : ["", `## ${heading}`, "", ...table(header, rows)]
}

function setSummary(set: BomSet, members: readonly RenderedMember[]): readonly string[] {
  const names = members.map((member) => member.name)
  const builds = set.sets === 1 ? "one set" : `${set.sets} sets`
  const summary = `One order for ${builds} of ${members.length} board(s): ${names.join(", ")}.`
  const incomplete = members.filter((member) => !member.complete).map((member) => member.name)
  if (incomplete.length === 0) return [summary]
  return [
    summary, "",
    `Incomplete: ${incomplete.join(", ")} - run make bom in each board named; this order lacks their missing parts.`,
  ]
}

/** The set's BOM.md, from its members as each one's own `make bom` evaluated them, and the recorded order
 * their picks make at the set's purchasing. */
export function renderSetMarkdown(
  setName: string, set: BomSet, members: readonly RenderedMember[], order: PickedOrder, gate: UploadGate, selection: SelectionNotes,
): string {
  const parts = order.cost.parts
  const plan = order.cost.plan
  const totals = new Map<string, Total>()
  const requirements = coverRequirements(members)
  const partRows = parts.map((part) => partRow(part, plan, totals, requirements))

  const output: string[] = [`# ${setName} bill of materials`, "", ...setSummary(set, members)]
  output.push(...section("Parts", PART_HEADER, partRows))
  output.push(...section("Not chosen", ["Board", "Designators", "Needs", "State"], notChosenRows(members)))
  output.push(...section("Not bought here", ["Board", "Designators", "Needs", "Why"], notBoughtRows(members)))
  output.push(...section("Body allowances", ["Board", ...ALLOWANCE_HEADER], allowanceRows(members)))
  output.push(...section("Nothing to buy", ["Board", "Designators", "What", "Footprint"], nothingToBuyRows(members)))
  output.push("", "## Totals", "", renderTotalsTable(totals), ...renderBulkNote(plan.decisions))
  output.push(...selectionSections(selection))
  output.push(...renderUploadNote(parts.map((part) => part.item), plan, gate))
  return `${output.join("\n")}\n`
}
