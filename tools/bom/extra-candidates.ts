/**
 * An extra's candidates (spec Settled 1; plan Task 11). An extra with a `requirement` admits every
 * catalog entry of the requirement's kind whose `Specs` equal each listed field - unstated is a
 * mismatch, never a pass - and is then chosen among them like a line. An extra without one names its
 * part, so only that entry's sources are candidates and select chooses the site alone. Either way the
 * source must qualify on status (tools/bom/candidates.ts `qualifyingSources`).
 *
 * HEIGHT. Under a board's `bodyHeightMaxMm` an UPRIGHT requirement extra takes the same height check a
 * line does (tools/bom/requirement-fit.ts `heightBoundMisfit`). An extra is upright when its
 * requirement lists `pins` or `rowSpacingMm`: only a part that holds pins - a DIP or TO-92 socket, a
 * header - is specified by them, and such a part stands on the board's face. That is decided from the
 * requirement and not from the entries, so a socket that states no height is a misfit rather than a
 * part the check never looked at. A fixed extra (no requirement: wire, knobs) is not bounded.
 */
import type { ExtraRequirement } from "./board-bom.ts"
import { qualifyingSources, type Candidate } from "./candidates.ts"
import type { CatalogEntry } from "./catalog.ts"
import type { Misfit } from "./fit.ts"
import { heightBoundMisfit } from "./requirement-fit.ts"

/** The extra as candidates read it: a fixed part, or a requirement. */
export interface ExtraNeed {
  readonly part?: string
  readonly requirement?: ExtraRequirement
}

/** Whether a requirement extra stands upright on the board (see the module comment). */
export function isUprightRequirement(requirement: ExtraRequirement): boolean {
  return requirement.specs.pins !== undefined || requirement.specs.rowSpacingMm !== undefined
}

/** `heightMaxMm` is the board's body-height bound (BoardRequirements `bodyHeightMaxMm`), or undefined. */
export function requirementMismatches(
  requirement: ExtraRequirement, entry: CatalogEntry, heightMaxMm: number | undefined,
): readonly Misfit[] {
  if (entry.kind !== requirement.kind) return [{ field: "kind", needed: requirement.kind, found: entry.kind }]
  const out: Misfit[] = []
  for (const [field, needed] of Object.entries(requirement.specs)) {
    const found: unknown = Object.entries(entry.specs).find(([key]) => key === field)?.[1]
    if (found !== needed) {
      out.push({ field, needed: String(needed), found: found === undefined ? "unstated" : String(found) })
    }
  }
  const height = isUprightRequirement(requirement) ? heightBoundMisfit(heightMaxMm, entry) : undefined
  return height === undefined ? out : [...out, height]
}

/** The entries an extra may take, before status: the requirement's matches, or the named part. */
function fittingEntries(
  extra: ExtraNeed, catalog: ReadonlyMap<string, CatalogEntry>, heightMaxMm: number | undefined,
): readonly CatalogEntry[] {
  const requirement = extra.requirement
  if (requirement !== undefined) {
    return [...catalog.values()].filter((entry) => requirementMismatches(requirement, entry, heightMaxMm).length === 0)
  }
  if (extra.part === undefined) {
    throw new Error("extraCandidates: an extra with neither a part nor a requirement - the bom.json parser refuses this.")
  }
  const entry = catalog.get(extra.part)
  return entry === undefined ? [] : [entry]
}

export function extraCandidates(
  extra: ExtraNeed, catalog: ReadonlyMap<string, CatalogEntry>, struck: ReadonlySet<string>,
  heightMaxMm: number | undefined,
): readonly Candidate[] {
  return qualifyingSources(fittingEntries(extra, catalog, heightMaxMm), struck)
}
