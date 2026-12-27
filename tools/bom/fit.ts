/**
 * Whether a catalog entry fits a derived line: same kind, matching value and
 * rating fields, and matching the footprint's physical facts.
 *
 * The kind check runs first and alone: a wrong kind means the rest of the
 * checks below - which interpret `specs` by the LINE's kind - are not
 * meaningful (a potentiometer's "taper" spec and a resistor's "watts" spec
 * share no vocabulary), so a wrong kind short-circuits to exactly one
 * misfit rather than a pile of accidental ones.
 *
 * A needed spec the entry does not state is a misfit ("not stated"), never
 * assumed - a part search built on an assumed spec buys the wrong part.
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md; the exact rule
 * per physical kind is the controller ruling in
 * .superpowers/sdd/2026-09-30-bom/task-4-brief.md.
 */
import type { BomLine } from "./types.ts"
import type { CatalogEntry, Specs } from "./catalog.ts"
import type { Allowance, Substitution } from "./board-bom.ts"

export interface Misfit {
  readonly field: string
  readonly needed: string
  readonly found: string
}

const NOT_STATED = "not stated"

function foundText(value: number | string | boolean | undefined): string {
  return value === undefined ? NOT_STATED : String(value)
}

/** Exact equality: the found value must equal the needed one. Skipped (returns no
 * misfit) when the line does not need this field at all. */
function checkEqual(
  field: string,
  needed: number | string | boolean | undefined,
  found: number | string | boolean | undefined,
): Misfit | undefined {
  if (needed === undefined) return undefined
  if (found === needed) return undefined
  return { field, needed: String(needed), found: foundText(found) }
}

/**
 * How far a catalog lead spacing may differ from the footprint's pitch and still be the
 * same hole pattern. Datasheets state pitch in inches (2.54 mm = 0.1 in) where KiCad's
 * metric footprints name 2.50 mm: both describe the same two holes, and a 0.04 mm
 * difference is far inside a plated hole's clearance around the lead. A difference a
 * lead would actually have to be bent to meet (2.60 against 2.50) stays a misfit.
 */
export const LEAD_SPACING_TOLERANCE_MM = 0.05

/** Equality within LEAD_SPACING_TOLERANCE_MM, for a lead spacing. Unstated is a misfit. */
function checkLeadSpacing(needed: number, found: number | undefined): Misfit | undefined {
  if (found !== undefined && Math.abs(found - needed) <= LEAD_SPACING_TOLERANCE_MM) return undefined
  return { field: "leadSpacingMm", needed: String(needed), found: foundText(found) }
}

function checkAtLeast(field: string, needed: number | undefined, found: number | undefined): Misfit | undefined {
  if (needed === undefined) return undefined
  if (found !== undefined && found >= needed) return undefined
  return { field, needed: `>= ${needed}`, found: foundText(found) }
}

function checkAtMost(field: string, needed: number, found: number | undefined, note = ""): Misfit | undefined {
  if (found !== undefined && found <= needed) return undefined
  return { field, needed: `<= ${needed}${note}`, found: foundText(found) }
}

/** The body diameter a capacitor line accepts: the footprint's D, or the board's measured
 * allowance for that line when it has one (tools/bom/board-bom.ts `Allowance`). */
function checkBodyDiameter(
  maxDiameterMm: number, allowance: Allowance | undefined, found: number | undefined,
): Misfit | undefined {
  if (allowance === undefined) return checkAtMost("diameterMm", maxDiameterMm, found)
  return checkAtMost("diameterMm", allowance.diameterMm, found, " (bom.json allowance)")
}

/**
 * Refuses an allowance that cannot mean anything for its line: one on a footprint that
 * states no body diameter (only the capacitor bodies do), or one not larger than the
 * footprint's D, which would allow nothing the footprint does not already. `where` names
 * the bom.json in the refusal.
 */
export function checkAllowance(line: BomLine, allowance: Allowance, where: string): void {
  const what = `${where}: allowances["${line.key}"]`
  const footprintMm = footprintBodyDiameterMm(line)
  if (footprintMm === undefined) {
    throw new Error(
      `${what} is for a footprint of kind ${line.physical.kind}, which states no body diameter for an allowance ` +
        "to widen. Remove the allowance: only a capacitor body (radial or disc) is checked against a diameter.",
    )
  }
  if (!(allowance.diameterMm > footprintMm)) {
    throw new Error(
      `${what}.diameterMm (${allowance.diameterMm}) is not larger than the footprint's body diameter ` +
        `(${footprintMm} mm), so it would allow nothing. Remove it, or state the larger ` +
        "diameter the layout was measured to have room for.",
    )
  }
}

/** The footprint's body diameter `D` where the line's footprint states one (the capacitor
 * bodies), else undefined: the only lines a body allowance can apply to. */
export function footprintBodyDiameterMm(line: BomLine): number | undefined {
  const physical = line.physical
  if (
    physical.kind === "radial-electrolytic" || physical.kind === "disc-capacitor" ||
    physical.kind === "radial-capacitor"
  ) {
    return physical.maxDiameterMm
  }
  return undefined
}

function checkPinout(needed: readonly string[], found: readonly string[] | undefined): Misfit | undefined {
  if (found !== undefined && found.length === needed.length && found.every((name, index) => name === needed[index])) {
    return undefined
  }
  return { field: "pinout", needed: needed.join(", "), found: found === undefined ? NOT_STATED : found.join(", ") }
}

/** The checks that depend on which footprint the line's `physical` facts describe -
 * axial resistor, radial electrolytic, TO-92, trimmer, pin header. A panel pot has no
 * physical-specific check of its own: it is a value-and-taper-only purchase. */
function physicalMisfits(line: BomLine, specs: Specs, allowance: Allowance | undefined): readonly Misfit[] {
  const physical = line.physical
  const misfits: Misfit[] = []
  const push = (misfit: Misfit | undefined): void => {
    if (misfit !== undefined) misfits.push(misfit)
  }

  if (physical.kind === "axial-resistor" || physical.kind === "axial-diode") {
    // Only the body decides whether an axial part fits: its leads are bent to the
    // footprint's pitch on the bench, so no datasheet states a lead spacing to check.
    push(checkEqual("package", physical.body, specs.package))
  } else if (
    physical.kind === "radial-electrolytic" || physical.kind === "disc-capacitor" ||
    physical.kind === "radial-capacitor"
  ) {
    // The same two checks for both capacitor bodies, because the same two dimensions are
    // what a datasheet and a footprint both state: the body must fit the footprint's
    // across-the-leads extent, and the leads must land on its pitch. The disc family's
    // `W` (body thickness) is NOT checked and cannot be - `Specs` has no field for it,
    // and a needed spec an entry does not state is a misfit, so inventing the field
    // would make every existing capacitor entry stop fitting. tools/bom/types.ts's
    // `disc-capacitor` comment carries the reasoning.
    // A body over D fits only under the board's measured allowance for this line.
    push(checkBodyDiameter(physical.maxDiameterMm, allowance, specs.diameterMm))
    push(checkLeadSpacing(physical.leadSpacingMm, specs.leadSpacingMm))
    // Polarity, both ways: the footprint says which. A polarised electrolytic on a
    // non-polarised footprint (C_Radial, C_Disc) is reverse-biased whenever the signal swings
    // the other way; a non-polarised part on a CP_Radial footprint is not what the circuit
    // was drawn for. Unstated is a misfit, like every other needed spec.
    push(checkEqual("polarised", physical.kind === "radial-electrolytic", specs.polarised))
  } else if (physical.kind === "to92") {
    push(checkEqual("package", "TO-92", specs.package))
    push(checkPinout(physical.pinOrder, specs.pinout))
  } else if (physical.kind === "to92-by-type") {
    // The package, and the type (TYPE_BINDING_PHYSICALS below); the order code fixes the pinout.
    push(checkEqual("package", "TO-92", specs.package))
  } else if (physical.kind === "to220") {
    push(checkEqual("package", "TO-220", specs.package))
    push(checkEqual("pins", physical.pins, specs.pins))
  } else if (physical.kind === "trimmer") {
    push(checkEqual("package", physical.package, specs.package))
  } else if (physical.kind === "pin-header" || physical.kind === "socket-strip") {
    // The package tells a male header from a female socket strip, and the rows tell a 2x02
    // from a 1x04 - both have the same total pin count and pitch.
    push(checkEqual("package", physical.kind, specs.package))
    push(checkEqual("rows", physical.rows, specs.rows))
    push(checkEqual("pins", physical.pins, specs.pins))
    push(checkEqual("pitchMm", physical.pitchMm, specs.pitchMm))
  } else if (physical.kind === "dip") {
    push(checkEqual("pins", physical.pins, specs.pins))
    push(checkEqual("rowSpacingMm", physical.rowSpacingMm, specs.rowSpacingMm))
    push(checkEqual("pitchMm", physical.pitchMm, specs.pitchMm))
  }
  // physical.kind === "panel-pot": value and taper only, checked below regardless of
  // physical kind - nothing further to check here. "test-loop" and "module": the part's
  // type is the whole match (TYPE_BINDING_PHYSICALS below), so nothing physical to check.

  return misfits
}

/**
 * Every way a catalog entry fails to fit a derived line. A wrong kind yields exactly
 * one misfit (see the module comment); otherwise every applicable field is checked,
 * so a caller sees every mismatch at once rather than one per run.
 */
const TYPE_BINDING_KINDS: ReadonlySet<string> = new Set(["bjt", "diode", "opamp", "ic", "photoresistor"])
/** Footprints that fix no part by themselves: whatever the line's kind, its type is the match. */
const TYPE_BINDING_PHYSICALS: ReadonlySet<string> = new Set(["module", "test-loop", "to92-by-type"])

/** Whether a line's part type is its match (see the comment in `misfits`): the only lines a
 * bom.json substitution can apply to (tools/bom/substitution.ts). */
export function typeBinds(line: BomLine): boolean {
  return TYPE_BINDING_KINDS.has(line.kind) || TYPE_BINDING_PHYSICALS.has(line.physical.kind)
}

/** The type check: against the model's part type, or against the board's stand-in for it when
 * bom.json has one for this line - and then the misfit says so, so a reader never takes the
 * stand-in for the model's part. */
function checkType(line: BomLine, found: string | undefined, substitution: Substitution | undefined): Misfit | undefined {
  if (substitution === undefined) return checkEqual("type", line.partType, found)
  if (line.partType === undefined) {
    throw new Error(
      `misfits: "${line.key}" has a substitution but states no part type to stand in for. Call ` +
        "checkSubstitutions (tools/bom/substitution.ts) first, as tools/bom/report.ts does: it refuses this.",
    )
  }
  if (found === substitution.standIn) return undefined
  return {
    field: "type",
    needed: `${substitution.standIn} (bom.json substitution for ${line.partType})`,
    found: foundText(found),
  }
}

/** `allowance`: the board's measured body allowance for this line, if bom.json has one - it is
 * validated against the line by `checkAllowance` (tools/bom/report.ts calls it for every one).
 * `substitution`: the board's stand-in for the line's part type, if bom.json has one - validated
 * by `checkSubstitutions` (tools/bom/substitution.ts) before any comparison. */
export function misfits(
  line: BomLine, entry: CatalogEntry, allowance?: Allowance, substitution?: Substitution,
): readonly Misfit[] {
  if (entry.kind !== line.kind) {
    return [{ field: "kind", needed: line.kind, found: entry.kind }]
  }
  return collectMisfits(line, entry, allowance, typeBinds(line) ? () => checkType(line, entry.specs.type, substitution) : undefined)
}

/**
 * `misfits` for a line whose part-type match is replaced by something else (an envelope,
 * tools/bom/requirement-fit.ts): every check except the type check. The caller checks the kind.
 */
export function misfitsExceptType(line: BomLine, entry: CatalogEntry, allowance: Allowance | undefined): readonly Misfit[] {
  return collectMisfits(line, entry, allowance, undefined)
}

function collectMisfits(
  line: BomLine, entry: CatalogEntry, allowance: Allowance | undefined,
  typeCheck: (() => Misfit | undefined) | undefined,
): readonly Misfit[] {
  const specs = entry.specs
  const result: Misfit[] = []
  const push = (misfit: Misfit | undefined): void => {
    if (misfit !== undefined) result.push(misfit)
  }

  push(checkEqual("ohms", line.ohms, specs.ohms))
  push(checkEqual("farads", line.farads, specs.farads))
  push(checkEqual("henries", line.henries, specs.henries))
  push(checkEqual("taper", line.taper, specs.taper))
  push(checkEqual("poles", line.poles, specs.poles))
  push(checkEqual("throws", line.throws, specs.throws))
  // The circuit's part type is binding only where it IS the part's identity - an active
  // device, whose type fixes its behaviour. It is compared with the entry's `specs.type`
  // (datasheet-evidenced), never with `entry.mpn`: the mpn is the real order code, which
  // carries packing and grade suffixes (2N3904BU, TL072CP) the type does not. On a passive
  // (resistor, capacitor, trimmer) the part type names the footprint family the layout was
  // drawn for, which the value, rating and physical checks already cover. A module or test
  // loop footprint fixes no part at all, so there the type binds whatever the kind (checked
  // once, not twice, when both hold - a relay modelled as an ic).
  if (typeCheck !== undefined) push(typeCheck())
  push(checkAtLeast("volts", line.minVolts, specs.volts))
  push(checkAtLeast("watts", line.minWatts, specs.watts))
  result.push(...physicalMisfits(line, specs, allowance))

  return result
}
