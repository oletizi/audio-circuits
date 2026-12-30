/**
 * A board's declared requirements: per position a role plus its own constraints, or an
 * envelope; per pair a coupling; and the operating conditions they hold under.
 *
 * A circuit module MAY export
 *
 *   bomRequirements(): BoardRequirements
 *
 * beside its circuit function, mirroring `bomConditions` (tools/bom/conditions.ts).
 * `declaredRequirements` reads and validates it, naming the module in every refusal.
 *
 * Design: docs/superpowers/specs/2026-12-27-part-selection-design.md sections 1, 2, 2b, 2c.
 */
import { isRecord } from "../perfboard/guards.ts"
import { DIELECTRIC_LIST, isDielectric } from "./catalog.ts"
import type { Dielectric } from "./catalog.ts"
import { ROLE_LIST } from "./roles.ts"
import type { Role } from "./roles.ts"

export type Constraint =
  | { readonly kind: "tolerance"; readonly maxPercent: number; readonly source: string }
  | { readonly kind: "dielectric"; readonly allowed: readonly Dielectric[]; readonly source: string }
  | {
      readonly kind: "esr"
      readonly minOhms?: number
      readonly maxOhms?: number
      readonly source: string
      /** The owner's acceptance, with its source, that a stated maximum ESR shows minOhms is met
       * where no minimum or typical is stated (tools/bom/esr.ts). Never defaulted. */
      readonly minShownByStatedMax?: string
    }
  | { readonly kind: "volts"; readonly min: number; readonly source: string }

/** The order a label lists constraint kinds in. */
const CONSTRAINT_KINDS = ["tolerance", "dielectric", "esr", "volts"] as const

export interface EnvelopeParameter {
  readonly name: string
  readonly unit: string
  readonly min?: number
  readonly max?: number
  readonly equals?: string
  readonly source: string
}

export type SimulationCheck =
  | { readonly kind: "simulation"; readonly record: string }
  | { readonly kind: "no-model"; readonly why: string }

export interface Envelope {
  readonly named: string
  /** Empty means tier 1 only: the named device from any maker. */
  readonly parameters: readonly EnvelopeParameter[]
  readonly audioPath: boolean
  readonly checks: Readonly<Record<string, SimulationCheck>>
}

export type PositionRequirement =
  | { readonly kind: "role"; readonly role: Role; readonly constraints: readonly Constraint[]; readonly why: string }
  | { readonly kind: "envelope"; readonly envelope: Envelope; readonly why: string }
  /** The footprint fixes everything the position depends on, so only the physical checks apply. Valid
   * only where the line's physical kind is a pin header or socket strip (tools/bom/needs.ts). */
  | { readonly kind: "footprint"; readonly why: string }

/** The regulator's catalog entry supplies `cout-min-farads`, `cout-esr-min-ohms` and `cout-esr-max-ohms`. */
export interface Coupling {
  readonly kind: "output-capacitor-stability"
  /** Component id. */
  readonly regulator: string
  /** Component id. */
  readonly capacitor: string
  readonly source: string
  /** As the esr constraint's: the owner's acceptance that the capacitor's stated maximum ESR shows
   * the regulator's cout-esr-min-ohms is met where no minimum or typical is stated. */
  readonly minShownByStatedMax?: string
}

export interface BoardRequirements {
  readonly positions: Readonly<Record<string, PositionRequirement>>
  readonly couplings: readonly Coupling[]
  readonly operating: {
    readonly ambientC: { readonly min: number; readonly max: number }
    readonly statement: string
  }
  /**
   * The tallest body, in mm above the face it sits on, that the board has room for - where its
   * neighbours in a stack bound it. When declared, every line with an upright body requires a part
   * stating `parameters["body-height-mm"]` (its datasheet MAXIMUM height above the face it sits on, as
   * circuits/h7-seed-stack/layout/heights.ts `above` measures it) at or below `value`
   * (tools/bom/requirement-fit.ts). Absent, no height is checked. `source` cites the census.
   *
   * `waivedForPrototype`, when declared, carries the owner's decision that the bound is not checked for a
   * prototype (G403): no part is refused for its height, and a pick taller than `value`, or stating no
   * height, is flagged "prototype only" in BOM.md instead (tools/bom/render-selection.ts), because the bound
   * still binds any production PCB or BOM. `enforcedHeightMaxMm` is the bound the fit check applies.
   */
  readonly bodyHeightMaxMm?: { readonly value: number; readonly source: string; readonly waivedForPrototype?: string }
}

/** The height bound the fit check applies: the board's, unless the owner waived it for a prototype (G403). */
export function enforcedHeightMaxMm(requirements: BoardRequirements): number | undefined {
  const bound = requirements.bodyHeightMaxMm
  return bound === undefined || bound.waivedForPrototype !== undefined ? undefined : bound.value
}

export type BoardRequirementsExport = () => Promise<BoardRequirements> | BoardRequirements

function requireRecord(value: unknown, what: string, where: string): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`${where}: ${what} is a ${typeof value}, not an object.`)
  return value
}

function requireString(value: unknown, what: string, where: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${where}: ${what} is missing or not a non-empty string.`)
  }
  return value
}

function requireNumber(value: unknown, what: string, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${where}: ${what} is missing or not a finite number.`)
  }
  return value
}

function requireArray(value: unknown, what: string, where: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`${where}: ${what} is a ${typeof value}, not an array.`)
  return value
}

function isRole(value: unknown): value is Role {
  return ROLE_LIST.some((item) => item === value)
}

/** A constraint always cites where in the circuit or its notes it comes from; a figure with no
 * source cannot be reviewed against the circuit, so it is not defaulted. */
function requireSource(record: Record<string, unknown>, what: string, where: string): string {
  return requireString(record["source"], `${what}.source`, where)
}

function validateConstraint(value: unknown, what: string, where: string): Constraint {
  const record = requireRecord(value, what, where)
  const source = requireSource(record, what, where)
  switch (record["kind"]) {
    case "tolerance": {
      const maxPercent = requireNumber(record["maxPercent"], `${what}.maxPercent`, where)
      if (maxPercent <= 0) {
        throw new Error(`${where}: ${what}.maxPercent is ${maxPercent}; a tolerance bound must be positive, since no part has zero or negative tolerance.`)
      }
      return { kind: "tolerance", maxPercent, source }
    }
    case "dielectric": {
      const allowed = requireArray(record["allowed"], `${what}.allowed`, where).map((item): Dielectric => {
        if (!isDielectric(item)) {
          throw new Error(`${where}: ${what}.allowed has "${String(item)}", not one of ${DIELECTRIC_LIST.join(", ")}.`)
        }
        return item
      })
      if (allowed.length === 0) {
        throw new Error(`${where}: ${what}.allowed is empty, which no part can meet. List at least one dielectric.`)
      }
      return { kind: "dielectric", allowed, source }
    }
    case "esr": {
      const hasMin = record["minOhms"] !== undefined
      const hasMax = record["maxOhms"] !== undefined
      if (!hasMin && !hasMax) {
        throw new Error(`${where}: ${what} states neither minOhms nor maxOhms, so it bounds nothing.`)
      }
      const minOhms = hasMin ? requireNumber(record["minOhms"], `${what}.minOhms`, where) : undefined
      const maxOhms = hasMax ? requireNumber(record["maxOhms"], `${what}.maxOhms`, where) : undefined
      if (minOhms !== undefined && maxOhms !== undefined && minOhms > maxOhms) {
        throw new Error(`${where}: ${what} has minOhms ${minOhms} above maxOhms ${maxOhms}, which no part can meet.`)
      }
      const accepted = optionalAcceptance(record, what, where)
      if (accepted !== undefined && minOhms === undefined) {
        throw new Error(`${where}: ${what} has minShownByStatedMax but no minOhms, so there is no minimum for it to show.`)
      }
      return {
        kind: "esr",
        ...(minOhms === undefined ? {} : { minOhms }),
        ...(maxOhms === undefined ? {} : { maxOhms }),
        source,
        ...(accepted === undefined ? {} : { minShownByStatedMax: accepted }),
      }
    }
    case "volts": {
      const min = requireNumber(record["min"], `${what}.min`, where)
      if (min < 0) throw new Error(`${where}: ${what}.min is ${min}; a voltage rating bound cannot be negative.`)
      return { kind: "volts", min, source }
    }
    default:
      throw new Error(
        `${where}: ${what}.kind is "${String(record["kind"])}"; the constraint vocabulary is ` +
          `${CONSTRAINT_KINDS.join(", ")}. Effective capacitance under bias is left out until a position ` +
          "needs it; adding it is a deliberate edit with a test beside it, not a silent widening.",
      )
  }
}

function validateParameter(value: unknown, what: string, where: string): EnvelopeParameter {
  const record = requireRecord(value, what, where)
  const name = requireString(record["name"], `${what}.name`, where)
  const unit = typeof record["unit"] === "string" ? record["unit"] : requireString(record["unit"], `${what}.unit`, where)
  const source = requireSource(record, what, where)
  const hasMin = record["min"] !== undefined
  const hasMax = record["max"] !== undefined
  const hasEquals = record["equals"] !== undefined
  if (hasEquals && (hasMin || hasMax)) {
    throw new Error(`${where}: ${what} ("${name}") states both equals and a min/max bound; state exactly one form.`)
  }
  if (!hasEquals && !hasMin && !hasMax) {
    throw new Error(
      `${where}: ${what} ("${name}") states none of equals, min or max, so it requires nothing. ` +
        "State exactly one of equals, or at least one of min and max.",
    )
  }
  const min = hasMin ? requireNumber(record["min"], `${what}.min`, where) : undefined
  const max = hasMax ? requireNumber(record["max"], `${what}.max`, where) : undefined
  if (min !== undefined && max !== undefined && min > max) {
    throw new Error(`${where}: ${what} ("${name}") has min ${min} above max ${max}, which no part can meet.`)
  }
  return {
    name,
    unit,
    ...(min === undefined ? {} : { min }),
    ...(max === undefined ? {} : { max }),
    ...(hasEquals ? { equals: requireString(record["equals"], `${what}.equals`, where) } : {}),
    source,
  }
}

function validateCheck(value: unknown, what: string, where: string): SimulationCheck {
  const record = requireRecord(value, what, where)
  if (record["kind"] === "simulation") {
    return { kind: "simulation", record: requireString(record["record"], `${what}.record`, where) }
  }
  if (record["kind"] === "no-model") {
    return { kind: "no-model", why: requireString(record["why"], `${what}.why`, where) }
  }
  throw new Error(`${where}: ${what}.kind is "${String(record["kind"])}"; a check is "simulation" or "no-model".`)
}

function validateEnvelope(value: unknown, what: string, where: string): Envelope {
  const record = requireRecord(value, what, where)
  if (typeof record["audioPath"] !== "boolean") {
    throw new Error(`${where}: ${what}.audioPath is missing or not a boolean.`)
  }
  const checksRecord = requireRecord(record["checks"], `${what}.checks`, where)
  const checks: Record<string, SimulationCheck> = {}
  for (const [name, check] of Object.entries(checksRecord)) {
    checks[name] = validateCheck(check, `${what}.checks["${name}"]`, where)
  }
  return {
    named: requireString(record["named"], `${what}.named`, where),
    parameters: requireArray(record["parameters"], `${what}.parameters`, where).map((item, index) =>
      validateParameter(item, `${what}.parameters[${index}]`, where),
    ),
    audioPath: record["audioPath"],
    checks,
  }
}

function validatePosition(value: unknown, id: string, where: string): PositionRequirement {
  const what = `positions["${id}"]`
  const record = requireRecord(value, what, where)
  const why = requireString(record["why"], `${what}.why`, where)
  if (record["kind"] === "role") {
    const role = record["role"]
    if (!isRole(role)) {
      throw new Error(`${where}: ${what}.role is "${String(role)}"; the role vocabulary is ${ROLE_LIST.join(", ")}.`)
    }
    return {
      kind: "role",
      role,
      constraints: requireArray(record["constraints"], `${what}.constraints`, where).map((item, index) =>
        validateConstraint(item, `${what}.constraints[${index}]`, where),
      ),
      why,
    }
  }
  if (record["kind"] === "envelope") {
    return { kind: "envelope", envelope: validateEnvelope(record["envelope"], `${what}.envelope`, where), why }
  }
  if (record["kind"] === "footprint") return { kind: "footprint", why }
  throw new Error(
    `${where}: ${what}.kind is "${String(record["kind"])}"; a position is a "role", an "envelope" or a "footprint".`,
  )
}

function validateCoupling(value: unknown, index: number, where: string): Coupling {
  const what = `couplings[${index}]`
  const record = requireRecord(value, what, where)
  if (record["kind"] !== "output-capacitor-stability") {
    throw new Error(
      `${where}: ${what}.kind is "${String(record["kind"])}"; the only coupling is "output-capacitor-stability". ` +
        "A new coupling is a deliberate edit with a test beside it.",
    )
  }
  const accepted = optionalAcceptance(record, what, where)
  return {
    kind: "output-capacitor-stability",
    regulator: requireString(record["regulator"], `${what}.regulator`, where),
    capacitor: requireString(record["capacitor"], `${what}.capacitor`, where),
    source: requireSource(record, what, where),
    ...(accepted === undefined ? {} : { minShownByStatedMax: accepted }),
  }
}

/** `minShownByStatedMax`, when present, is the owner's acceptance and its source: a non-empty string. */
function optionalAcceptance(record: Record<string, unknown>, what: string, where: string): string | undefined {
  if (record["minShownByStatedMax"] === undefined) return undefined
  return requireString(record["minShownByStatedMax"], `${what}.minShownByStatedMax`, where)
}

function validateOperating(value: unknown, where: string): BoardRequirements["operating"] {
  const record = requireRecord(value, "operating", where)
  const ambient = requireRecord(record["ambientC"], "operating.ambientC", where)
  const min = requireNumber(ambient["min"], "operating.ambientC.min", where)
  const max = requireNumber(ambient["max"], "operating.ambientC.max", where)
  if (min > max) throw new Error(`${where}: operating.ambientC min ${min} is above max ${max}.`)
  return { ambientC: { min, max }, statement: requireString(record["statement"], "operating.statement", where) }
}

function validateHeight(value: unknown, where: string): BoardRequirements["bodyHeightMaxMm"] {
  if (value === undefined) return undefined
  const record = requireRecord(value, "bodyHeightMaxMm", where)
  const height = requireNumber(record["value"], "bodyHeightMaxMm.value", where)
  if (!(height > 0)) throw new Error(`${where}: bodyHeightMaxMm.value (${height}) must be a positive number of mm.`)
  const source = requireSource(record, "bodyHeightMaxMm", where)
  if (record["waivedForPrototype"] === undefined) return { value: height, source }
  return { value: height, source, waivedForPrototype: requireString(record["waivedForPrototype"], "bodyHeightMaxMm.waivedForPrototype", where) }
}

function validateRequirements(value: unknown, where: string): BoardRequirements {
  const record = requireRecord(value, "bomRequirements() result", where)
  const positions: Record<string, PositionRequirement> = {}
  for (const [id, position] of Object.entries(requireRecord(record["positions"], "positions", where))) {
    positions[id] = validatePosition(position, id, where)
  }
  const bodyHeightMaxMm = validateHeight(record["bodyHeightMaxMm"], where)
  return {
    positions,
    couplings: requireArray(record["couplings"], "couplings", where).map((item, index) =>
      validateCoupling(item, index, where),
    ),
    operating: validateOperating(record["operating"], where),
    // Only when declared, so a board without one hashes exactly as it was reviewed.
    ...(bodyHeightMaxMm === undefined ? {} : { bodyHeightMaxMm }),
  }
}

/** The requirements a circuit module declares. `where` names the module in every refusal. */
export async function declaredRequirements(
  module: Readonly<Record<string, unknown>>,
  where: string,
): Promise<BoardRequirements> {
  const exported = module["bomRequirements"]
  if (exported === undefined) {
    throw new Error(
      `${where}: no "bomRequirements" export. Export \`bomRequirements(): BoardRequirements\` ` +
        "(tools/bom/requirements.ts); a position with no declared requirement is not defaulted.",
    )
  }
  if (typeof exported !== "function") {
    throw new Error(
      `${where}: exports "bomRequirements" as a ${typeof exported}, not a function. Export ` +
        "`bomRequirements(): BoardRequirements` (tools/bom/requirements.ts).",
    )
  }
  const result: unknown = await exported()
  return validateRequirements(result, where)
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (isRecord(value)) {
    const sorted: Record<string, unknown> = {}
    for (const key of Object.keys(value).sort()) sorted[key] = sortKeys(value[key])
    return sorted
  }
  return value
}

/** Sorted object keys at every depth, array order kept as declared (reordering a constraint list is a
 * change a reviewer should see), no whitespace. The review record's sha256 is taken over this. */
export function canonicalRequirementsJson(requirements: BoardRequirements): string {
  return JSON.stringify(sortKeys(requirements))
}

function constraintLabel(constraint: Constraint): string {
  switch (constraint.kind) {
    case "tolerance":
      return `tol<=${constraint.maxPercent}%`
    case "dielectric":
      return `dielectric=${constraint.allowed.join("|")}`
    case "esr": {
      const bounds = [
        ...(constraint.minOhms === undefined ? [] : [`>=${constraint.minOhms}`]),
        ...(constraint.maxOhms === undefined ? [] : [`<=${constraint.maxOhms}`]),
      ]
      return `esr${bounds.join(",")}`
    }
    case "volts":
      return `volts>=${constraint.min}`
  }
}

/** A deterministic label, so lines group by their full requirement and not by role alone. */
export function requirementLabel(requirement: PositionRequirement): string {
  if (requirement.kind === "footprint") return "footprint"
  if (requirement.kind === "envelope") {
    const alt = requirement.envelope.parameters.length > 0 ? "+alt" : ""
    return `envelope:${requirement.envelope.named}${alt}`
  }
  const ordered = CONSTRAINT_KINDS.flatMap((kind) => requirement.constraints.filter((c) => c.kind === kind))
  return [requirement.role, ...ordered.map(constraintLabel)].join(" ")
}

/** Review text: it explains a requirement and does not change what a part must meet. */
const REVIEW_TEXT_KEYS: ReadonlySet<string> = new Set(["why", "source"])

function withoutReviewText(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutReviewText)
  if (isRecord(value)) {
    const kept: Record<string, unknown> = {}
    for (const key of Object.keys(value).sort()) {
      if (!REVIEW_TEXT_KEYS.has(key)) kept[key] = withoutReviewText(value[key])
    }
    return kept
  }
  return value
}

/** Canonical JSON of what a position requires, with every `why` and `source` left out. Two positions
 * with equal identities demand the same of a part, whatever their prose says. */
export function requirementIdentity(requirement: PositionRequirement): string {
  return JSON.stringify(withoutReviewText(requirement))
}
