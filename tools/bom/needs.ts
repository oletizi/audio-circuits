/**
 * What a board needs, derived from its circuit - never typed by hand, so it
 * cannot fall out of step with the circuit as the circuit changes.
 *
 * Components with identical requirements share one line: the same kind,
 * value, qualifiers (taper; a switch's poles and throws), part type and
 * footprint. A resistor line's required power is the MAXIMUM over every
 * designator it covers, so the one part chosen for the line meets every
 * instance's operating point, not just the first one seen.
 *
 * EVERY `ComponentKind` HAS A RULE (tools/bom/line-input.ts states each one and
 * its rating rule). The switch below is exhaustive over the kind union, so a kind
 * added to the model without a rule here is a compile error rather than a silent
 * pass-through.
 *
 * A panel pot (`isPanelPot`) is two purchases sharing one designator: the pot
 * itself, off-board, and the header on the board that reaches it - so it
 * yields two lines, one per placement.
 *
 * A component whose footprint has NOTHING TO BUY (`NO_PART_FOOTPRINTS`, a bare
 * test pad) yields no line; `nothingToBuy` lists it by designator, so every model
 * part ends as a line or as a named no-part entry and none is silently dropped.
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md
 */
import type {
  CapacitorComponent, Component, InductorComponent, PotentiometerComponent, ResistorComponent, SwitchComponent,
} from "../../lib/model/types.ts"
import { isPanelPot, type BoardCircuit } from "../perfboard/board-circuit.ts"
import { footprintName, noPartRuleFor } from "./footprints.ts"
import {
  capacitorInput, diodeInput, footprintOf, inductorInput, packagedPartInput, panelPotHeaderInput, panelPotInput,
  photoresistorInput, potentiometerInput, resistorInput, switchInput, type LineInput,
} from "./line-input.ts"
import { requiredCapacitorVolts } from "./ratings.ts"
import type { BomLine, NothingToBuy } from "./types.ts"

function isResistor(component: Component): component is ResistorComponent {
  return component.kind === "resistor"
}
function isCapacitor(component: Component): component is CapacitorComponent {
  return component.kind === "capacitor"
}
function isPotentiometer(component: Component): component is PotentiometerComponent {
  return component.kind === "potentiometer"
}
function isInductor(component: Component): component is InductorComponent {
  return component.kind === "inductor"
}
function isSwitch(component: Component): component is SwitchComponent {
  return component.kind === "switch"
}

/** R2 before R10: letters, then the number, then the text as a tie-break. */
function compareRefs(a: string, b: string): number {
  const split = (ref: string): readonly [string, number] => {
    const match = /^(\D*)(\d*)/.exec(ref)
    return [match?.[1] ?? "", Number(match?.[2] ?? "")]
  }
  const [aPrefix, aNumber] = split(a)
  const [bPrefix, bNumber] = split(b)
  return aPrefix.localeCompare(bPrefix) || aNumber - bNumber || a.localeCompare(b)
}

/** The board's components in natural designator order, each with its designator. */
function sortedComponents(circuit: BoardCircuit): readonly (readonly [string, Component])[] {
  return [...circuit.byRef.entries()].sort(([a], [b]) => compareRefs(a, b))
}

/** The merged working state for one line key: the first input seen, every designator, and the
 * running maximum of the one field that varies between instances of a line (a resistor's power). */
interface Accumulator {
  readonly first: LineInput
  readonly designators: string[]
  minWatts?: number
}

function addToGroup(groups: Map<string, Accumulator>, ref: string, input: LineInput): void {
  const existing = groups.get(input.key)
  if (existing === undefined) {
    groups.set(input.key, { first: input, designators: [ref], minWatts: input.minWatts })
    return
  }
  existing.designators.push(ref)
  if (input.minWatts !== undefined) {
    existing.minWatts = existing.minWatts === undefined
      ? input.minWatts
      : Math.max(existing.minWatts, input.minWatts)
  }
}

/** Every line one component contributes - two for a panel pot, one otherwise. */
function inputsFor(
  component: Component, circuit: BoardCircuit, highestRailVolts: number,
  dissipation: ReadonlyMap<string, number>,
): readonly LineInput[] {
  const pinNumbers = circuit.pinNumbers
  if (isPotentiometer(component)) {
    return isPanelPot(component)
      ? [panelPotInput(component), panelPotHeaderInput(component, pinNumbers)]
      : [potentiometerInput(component)]
  }
  if (isResistor(component)) return [resistorInput(component, dissipation)]
  if (isCapacitor(component)) return [capacitorInput(component, requiredCapacitorVolts(highestRailVolts))]
  if (isInductor(component)) return [inductorInput(component, pinNumbers)]
  if (isSwitch(component)) return [switchInput(component, pinNumbers)]
  switch (component.kind) {
    case "diode":
      return [diodeInput(component, pinNumbers, highestRailVolts)]
    case "photoresistor":
      return [photoresistorInput(component, pinNumbers)]
    case "bjt":
    case "opamp":
    case "ic":
    case "connector":
      return [packagedPartInput(component, pinNumbers)]
    case "resistor":
    case "capacitor":
    case "potentiometer":
    case "inductor":
    case "switch":
      // Reached only when a component's kind and its parameters disagree (the type
      // predicates above narrow on kind alone, so this is unreachable for a valid model).
      throw new Error(
        `component "${component.id}" (kind "${component.kind}") was not handled by its kind's rule in ` +
          "tools/bom/needs.ts. This is a defect in the walk, not in the circuit.",
      )
  }
}

/**
 * What a board needs, one line per shared requirement.
 *
 * `highestRailVolts` and `dissipation` come from the board's `bomConditions()`;
 * here they are taken as given. `dissipation` is keyed by component id and is
 * required for every resistor - a resistor this map does not cover is refused,
 * naming it, rather than assumed safe. A component with nothing to buy is
 * skipped here and reported by `nothingToBuy`.
 */
export function deriveNeeds(
  circuit: BoardCircuit,
  highestRailVolts: number,
  dissipation: ReadonlyMap<string, number>,
): readonly BomLine[] {
  const groups = new Map<string, Accumulator>()
  for (const [ref, component] of sortedComponents(circuit)) {
    if (noPartRuleFor(footprintOf(component)) !== undefined) continue
    for (const input of inputsFor(component, circuit, highestRailVolts, dissipation)) {
      addToGroup(groups, ref, input)
    }
  }

  return [...groups.entries()].map(([key, group]) => {
    const { first } = group
    return {
      key,
      placement: first.placement,
      designators: [...group.designators].sort(compareRefs),
      quantity: group.designators.length,
      kind: first.kind,
      ...(first.ohms !== undefined ? { ohms: first.ohms } : {}),
      ...(first.farads !== undefined ? { farads: first.farads } : {}),
      ...(first.henries !== undefined ? { henries: first.henries } : {}),
      ...(first.taper !== undefined ? { taper: first.taper } : {}),
      ...(first.poles !== undefined ? { poles: first.poles } : {}),
      ...(first.throws !== undefined ? { throws: first.throws } : {}),
      ...(first.partType !== undefined ? { partType: first.partType } : {}),
      physical: first.physical,
      ...(first.minVolts !== undefined ? { minVolts: first.minVolts } : {}),
      ...(group.minWatts !== undefined ? { minWatts: group.minWatts } : {}),
    }
  })
}

/**
 * The board's designators whose footprint has nothing to buy, grouped by footprint, in the
 * order their first designator sorts. The same test `deriveNeeds` skips on, so the two
 * between them account for every component on the board.
 */
export function nothingToBuy(circuit: BoardCircuit): readonly NothingToBuy[] {
  const groups = new Map<string, { what: string; designators: string[] }>()
  for (const [ref, component] of sortedComponents(circuit)) {
    const footprint = footprintOf(component)
    const rule = noPartRuleFor(footprint)
    if (rule === undefined) continue
    const name = footprintName(footprint)
    const existing = groups.get(name)
    if (existing === undefined) groups.set(name, { what: rule.what, designators: [ref] })
    else existing.designators.push(ref)
  }
  return [...groups.entries()].map(([footprint, group]) => ({
    footprintName: footprint, what: group.what, designators: group.designators,
  }))
}
