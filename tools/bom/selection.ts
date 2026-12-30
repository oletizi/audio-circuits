/**
 * The selection problem for one board or a whole set (spec section 5): every bought line and extra
 * as a `SelectionLine` with its qualifying candidates, and every declared coupling bound to the
 * lines its two positions became. `bom select` searches it (tools/bom/select.ts); `make bom`
 * searches it offline, with nothing struck, only to say whether cheaper qualifying parts are now in
 * the catalog (tools/bom/run.ts). Neither path prices anything here.
 *
 * A pin is its line's only candidate, and only while it still fits and qualifies; otherwise the
 * line has none, and `empty` says why, naming the pin's own why (Review Focus 3). A line with no
 * candidate is listed in `empty` rather than refused here, so the caller can refuse once, naming
 * every such line.
 */
import { excludedKeys, type Allowance, type BoardBom, type ExtraDraft, type PinPick } from "./board-bom.ts"
import { candidatesFor, disqualification, sourceKey, sourceStatusProblem, type Candidate } from "./candidates.ts"
import type { CatalogEntry } from "./catalog.ts"
import type { CouplingCheck } from "./coupling.ts"
import { extraCandidates, requirementMismatches } from "./extra-candidates.ts"
import type { SelectionLine } from "./plan-cost.ts"
import { requiredMisfits } from "./requirement-fit.ts"
import { enforcedHeightMaxMm, type BoardRequirements } from "./requirements.ts"
import type { RequiredLine } from "./types.ts"

/** One board's part of the problem. `board` is its name, which prefixes every line id. */
export interface BoardSelectionInput {
  readonly board: string
  readonly lines: readonly RequiredLine[]
  readonly requirements: BoardRequirements
  readonly excluded: ReadonlySet<string>
  readonly allowances: Readonly<Record<string, Allowance>>
  readonly pins: Readonly<Record<string, PinPick>>
  readonly extras: readonly ExtraDraft[]
  /** The bom.json, named in refusals. */
  readonly where: string
}

export interface EmptyLine {
  readonly lineId: string
  readonly why: string
}

export interface Selection {
  readonly lines: readonly SelectionLine[]
  readonly couplings: readonly CouplingCheck[]
  readonly empty: readonly EmptyLine[]
}

export function lineSelectionId(board: string, key: string): string {
  return `${board}|${key}`
}

export function extraSelectionId(board: string, index: number): string {
  return `${board}|extra:${index}`
}

/** Every supplier the catalog has a source at, for a refusal that names where nothing qualified. */
function catalogSites(catalog: ReadonlyMap<string, CatalogEntry>): string {
  const sites = [...new Set([...catalog.values()].flatMap((entry) => entry.sources.map((source) => source.supplier)))].sort()
  return sites.length === 0 ? "any site (the catalog has no sources)" : sites.join(" or ")
}

function struckNote(candidates: readonly Candidate[]): string {
  return candidates.map((candidate) => sourceKey(candidate.entry.id, candidate.site)).join(", ")
}

interface LineContext {
  readonly catalog: ReadonlyMap<string, CatalogEntry>
  readonly struck: ReadonlySet<string>
  readonly exists: (repoPath: string) => boolean
}

function pinCandidates(
  line: RequiredLine, pin: PinPick, allowance: Allowance | undefined, context: LineContext,
): { readonly candidates: readonly Candidate[]; readonly why?: string } {
  const pinned = `pinned ${pin.part} at ${pin.site} (pinned because: ${pin.why})`
  const entry = context.catalog.get(pin.part)
  if (entry === undefined) return { candidates: [], why: `${pinned} names no catalog entry in parts/` }
  const misfits = requiredMisfits(line, entry, allowance, context.exists)
  if (misfits.length > 0) {
    const text = misfits.map((misfit) => `${misfit.field}: needed ${misfit.needed}, found ${misfit.found}`).join("; ")
    return { candidates: [], why: `${pinned} no longer fits the line (${text})` }
  }
  const all = candidatesFor(line, context.catalog, allowance, context.struck, context.exists)
  const candidates = all.filter((candidate) => candidate.entry.id === pin.part && candidate.site === pin.site)
  if (candidates.length > 0) return { candidates }
  if (context.struck.has(sourceKey(pin.part, pin.site))) {
    return { candidates: [], why: `${pinned} was struck by the live check (short of stock, or no longer qualifying)` }
  }
  return { candidates: [], why: `${pinned} no longer qualifies: ${disqualification(entry, pin.site, all)}` }
}

function lineCandidates(
  line: RequiredLine, input: BoardSelectionInput, context: LineContext,
): { readonly candidates: readonly Candidate[]; readonly why?: string } {
  const allowance = input.allowances[line.key]
  const pin = input.pins[line.key]
  if (pin !== undefined) return pinCandidates(line, pin, allowance, context)
  const candidates = candidatesFor(line, context.catalog, allowance, context.struck, context.exists)
  if (candidates.length > 0) return { candidates }
  const unstruck = candidatesFor(line, context.catalog, allowance, new Set(), context.exists)
  if (unstruck.length > 0) {
    return { candidates, why: `every qualifying source was struck by the live check (${struckNote(unstruck)})` }
  }
  return { candidates, why: `no qualifying part at ${catalogSites(context.catalog)}: no catalog entry fits the line and qualifies on status` }
}

function extraWhy(extra: ExtraDraft, context: LineContext, heightMaxMm: number | undefined): string {
  const unstruck = extraCandidates(extra, context.catalog, new Set(), heightMaxMm)
  if (unstruck.length > 0) return `every qualifying source was struck by the live check (${struckNote(unstruck)})`
  if (extra.requirement === undefined) {
    if (extra.part === undefined) {
      throw new Error("extraWhy: an extra with neither a part nor a requirement - the bom.json parser refuses this, so this is a defect.")
    }
    const entry = context.catalog.get(extra.part)
    if (entry === undefined) return `its part "${extra.part}" names no catalog entry in parts/`
    // No source qualified, so every source has a status problem of its own (an nrnd source would have qualified).
    return `${entry.id} qualifies at no site: ${entry.sources.map((source) => disqualification(entry, source.supplier, [])).join("; ")}`
  }
  const requirement = extra.requirement
  const close = [...context.catalog.values()].filter((entry) => entry.kind === requirement.kind)
    .map((entry) => `${entry.id} (${requirementMismatches(requirement, entry, heightMaxMm).map((misfit) => misfit.field).join(", ") || "status"})`)
  return `no qualifying part at ${catalogSites(context.catalog)} meets its requirement (${requirement.why})` +
    (close.length === 0 ? "" : `; entries of kind ${requirement.kind}: ${close.join(", ")}`)
}

function boardCouplings(input: BoardSelectionInput, bought: readonly RequiredLine[]): readonly CouplingCheck[] {
  const lineOf = (id: string, role: string, index: number): string => {
    const line = bought.find((candidate) => candidate.componentIds.includes(id))
    if (line === undefined) {
      throw new Error(
        `${input.where}: couplings[${index}] names ${role} "${id}", which is on no bought line (an excluded line, or a ` +
          "position with nothing to buy). A coupling is checked against the parts bought; it is not skipped.",
      )
    }
    return lineSelectionId(input.board, line.key)
  }
  return input.requirements.couplings.map((coupling, index) => ({
    board: input.board, coupling,
    regulatorLine: lineOf(coupling.regulator, "regulator", index),
    capacitorLine: lineOf(coupling.capacitor, "capacitor", index),
  }))
}

function refuseStalePins(input: BoardSelectionInput): void {
  const keys = new Set(input.lines.map((line) => line.key))
  for (const key of Object.keys(input.pins)) {
    if (!keys.has(key) || input.excluded.has(key)) {
      throw new Error(
        `${input.where}: lines["${key}"] is a pin for a line this board ${keys.has(key) ? "excludes" : "no longer has"}, ` +
          "so the hand choice would bind nothing. Remove the pin, or re-key it to a line make bom reports.",
      )
    }
  }
}

export function buildSelection(
  inputs: readonly BoardSelectionInput[], catalog: ReadonlyMap<string, CatalogEntry>,
  struck: ReadonlySet<string>, exists: (repoPath: string) => boolean,
): Selection {
  const context: LineContext = { catalog, struck, exists }
  const lines: SelectionLine[] = []
  const couplings: CouplingCheck[] = []
  const empty: EmptyLine[] = []
  for (const input of inputs) {
    refuseStalePins(input)
    const bought = input.lines.filter((line) => !input.excluded.has(line.key))
    for (const line of bought) {
      const id = lineSelectionId(input.board, line.key)
      const { candidates, why } = lineCandidates(line, input, context)
      if (why !== undefined) empty.push({ lineId: id, why })
      lines.push({ id, board: input.board, label: line.designators.join(", "), need: line.quantity, spares: true, candidates })
    }
    input.extras.forEach((extra, index) => {
      const id = extraSelectionId(input.board, index)
      const heightMaxMm = enforcedHeightMaxMm(input.requirements)
      const candidates = extraCandidates(extra, catalog, struck, heightMaxMm)
      if (candidates.length === 0) empty.push({ lineId: id, why: extraWhy(extra, context, heightMaxMm) })
      lines.push({ id, board: input.board, label: extra.why, need: extra.quantity, spares: extra.spares, candidates })
    })
    couplings.push(...boardCouplings(input, bought))
  }
  return { lines, couplings, empty }
}

/** The selection input a recorded bom.json describes: its pins stay pins, every other pick is open
 * again, and each extra is its requirement or its fixed part. */
export function selectionInputFromBom(
  board: string, lines: readonly RequiredLine[], requirements: BoardRequirements, bom: BoardBom, where: string,
): BoardSelectionInput {
  const pins: Record<string, PinPick> = {}
  for (const [key, pick] of Object.entries(bom.lines)) if (pick.by === "pin") pins[key] = pick
  const extras: ExtraDraft[] = bom.extras.map((extra) => extra.requirement === undefined
    ? { part: extra.part, quantity: extra.quantity, why: extra.why, spares: extra.spares }
    : { quantity: extra.quantity, why: extra.why, spares: extra.spares, requirement: extra.requirement })
  return {
    board, lines, requirements, excluded: excludedKeys(bom), allowances: bom.allowances, pins, extras, where,
  }
}
