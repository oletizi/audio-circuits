/**
 * What ONE component contributes to a parts-list line, kind by kind: its key,
 * its requirement fields and its physical facts. tools/bom/needs.ts walks a
 * board and merges these into lines; this file holds the per-kind rules, each
 * with its rating rule stated where it is applied.
 *
 * RATING RULES, by kind:
 * - resistor: dissipation x 2, never under 1/4 W (tools/bom/ratings.ts).
 * - capacitor: the highest rail x 1.2, up to the next standard rating (ratings.ts).
 * - diode: REVERSE VOLTAGE at least the board's highest rail - the rail figure
 *   itself, NOT rounded up to the capacitor rating series (controller ruling,
 *   2026-12-25) - compared with a catalog entry's `specs.volts`.
 * - inductor: inductance only. NO CURRENT RATING is derived, as a potentiometer
 *   carries no wattage: the tool has no operating-point current for a winding to
 *   derive one from, and inventing one would be a guess.
 * - switch: poles and throws, derived from the model's contacts (switch-contacts.ts).
 * - photoresistor: by part type alone. Its `parameters.ohms` is ONE operating point
 *   of a part whose resistance moves (lib/kicad/value-notation.ts says so), not a
 *   purchase spec, so it is not put on the line.
 * - bjt, ic, connector, opamp: identified by value, part type and footprint, with
 *   no rating of their own. An active device's type is matched in tools/bom/fit.ts.
 * - relay (modelled as an ic, on a Relay_* footprint): matched on part type only.
 *   The spec's "relay: coil voltage against the rail that drives it" is NOT BUILT -
 *   parked in the plan. The order code fixes the coil voltage, so a part whose type
 *   matches the model's is the model's coil, but nothing here compares the model's
 *   chosen coil with the rail that drives it. Do not read a fitting relay line as a
 *   checked coil. What would close it: a coil-volts spec on the catalog entry and
 *   the drive rail per relay in the board's conditions, compared here.
 *
 * A diode, an op-amp, an ic and a photoresistor REQUIRE the circuit's `part.mpn`: the
 * type is the part's identity (a signal diode and a Schottky share a DO-35 body; any
 * dual op-amp fits a DIP-8; any 3-pin regulator fits a TO-220), so a line without one
 * would match the wrong part. (An ic with a `part.value` and no mpn - a fuse rating,
 * say - is refused too: no rule here compares such a value.)
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md and
 * docs/superpowers/specs/2026-12-25-bom-every-board-design.md
 */
import type {
  CapacitorComponent, Component, ComponentKind, InductorComponent, PotentiometerComponent, ResistorComponent,
  SwitchComponent,
} from "../../lib/model/types.ts"
import { valueFor } from "../../lib/kicad/value-notation.ts"
import type { BoardCircuit } from "../perfboard/board-circuit.ts"
import { footprintName, physicalFor } from "./footprints.ts"
import { requiredResistorWatts } from "./ratings.ts"
import { switchPolesAndThrows } from "./switch-contacts.ts"
import type { Physical } from "./types.ts"

/** What one component (or, for a panel pot, one placement of it) contributes to a line. */
export interface LineInput {
  readonly key: string
  /** Resistors and capacitors: the key without the circuit's part number, which a position's
   * requirement replaces (tools/bom/needs.ts `deriveRequiredNeeds`). */
  readonly partlessKey?: string
  readonly placement: "on-board" | "off-board"
  readonly kind: ComponentKind
  readonly ohms?: number
  readonly farads?: number
  readonly henries?: number
  readonly taper?: "linear" | "log"
  readonly poles?: number
  readonly throws?: number
  readonly partType?: string
  readonly physical: Physical
  readonly minVolts?: number
  readonly minWatts?: number
}

export function footprintOf(component: Component): string {
  const footprint = component.part?.footprint
  if (footprint === undefined) {
    throw new Error(
      `component "${component.id}" (kind "${component.kind}") has no footprint, so its parts-list ` +
        'needs cannot be derived. Add a "footprint" to its PartSpec.',
    )
  }
  return footprint
}

function requiredPartType(component: Component, why: string): string {
  const mpn = component.part?.mpn
  if (mpn === undefined) {
    throw new Error(
      `component "${component.id}" (kind "${component.kind}") names no part type, and ${why}, so a parts ` +
        "line without one would match the wrong part. Add part.mpn to its PartSpec.",
    )
  }
  return mpn
}

/** `<kind> <value> [<qualifiers>...] [<partType>] <footprint>`. `partType` (the circuit's part
 * number) is dropped when it duplicates `value` - e.g. a bjt's value IS its part number
 * (valueFor's partType fallback), so the key does not repeat it. A qualifier is a taper, or a
 * switch's poles and throws. */
function lineKey(
  kind: ComponentKind, value: string, qualifiers: readonly string[], partType: string | undefined,
  footprintToken: string,
): string {
  const tokens: string[] = [kind, value, ...qualifiers]
  if (partType !== undefined && partType !== value) tokens.push(partType)
  tokens.push(footprintToken)
  return tokens.join(" ")
}

/** A 2.54mm header's conventional part name, e.g. 1 row of 3 -> "Conn_01x03" - matching the naming
 * this repository's own header symbols use (Connector_Generic:Conn_01xNN). */
function headerValue(rows: number, pins: number): string {
  const perRow = pins / rows
  return `Conn_${String(rows).padStart(2, "0")}x${String(perRow).padStart(2, "0")}`
}

export function resistorInput(component: ResistorComponent, dissipation: ReadonlyMap<string, number>): LineInput {
  const footprint = footprintOf(component)
  const watts = dissipation.get(component.id)
  if (watts === undefined) {
    throw new Error(
      `resistor "${component.id}" has no entry in the dissipation map, so its required power ` +
        "cannot be computed. Add its operating-point dissipation (in watts) to the map passed to " +
        "deriveRequiredNeeds.",
    )
  }
  const partType = component.part?.mpn
  return {
    key: lineKey(component.kind, valueFor(component), [], partType, footprintName(footprint)),
    partlessKey: lineKey(component.kind, valueFor(component), [], undefined, footprintName(footprint)),
    placement: "on-board", kind: component.kind, ohms: component.parameters.ohms, partType,
    physical: physicalFor(footprint, component, {}),
    minWatts: requiredResistorWatts(watts),
  }
}

export function capacitorInput(component: CapacitorComponent, requiredVolts: number): LineInput {
  const footprint = footprintOf(component)
  const partType = component.part?.mpn
  return {
    key: lineKey(component.kind, valueFor(component), [], partType, footprintName(footprint)),
    partlessKey: lineKey(component.kind, valueFor(component), [], undefined, footprintName(footprint)),
    placement: "on-board", kind: component.kind, farads: component.parameters.farads, partType,
    physical: physicalFor(footprint, component, {}),
    minVolts: requiredVolts,
  }
}

/** The panel pot's off-board purchase: the pot itself, by value and taper. There is no real KiCad
 * footprint for an off-board part, so the key's footprint token is the physical kind itself. */
export function panelPotInput(component: PotentiometerComponent): LineInput {
  const taper = component.parameters.taper.type
  const partType = component.part?.mpn
  return {
    key: lineKey(component.kind, valueFor(component), [taper], partType, "panel-pot"),
    placement: "off-board", kind: component.kind, ohms: component.parameters.ohms, taper, partType,
    physical: { kind: "panel-pot" },
  }
}

/** The panel pot's on-board purchase: the header its off-board pot is wired through. */
export function panelPotHeaderInput(component: Component, pinNumbers: BoardCircuit["pinNumbers"]): LineInput {
  const footprint = footprintOf(component)
  const physical = physicalFor(footprint, component, pinNumbers)
  if (physical.kind !== "pin-header") {
    throw new Error(
      `component "${component.id}": a panel pot's footprint "${footprint}" is not a pin header ` +
        `(parsed as "${physical.kind}"), so its on-board line cannot be derived.`,
    )
  }
  return {
    key: lineKey("connector", headerValue(physical.rows, physical.pins), [], undefined, footprintName(footprint)),
    placement: "on-board", kind: "connector", physical,
  }
}

export function potentiometerInput(component: PotentiometerComponent): LineInput {
  const footprint = footprintOf(component)
  const taper = component.parameters.taper.type
  const partType = component.part?.mpn
  return {
    key: lineKey(component.kind, valueFor(component), [taper], partType, footprintName(footprint)),
    placement: "on-board", kind: component.kind, ohms: component.parameters.ohms, taper, partType,
    physical: physicalFor(footprint, component, {}),
  }
}

/**
 * A packaged part whose line is identified by kind, value, part type and footprint, with
 * no electrical rating of its own to derive - a transistor, a connector, an IC, an op-amp.
 * ONE function rather than one per kind: their bodies would be identical.
 */
export function packagedPartInput(component: Component, pinNumbers: BoardCircuit["pinNumbers"]): LineInput {
  const footprint = footprintOf(component)
  if (component.kind === "opamp") requiredPartType(component, "an op-amp's type is its identity")
  if (component.kind === "ic") {
    requiredPartType(component, "an ic's type is its identity and its package (DIP, TO-220, TO-92) fits many parts")
  }
  const physical = physicalFor(footprint, component, pinNumbers)
  // A test loop's value field is the NET LABEL it is drawn with ("GND"), which says nothing about
  // the part: identical loops on different nets are one purchase, so the key carries the part
  // number (physicalFor has already required one) and not the label.
  const partType = component.part?.mpn
  const value = physical.kind === "test-loop" && partType !== undefined ? partType : valueFor(component)
  return {
    key: lineKey(component.kind, value, [], partType, footprintName(footprint)),
    placement: "on-board", kind: component.kind, partType, physical,
  }
}

/** KiCad's zener symbols - `D_Zener`, `D_Zener_Small` and the rest of the family - matched by the
 * symbol's NAME in any library, never by its library. */
const ZENER_SYMBOL = /^D_Zener(?:_|$)/

function isZener(component: Component): boolean {
  const symbol = component.part?.symbol
  if (symbol === undefined) return false
  const colon = symbol.indexOf(":")
  return ZENER_SYMBOL.test(colon === -1 ? symbol : symbol.slice(colon + 1))
}

/**
 * A diode: its type, its body, and a reverse voltage at least the rail (module comment) - EXCEPT
 * a zener (controller ruling, 2026-12-25), which conducts in reverse by design: its zener voltage
 * is part of which device it is, matched through the position's envelope, so it has no rail requirement. A diode with
 * no `part.symbol` keeps the rail rule, which is the conservative case.
 */
export function diodeInput(
  component: Component, pinNumbers: BoardCircuit["pinNumbers"], highestRailVolts: number,
): LineInput {
  const footprint = footprintOf(component)
  const partType = requiredPartType(
    component, "a diode's type (signal, Schottky, zener) is its identity and its body does not tell them apart",
  )
  return {
    key: lineKey(component.kind, valueFor(component), [], partType, footprintName(footprint)),
    placement: "on-board", kind: component.kind, partType,
    physical: physicalFor(footprint, component, pinNumbers),
    ...(isZener(component) ? {} : { minVolts: highestRailVolts }),
  }
}

/** An inductor: its inductance and part type; no current rating (module comment). A ferrite bead
 * is refused - it is rated by impedance at a frequency, which no rule here compares. */
export function inductorInput(component: InductorComponent, pinNumbers: BoardCircuit["pinNumbers"]): LineInput {
  if (component.part?.beadImpedance !== undefined) {
    throw new Error(
      `inductor "${component.id}" is a ferrite bead (part.beadImpedance is set), rated by its impedance at ` +
        "a frequency rather than by inductance, and tools/bom/line-input.ts has no rule comparing an " +
        "impedance. Add one, with a test, before deriving needs for a board with a bead.",
    )
  }
  const footprint = footprintOf(component)
  const partType = component.part?.mpn
  return {
    key: lineKey(component.kind, valueFor(component), [], partType, footprintName(footprint)),
    placement: "on-board", kind: component.kind, henries: component.parameters.henries, partType,
    physical: physicalFor(footprint, component, pinNumbers),
  }
}

/** A switch: its poles and throws, derived from the model's contacts. */
export function switchInput(component: SwitchComponent, pinNumbers: BoardCircuit["pinNumbers"]): LineInput {
  const footprint = footprintOf(component)
  const { poles, throws } = switchPolesAndThrows(component)
  const partType = component.part?.mpn
  return {
    key: lineKey(component.kind, valueFor(component), [`${poles}P${throws}T`], partType, footprintName(footprint)),
    placement: "on-board", kind: component.kind, poles, throws, partType,
    physical: physicalFor(footprint, component, pinNumbers),
  }
}

/** A photoresistor: by part type alone; its ohms is an operating point, not a spec (module comment). */
export function photoresistorInput(component: Component, pinNumbers: BoardCircuit["pinNumbers"]): LineInput {
  const footprint = footprintOf(component)
  const partType = requiredPartType(
    component, "a photoresistor's resistance moves with light, so only its type says which part it is",
  )
  return {
    key: lineKey(component.kind, partType, [], partType, footprintName(footprint)),
    placement: "on-board", kind: component.kind, partType,
    physical: physicalFor(footprint, component, pinNumbers),
  }
}
