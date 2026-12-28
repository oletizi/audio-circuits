/**
 * `bom select` (`make select`): the one step that touches the network and writes bom.json (spec
 * sections 5 and 6; Settled 1 and 3).
 *
 * 1. Build every bought line and extra as a selection line with its qualifying candidates, and bind
 *    the declared couplings (tools/bom/selection.ts). A pin is its line's only candidate.
 * 2. Choose the order by the one-site rule and the local search (tools/bom/site-plan.ts).
 * 3. Check every chosen source live (tools/bom/live-check.ts). A struck source is removed and the
 *    WHOLE plan recomputed - site, search, buy quantities, couplings - and checked again, until
 *    nothing new is struck.
 * 4. Stage the picks for bom.json (`by: "rule"` with today's date; a pin stays a pin) with the
 *    `liveCheck`, and regenerate BOM.md and the upload files from them through `make bom`'s own
 *    path (tools/bom/run.ts), so what select writes is exactly what `make check` re-derives. All of
 *    it is held in memory (tools/bom/staged-fs.ts) and reaches disk only once every rendering has
 *    succeeded: a rendering that refuses leaves bom.json, bom-set.json and the upload files untouched.
 *
 * A set writes picks into every member's bom.json, its own `liveCheck` into bom-set.json, and drops
 * any `liveCheck` a member had: the member's picks are now the set's, checked at the set's buy
 * quantities, not its own.
 *
 * NOTHING IS WRITTEN UNLESS EVERY STEP SUCCEEDED. A line with no qualifying candidate (none at any
 * site, a pin that no longer fits or qualifies, every source struck) refuses, naming each such line
 * and why. A refused or impossible lookup - no network, a rate limit, a client that could not be
 * built - refuses, naming the supplier (Review Focus 4). Either way no pick and no upload file is
 * written, and the message says so.
 */
import path from "node:path"
import { parseBoardBomForSelect, type BoardBomDraft, type LiveCheck, type Pick, type Purchasing } from "./board-bom.ts"
import { loadBoardInputs, REAL_BOM_FS, type BoardInputs, type BomDeps, type BomFs } from "./board-inputs.ts"
import { checkAllowance } from "./fit.ts"
import { stagedFs } from "./staged-fs.ts"
import { liveCheck } from "./live-check.ts"
import { readJson, requireBomJson, runBom } from "./run.ts"
import { bomSetPath, memberDeclaration, readBomSet, runBomSet } from "./run-set.ts"
import { buildSelection, extraSelectionId, lineSelectionId, type BoardSelectionInput } from "./selection.ts"
import { chooseSitePlan, type SitePlan } from "./site-plan.ts"
import { isRecord } from "../perfboard/guards.ts"
import type { PerfboardDeclaration } from "../perfboard/declaration.ts"
import { moduleRepoRoot } from "../perfboard/repo-root.ts"
import type { SupplierClients } from "../suppliers/refresh.ts"

export interface SelectDeps extends BomDeps {
  /** Built by tools/suppliers/clients.ts in production (credentials read only there); fakes in tests. */
  readonly clients: SupplierClients
}

export interface SelectResult {
  readonly plan: SitePlan
  readonly struck: ReadonlySet<string>
  /** Why each struck source was struck, by `${entryId}@${site}`. */
  readonly reasons: ReadonlyMap<string, string>
  /** The live check the written picks passed: its date and the sites looked up. */
  readonly liveCheck: LiveCheck
  /** Repo-relative paths, in the order written. */
  readonly written: readonly string[]
  /** What regenerating BOM.md printed (`make bom`'s report). */
  readonly output: string
}

const NOTHING_WRITTEN = "Nothing was written: no picks and no upload files."

/** One board as select reads it: its inputs, its bom.json as written, and what select needs from it. */
interface Target {
  readonly declaration: PerfboardDeclaration
  readonly inputs: BoardInputs
  readonly bomFile: string
  readonly raw: Record<string, unknown>
  readonly draft: BoardBomDraft
  readonly selection: BoardSelectionInput
}

/** An allowance or exclusion select cannot carry onto a line is refused rather than written back silently. */
function refuseStaleKeys(inputs: BoardInputs, draft: BoardBomDraft, bomFile: string): void {
  const lines = new Map(inputs.lines.map((line) => [line.key, line]))
  const stale = [...Object.keys(draft.allowances), ...draft.excluded.map((exclusion) => exclusion.line)].filter((key) => !lines.has(key))
  if (stale.length > 0) {
    throw new Error(
      `${bomFile}: allowances or exclusions name line(s) the circuit no longer has: ${stale.map((key) => `"${key}"`).join(", ")}. ` +
        `Re-key or remove them; select does not carry them over unread. ${NOTHING_WRITTEN}`,
    )
  }
  for (const [key, allowance] of Object.entries(draft.allowances)) {
    const line = lines.get(key)
    if (line !== undefined) checkAllowance(line, allowance, bomFile)
  }
}

async function target(declaration: PerfboardDeclaration, deps: BomDeps): Promise<Target> {
  const fs = deps.fs ?? REAL_BOM_FS
  const bomFile = requireBomJson(declaration, fs)
  const json = readJson(bomFile, fs)
  if (!isRecord(json)) throw new Error(`${bomFile}: the board bom is a ${typeof json}, not an object.`)
  const draft = parseBoardBomForSelect(json, bomFile)
  const inputs = await loadBoardInputs(declaration, deps)
  refuseStaleKeys(inputs, draft, bomFile)
  const selection: BoardSelectionInput = {
    board: inputs.name, lines: inputs.lines, requirements: inputs.requirements,
    excluded: new Set(draft.excluded.map((exclusion) => exclusion.line)), allowances: draft.allowances,
    pins: draft.pins, extras: draft.extras, where: bomFile,
  }
  return { declaration, inputs, bomFile, raw: json, draft, selection }
}

interface Chosen {
  readonly plan: SitePlan
  readonly struck: ReadonlySet<string>
  readonly reasons: ReadonlyMap<string, string>
  readonly liveCheck: LiveCheck
}

/** Steps 1 to 3: choose, check live, strike and recompute until nothing new is struck. */
async function chooseLive(
  targets: readonly Target[], purchasing: Purchasing, sets: number, clients: SupplierClients,
): Promise<Chosen> {
  const first = targets[0]
  if (first === undefined) throw new Error("select: nothing to select - a set with no members is refused by parseBomSet.")
  const { catalog, exists, today } = first.inputs
  const struck = new Set<string>()
  const reasons = new Map<string, string>()
  for (;;) {
    const selection = buildSelection(targets.map((one) => one.selection), catalog, struck, exists)
    if (selection.empty.length > 0) {
      const struckText = [...reasons].map(([key, why]) => `  - ${key}: ${why}`)
      throw new Error([
        `select refused: ${selection.empty.length} line(s) have no candidate to buy:`,
        ...selection.empty.map((line) => `  - ${line.lineId}: ${line.why}`),
        ...(struckText.length === 0 ? [] : ["Struck by the live check this run:", ...struckText]),
        "Add a qualifying part to parts/ (the part researcher), or pin one by hand with its why. A line is never left out silently.",
        NOTHING_WRITTEN,
      ].join("\n"))
    }
    const plan = chooseSitePlan(selection.lines, selection.couplings, purchasing, sets)
    const check = await liveCheck(plan, clients, today)
    if (check.failures.length > 0) {
      throw new Error([`select refused: the live stock check could not complete:`, ...check.failures.map((line) => `  - ${line}`), NOTHING_WRITTEN].join("\n"))
    }
    if (check.struck.size === 0) return { plan, struck, reasons, liveCheck: { date: today, sites: check.sites } }
    for (const key of check.struck) {
      const why = check.reasons.get(key)
      if (why === undefined) throw new Error(`select: the live check struck ${key} without a reason - a defect in live-check.ts.`)
      struck.add(key)
      reasons.set(key, why)
    }
  }
}

function chosenAt(plan: SitePlan, id: string): { readonly part: string; readonly site: string } {
  const candidate = plan.assignment.get(id)
  if (candidate === undefined) throw new Error(`select: line "${id}" has no candidate in the chosen plan - a bug in site-plan.ts.`)
  return { part: candidate.entry.id, site: candidate.site }
}

/** Step 4 for one board: its bom.json with the plan's picks (and `liveCheck`, for a board selected alone). */
function pickedJson(one: Target, plan: SitePlan, today: string, live: LiveCheck | undefined): string {
  const lines: Record<string, Pick> = {}
  const excluded = one.selection.excluded
  for (const line of one.inputs.lines) {
    if (excluded.has(line.key)) continue
    const pin = one.draft.pins[line.key]
    lines[line.key] = pin ?? { ...chosenAt(plan, lineSelectionId(one.inputs.name, line.key)), by: "rule", selected: today }
  }
  const rawExtras = one.raw["extras"]
  if (!Array.isArray(rawExtras)) {
    throw new Error(
      `${one.bomFile}: "extras" is missing or not an array. Add "extras": [] to the bom.json (an empty list when the ` +
        "board buys nothing beyond its lines); select.ts does not default it, since a missing key is a malformed file.",
    )
  }
  const extras = rawExtras.map((extra: unknown, index: number) => {
    if (!isRecord(extra)) {
      throw new Error(`${one.bomFile}: extras[${index}] is not an object, which the bom.json parser refuses - a defect in select.ts.`)
    }
    const { part: _part, site: _site, selected: _selected, ...rest } = extra
    return { ...rest, ...chosenAt(plan, extraSelectionId(one.inputs.name, index)), selected: today }
  })
  const { liveCheck: _previous, ...kept } = one.raw
  return `${JSON.stringify({ ...kept, lines, extras, ...(live === undefined ? {} : { liveCheck: live }) }, null, 2)}\n`
}

function relative(deps: BomDeps, files: readonly string[]): readonly string[] {
  const root = deps.repoRoot ?? moduleRepoRoot()
  return files.map((file) => path.relative(root, file))
}

function fsOf(deps: BomDeps): BomFs {
  return deps.fs ?? REAL_BOM_FS
}

/** `make bom`'s report without its "wrote" lines: select lists what it wrote once, after committing. */
function reportOnly(output: string): string {
  return output.split("\n").filter((line) => !line.startsWith("wrote ")).join("\n")
}

export async function selectBoard(declaration: PerfboardDeclaration, deps: SelectDeps): Promise<SelectResult> {
  const one = await target(declaration, deps)
  const chosen = await chooseLive([one], one.draft.purchasing, 1, deps.clients)
  const staged = stagedFs(fsOf(deps))
  staged.writeText(one.bomFile, pickedJson(one, chosen.plan, one.inputs.today, chosen.liveCheck))
  const run = await runBom(declaration, { ...deps, fs: staged })
  return { ...chosen, written: relative(deps, staged.commit()), output: reportOnly(run.output) }
}

export async function selectSet(dir: string, deps: SelectDeps): Promise<SelectResult> {
  const set = readBomSet(dir, deps)
  const setFile = bomSetPath(dir)
  const targets: Target[] = []
  for (const boardDir of set.boards) targets.push(await target(memberDeclaration(boardDir, setFile, deps), deps))
  const chosen = await chooseLive(targets, set.purchasing, set.sets, deps.clients)
  const staged = stagedFs(fsOf(deps))
  const stagedDeps = { ...deps, fs: staged }
  for (const one of targets) staged.writeText(one.bomFile, pickedJson(one, chosen.plan, one.inputs.today, undefined))
  const raw = readJson(setFile, staged)
  if (!isRecord(raw)) throw new Error(`${setFile}: the set is a ${typeof raw}, not an object.`)
  staged.writeText(setFile, `${JSON.stringify({ ...raw, liveCheck: chosen.liveCheck }, null, 2)}\n`)
  for (const one of targets) await runBom(one.declaration, stagedDeps)
  const run = await runBomSet(dir, stagedDeps)
  return { ...chosen, written: relative(deps, staged.commit()), output: reportOnly(run.output) }
}

