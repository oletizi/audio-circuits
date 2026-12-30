/**
 * Comparing a board's derived needs against its `bom.json`'s recorded picks and the shared catalog:
 * what `make bom` reports. Never writes anything.
 *
 * A pick is met when its part still fits the line's full requirement (tools/bom/requirement-fit.ts)
 * and its source at the recorded site still qualifies on status (tools/bom/candidates.ts) - the same
 * test select chose it by. A pin that no longer meets its line is reported with its why (Review
 * Focus 3), and nothing here replaces it.
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md; docs/superpowers/specs/2026-12-27-part-selection-design.md
 */
import { checkAllowance, type Misfit } from "./fit.ts"
import { compareLines, sortLines } from "./ordering.ts"
import type { BomLine, RequiredLine } from "./types.ts"
import { excludedKeys, type BoardBom, type Extra, type Pick } from "./board-bom.ts"
import type { CatalogEntry } from "./catalog.ts"
import type { BulkDecision } from "./bulk.ts"
import { bulkDecisionText } from "./bulk-text.ts"
import { candidatesFor, disqualification, qualifyingSources, type Candidate } from "./candidates.ts"
import { requirementMismatches } from "./extra-candidates.ts"
import { requiredMisfits } from "./requirement-fit.ts"

export interface UnmetPick {
  readonly line: BomLine
  readonly part: string
  readonly site: string
  /** The pin's why, when the pick is a pin. */
  readonly pin?: string
  readonly misfits: readonly Misfit[]
}

export interface UnmetExtra {
  readonly index: number
  readonly why: string
  readonly part: string
  readonly site: string
  readonly misfits: readonly Misfit[]
}

export interface BomReport {
  readonly unchosen: readonly BomLine[]
  /** Keys in bom.json's lines, excluded or allowances the circuit no longer has. */
  readonly removed: readonly string[]
  readonly unmet: readonly UnmetPick[]
  readonly unmetExtras: readonly UnmetExtra[]
  /** Catalog ids named in bom.json that do not exist. */
  readonly unknownParts: readonly string[]
  readonly stalePrices: readonly { readonly part: string; readonly supplier: string; readonly checked: string }[]
  /** Prototype bulk buys NOT taken (tools/bom/bulk.ts). Information, never a reason the list is incomplete. */
  readonly bulkDropped: readonly BulkDecision[]
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

/** Whole days between two "YYYY-MM-DD" dates, read as UTC midnights so neither the
 * host's time zone nor daylight-saving shifts can move a date by a day. */
function daysBetween(from: string, to: string): number {
  const fromMs = Date.parse(`${from}T00:00:00Z`)
  const toMs = Date.parse(`${to}T00:00:00Z`)
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) {
    throw new Error(
      `daysBetween: could not parse "${from}" or "${to}" as a "YYYY-MM-DD" date. Pass an ISO ` +
        '"YYYY-MM-DD" date for both `today` and the catalog entry\'s `checked` field.',
    )
  }
  return Math.round((toMs - fromMs) / MS_PER_DAY)
}

/**
 * Refuses any allowance in `bom` that cannot mean anything for its line (tools/bom/fit.ts
 * `checkAllowance`), chosen or not. A key the circuit no longer has is not refused here:
 * `compareBom` reports it as removed. `where` names the bom.json.
 */
export function checkAllowances(lines: readonly BomLine[], bom: BoardBom, where: string): void {
  const lineByKey = new Map(lines.map((line) => [line.key, line]))
  for (const [key, allowance] of Object.entries(bom.allowances)) {
    const line = lineByKey.get(key)
    if (line !== undefined) checkAllowance(line, allowance, where)
  }
}

/** A status problem as a misfit, so the report states it like any other. `candidates` are what does
 * qualify, which is how an nrnd pick beside an active part is told from a status of its own. */
function statusMisfit(entry: CatalogEntry, site: string, candidates: readonly Candidate[]): Misfit {
  return {
    field: `status at ${site}`,
    needed: "active (or nrnd while no active part fits) and normally-stocked",
    found: disqualification(entry, site, candidates),
  }
}

function pickMisfits(
  line: RequiredLine, pick: Pick, entry: CatalogEntry, bom: BoardBom,
  catalog: ReadonlyMap<string, CatalogEntry>, exists: (repoPath: string) => boolean,
): readonly Misfit[] {
  const allowance = bom.allowances[line.key]
  const found = requiredMisfits(line, entry, allowance, exists)
  if (found.length > 0) return found
  const candidates = candidatesFor(line, catalog, allowance, new Set(), exists)
  const qualifies = candidates.some((candidate) => candidate.entry.id === pick.part && candidate.site === pick.site)
  return qualifies ? [] : [statusMisfit(entry, pick.site, candidates)]
}

function extraMisfits(extra: Extra, entry: CatalogEntry, heightMaxMm: number | undefined): readonly Misfit[] {
  const found = extra.requirement === undefined ? [] : requirementMismatches(extra.requirement, entry, heightMaxMm)
  if (found.length > 0) return found
  const candidates = qualifyingSources([entry], new Set())
  const qualifies = candidates.some((candidate) => candidate.site === extra.site)
  return qualifies ? [] : [statusMisfit(entry, extra.site, candidates)]
}

function stalePrices(
  bom: BoardBom, catalog: ReadonlyMap<string, CatalogEntry>, today: string, staleDays: number,
): BomReport["stalePrices"] {
  const picks: readonly { readonly part: string; readonly site: string }[] = [...Object.values(bom.lines), ...bom.extras]
  const seen = new Set<string>()
  const out: { part: string; supplier: string; checked: string }[] = []
  for (const pick of picks) {
    const entry = catalog.get(pick.part)
    const source = entry?.sources.find((candidate) => candidate.supplier === pick.site)
    if (entry === undefined || source === undefined || seen.has(`${entry.id}@${pick.site}`)) continue
    seen.add(`${entry.id}@${pick.site}`)
    if (daysBetween(source.checked, today) > staleDays) out.push({ part: entry.id, supplier: source.supplier, checked: source.checked })
  }
  return out
}

/**
 * Compares what the circuit needs (`lines`, from `deriveRequiredNeeds`) against the board's recorded
 * picks (`bom`) and the shared catalog. `bulkDecisions` are the recorded order's
 * (tools/bom/picked.ts); `today` and `staleDays` decide `stalePrices` only.
 */
export function compareBom(
  lines: readonly RequiredLine[],
  bom: BoardBom,
  catalog: ReadonlyMap<string, CatalogEntry>,
  options: {
    readonly today: string
    readonly staleDays: number
    readonly bulkDecisions: readonly BulkDecision[]
    readonly exists: (repoPath: string) => boolean
    /** The board's body-height bound, applied to upright requirement extras (tools/bom/extra-candidates.ts). */
    readonly heightMaxMm: number | undefined
  },
): BomReport {
  const lineByKey = new Map(lines.map((line) => [line.key, line]))
  const excluded = excludedKeys(bom)
  const unchosen = sortLines(lines.filter((line) => bom.lines[line.key] === undefined && !excluded.has(line.key)))
  const removed = [
    ...Object.keys(bom.lines), ...bom.excluded.map((exclusion) => exclusion.line), ...Object.keys(bom.allowances),
  ].filter((key) => !lineByKey.has(key))
  checkAllowances(lines, bom, "bom.json")

  const unknownPartIds = new Set<string>()
  const unmet: UnmetPick[] = []
  for (const [key, pick] of Object.entries(bom.lines)) {
    const line = lineByKey.get(key)
    if (line === undefined) continue // reported as "removed" instead
    const entry = catalog.get(pick.part)
    if (entry === undefined) {
      unknownPartIds.add(pick.part)
      continue
    }
    const found = pickMisfits(line, pick, entry, bom, catalog, options.exists)
    if (found.length > 0) {
      unmet.push({ line, part: pick.part, site: pick.site, misfits: found, ...(pick.by === "pin" ? { pin: pick.why } : {}) })
    }
  }
  unmet.sort((a, b) => compareLines(a.line, b.line))

  const unmetExtras: UnmetExtra[] = []
  bom.extras.forEach((extra, index) => {
    const entry = catalog.get(extra.part)
    if (entry === undefined) {
      unknownPartIds.add(extra.part)
      return
    }
    const found = extraMisfits(extra, entry, options.heightMaxMm)
    if (found.length > 0) unmetExtras.push({ index, why: extra.why, part: extra.part, site: extra.site, misfits: found })
  })

  return {
    unchosen, removed, unmet, unmetExtras,
    unknownParts: [...unknownPartIds],
    stalePrices: stalePrices(bom, catalog, options.today, options.staleDays),
    bulkDropped: options.bulkDecisions.filter((decision) => decision.outcome !== "bulk"),
  }
}

/** Whether the parts list is complete: nothing unchosen, nothing removed, every pick met, and no
 * unknown catalog id. Staleness does not affect completeness. */
export function isComplete(report: BomReport): boolean {
  return (
    report.unchosen.length === 0 &&
    report.removed.length === 0 &&
    report.unmet.length === 0 &&
    report.unmetExtras.length === 0 &&
    report.unknownParts.length === 0
  )
}

export function misfitText(misfit: Misfit): string {
  return `${misfit.field}: needed ${misfit.needed}, found ${misfit.found}`
}

/** One unmet pick as a sentence, naming the line and, for a pin, its why. */
export function unmetText(item: UnmetPick): string {
  const pinned = item.pin === undefined ? "" : `, pinned because: ${item.pin} -`
  return `${item.line.key}: "${item.part}" at ${item.site}${pinned} (${item.misfits.map(misfitText).join("; ")})`
}

/** A human-readable rendering of a `BomReport`, one section per category, each item named alongside
 * its fix. Deterministic: the categories are always in the same order. */
export function reportText(report: BomReport): string {
  const sections: string[] = []
  if (report.unchosen.length > 0) {
    sections.push(
      `${report.unchosen.length} line(s) with no part picked - run make select:`,
      ...report.unchosen.map((line) => `  - ${line.key} (${line.designators.join(", ")})`),
    )
  }
  if (report.removed.length > 0) {
    sections.push(
      `${report.removed.length} picked, excluded or allowed line(s) the circuit no longer has - remove the key ` +
        "from bom.json:",
      ...report.removed.map((key) => `  - ${key}`),
    )
  }
  if (report.unmet.length > 0) {
    sections.push(
      `${report.unmet.length} picked part(s) that no longer fit or qualify - run make select, or for a pin ` +
        "choose again by hand (a pin is never replaced by the search):",
      ...report.unmet.map((item) => `  - ${unmetText(item)}`),
    )
  }
  if (report.unmetExtras.length > 0) {
    sections.push(
      `${report.unmetExtras.length} extra(s) whose part no longer meets its requirement or qualifies - run make select:`,
      ...report.unmetExtras.map((item) =>
        `  - extras[${item.index}] (${item.why}): "${item.part}" at ${item.site} (${item.misfits.map(misfitText).join("; ")})`),
    )
  }
  if (report.unknownParts.length > 0) {
    sections.push(
      `${report.unknownParts.length} catalog id(s) named in bom.json that do not exist - run make select, ` +
        "or add the catalog entry:",
      ...report.unknownParts.map((id) => `  - ${id}`),
    )
  }
  if (report.stalePrices.length > 0) {
    sections.push(
      `${report.stalePrices.length} price(s) older than the staleness limit - refresh with the parts tool:`,
      ...report.stalePrices.map((item) => `  - "${item.part}" at ${item.supplier}, checked ${item.checked}`),
    )
  }
  const summary = sections.length === 0
    ? ["The parts list matches the circuit: every line is picked and every pick fits and qualifies."]
    : sections
  if (report.bulkDropped.length === 0) return summary.join("\n")
  return [
    ...summary,
    `${report.bulkDropped.length} bulk buy(s) not taken (information only - these parts are bought at ` +
      "the covered quantity):",
    ...report.bulkDropped.map((decision) => `  - ${bulkDecisionText(decision)}`),
  ].join("\n")
}
