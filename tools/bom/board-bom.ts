/**
 * A board's parts-list choices: which catalog id fills each derived line
 * (`lines`), the parts the circuit does not know about (`extras`: sockets,
 * stripboard, wire, knobs), and how many to buy (`purchasing`).
 *
 * `make bom` reports against this file and never writes it - a board's
 * choices are made by a person or by the researcher agent, never inferred.
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md
 */
import { isRecord } from "../perfboard/guards.ts"

export type Purchasing =
  | {
      readonly mode: "prototype"
      readonly shrinkage: number
      /** The quantity a `stock` part is bulk-bought to (at least). */
      readonly stockQuantity: number
      /** A bulk buy is taken only at or below this unit price, in the source's currency. */
      readonly maxStockUnitPrice: number
      /** Per supplier and currency, the fraction by which the order with bulk buys may exceed
       * the same order at covered quantities. */
      readonly maxStockOverage: number
    }
  | { readonly mode: "run"; readonly boards: number; readonly shrinkage: number }

export interface Extra {
  readonly part: string
  readonly quantity: number
  readonly why: string
  /** Whether the board's shrinkage margin (and so at least one spare) applies to this
   * extra. `"spares": false` in bom.json turns it off - for an extra where a spare is not
   * worth buying, such as a multi-spool wire kit. Absent means true: the spec's documented
   * default, the same rule every line follows. */
  readonly spares: boolean
}

/** A derived line this board does not buy, with the reason (a part the owner sources
 * elsewhere). It is not unchosen and not bought; `BOM.md` lists it as not bought here. */
export interface Exclusion {
  readonly line: string
  readonly why: string
}

/**
 * A measured body allowance for one line: the largest body diameter, in mm, that this
 * board's layout has room for at that line's positions, where that is more than the
 * footprint's own `D`. A catalog datasheet body over the footprint's D fits the line only
 * under one of these (tools/bom/fit.ts). `why` states the measured clearance and the
 * layout file it was measured on - an allowance without one is an unexplained widening.
 * Whether the diameter is larger than the footprint's D is checked against the line in
 * tools/bom/report.ts, since only the derived line knows its footprint.
 */
export interface Allowance {
  readonly diameterMm: number
  readonly why: string
}

/**
 * A stand-in for one line's part number: the part type bought in place of the one the model
 * names, where the model's part cannot be bought and the model is not to change. Only a line
 * whose part type is its match (an active device, or a footprint that fixes no part:
 * tools/bom/fit.ts `typeBinds`) can carry one. Fit then compares the catalog part's type with
 * `standIn` instead of the model's; every other check is unchanged. `why` is the person's
 * reason - a stand-in without one is a silent swap - and `BOM.md` shows it. Whether the line
 * exists and can take a stand-in is checked in tools/bom/substitution.ts.
 */
export interface Substitution {
  readonly standIn: string
  readonly why: string
}

export interface BoardBom {
  readonly purchasing: Purchasing
  /** Line key (as `deriveNeeds` builds it) -> catalog id. */
  readonly lines: Readonly<Record<string, string>>
  readonly extras: readonly Extra[]
  /** Derived lines this board does not buy, each with its reason. `"excluded"` in bom.json,
   * optional; an absent key is an empty list. */
  readonly excluded: readonly Exclusion[]
  /** Line key -> measured body allowance. `"allowances"` in bom.json, optional; an absent
   * key is an empty record, so a body over the footprint's D is refused as before. */
  readonly allowances: Readonly<Record<string, Allowance>>
  /** Line key -> the part type bought in place of the model's. `"substitutions"` in bom.json,
   * optional; an absent key is an empty record, so every line matches the model's own part. */
  readonly substitutions: Readonly<Record<string, Substitution>>
}

function requireRecord(value: unknown, what: string, where: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${where}: ${what} is a ${typeof value}, not an object.`)
  }
  return value
}

function requireNonEmptyString(value: unknown, what: string, where: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${where}: ${what} is missing or not a non-empty string.`)
  }
  return value
}

function requireFiniteNumber(value: unknown, what: string, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${where}: ${what} is missing or not a finite number.`)
  }
  return value
}

/** The purchasing fields only prototype mode reads; run mode refuses each by name. */
const PROTOTYPE_ONLY_FIELDS = ["stockQuantity", "maxStockUnitPrice", "maxStockOverage"] as const

function parseStockCaps(
  record: Record<string, unknown>, where: string,
): { readonly stockQuantity: number; readonly maxStockUnitPrice: number; readonly maxStockOverage: number } {
  const stockQuantity = requireFiniteNumber(record["stockQuantity"], "purchasing.stockQuantity", where)
  if (!Number.isInteger(stockQuantity) || stockQuantity <= 0) {
    throw new Error(
      `${where}: purchasing.stockQuantity (${stockQuantity}) must be a positive integer - the ` +
        "quantity a prototype buys of each `stock` part.",
    )
  }
  const maxStockUnitPrice = requireFiniteNumber(record["maxStockUnitPrice"], "purchasing.maxStockUnitPrice", where)
  if (!(maxStockUnitPrice > 0)) {
    throw new Error(
      `${where}: purchasing.maxStockUnitPrice (${maxStockUnitPrice}) must be a positive number - the ` +
        "highest unit price, in the source's currency, at which a `stock` part is bought in bulk.",
    )
  }
  const maxStockOverage = requireFiniteNumber(record["maxStockOverage"], "purchasing.maxStockOverage", where)
  if (!(maxStockOverage >= 0)) {
    throw new Error(
      `${where}: purchasing.maxStockOverage (${maxStockOverage}) must be a fraction of at least 0 - how ` +
        "far bulk buys may raise a supplier's order over the same order at covered quantities.",
    )
  }
  return { stockQuantity, maxStockUnitPrice, maxStockOverage }
}

/** A `purchasing` object, as in bom.json; `bom-set.json` (tools/bom/set.ts) reads the same shape. */
export function parsePurchasing(value: unknown, where: string): Purchasing {
  const record = requireRecord(value, "purchasing", where)

  const mode = requireNonEmptyString(record["mode"], "purchasing.mode", where)
  if (mode !== "prototype" && mode !== "run") {
    throw new Error(`${where}: purchasing.mode "${mode}" is not "prototype" or "run".`)
  }

  const shrinkage = requireFiniteNumber(record["shrinkage"], "purchasing.shrinkage", where)
  if (!(shrinkage > 0)) {
    throw new Error(`${where}: purchasing.shrinkage (${shrinkage}) must be greater than 0.`)
  }

  if (mode === "prototype") {
    return { mode, shrinkage, ...parseStockCaps(record, where) }
  }

  for (const field of PROTOTYPE_ONLY_FIELDS) {
    if (record[field] !== undefined) {
      throw new Error(
        `${where}: purchasing.${field} is set, but purchasing.mode is "run", which does not use ` +
          `it. Remove "${field}", or set mode to "prototype".`,
      )
    }
  }
  const boards = requireFiniteNumber(record["boards"], "purchasing.boards", where)
  if (!Number.isInteger(boards) || boards <= 0) {
    throw new Error(`${where}: purchasing.boards (${boards}) must be a positive integer.`)
  }
  return { mode, boards, shrinkage }
}

function parseLines(value: unknown, where: string): Readonly<Record<string, string>> {
  if (value === undefined) {
    throw new Error(
      `${where}: missing "lines". Declare it explicitly - {} if the board has no line chosen yet.`,
    )
  }
  const record = requireRecord(value, "lines", where)
  const lines: Record<string, string> = {}
  for (const [key, entry] of Object.entries(record)) {
    lines[key] = requireNonEmptyString(entry, `lines["${key}"]`, where)
  }
  return lines
}

function parseExtra(value: unknown, index: number, where: string): Extra {
  const what = `extras[${index}]`
  const record = requireRecord(value, what, where)
  const part = requireNonEmptyString(record["part"], `${what}.part`, where)
  const quantity = requireFiniteNumber(record["quantity"], `${what}.quantity`, where)
  if (!(quantity > 0)) {
    throw new Error(`${where}: ${what}.quantity (${quantity}) must be a positive number.`)
  }
  const why = requireNonEmptyString(record["why"], `${what}.why`, where)
  return { part, quantity, why, spares: parseSpares(record["spares"], what, where) }
}

/** `spares` is optional: absent means true (the documented default in the BOM spec's
 * bom.json section - the shrinkage margin applies, as for every line). Present, it must
 * be a boolean. */
function parseSpares(value: unknown, what: string, where: string): boolean {
  if (value === undefined) return true
  if (typeof value !== "boolean") {
    throw new Error(
      `${where}: ${what}.spares is a ${typeof value}, not a boolean. Write false to buy this ` +
        "extra without the shrinkage margin, or leave it out to apply the margin.",
    )
  }
  return value
}

function parseExtras(value: unknown, where: string): readonly Extra[] {
  if (value === undefined) {
    throw new Error(
      `${where}: missing "extras". Declare it explicitly - [] if the board needs none yet.`,
    )
  }
  if (!Array.isArray(value)) {
    throw new Error(`${where}: extras is a ${typeof value}, not an array.`)
  }
  return value.map((item, index) => parseExtra(item, index, where))
}

function parseExclusion(value: unknown, index: number, where: string): Exclusion {
  const what = `excluded[${index}]`
  const record = requireRecord(value, what, where)
  const line = requireNonEmptyString(record["line"], `${what}.line`, where)
  const why = requireNonEmptyString(record["why"], `${what}.why`, where)
  return { line, why }
}

/** `excluded` is optional (absent means no exclusions), so existing files are unchanged. An
 * exclusion needs its reason - a part left off the order without one is a part forgotten - and
 * a line cannot be both chosen and excluded: it would be both bought and not bought. */
function parseExcluded(
  value: unknown, lines: Readonly<Record<string, string>>, where: string,
): readonly Exclusion[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) {
    throw new Error(`${where}: excluded is a ${typeof value}, not an array.`)
  }
  const seen = new Set<string>()
  return value.map((item, index) => {
    const exclusion = parseExclusion(item, index, where)
    if (lines[exclusion.line] !== undefined) {
      throw new Error(
        `${where}: "${exclusion.line}" is in both "lines" and "excluded". Remove it from one: ` +
          "a line is either bought or not bought here.",
      )
    }
    if (seen.has(exclusion.line)) {
      throw new Error(`${where}: "${exclusion.line}" is excluded more than once. Keep one entry.`)
    }
    seen.add(exclusion.line)
    return exclusion
  })
}

const ALLOWANCE_FIELDS: ReadonlySet<string> = new Set(["diameterMm", "why"])

function parseAllowance(value: unknown, key: string, where: string): Allowance {
  const what = `allowances["${key}"]`
  if (!isRecord(value)) {
    throw new Error(`${where}: ${what} is a ${typeof value}, not an object { "diameterMm": <mm>, "why": "..." }.`)
  }
  for (const field of Object.keys(value)) {
    if (!ALLOWANCE_FIELDS.has(field)) {
      throw new Error(
        `${where}: ${what}.${field} is not a field of an allowance. An allowance has only "diameterMm" ` +
          '(the largest body the layout has room for) and "why" (the measured clearance and its layout file).',
      )
    }
  }
  const diameterMm = requireFiniteNumber(value["diameterMm"], `${what}.diameterMm`, where)
  if (!(diameterMm > 0)) {
    throw new Error(`${where}: ${what}.diameterMm (${diameterMm}) must be a positive number of millimetres.`)
  }
  const why = requireNonEmptyString(value["why"], `${what}.why`, where)
  return { diameterMm, why }
}

/** `allowances` is optional (absent means none), so existing files are unchanged. A stale key
 * (a line the circuit no longer has) is reported by tools/bom/report.ts, as for `lines`. */
function parseAllowances(value: unknown, where: string): Readonly<Record<string, Allowance>> {
  if (value === undefined) return {}
  if (Array.isArray(value)) {
    throw new Error(`${where}: allowances is an array, not an object keyed by line.`)
  }
  const record = requireRecord(value, "allowances", where)
  const allowances: Record<string, Allowance> = {}
  for (const [key, entry] of Object.entries(record)) allowances[key] = parseAllowance(entry, key, where)
  return allowances
}

const SUBSTITUTION_FIELDS: ReadonlySet<string> = new Set(["standIn", "why"])

function parseSubstitution(value: unknown, key: string, where: string): Substitution {
  const what = `substitutions["${key}"]`
  if (!isRecord(value)) {
    throw new Error(`${where}: ${what} is a ${typeof value}, not an object { "standIn": "<part>", "why": "..." }.`)
  }
  for (const field of Object.keys(value)) {
    if (!SUBSTITUTION_FIELDS.has(field)) {
      throw new Error(
        `${where}: ${what}.${field} is not a field of a substitution. A substitution has only "standIn" ` +
          '(the part number bought in place of the model\'s) and "why" (the person\'s reason for the swap).',
      )
    }
  }
  const standIn = requireNonEmptyString(value["standIn"], `${what}.standIn`, where)
  const why = requireNonEmptyString(
    value["why"], `${what}.why (the reason this part stands in for the model's - a swap without one is silent)`, where,
  )
  return { standIn, why }
}

/** `substitutions` is optional (absent means none), so existing files are unchanged. Whether
 * each key is a line that can take a stand-in is checked against the derived lines in
 * tools/bom/substitution.ts, since only they know the model's part number. */
function parseSubstitutions(value: unknown, where: string): Readonly<Record<string, Substitution>> {
  if (value === undefined) return {}
  if (Array.isArray(value)) {
    throw new Error(`${where}: substitutions is an array, not an object keyed by line.`)
  }
  const record = requireRecord(value, "substitutions", where)
  const substitutions: Record<string, Substitution> = {}
  for (const [key, entry] of Object.entries(record)) substitutions[key] = parseSubstitution(entry, key, where)
  return substitutions
}

/** The line keys a board excludes. */
export function excludedKeys(bom: BoardBom): ReadonlySet<string> {
  return new Set(bom.excluded.map((exclusion) => exclusion.line))
}

/** Validate one board's `bom.json`. `file` names it in every refusal. `purchasing`, `lines`
 * and `extras` are all required (`excluded`, `allowances` and `substitutions` are optional) - a fallback default for a missing key would silently accept
 * a typo (e.g. "line" for "lines") as "no lines chosen yet". A board with genuinely no lines
 * or extras yet must say so explicitly, with `{}` / `[]`. */
export function parseBoardBom(json: unknown, file: string): BoardBom {
  const record = requireRecord(json, "the board bom", file)
  const purchasing = parsePurchasing(record["purchasing"], file)
  const lines = parseLines(record["lines"], file)
  const extras = parseExtras(record["extras"], file)
  const excluded = parseExcluded(record["excluded"], lines, file)
  const allowances = parseAllowances(record["allowances"], file)
  const substitutions = parseSubstitutions(record["substitutions"], file)
  return { purchasing, lines, extras, excluded, allowances, substitutions }
}
