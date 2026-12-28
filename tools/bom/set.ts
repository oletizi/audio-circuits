/**
 * A set of boards bought as one order: `bom-set.json`, and the sum of its members'
 * bought items by catalog id.
 *
 * A circuit split across several boards (a stack of module boards, a multi-section
 * equaliser) is bought together, so the same catalog part on several boards is ONE line
 * whose need is the sum - and the bulk rule (tools/bom/bulk.ts) runs once on that sum,
 * not once per board. Without this, a prototype buys 100 of a cheap resistor once for
 * every board that uses it.
 *
 * `bom-set.json` sits in its own directory beside the boards:
 *
 *     { "boards": ["../board-a", "../board-b"], "sets": 1, "purchasing": { ...as in bom.json },
 *       "liveCheck": { "date": "YYYY-MM-DD", "sites": [...], "struck": [{ "entry", "site", "reason" }, ...] } }
 *
 * `boards` are directories, resolved against the file's own directory; each must hold a
 * perfboard.json (tools/bom/run-set.ts refuses otherwise). `sets` is how many of the whole
 * set to build. `purchasing` is the set's own: a member's bom.json purchasing is used only
 * for that member's own BOM.md. `liveCheck` is written only by `bom select` in the set's directory
 * (tools/bom/select.ts), which also writes every member's picks and stamps each member's bom.json with
 * `chosenFor` (this set's directory); without it the set has no upload files. A board a set lists is
 * not selected alone (tools/bom/membership.ts).
 *
 * SHRINKAGE APPLIES ONCE, to the set's summed need (controller ruling, Task 4) - not per
 * member and then again on the sum, which would buy spares of spares.
 *
 * Design: docs/superpowers/specs/2026-12-25-bom-every-board-design.md ("A set of boards is
 * one order"); docs/superpowers/specs/2026-09-30-bom-design.md (purchasing, the bulk rule).
 */
import path from "node:path"
import { isRecord } from "../perfboard/guards.ts"
import { parsePurchasing, type BoardBom, type LiveCheck, type Purchasing } from "./board-bom.ts"
import { parseLiveCheck } from "./board-bom-picks.ts"
import type { BuyItem } from "./bulk.ts"
import type { CatalogEntry } from "./catalog.ts"
import type { BomLine } from "./types.ts"

export const BOM_SET_FILE = "bom-set.json"

export interface BomSet {
  /** The directory holding `bom-set.json`; the set's BOM.md is written here. */
  readonly dir: string
  /** The member boards' directories, absolute, in the file's order. */
  readonly boards: readonly string[]
  readonly sets: number
  readonly purchasing: Purchasing
  readonly liveCheck?: LiveCheck
}

function parseBoards(value: unknown, dir: string, file: string): readonly string[] {
  if (value === undefined) {
    throw new Error(`${file}: boards is missing. List the member boards' directories, relative to ${dir}.`)
  }
  if (!Array.isArray(value)) throw new Error(`${file}: boards is a ${typeof value}, not an array.`)
  if (value.length === 0) {
    throw new Error(`${file}: boards is empty. A set is bought for its boards; list at least one directory.`)
  }
  const seen = new Map<string, string>()
  return value.map((entry, index) => {
    if (typeof entry !== "string" || entry.trim() === "") {
      throw new Error(`${file}: boards[${index}] is missing or not a non-empty string.`)
    }
    const resolved = path.resolve(dir, entry)
    const earlier = seen.get(resolved)
    if (earlier !== undefined) {
      throw new Error(
        `${file}: boards[${index}] "${entry}" names ${resolved}, which is already listed as "${earlier}". ` +
          "A board listed twice would be bought twice; to build more than one of the set, set \"sets\".",
      )
    }
    seen.set(resolved, entry)
    return resolved
  })
}

function parseSets(value: unknown, file: string): number {
  if (value === undefined) throw new Error(`${file}: sets is missing. Say how many of the set to build, e.g. 1.`)
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw new Error(`${file}: sets (${String(value)}) must be a positive integer - how many of the set to build.`)
  }
  return value
}

/**
 * Validate a `bom-set.json`. `file` names it in every refusal and its directory is what the
 * boards resolve against. Run-mode purchasing must say `boards: 1`: a run's `boards` and the
 * set's `sets` would both multiply the need, so the count of builds is stated once, in `sets`.
 */
export function parseBomSet(json: unknown, file: string): BomSet {
  if (!isRecord(json)) throw new Error(`${file}: the set is a ${typeof json}, not an object.`)
  const dir = path.dirname(path.resolve(file))
  const boards = parseBoards(json["boards"], dir, file)
  const sets = parseSets(json["sets"], file)
  const purchasing = parsePurchasing(json["purchasing"], file)
  if (purchasing.mode === "run" && purchasing.boards !== 1) {
    throw new Error(
      `${file}: purchasing.boards (${purchasing.boards}) and "sets" (${sets}) would both multiply the ` +
        'set\'s need. State how many to build once, in "sets", and write purchasing.boards as 1.',
    )
  }
  const liveCheck = parseLiveCheck(json["liveCheck"], file)
  return { dir, boards, sets, purchasing, ...(liveCheck === undefined ? {} : { liveCheck }) }
}

/** One member board, as its own `make bom` evaluated it. */
export interface SetMember {
  /** The board's name (its directory's basename), as BOM.md names it. */
  readonly name: string
  readonly lines: readonly BomLine[]
  readonly bom: BoardBom
  readonly catalog: ReadonlyMap<string, CatalogEntry>
}

/** One member's share of a set part: how many, and what it covers there (a line's
 * designators, or an extra's reason). */
export interface SetCover {
  readonly board: string
  readonly count: number
  readonly label: string
}

/** One catalog part across the whole set. */
export interface SetPart {
  readonly entry: CatalogEntry
  /** The summed need across every member, times `sets`, before shrinkage. */
  readonly total: number
  /** Every member item it covers, in member order, then each member's own item order. */
  readonly covers: readonly SetCover[]
  /** What `planBuys` is given, with the set's purchasing. */
  readonly item: BuyItem
}

interface Tally {
  entry: CatalogEntry
  catalogId: string
  withSpares: number
  withoutSpares: number
  readonly covers: SetCover[]
}

export function setItemId(partId: string): string {
  return `part:${partId}`
}

/**
 * The need `planBuys` gets for one summed part. When every item takes spares, or none does,
 * it is the plain total and `coverQuantity` applies the margin (or not) once. When the
 * members disagree - a line, which takes spares, and an extra that opts out - the margin is
 * applied here to the share that takes it and the item is passed without spares, so the
 * cover is `ceil(withSpares x (1 + shrinkage) + withoutSpares)`: still one rounding, on the sum.
 */
function itemNeed(tally: Tally, sets: number, purchasing: Purchasing): { need: number; spares: boolean } {
  const withSpares = tally.withSpares * sets
  const withoutSpares = tally.withoutSpares * sets
  if (withoutSpares === 0) return { need: withSpares, spares: true }
  if (withSpares === 0) return { need: withoutSpares, spares: false }
  return { need: withSpares * (1 + purchasing.shrinkage) + withoutSpares, spares: false }
}

/** One board's bought items, by the board's name. */
export interface MemberItems {
  readonly board: string
  readonly items: readonly BuyItem[]
}

/**
 * Bought items summed by catalog id, times `sets`. Sorted by catalog id, which is also each
 * part's overage tie-break key. Shrinkage applies once, to the summed need (`itemNeed`).
 */
export function sumItems(
  memberItems: readonly MemberItems[], sets: number, purchasing: Purchasing,
): readonly SetPart[] {
  const tallies = new Map<string, Tally>()
  for (const member of memberItems) {
    for (const item of member.items) {
      const tally = tallies.get(item.entry.id) ?? { entry: item.entry, catalogId: item.catalogId, withSpares: 0, withoutSpares: 0, covers: [] }
      tallies.set(item.entry.id, tally)
      if (item.spares) tally.withSpares += item.need
      else tally.withoutSpares += item.need
      tally.covers.push({ board: member.board, count: item.need, label: item.label })
    }
  }
  return [...tallies.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([partId, tally]) => {
      const { need, spares } = itemNeed(tally, sets, purchasing)
      const label = tally.covers.map((cover) => `${cover.board}: ${cover.label}`).join("; ")
      return {
        entry: tally.entry,
        total: (tally.withSpares + tally.withoutSpares) * sets,
        covers: tally.covers,
        item: { id: setItemId(partId), key: partId, label, entry: tally.entry, catalogId: tally.catalogId, need, spares },
      }
    })
}
