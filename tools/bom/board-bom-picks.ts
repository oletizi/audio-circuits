/**
 * bom.json's recorded picks (spec Settled 1): which catalog part, at which supplier site, fills each
 * derived line, and how it came to be there.
 *
 * - `{ "part", "site", "by": "rule", "selected": "YYYY-MM-DD" }` - chosen by `bom select` on that date.
 * - `{ "part", "site", "by": "pin", "why" }` - chosen by a person, with the reason. A pin is honoured
 *   by select as the line's only candidate, and must still fit and qualify (Review Focus 3).
 *
 * An extra (a part the circuit does not know about) records the same `part` and `site`. With a
 * `requirement` - a catalog kind and the `Specs` fields a part must equal, with a why - its part is
 * chosen by select like a line's, and it records the `selected` date; without one its part is the
 * person's, select chooses only the site, and no `selected` date is required (none is written).
 *
 * `liveCheck` - `{ "date", "sites", "struck" }` - is written only by select, after the live stock check
 * passed (spec section 6). Without it no upload file is written. `struck` lists every source that
 * check struck, `{ "entry", "site", "reason" }`, so the offline comparison `make bom` runs can leave
 * them out until the next select (final review I3); a liveCheck written before select recorded them
 * has no `struck`, which is not read as "nothing was struck".
 *
 * The old form, a line mapped to a bare catalog id, is refused: it says nothing of the site or of who
 * chose it, so it cannot be re-derived. `make select` rewrites it. `parseBoardBomForSelect` reads a
 * file in any state select can start from: it drops old-form lines and rule picks (select remakes
 * them) and keeps pins.
 */
import { isCatalogKind, isSpecKey, type CatalogKind, type Specs } from "./catalog.ts"
import {
  refuseUnknownFields, requireDate, requireFiniteNumber, requireNonEmptyString, requireRecord,
} from "./bom-json-fields.ts"

export interface RulePick {
  readonly part: string
  readonly site: string
  readonly by: "rule"
  readonly selected: string
}

export interface PinPick {
  readonly part: string
  readonly site: string
  readonly by: "pin"
  readonly why: string
}

export type Pick = RulePick | PinPick

export type RequirementValue = number | string | boolean

/** Equality on the listed `Specs` fields of an entry of `kind`. */
export interface ExtraRequirement {
  readonly kind: CatalogKind
  readonly specs: Readonly<Partial<Record<keyof Specs, RequirementValue>>>
  readonly why: string
}

/** An extra as `make bom` reads it: its part and site are recorded. */
export interface Extra {
  readonly part: string
  readonly site: string
  /** The date select chose the part; present when the extra has a requirement. */
  readonly selected?: string
  readonly quantity: number
  readonly why: string
  /** Whether the board's shrinkage margin (and so at least one spare) applies. `"spares": false` turns
   * it off; absent means true, the rule every line follows. */
  readonly spares: boolean
  readonly requirement?: ExtraRequirement
}

/** An extra as select reads it: a fixed part, or a requirement whose part select chooses. */
export interface ExtraDraft {
  readonly part?: string
  readonly quantity: number
  readonly why: string
  readonly spares: boolean
  readonly requirement?: ExtraRequirement
}

/** A source the live check struck: its catalog id, its site, and why. */
export interface StruckRecord {
  readonly entry: string
  readonly site: string
  readonly reason: string
}

export interface LiveCheck {
  readonly date: string
  readonly sites: readonly string[]
  /** Absent in a record written before select recorded its strikes: unknown, not empty. */
  readonly struck?: readonly StruckRecord[]
}

const MAKE_SELECT = "Run make select in the board's (or its set's) directory to choose and record the picks"

const RULE_FIELDS: ReadonlySet<string> = new Set(["part", "site", "by", "selected"])
const PIN_FIELDS: ReadonlySet<string> = new Set(["part", "site", "by", "why"])
const EXTRA_FIELDS: ReadonlySet<string> = new Set(["part", "site", "selected", "quantity", "why", "spares", "requirement"])
const REQUIREMENT_FIELDS: ReadonlySet<string> = new Set(["kind", "specs", "why"])

function parsePick(value: unknown, key: string, where: string): Pick {
  const what = `lines["${key}"]`
  if (typeof value === "string") {
    throw new Error(
      `${where}: ${what} is the old string form ("${value}"), which records neither the site nor who chose the ` +
        `part, so it cannot be re-derived. ${MAKE_SELECT}; a hand choice is a pin: ` +
        '{ "part", "site", "by": "pin", "why" }.',
    )
  }
  const record = requireRecord(value, what, where)
  const part = requireNonEmptyString(record["part"], `${what}.part`, where)
  const site = requireNonEmptyString(record["site"], `${what}.site`, where)
  if (record["by"] === "rule") {
    refuseUnknownFields(record, RULE_FIELDS, what, where)
    return { part, site, by: "rule", selected: requireDate(record["selected"], `${what}.selected`, where) }
  }
  if (record["by"] === "pin") {
    refuseUnknownFields(record, PIN_FIELDS, what, where)
    const why = requireNonEmptyString(
      record["why"], `${what}.why (the reason for the hand choice - a pin without one is a silent override)`, where,
    )
    return { part, site, by: "pin", why }
  }
  throw new Error(`${where}: ${what}.by is ${JSON.stringify(record["by"])}; a pick is by "rule" or "pin".`)
}

function linesRecord(value: unknown, where: string): Record<string, unknown> {
  if (value === undefined) {
    throw new Error(`${where}: missing "lines". Declare it explicitly - {} if the board has no line chosen yet.`)
  }
  return requireRecord(value, "lines", where)
}

/** Line key -> pick; the old string form refuses. */
export function parsePicks(value: unknown, where: string): Readonly<Record<string, Pick>> {
  const picks: Record<string, Pick> = {}
  for (const [key, entry] of Object.entries(linesRecord(value, where))) picks[key] = parsePick(entry, key, where)
  return picks
}

/** Line key -> pin, for select: old-form lines and rule picks are dropped, since select remakes them. */
export function parsePins(value: unknown, where: string): Readonly<Record<string, PinPick>> {
  const pins: Record<string, PinPick> = {}
  for (const [key, entry] of Object.entries(linesRecord(value, where))) {
    if (typeof entry === "string") continue
    const pick = parsePick(entry, key, where)
    if (pick.by === "pin") pins[key] = pick
  }
  return pins
}

function parseRequirement(value: unknown, what: string, where: string): ExtraRequirement {
  const record = requireRecord(value, what, where)
  refuseUnknownFields(record, REQUIREMENT_FIELDS, what, where)
  const kind = requireNonEmptyString(record["kind"], `${what}.kind`, where)
  if (!isCatalogKind(kind)) {
    throw new Error(`${where}: ${what}.kind "${kind}" is not a catalog kind (a component kind, or "accessory").`)
  }
  const specs: Partial<Record<keyof Specs, RequirementValue>> = {}
  for (const [field, spec] of Object.entries(requireRecord(record["specs"], `${what}.specs`, where))) {
    if (!isSpecKey(field) || field === "pinout") {
      throw new Error(
        `${where}: ${what}.specs has "${field}", which is not a single-valued Specs field (tools/bom/catalog.ts). ` +
          "A requirement is equality on scalar spec fields such as pins, rowSpacingMm, pitchMm and package.",
      )
    }
    if (typeof spec !== "number" && typeof spec !== "string" && typeof spec !== "boolean") {
      throw new Error(`${where}: ${what}.specs.${field} is a ${typeof spec}, not a number, string or boolean.`)
    }
    specs[field] = spec
  }
  if (Object.keys(specs).length === 0) {
    throw new Error(`${where}: ${what}.specs is empty, so the requirement requires nothing. List the fields a part must equal.`)
  }
  return { kind, specs, why: requireNonEmptyString(record["why"], `${what}.why`, where) }
}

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

interface ExtraCommon {
  readonly record: Record<string, unknown>
  readonly what: string
  readonly quantity: number
  readonly why: string
  readonly spares: boolean
  readonly requirement?: ExtraRequirement
}

function extraCommon(value: unknown, index: number, where: string): ExtraCommon {
  const what = `extras[${index}]`
  const record = requireRecord(value, what, where)
  refuseUnknownFields(record, EXTRA_FIELDS, what, where)
  const quantity = requireFiniteNumber(record["quantity"], `${what}.quantity`, where)
  if (!(quantity > 0)) throw new Error(`${where}: ${what}.quantity (${quantity}) must be a positive number.`)
  const why = requireNonEmptyString(record["why"], `${what}.why`, where)
  const spares = parseSpares(record["spares"], what, where)
  const requirement = record["requirement"] === undefined
    ? undefined : parseRequirement(record["requirement"], `${what}.requirement`, where)
  return { record, what, quantity, why, spares, ...(requirement === undefined ? {} : { requirement }) }
}

function parseExtraItem(value: unknown, index: number, where: string): Extra {
  const { record, what, quantity, why, spares, requirement } = extraCommon(value, index, where)
  const chosenByRule = requirement !== undefined
  if (record["site"] === undefined || record["part"] === undefined || (chosenByRule && record["selected"] === undefined)) {
    throw new Error(
      `${where}: ${what} has no ${chosenByRule ? "site, part or selected date" : "site or part"} recorded, so its order ` +
        `cannot be re-derived. ${MAKE_SELECT}.`,
    )
  }
  const selected = record["selected"] === undefined ? undefined : requireDate(record["selected"], `${what}.selected`, where)
  return {
    part: requireNonEmptyString(record["part"], `${what}.part`, where),
    site: requireNonEmptyString(record["site"], `${what}.site`, where),
    ...(selected === undefined ? {} : { selected }),
    quantity, why, spares, ...(requirement === undefined ? {} : { requirement }),
  }
}

function extrasArray(value: unknown, where: string): readonly unknown[] {
  if (value === undefined) {
    throw new Error(`${where}: missing "extras". Declare it explicitly - [] if the board needs none yet.`)
  }
  if (!Array.isArray(value)) throw new Error(`${where}: extras is a ${typeof value}, not an array.`)
  return value
}

export function parseExtras(value: unknown, where: string): readonly Extra[] {
  return extrasArray(value, where).map((item, index) => parseExtraItem(item, index, where))
}

/** Extras for select: a requirement's earlier pick is dropped (select remakes it); a fixed part is kept. */
export function parseExtraDrafts(value: unknown, where: string): readonly ExtraDraft[] {
  return extrasArray(value, where).map((item, index) => {
    const { record, what, quantity, why, spares, requirement } = extraCommon(item, index, where)
    if (requirement !== undefined) return { quantity, why, spares, requirement }
    const part = requireNonEmptyString(
      record["part"], `${what}.part (an extra names its part, or a requirement select chooses one for)`, where,
    )
    return { part, quantity, why, spares }
  })
}

export function parseLiveCheck(value: unknown, where: string): LiveCheck | undefined {
  if (value === undefined) return undefined
  const record = requireRecord(value, "liveCheck", where)
  refuseUnknownFields(record, new Set(["date", "sites", "struck"]), "liveCheck", where)
  const sites = record["sites"]
  if (!Array.isArray(sites) || sites.length === 0) {
    throw new Error(`${where}: liveCheck.sites must be a non-empty array of the sites the live check looked up.`)
  }
  const struck = record["struck"] === undefined ? undefined : parseStruck(record["struck"], where)
  return {
    date: requireDate(record["date"], "liveCheck.date", where),
    sites: sites.map((site, index) => requireNonEmptyString(site, `liveCheck.sites[${index}]`, where)),
    ...(struck === undefined ? {} : { struck }),
  }
}

const STRUCK_FIELDS: ReadonlySet<string> = new Set(["entry", "site", "reason"])

function parseStruck(value: unknown, where: string): readonly StruckRecord[] {
  if (!Array.isArray(value)) {
    throw new Error(`${where}: liveCheck.struck is a ${typeof value}, not an array of the sources the live check struck ([] for none).`)
  }
  return value.map((item, index) => {
    const what = `liveCheck.struck[${index}]`
    const record = requireRecord(item, what, where)
    refuseUnknownFields(record, STRUCK_FIELDS, what, where)
    return {
      entry: requireNonEmptyString(record["entry"], `${what}.entry`, where),
      site: requireNonEmptyString(record["site"], `${what}.site`, where),
      reason: requireNonEmptyString(record["reason"], `${what}.reason`, where),
    }
  })
}
