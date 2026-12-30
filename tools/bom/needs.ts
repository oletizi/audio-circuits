/**
 * What a board needs, derived from its circuit - never typed by hand, so it
 * cannot fall out of step with the circuit as the circuit changes.
 *
 * Components with identical requirements share one line: the same kind,
 * value, qualifiers (taper; a switch's poles and throws), part type and
 * footprint, and the same declared requirement (`deriveRequiredNeeds`; a
 * resistor or capacitor drops its part type, which its role replaces). A
 * resistor line's required power is the MAXIMUM over every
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
import { footprintName, noPartRuleFor, physicalFor } from "./footprints.ts"
import {
  capacitorInput, diodeInput, footprintOf, inductorInput, packagedPartInput, panelPotHeaderInput, panelPotInput,
  photoresistorInput, potentiometerInput, resistorInput, switchInput, type LineInput,
} from "./line-input.ts"
import { requiredCapacitorVolts } from "./ratings.ts"
import { requirementIdentity, requirementLabel, type BoardRequirements, type PositionRequirement } from "./requirements.ts"
import { ROLES, ROLE_LIST } from "./roles.ts"
import type { BomLine, NothingToBuy, Physical, RequiredLine } from "./types.ts"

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
  readonly componentIds: string[]
  minWatts?: number
}

function addToGroup(groups: Map<string, Accumulator>, key: string, ref: string, id: string, input: LineInput): void {
  const existing = groups.get(key)
  if (existing === undefined) {
    groups.set(key, { first: input, designators: [ref], componentIds: [id], minWatts: input.minWatts })
    return
  }
  existing.designators.push(ref)
  existing.componentIds.push(id)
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

function lineFrom(key: string, group: Accumulator): BomLine {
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
}

/**
 * The physical kinds whose body stands upright off the board, so a board's body-height bound applies
 * to them (BoardRequirements `bodyHeightMaxMm`). `to92-no-pinout` is a TO-92 body like `to92`. An axial
 * part lies flat, and a panel pot, module, test loop or flat-bodied part is not bounded here.
 */
const UPRIGHT_KINDS: ReadonlySet<string> = new Set([
  "radial-electrolytic", "radial-capacitor", "disc-capacitor", "socket-strip", "pin-header", "dip", "to92",
  "to92-no-pinout", "to220", "trimmer",
])

/**
 * Whether a line's body stands upright. A disc or TO-220 footprint says how it is mounted
 * (tools/bom/footprints.ts reads `_LaidDown` and `_Horizontal_*`): a laid-down body lies on the board
 * at the height its footprint fixes, as an axial part does, so it leaves the height check (controller
 * ruling; the owner laid those parts down, G357).
 */
export function isUpright(physical: Physical): boolean {
  if (physical.kind === "disc-capacitor" || physical.kind === "to220") return physical.mounting === "upright"
  return UPRIGHT_KINDS.has(physical.kind)
}

function takesRole(component: Component): boolean {
  return isResistor(component) || isCapacitor(component)
}

/** The requirement a component's position must carry, or a refusal naming what to add. */
function requirementFor(
  component: Component, circuit: BoardCircuit, requirements: BoardRequirements, where: string,
): PositionRequirement {
  const position = requirements.positions[component.id]
  const wantsRole = takesRole(component)
  if (position === undefined) {
    throw new Error(
      `${where}: component "${component.id}" (kind "${component.kind}") has no position in bomRequirements(). ` +
        (wantsRole
          ? `Add a role position for it; the role vocabulary is ${ROLE_LIST.join(", ")}. `
          : "Add an envelope position for it (a named device, optionally with parameters). ") +
        "It is not defaulted: a part chosen for an unstated requirement is chosen for the wrong one.",
    )
  }
  if (wantsRole && position.kind !== "role") {
    throw new Error(
      `${where}: component "${component.id}" (kind "${component.kind}") has ${position.kind === "envelope" ? "an envelope" : "a footprint position"} ` +
        `in bomRequirements(); a ${component.kind} takes a role (${ROLE_LIST.join(", ")}).`,
    )
  }
  if (!wantsRole && position.kind === "role") {
    throw new Error(
      `${where}: component "${component.id}" (kind "${component.kind}") has a role in bomRequirements(); ` +
        "only a resistor or capacitor takes a role. Give it an envelope.",
    )
  }
  if (position.kind === "footprint") {
    const physical = physicalFor(footprintOf(component), component, circuit.pinNumbers)
    const fixed = physical.kind === "pin-header" || physical.kind === "socket-strip"
    if (!fixed || isPanelPotComponent(component)) {
      throw new Error(
        `${where}: component "${component.id}" has a footprint position in bomRequirements(), which is valid only ` +
          `where the footprint is a "pin-header" or "socket-strip" and the part is not a panel pot (this is "${physical.kind}"` +
          `${isPanelPotComponent(component) ? ", a panel pot" : ""}). Give it an envelope.`,
      )
    }
  }
  if (position.kind === "role") checkRoleConstraints(component, position, where)
  return position
}

function isPanelPotComponent(component: Component): boolean {
  return isPotentiometer(component) && isPanelPot(component)
}

function checkRoleConstraints(
  component: Component, position: Extract<PositionRequirement, { kind: "role" }>, where: string,
): void {
  if (component.kind === "resistor") {
    const tolerance = position.constraints.find((constraint) => constraint.kind === "tolerance")
    if (isResistor(component) && component.parameters.ohms === 0 && tolerance !== undefined) {
      throw new Error(
        `${where}: "${component.id}" is a 0 ohm link and carries a tolerance constraint in bomRequirements(), but a ` +
          "link has no resistance for a tolerance to bound, so the constraint binds nothing. Remove it.",
      )
    }
    const bad = position.constraints.find(
      (constraint) => constraint.kind === "dielectric" || constraint.kind === "esr" || constraint.kind === "volts",
    )
    if (bad !== undefined) {
      throw new Error(
        `${where}: resistor "${component.id}" carries a "${bad.kind}" constraint in bomRequirements(), which ` +
          "is not checked for a resistor, so it would bind nothing. Remove it.",
      )
    }
    return
  }
  const lists = position.constraints.flatMap((constraint) => (constraint.kind === "dielectric" ? [constraint.allowed] : []))
  const left = lists.reduce((acc, list) => acc.filter((item) => list.includes(item)), ROLES[position.role].capacitor.dielectrics)
  if (left.length === 0) {
    throw new Error(
      `${where}: no dielectric satisfies role ${position.role} and constraint ${lists.map((list) => list.join("|")).join(" and ")} ` +
        `(component "${component.id}"). Widen the constraint or choose another role.`,
    )
  }
}

function checkCouplings(circuit: BoardCircuit, requirements: BoardRequirements, where: string): void {
  const byId = new Map([...circuit.byRef.values()].map((component) => [component.id, component]))
  requirements.couplings.forEach((coupling, index) => {
    const regulator = byId.get(coupling.regulator)
    const capacitor = byId.get(coupling.capacitor)
    if (regulator === undefined) {
      throw new Error(`${where}: couplings[${index}].regulator "${coupling.regulator}" is not a component of the circuit.`)
    }
    if (capacitor === undefined) {
      throw new Error(`${where}: couplings[${index}].capacitor "${coupling.capacitor}" is not a component of the circuit.`)
    }
    if (requirements.positions[coupling.regulator]?.kind !== "envelope") {
      throw new Error(
        `${where}: couplings[${index}].regulator "${coupling.regulator}" has no envelope position in ` +
          "bomRequirements(); the coupling reads its catalog entry's parameters through the envelope.",
      )
    }
    if (requirements.positions[coupling.capacitor]?.kind !== "role") {
      throw new Error(
        `${where}: couplings[${index}].capacitor "${coupling.capacitor}" has no role position in bomRequirements().`,
      )
    }
  })
}

/**
 * What a board needs, one line per shared requirement, with each position's requirement in the
 * key. A resistor or capacitor key drops the circuit's part number (the role replaces it); every
 * key ends `[<requirementLabel>]`. `where` names the module that declared `bomRequirements`, for
 * refusals.
 *
 * `highestRailVolts` and `dissipation` come from the board's `bomConditions()`; here they are
 * taken as given. `dissipation` is keyed by component id and is required for every resistor - a
 * resistor this map does not cover is refused, naming it, rather than assumed safe. A component
 * with nothing to buy is skipped here and reported by `nothingToBuy`.
 */
export function deriveRequiredNeeds(
  circuit: BoardCircuit,
  highestRailVolts: number,
  dissipation: ReadonlyMap<string, number>,
  requirements: BoardRequirements,
  where: string,
): readonly RequiredLine[] {
  const known = new Set([...circuit.byRef.values()].map((component) => component.id))
  for (const id of Object.keys(requirements.positions)) {
    if (!known.has(id)) {
      throw new Error(
        `${where}: bomRequirements() has a position for "${id}", which is not a component of the circuit. ` +
          "Rename or remove it.",
      )
    }
  }
  checkCouplings(circuit, requirements, where)

  const groups = new Map<string, Accumulator>()
  const requirementByKey = new Map<string, { readonly requirement: PositionRequirement; readonly id: string }>()
  for (const [ref, component] of sortedComponents(circuit)) {
    if (noPartRuleFor(footprintOf(component)) !== undefined) continue
    const declared = requirementFor(component, circuit, requirements, where)
    for (const input of inputsFor(component, circuit, highestRailVolts, dissipation)) {
      // A panel pot's wiring header is fixed by its footprint; nobody declares that.
      const requirement: PositionRequirement = isPanelPotComponent(component) && input.kind === "connector"
        ? { kind: "footprint", why: "the panel pot's wiring header; its footprint fixes the part" }
        : declared
      const key = `${takesRole(component) ? input.partlessKey ?? input.key : input.key} [${requirementLabel(requirement)}]`
      const earlier = requirementByKey.get(key)
      if (earlier !== undefined && requirementIdentity(earlier.requirement) !== requirementIdentity(requirement)) {
        throw new Error(
          `${where}: components "${earlier.id}" and "${component.id}" share the line "${key}" but their requirements ` +
            "differ (ignoring why and source). Make the requirements identical, or tell the positions apart " +
            "(a different value, footprint or role); a line carries one requirement and is not defaulted to either.",
        )
      }
      addToGroup(groups, key, ref, component.id, input)
      if (earlier === undefined) requirementByKey.set(key, { requirement, id: component.id })
    }
  }
  const bound = requirements.bodyHeightMaxMm
  return [...groups.entries()].map(([key, group]) => {
    const requirement = requirementByKey.get(key)?.requirement
    if (requirement === undefined) throw new Error(`deriveRequiredNeeds: no requirement recorded for line "${key}". This is a defect in the walk.`)
    const line = lineFrom(key, group)
    const base = { ...line, componentIds: [...group.componentIds].sort(), requirement }
    if (bound === undefined || !isUpright(line.physical)) return base
    if (bound.waivedForPrototype === undefined) return { ...base, bodyHeightMaxMm: bound.value }
    return { ...base, prototypeHeightBound: { maxMm: bound.value, acceptance: bound.waivedForPrototype } }
  })
}

/**
 * The board's designators whose footprint has nothing to buy, grouped by footprint, in the
 * order their first designator sorts. The same test `deriveRequiredNeeds` skips on, so the two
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
