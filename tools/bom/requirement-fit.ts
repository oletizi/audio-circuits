/**
 * Whether a catalog entry meets a position's full requirement: its role's floor plus the
 * position's own constraints (capacitors and resistors), or its envelope (everything else
 * bought).
 *
 * A needed spec the entry does not state is a misfit with found "unstated", never assumed.
 *
 * Envelope, tier 1: the entry's `specs.device` is the named device. Tier 2: every declared
 * parameter is stated in `entry.parameters` and meets its bound. On an audio path, a tier 2 part
 * also needs a `checks` entry for its device, and a `simulation` check needs its record on disk.
 *
 * Design: docs/superpowers/specs/2026-12-27-part-selection-design.md sections 2, 2b.
 */
import type { Allowance } from "./board-bom.ts"
import type { CatalogEntry } from "./catalog.ts"
import { esrLowerFigure, noLowerFigure } from "./esr.ts"
import { misfits, type Misfit } from "./fit.ts"
import type { Envelope, EnvelopeParameter } from "./requirements.ts"
import { ROLES } from "./roles.ts"
import type { RequiredLine } from "./types.ts"

const UNSTATED = "unstated"

type RoleRequirementOf = Extract<RequiredLine["requirement"], { kind: "role" }>

function capacitorMisfits(requirement: RoleRequirementOf, entry: CatalogEntry): readonly Misfit[] {
  const floor = ROLES[requirement.role].capacitor
  const out: Misfit[] = []

  const allowed = requirement.constraints.reduce(
    (list, constraint) =>
      constraint.kind === "dielectric" ? list.filter((item) => constraint.allowed.includes(item)) : list,
    floor.dielectrics,
  )
  const dielectric = entry.specs.dielectric
  if (dielectric === undefined || !allowed.includes(dielectric)) {
    out.push({ field: "dielectric", needed: allowed.join("|"), found: dielectric ?? UNSTATED })
  }

  const maxTolerance = Math.min(
    floor.maxTolerancePercent,
    ...requirement.constraints.flatMap((constraint) => (constraint.kind === "tolerance" ? [constraint.maxPercent] : [])),
  )
  const tolerance = entry.specs.tolerancePercent
  if (tolerance === undefined || tolerance > maxTolerance) {
    out.push({ field: "tolerancePercent", needed: `<= ${maxTolerance}`, found: tolerance === undefined ? UNSTATED : String(tolerance) })
  }

  for (const constraint of requirement.constraints) {
    if (constraint.kind === "esr") {
      // An upper bound is shown by the stated maximum; a lower bound only by a stated minimum or
      // typical, and by the maximum only where the constraint declares minShownByStatedMax (tools/bom/esr.ts).
      const max = entry.specs.esrMaxOhms
      if (constraint.maxOhms !== undefined && (max === undefined || max > constraint.maxOhms)) {
        out.push({ field: "esrMaxOhms", needed: `<= ${constraint.maxOhms}`, found: max === undefined ? UNSTATED : String(max) })
      }
      const lower = esrLowerFigure(entry.specs, constraint.minShownByStatedMax)
      if (constraint.minOhms !== undefined && lower === undefined) {
        out.push({ field: "esrMinOhms or esrTypOhms", needed: `>= ${constraint.minOhms}`, found: noLowerFigure(entry.specs) })
      } else if (constraint.minOhms !== undefined && lower !== undefined && lower.ohms < constraint.minOhms) {
        out.push({ field: lower.field, needed: `>= ${constraint.minOhms}`, found: String(lower.ohms) })
      }
    }
    if (constraint.kind === "volts") {
      const volts = entry.specs.volts
      if (volts === undefined || volts < constraint.min) {
        out.push({ field: "volts", needed: `>= ${constraint.min}`, found: volts === undefined ? UNSTATED : String(volts) })
      }
    }
  }
  return out
}

function resistorMisfits(line: RequiredLine, requirement: RoleRequirementOf, entry: CatalogEntry): readonly Misfit[] {
  // A 0 ohm link has no resistance for a tolerance to bound; a tolerance constraint on one is refused
  // at derivation (tools/bom/needs.ts), so the role's floor is the only bound skipped here.
  if (line.ohms === 0) return []
  const bounds = [
    ...(ROLES[requirement.role].resistorMaxTolerancePercent === undefined
      ? [] : [ROLES[requirement.role].resistorMaxTolerancePercent ?? 0]),
    ...requirement.constraints.flatMap((constraint) => (constraint.kind === "tolerance" ? [constraint.maxPercent] : [])),
  ]
  if (bounds.length === 0) return []
  const maxTolerance = Math.min(...bounds)
  const tolerance = entry.specs.tolerancePercent
  if (tolerance !== undefined && tolerance <= maxTolerance) return []
  return [{ field: "tolerancePercent", needed: `<= ${maxTolerance}`, found: tolerance === undefined ? UNSTATED : String(tolerance) }]
}

function parameterMisfit(parameter: EnvelopeParameter, entry: CatalogEntry): Misfit | undefined {
  const field = `param:${parameter.name}`
  const found = entry.parameters[parameter.name]
  const bounds = [
    ...(parameter.min === undefined ? [] : [`>= ${parameter.min}`]),
    ...(parameter.max === undefined ? [] : [`<= ${parameter.max}`]),
    ...(parameter.equals === undefined ? [] : [`= ${parameter.equals}`]),
  ]
  const needed = `${bounds.join(" and ")} ${parameter.unit}`.trim()
  if (found === undefined) return { field, needed, found: UNSTATED }
  if (parameter.equals !== undefined) {
    return String(found) === parameter.equals ? undefined : { field, needed, found: String(found) }
  }
  if (typeof found !== "number") return { field, needed, found: `${found} (not a number)` }
  const below = parameter.min !== undefined && found < parameter.min
  const above = parameter.max !== undefined && found > parameter.max
  return below || above ? { field, needed, found: String(found) } : undefined
}

function envelopeMisfits(
  envelope: Envelope, entry: CatalogEntry, exists: (repoPath: string) => boolean,
): readonly Misfit[] {
  const device = entry.specs.device
  if (device === envelope.named) return []
  if (envelope.parameters.length === 0) {
    return [{ field: "device", needed: envelope.named, found: device ?? UNSTATED }]
  }
  const out: Misfit[] = []
  for (const parameter of envelope.parameters) {
    const misfit = parameterMisfit(parameter, entry)
    if (misfit !== undefined) out.push(misfit)
  }
  if (envelope.audioPath) {
    if (device === undefined) {
      out.push({ field: "device", needed: `${envelope.named}, or a part with a check in the envelope`, found: UNSTATED })
      return out
    }
    const check = envelope.checks[device]
    if (check === undefined) {
      out.push({ field: `checks.${device}`, needed: "a simulation or no-model check in the envelope", found: "no check" })
    } else if (check.kind === "simulation" && !exists(check.record)) {
      out.push({ field: `checks.${device}`, needed: "the simulation record file to exist", found: `${check.record} does not exist` })
    }
  }
  return out
}

/** The misfits against the position's requirement alone (not the value, rating or physical checks). */
export function requirementMisfits(
  line: RequiredLine, entry: CatalogEntry, exists: (repoPath: string) => boolean,
): readonly Misfit[] {
  const requirement = line.requirement
  if (requirement.kind === "footprint") return []
  if (requirement.kind === "envelope") return envelopeMisfits(requirement.envelope, entry, exists)
  return line.kind === "capacitor" ? capacitorMisfits(requirement, entry) : resistorMisfits(line, requirement, entry)
}

/** The board's height bound on an upright line (`RequiredLine.bodyHeightMaxMm`). */
function heightMisfit(line: RequiredLine, entry: CatalogEntry): Misfit | undefined {
  return heightBoundMisfit(line.bodyHeightMaxMm, entry)
}

/** A height bound on an upright body - a line's, or an upright extra's (tools/bom/extra-candidates.ts):
 * the part's stated `body-height-mm`, its datasheet maximum above the face it sits on, must be at or
 * below it; unstated is a misfit. No bound, no check. */
export function heightBoundMisfit(bound: number | undefined, entry: CatalogEntry): Misfit | undefined {
  if (bound === undefined) return undefined
  const field = "param:body-height-mm"
  const needed = `<= ${bound} mm (board height bound)`
  const found = entry.parameters["body-height-mm"]
  if (found === undefined) return { field, needed, found: UNSTATED }
  if (typeof found !== "number") return { field, needed, found: `${found} (not a number)` }
  return found <= bound ? undefined : { field, needed, found: String(found) }
}

/** Every misfit for a required line: value, ratings and footprint (tools/bom/fit.ts), the position's
 * role or envelope, and the board's height bound on an upright body. */
export function requiredMisfits(
  line: RequiredLine, entry: CatalogEntry, allowance: Allowance | undefined,
  exists: (repoPath: string) => boolean,
): readonly Misfit[] {
  if (entry.kind !== line.kind) return [{ field: "kind", needed: line.kind, found: entry.kind }]
  const height = heightMisfit(line, entry)
  return [...misfits(line, entry, allowance), ...requirementMisfits(line, entry, exists), ...(height === undefined ? [] : [height])]
}
