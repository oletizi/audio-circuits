/**
 * The shared parts catalog: one file per part (`parts/<id>.json`), so every
 * choice is a small, readable diff. `parseCatalogEntry` validates one entry's
 * shape - including that every spec and every `mpn` is backed by an evidence
 * entry naming it. `loadCatalog` reads every entry in a directory.
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md
 */
import path from "node:path"
import fs from "node:fs"
import { ALL_KINDS, isKnownKind } from "../../lib/model/index.ts"
import type { ComponentKind } from "../../lib/model/types.ts"
import { requireFiniteNumber, requireNonEmptyString, requireRecord } from "./bom-json-fields.ts"
import { parseSourceStatus, requireIsoDate } from "./status.ts"
import type { SourceStatus } from "./status.ts"

export type SourceUse = "standard" | "bulk" | "specialty" | "prototype-fast"

export const SOURCE_USE_LIST = ["standard", "bulk", "specialty", "prototype-fast"] as const
const SOURCE_USE_SET: ReadonlySet<string> = new Set<string>(SOURCE_USE_LIST)

export function isSourceUse(value: string): value is SourceUse {
  return SOURCE_USE_SET.has(value)
}

export interface PriceBreak {
  readonly quantity: number
  readonly unitPrice: number
}

export interface Source {
  readonly supplier: string
  readonly url: string
  readonly sku?: string
  readonly currency: string
  /** Ascending quantity; the first break is the minimum order. */
  readonly breaks: readonly PriceBreak[]
  /** YYYY-MM-DD. */
  readonly checked: string
  readonly use: SourceUse
  /** The supplier's own availability statement, absent when none was captured. Never defaulted. */
  readonly status?: SourceStatus
}

export type Dielectric =
  | "C0G" | "X7R" | "X5R" | "Y5V" | "Z5U" | "film" | "electrolytic" | "bipolar-electrolytic"

/** `C0G` covers NP0. */
export const DIELECTRIC_LIST = [
  "C0G", "X7R", "X5R", "Y5V", "Z5U", "film", "electrolytic", "bipolar-electrolytic",
] as const

/** The class 2 ceramics, whose capacitance moves with bias and temperature. */
export const CLASS_2: ReadonlySet<Dielectric> = new Set<Dielectric>(["X7R", "X5R", "Y5V", "Z5U"])

export function isDielectric(value: unknown): value is Dielectric {
  return DIELECTRIC_LIST.some((item) => item === value)
}

export interface Specs {
  readonly ohms?: number
  readonly farads?: number
  readonly tolerancePercent?: number
  readonly volts?: number
  readonly watts?: number
  readonly leadSpacingMm?: number
  readonly diameterMm?: number
  /** A capacitor's polarity: true for an electrolytic marked + and -, false for a ceramic, film or
   * bipolar part. A polarised part fitted to a non-polarised footprint is reverse-biased half the
   * time, so tools/bom/fit.ts compares this on every capacitor body. */
  readonly polarised?: boolean
  /** An inductor's inductance. */
  readonly henries?: number
  /** "0207", "DO-35", "DO-41", "TO-92", "TO-220", "RM-065", "pin-header", "socket-strip". */
  readonly package?: string
  /** TO-92 pin order as the datasheet gives it, e.g. ["emitter", "base", "collector"]. */
  readonly pinout?: readonly string[]
  /** The TOTAL pin count (rows x pins per row for a header or socket strip). */
  readonly pins?: number
  /** A header's or socket strip's number of rows - what tells a 2x02 from a 1x04. */
  readonly rows?: number
  readonly pitchMm?: number
  /** A switch's poles and throws, as its datasheet states them (e.g. DPDT: 2 and 2). */
  readonly poles?: number
  readonly throws?: number
  /** A DIP's distance between its two pad rows (the footprint's `W`), as its datasheet states it. */
  readonly rowSpacingMm?: number
  readonly taper?: "linear" | "log"
  /** The electrical device this part is, as a position's envelope names it (e.g. "LM2940-12",
   * "TLC2272A", "1N4148"): what envelope tier 1 compares with `envelope.named`, and what tier 2's
   * `checks` are keyed by (tools/bom/requirement-fit.ts). `mpn` stays the real order code (e.g.
   * "2N3904BU"), which may carry packing or grade suffixes the device name does not. */
  readonly device?: string
  /** A capacitor's dielectric. */
  readonly dielectric?: Dielectric
  /** A capacitor's ESR as its datasheet states it, in ohms: the stated MAXIMUM (a datasheet's ESR
   * column is a limit the part stays below), and, only where the datasheet states one, the typical
   * or the minimum. A maximum bounds ESR from above and so cannot show a lower bound is met; none of
   * the three is ever derived from another (tools/bom/requirement-fit.ts, tools/bom/coupling.ts). */
  readonly esrMaxOhms?: number
  readonly esrTypOhms?: number
  readonly esrMinOhms?: number
}

/** Every field `Specs` declares. `everySpecKey` below turns a field added to `Specs` and
 * not to this list into a compile-time error, the same guard `lib/model/kinds.ts` uses
 * for `ALL_KINDS`. */
const SPEC_KEY_LIST = [
  "ohms", "farads", "tolerancePercent", "volts", "watts", "leadSpacingMm", "diameterMm", "polarised", "henries",
  "package", "pinout", "pins", "rows", "pitchMm", "poles", "throws", "rowSpacingMm", "taper",
  "dielectric", "esrMaxOhms", "esrTypOhms", "esrMinOhms", "device",
] as const

function everySpecKey<T extends readonly (keyof Specs)[]>(
  keys: [Exclude<keyof Specs, T[number]>] extends [never] ? T : never,
): readonly (keyof Specs)[] {
  return keys
}

const SPEC_KEYS: readonly (keyof Specs)[] = everySpecKey(SPEC_KEY_LIST)
const SPEC_KEY_SET: ReadonlySet<string> = new Set<string>(SPEC_KEY_LIST)

/** Whether `value` names a `Specs` field. */
export function isSpecKey(value: string): value is keyof Specs {
  return SPEC_KEY_SET.has(value)
}
const EVIDENCE_SPEC_SET: ReadonlySet<string> = new Set<string>([...SPEC_KEY_LIST, "mpn"])

export interface Evidence {
  readonly spec: keyof Specs | "mpn" | `param:${string}`
  readonly url: string
  readonly note: string
}

function isEvidenceSpecKey(value: string): value is keyof Specs | "mpn" | `param:${string}` {
  return EVIDENCE_SPEC_SET.has(value) || (value.startsWith("param:") && value.length > "param:".length)
}

/** `accessory`: sockets, stripboard, wire, knobs - extras only, with no place in the
 * circuit model. */
export type CatalogKind = ComponentKind | "accessory"

export function isCatalogKind(value: string): value is CatalogKind {
  return isKnownKind(value) || value === "accessory"
}

export interface CatalogEntry {
  /** The file name, without ".json". */
  readonly id: string
  readonly kind: CatalogKind
  readonly description: string
  /** Absent only for commodity parts with no meaningful part number (wire, stripboard). */
  readonly manufacturer?: string
  readonly mpn?: string
  readonly specs: Specs
  /** Device parameters a selection compares (e.g. "gbw-hz"); each needs `param:<name>` evidence. */
  readonly parameters: Readonly<Record<string, number | string>>
  readonly evidence: readonly Evidence[]
  /** Why this part was chosen over the alternatives. */
  readonly why: string
  /** Whether this is a cheap commodity part worth stocking when prototyping: a prototype
   * buys at least the board's `purchasing.stockQuantity` of it (tools/bom/quantity.ts). */
  readonly stock: boolean
  readonly sources: readonly Source[]
}

function optionalNonEmptyString(value: unknown, what: string, where: string): string | undefined {
  if (value === undefined) return undefined
  return requireNonEmptyString(value, what, where)
}

function optionalFiniteNumber(value: unknown, what: string, where: string): number | undefined {
  if (value === undefined) return undefined
  return requireFiniteNumber(value, what, where)
}

function requireNonNegativeNumber(value: unknown, what: string, where: string): number {
  const n = requireFiniteNumber(value, what, where)
  if (n < 0) {
    throw new Error(`${where}: ${what} (${n}) must not be negative.`)
  }
  return n
}

function requirePositiveInteger(value: unknown, what: string, where: string): number {
  const n = requireFiniteNumber(value, what, where)
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error(`${where}: ${what} (${n}) must be a positive integer.`)
  }
  return n
}

function requireBoolean(value: unknown, what: string, where: string): boolean {
  if (typeof value !== "boolean") {
    throw new Error(`${where}: ${what} is a ${typeof value}, not a boolean.`)
  }
  return value
}

function optionalBoolean(value: unknown, what: string, where: string): boolean | undefined {
  if (value === undefined) return undefined
  return requireBoolean(value, what, where)
}

function optionalStringArray(value: unknown, what: string, where: string): readonly string[] | undefined {
  if (value === undefined) return undefined
  if (!Array.isArray(value)) {
    throw new Error(`${where}: ${what} is a ${typeof value}, not an array.`)
  }
  return value.map((item, index) => requireNonEmptyString(item, `${what}[${index}]`, where))
}

function optionalTaper(value: unknown, what: string, where: string): "linear" | "log" | undefined {
  if (value === undefined) return undefined
  const text = requireNonEmptyString(value, what, where)
  if (text !== "linear" && text !== "log") {
    throw new Error(`${where}: ${what} "${text}" is not "linear" or "log".`)
  }
  return text
}

function parseSpecs(value: unknown, where: string): Specs {
  const record = requireRecord(value, "specs", where)
  for (const key of Object.keys(record)) {
    if (!SPEC_KEY_SET.has(key)) {
      throw new Error(`${where}: specs has an unknown field "${key}". Known specs: ${SPEC_KEY_LIST.join(", ")}.`)
    }
  }
  return {
    ohms: optionalFiniteNumber(record["ohms"], "specs.ohms", where),
    farads: optionalFiniteNumber(record["farads"], "specs.farads", where),
    tolerancePercent: optionalFiniteNumber(record["tolerancePercent"], "specs.tolerancePercent", where),
    volts: optionalFiniteNumber(record["volts"], "specs.volts", where),
    watts: optionalFiniteNumber(record["watts"], "specs.watts", where),
    leadSpacingMm: optionalFiniteNumber(record["leadSpacingMm"], "specs.leadSpacingMm", where),
    diameterMm: optionalFiniteNumber(record["diameterMm"], "specs.diameterMm", where),
    polarised: optionalBoolean(record["polarised"], "specs.polarised", where),
    henries: optionalFiniteNumber(record["henries"], "specs.henries", where),
    package: optionalNonEmptyString(record["package"], "specs.package", where),
    pinout: optionalStringArray(record["pinout"], "specs.pinout", where),
    pins: optionalFiniteNumber(record["pins"], "specs.pins", where),
    rows: optionalFiniteNumber(record["rows"], "specs.rows", where),
    pitchMm: optionalFiniteNumber(record["pitchMm"], "specs.pitchMm", where),
    poles: optionalFiniteNumber(record["poles"], "specs.poles", where),
    throws: optionalFiniteNumber(record["throws"], "specs.throws", where),
    rowSpacingMm: optionalFiniteNumber(record["rowSpacingMm"], "specs.rowSpacingMm", where),
    taper: optionalTaper(record["taper"], "specs.taper", where),
    dielectric: optionalDielectric(record["dielectric"], "specs.dielectric", where),
    esrMaxOhms: optionalNonNegative(record["esrMaxOhms"], "specs.esrMaxOhms", where),
    esrTypOhms: optionalNonNegative(record["esrTypOhms"], "specs.esrTypOhms", where),
    esrMinOhms: optionalNonNegative(record["esrMinOhms"], "specs.esrMinOhms", where),
    device: optionalNonEmptyString(record["device"], "specs.device", where),
  }
}

function optionalNonNegative(value: unknown, what: string, where: string): number | undefined {
  if (value === undefined) return undefined
  return requireNonNegativeNumber(value, what, where)
}

function optionalDielectric(value: unknown, what: string, where: string): Dielectric | undefined {
  if (value === undefined) return undefined
  const text = requireNonEmptyString(value, what, where)
  if (!isDielectric(text)) {
    throw new Error(
      `${where}: ${what} "${text}" is not one of ${DIELECTRIC_LIST.join(", ")}. C0G covers NP0; add a ` +
        "new dielectric to DIELECTRIC_LIST deliberately, with a test, rather than guessing a class.",
    )
  }
  return text
}

function parseParameters(value: unknown, evidence: readonly Evidence[], where: string): Readonly<Record<string, number | string>> {
  const record = value === undefined ? {} : requireRecord(value, "parameters", where)
  const out: Record<string, number | string> = {}
  for (const [name, item] of Object.entries(record)) {
    if (typeof item === "number") {
      requireFiniteNumber(item, `parameters.${name}`, where)
    } else if (typeof item !== "string" || item.trim() === "") {
      throw new Error(`${where}: parameters.${name} must be a finite number or a non-empty string.`)
    }
    if (!evidence.some((entry) => entry.spec === `param:${name}`)) {
      throw new Error(
        `${where}: parameters.${name} is present but no evidence entry names it. Add an evidence entry ` +
          `with spec: "param:${name}"; a parameter with no evidence is a guess.`,
      )
    }
    out[name] = item
  }
  for (const entry of evidence) {
    if (!entry.spec.startsWith("param:")) continue
    const name = entry.spec.slice("param:".length)
    if (!Object.hasOwn(out, name)) {
      throw new Error(
        `${where}: evidence entry "${entry.spec}" names a parameter, but parameters.${name} is not present. ` +
          `Add parameters.${name} with the value the evidence supports, or remove the entry; evidence for nothing is not kept.`,
      )
    }
  }
  return out
}

function parseEvidence(value: unknown, index: number, where: string): Evidence {
  const record = requireRecord(value, `evidence[${index}]`, where)
  const specText = requireNonEmptyString(record["spec"], `evidence[${index}].spec`, where)
  if (!isEvidenceSpecKey(specText)) {
    throw new Error(
      `${where}: evidence[${index}].spec "${specText}" is not a known spec or "mpn". Known: ` +
        `${[...EVIDENCE_SPEC_SET].join(", ")}.`,
    )
  }
  return {
    spec: specText,
    url: requireNonEmptyString(record["url"], `evidence[${index}].url`, where),
    note: requireNonEmptyString(record["note"], `evidence[${index}].note`, where),
  }
}

function parseEvidenceList(value: unknown, where: string): readonly Evidence[] {
  if (!Array.isArray(value)) {
    throw new Error(`${where}: evidence is a ${typeof value}, not an array.`)
  }
  return value.map((item, index) => parseEvidence(item, index, where))
}

/** Every spec actually present must be backed by an evidence entry naming it - a spec with
 * no evidence is a guess, and this catalog does not carry guesses. */
function requireSpecEvidence(specs: Specs, evidence: readonly Evidence[], where: string): void {
  for (const key of SPEC_KEYS) {
    if (specs[key] === undefined) continue
    if (!evidence.some((entry) => entry.spec === key)) {
      throw new Error(
        `${where}: specs.${key} is present but no evidence entry names it. Add an evidence entry ` +
          `with spec: "${key}".`,
      )
    }
  }
}

function parseBreak(value: unknown, sourceIndex: number, index: number, where: string): PriceBreak {
  const what = `sources[${sourceIndex}].breaks[${index}]`
  const record = requireRecord(value, what, where)
  const quantity = requirePositiveInteger(record["quantity"], `${what}.quantity`, where)
  const unitPrice = requireNonNegativeNumber(record["unitPrice"], `${what}.unitPrice`, where)
  return { quantity, unitPrice }
}

function parseBreaks(value: unknown, sourceIndex: number, where: string): readonly PriceBreak[] {
  const what = `sources[${sourceIndex}].breaks`
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(
      `${where}: ${what} ${Array.isArray(value) ? "is empty" : `is a ${typeof value}, not an array`}; a ` +
        "source must list at least one price break, the first being the minimum order.",
    )
  }
  const breaks = value.map((item, index) => parseBreak(item, sourceIndex, index, where))
  for (let index = 1; index < breaks.length; index++) {
    if (!(breaks[index].quantity > breaks[index - 1].quantity)) {
      throw new Error(
        `${where}: ${what} are not in strictly ascending order by quantity (break ${index} has ` +
          `quantity ${breaks[index].quantity}, not greater than break ${index - 1}'s ` +
          `${breaks[index - 1].quantity}).`,
      )
    }
  }
  return breaks
}

function parseSource(value: unknown, index: number, where: string): Source {
  const what = `sources[${index}]`
  const record = requireRecord(value, what, where)
  const useText = requireNonEmptyString(record["use"], `${what}.use`, where)
  if (!isSourceUse(useText)) {
    throw new Error(`${where}: ${what}.use "${useText}" is not one of ${SOURCE_USE_LIST.join(", ")}.`)
  }
  return {
    supplier: requireNonEmptyString(record["supplier"], `${what}.supplier`, where),
    url: requireNonEmptyString(record["url"], `${what}.url`, where),
    sku: optionalNonEmptyString(record["sku"], `${what}.sku`, where),
    currency: requireNonEmptyString(record["currency"], `${what}.currency`, where),
    breaks: parseBreaks(record["breaks"], index, where),
    checked: requireIsoDate(record["checked"], `${what}.checked`, where),
    use: useText,
    status: record["status"] === undefined ? undefined : parseSourceStatus(record["status"], `${where}: sources[${index}]`),
  }
}

function parseSources(value: unknown, where: string): readonly Source[] {
  if (!Array.isArray(value)) {
    throw new Error(`${where}: sources is a ${typeof value}, not an array.`)
  }
  if (value.length === 0) {
    throw new Error(
      `${where}: sources is empty; an entry with nowhere to buy it from cannot be chosen for a ` +
        "board. Add at least one source.",
    )
  }
  const sources = value.map((item, index) => parseSource(item, index, where))
  // Bought parts are keyed `<id>@<site>` (tools/bom/plan-cost.ts) and looked up live by one sku, so a
  // second source at one site (cut tape beside a reel, say) would be merged or never checked.
  sources.forEach((source, index) => {
    const first = sources.findIndex((other) => other.supplier === source.supplier)
    if (first !== index) {
      throw new Error(
        `${where}: sources[${first}] and sources[${index}] are both at ${source.supplier}. An entry has at most one ` +
          `source per site: the order and the live check name a part by its id and site, so a second one could not be ` +
          "told apart. Keep one, or make the other packaging its own entry.",
      )
    }
  })
  return sources
}

/**
 * Validate one catalog entry's shape. `file` names the file this entry came from (or would
 * be written to) - it is used both in every refusal message and to check that `id` matches
 * the file's name, since `parts/<id>.json` is the whole rule for where an entry lives.
 */
export function parseCatalogEntry(json: unknown, file: string): CatalogEntry {
  const record = requireRecord(json, "the entry", file)

  const id = requireNonEmptyString(record["id"], "id", file)
  const expectedId = path.basename(file, ".json")
  if (id !== expectedId) {
    throw new Error(
      `${file}: id "${id}" does not match the file name "${expectedId}" (a catalog entry's id must ` +
        "equal its file name, parts/<id>.json).",
    )
  }

  const kindText = requireNonEmptyString(record["kind"], "kind", file)
  if (!isCatalogKind(kindText)) {
    throw new Error(
      `${file}: kind "${kindText}" is not a known component kind or "accessory". Known: ` +
        `${[...ALL_KINDS, "accessory"].join(", ")}.`,
    )
  }

  const description = requireNonEmptyString(record["description"], "description", file)
  const manufacturer = optionalNonEmptyString(record["manufacturer"], "manufacturer", file)
  const mpn = optionalNonEmptyString(record["mpn"], "mpn", file)

  const specs = parseSpecs(record["specs"], file)
  const evidence = parseEvidenceList(record["evidence"], file)
  requireSpecEvidence(specs, evidence, file)
  if (mpn !== undefined && !evidence.some((entry) => entry.spec === "mpn")) {
    throw new Error(
      `${file}: "mpn" is present but no evidence entry names "mpn". Add an evidence entry with ` +
        'spec: "mpn".',
    )
  }

  const parameters = parseParameters(record["parameters"], evidence, file)
  const why = requireNonEmptyString(record["why"], "why", file)
  const stock = requireBoolean(record["stock"], "stock", file)
  const sources = parseSources(record["sources"], file)

  return { id, kind: kindText, description, manufacturer, mpn, specs, parameters, evidence, why, stock, sources }
}

/**
 * Every entry in `dir` (one `.json` file per part). Reads the directory given to it rather
 * than a hard-coded path, so tests run against a temporary directory or fixtures rather than
 * the repository's real `parts/`.
 */
export function loadCatalog(dir: string): ReadonlyMap<string, CatalogEntry> {
  let names: readonly string[]
  try {
    names = fs.readdirSync(dir).filter((name) => name.endsWith(".json"))
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`could not read catalog directory "${dir}": ${detail}`)
  }

  const catalog = new Map<string, CatalogEntry>()
  for (const name of [...names].sort()) {
    const file = path.join(dir, name)
    const text = fs.readFileSync(file, "utf8")
    let json: unknown
    try {
      json = JSON.parse(text)
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      throw new Error(`${file}: could not parse as JSON: ${detail}`)
    }
    const entry = parseCatalogEntry(json, file)
    catalog.set(entry.id, entry)
  }
  return catalog
}
