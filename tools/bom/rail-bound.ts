/**
 * A resistor power rating derived from a RAIL BOUND rather than from a simulated
 * operating point - the narrower claim a board on a single low-voltage rail can make,
 * and the check that holds it to being true.
 *
 * **WHY THIS EXISTS, WHICH IS A QUESTION ABOUT WHAT THE GATE IS FOR.** `deriveRequiredNeeds`
 * requires a dissipation figure for every resistor and refuses by name without one.
 * `resistorDissipation` supplies that figure by solving a DC operating point, which
 * needs a SPICE model for every active device and a source and a load for the board.
 * `pt2399-core` has none of those: the PT2399 has no SPICE emission rule and no model
 * in `lib/sim/models/`, and nothing in this repository records what drives its INPUT
 * or loads its OUTPUT. **But a dissipation figure is not what a parts list needs - a
 * wattage to order is**, and on a single rail that wattage follows from arithmetic:
 * the worst case for any resistor is the whole rail across it, so `P <= V^2 / R` with
 * no operating point involved. `docs/research/2026-10-30-rail-bound-power.md` records
 * the reasoning and the owner's judgement it rests on.
 *
 * **THIS IS NOT AN ESCAPE FROM SIMULATION AND MUST NOT BECOME ONE.** The bound is
 * looser than an operating point everywhere, so a board that CAN be simulated is
 * strictly better served by simulating: `tools/bom/run.ts` takes this path only for a
 * board whose `bomConditions()` declares `railBound`, and declaring it means claiming
 * a rating for every resistor on the board and having that claim checked. Where the
 * claim fails, this module refuses by name rather than widening the rating.
 *
 * **PER-PART BOUNDS, AND WHY THEY DO NOT LOOSEN THE CHECK.** The whole rail across a
 * 10-ohm resistor on a 12 V rail is 14 W, which no board dissipates and no 1/4 W claim
 * survives. `RailBoundPower.bounds` lets a board state, for a NAMED part, the most
 * voltage across it or the most current through it, with the reason that holds. The
 * part is then rated `V^2/R` or `I^2 R` from that figure and checked against the same
 * claimed rating, so a bound whose arithmetic needs a bigger part still refuses. A part
 * with no bound is rated over the whole rail exactly as before; nothing is assumed for
 * a part the board said nothing about.
 *
 * **A BOUNDED PART MAY CLAIM ITS OWN, HIGHER RATING, WITH ITS OWN BASIS.** Where a
 * bound's honest figure needs more than the board's claim and the decision is to buy a
 * bigger part rather than loosen the arithmetic, `PartBound.rated` states the rating
 * that one part is bought at and whose decision that is. Its bound is then checked
 * against that rating instead of the board's, by the same doubling rule, so it still
 * refuses when the figure needs more than even that. It never lowers the claim: a
 * part rating not above the board's is refused as meaning nothing or contradicting it.
 * The line's own minimum rating is unchanged by it - `deriveRequiredNeeds` still asks for the
 * doubled figure - so the part chosen is held to the arithmetic, not to the claim.
 *
 * **A POTENTIOMETER IS ACCEPTED ONLY WITH A BOUND.** It runs no simulation and resolves
 * no control state, so a pot's section resistance - a function of its control, reaching
 * 0 ohms at a taper extreme - is not known here. What IS known is its end-to-end
 * resistance, which carries the whole voltage across the ends whatever the wiper does:
 * a `volts` bound rates a divider-wired pot over it. A pot whose wiper is on one end's
 * net, or with an end not connected, is a rheostat, whose resistance between its
 * connected terminals reaches 0 ohms, so only a current bound bounds it. A pot with no bound is refused rather than passed over.
 */
import type { Component, Connection, Network, PotentiometerComponent, ResistorComponent } from "../../lib/model/types.ts"
import type { SupplyModel } from "../../lib/sim/netlist.ts"
import { unitPins } from "../../lib/model/kinds.ts"
import { railBoundMinimumOhms, requiredResistorWatts } from "./ratings.ts"

/**
 * A rating claimed for one bounded part above the board's `ratedWatts`, and whose
 * decision it is to buy that part (see the module comment).
 */
export interface PartRating {
  readonly watts: number
  readonly basis: string
}

/**
 * The most voltage across, or the most current through, one named part, with whose
 * judgement it is. Exactly one figure: two would be two ratings for one part. `rated`,
 * when present, is the part's own claimed rating, above the board's.
 */
export type PartBound =
  | { readonly volts: number; readonly basis: string; readonly rated?: PartRating }
  | { readonly amps: number; readonly basis: string; readonly rated?: PartRating }

/**
 * A board's declaration that its resistor power rating follows from its rail rather
 * than from an operating point.
 *
 * It carries NO source and NO load, and that absence is the point: a rail bound needs
 * neither, so a board taking this path never has to invent them. It is also why this
 * is a separate arm of `BomConditions` rather than a flag on the simulated one.
 */
export interface RailBoundPower {
  /**
   * The rails the bound is taken from, each on a port the CIRCUIT declares -
   * `railBoundResistorWatts` refuses a port the circuit does not have, so the rail is
   * attached to the model rather than floating beside it.
   */
  readonly supplies: readonly SupplyModel[]
  /** The power rating claimed for every resistor on the board, in watts. */
  readonly ratedWatts: number
  /** Whose engineering judgement this is, in their own words. Quoted in every refusal,
   * so the thing being contradicted is named and not merely the number. */
  readonly basis: string
  /** Per-part bounds, keyed by component id: a resistor or potentiometer the circuit
   * carries. Each is rated from its bound instead of the whole rail. */
  readonly bounds?: Readonly<Record<string, PartBound>>
}

export function isResistor(component: Component): component is ResistorComponent {
  return component.kind === "resistor"
}

function isPotentiometer(component: Component): component is PotentiometerComponent {
  return component.kind === "potentiometer"
}

/** Three significant figures, for a refusal a person reads. A bound is a quotient and
 * prints as 0.5319148936170213 otherwise, which buries the number in its own digits. */
function wattsText(watts: number): string {
  return String(Number(watts.toPrecision(3)))
}

function boundText(bound: PartBound): string {
  return "volts" in bound ? `at most ${bound.volts} V across it` : `at most ${bound.amps} A through it`
}

function boundPath(id: string): string {
  return `bomConditions().railBound.bounds["${id}"]`
}

/** The rail the bound is taken from: the declared supply furthest from ground, by
 * magnitude, so a negative rail counts by how far it sits from ground and not by its
 * sign. Refuses an empty list and a non-positive magnitude rather than returning a
 * bound of zero watts, which every resistance would satisfy. */
function boundingRailVolts(railBound: RailBoundPower, where: string): number {
  if (railBound.supplies.length === 0) {
    throw new Error(
      `${where}: bomConditions().railBound declares no supplies, so there is no rail to bound any ` +
        "resistor's dissipation by. Declare the rail the board runs on, on a port the circuit " +
        "declares.",
    )
  }
  const volts = Math.max(...railBound.supplies.map((supply) => Math.abs(supply.volts)))
  if (!(volts > 0)) {
    throw new Error(
      `${where}: bomConditions().railBound's largest declared rail is ${volts} V, which bounds ` +
        "nothing - every resistance dissipates at most zero watts across it, including ones no " +
        "part could survive. Declare the rail's magnitude.",
    )
  }
  return volts
}

/** Each declared supply sits on a port the circuit declares. This is what ties the
 * declared voltage to the model: `{ port: "vcc", volts: 5 }` is a claim about the net
 * `vcc` names, and a circuit that stops declaring that port stops satisfying it. */
function assertSuppliesAreOnDeclaredPorts(network: Network, railBound: RailBoundPower, where: string): void {
  const declared = Object.keys(network.ports).sort()
  for (const supply of railBound.supplies) {
    if (network.ports[supply.port] === undefined) {
      throw new Error(
        `${where}: bomConditions().railBound declares a supply on port "${supply.port}", which is ` +
          `not a port this circuit declares. The circuit declares: ${declared.join(", ")}. A rail ` +
          "bound is a claim about a net the circuit has, so the port is not defaulted or guessed.",
      )
    }
  }
}

/** Every bound names a resistor or potentiometer the circuit carries. A bound on a part
 * that is gone is a claim about nothing, and silently ignoring it would let a renamed
 * part fall back to the whole-rail figure without anyone deciding that. */
function assertBoundsNameBoundableParts(network: Network, railBound: RailBoundPower, where: string): void {
  const byId = new Map(network.components.map((component) => [component.id, component]))
  for (const id of Object.keys(railBound.bounds ?? {})) {
    const component = byId.get(id)
    if (component === undefined) {
      throw new Error(
        `${where}: ${boundPath(id)} names no component in this circuit. A bound is a claim about a ` +
          "part the circuit carries; remove it, or rename it to the part's current id.",
      )
    }
    if (!isResistor(component) && !isPotentiometer(component)) {
      throw new Error(
        `${where}: ${boundPath(id)} - "${id}" is a ${component.kind}, and a bound rates a resistor ` +
          "or a potentiometer only. Remove the bound; this part's rating is derived by its own rule.",
      )
    }
  }
}

/** A part's own rating must be above the board's claim: one equal to it says nothing, and
 * one below it would quietly lower a claim the board makes for every resistor. */
function assertPartRatingsRaiseTheClaim(railBound: RailBoundPower, where: string): void {
  for (const [id, bound] of Object.entries(railBound.bounds ?? {})) {
    if (bound.rated === undefined || bound.rated.watts > railBound.ratedWatts) continue
    throw new Error(
      `${where}: ${boundPath(id)}.rated claims ${bound.rated.watts} W, not above the ` +
        `${railBound.ratedWatts} W the board claims for every resistor. A part rating exists to ` +
        "state that one part is bought bigger than the board's claim (basis: " +
        `${bound.rated.basis}); remove it, or state the rating the part is actually bought at.`,
    )
  }
}

/** The bounded figure must fit the claimed rating - the part's own where it claims one,
 * else the board's - under the same rule `deriveRequiredNeeds` applies (`requiredResistorWatts`
 * doubles it), or the declaration contradicts itself. */
function assertBoundedFigureFits(
  what: string, watts: number, bound: PartBound, railBound: RailBoundPower, where: string,
): void {
  const required = requiredResistorWatts(watts)
  const claim = bound.rated === undefined
    ? { watts: railBound.ratedWatts, text: "the board claims for every resistor", basis: railBound.basis }
    : { watts: bound.rated.watts, text: "this part's own rating claims", basis: bound.rated.basis }
  if (required <= claim.watts) return
  throw new Error(
    `${where}: ${what}, bounded at ${boundText(bound)}, dissipates up to ${wattsText(watts)} W, ` +
      `which requiredResistorWatts doubles to ${wattsText(required)} W - above the ` +
      `${claim.watts} W ${claim.text}. The bound's basis was ` +
      `${bound.basis}; the claimed rating's basis was ${claim.basis}. Either the part needs a ` +
      "bigger rating than the claim, or the bound is looser than the circuit allows: tighten it " +
      "with a reason, raise the rating with a basis (the board's ratedWatts, or this part's own " +
      "`rated` where the decision is to buy this one part bigger), or change the part.",
  )
}

function boundedResistorWatts(
  component: ResistorComponent, bound: PartBound | undefined, railVolts: number, minimumOhms: number,
  railBound: RailBoundPower, where: string,
): number {
  const { id } = component
  const { ohms } = component.parameters
  if (ohms === 0 && (bound === undefined || "volts" in bound)) {
    throw new Error(
      `${where}: resistor "${id}" is 0 ohms, so voltage across it says nothing about its ` +
        `dissipation (V^2/R has no bound at 0 ohms); it needs an "amps" bound: declare ` +
        `${boundPath(id)} = { amps, basis } with the most current through it and the reason.`,
    )
  }
  if (bound === undefined) {
    if (ohms < minimumOhms) {
      throw new Error(
        `${where}: the declared rail bound does NOT cover this circuit. resistor ` +
          `"${id}" is ${ohms} ohms, below the ${minimumOhms} ohms a ` +
          `${railBound.ratedWatts} W part covers with the whole ${railVolts} V rail across it ` +
          `(worst case ${wattsText((railVolts ** 2) / ohms)} W, and requiredResistorWatts doubles a ` +
          "dissipation figure before it becomes a rating to order). The basis for the claimed " +
          `rating was ${railBound.basis}. Either raise the resistor's value, declare ` +
          `${boundPath(id)} with the most voltage across it or current through it and the reason, ` +
          "raise bomConditions().railBound.ratedWatts to a rating that covers it - with a basis " +
          "for that rating - or derive this board's dissipation from an operating point instead.",
      )
    }
    return (railVolts ** 2) / ohms
  }
  const watts = "volts" in bound ? (bound.volts ** 2) / ohms : bound.amps ** 2 * ohms
  assertBoundedFigureFits(`resistor "${id}" (${ohms} ohms)`, watts, bound, railBound, where)
  return watts
}

/** The net a pin is on, or undefined for a no-connect or an absent pin. */
function netOf(connection: Connection | undefined): string | undefined {
  return connection !== undefined && connection.kind === "net" ? connection.net : undefined
}

/** The pot's END terminals - its pin vocabulary less the wiper (lib/model/kinds.ts). */
const POT_ENDS = unitPins("potentiometer").filter((pin) => pin !== "wiper")

/**
 * Why a pot is wired as a rheostat, or undefined when it is a divider with its whole
 * track between two connected ends. In some unit either an end is not connected (a
 * no-connect, or absent), so the only path through the part is wiper to the other end,
 * or the wiper is on the same net as another terminal. Either way the resistance
 * between its connected terminals reaches 0 ohms. Read from the pins' nets, never from
 * a declared flag.
 */
function rheostatWiring(component: PotentiometerComponent): string | undefined {
  for (const unit of component.units) {
    const pins = { ...component.pins, ...unit.pins }
    const open = POT_ENDS.find((end) => netOf(pins[end]) === undefined)
    if (open !== undefined) {
      return `its end "${open}" is not connected, so only the wiper-to-end section carries current`
    }
    const wiper = netOf(pins["wiper"])
    if (wiper === undefined) continue
    const tied = Object.entries(pins).find(([name, connection]) => name !== "wiper" && netOf(connection) === wiper)
    if (tied !== undefined) return `its wiper is on the same net as "${tied[0]}"`
  }
  return undefined
}

function boundedPotWatts(
  component: PotentiometerComponent, bound: PartBound | undefined, railBound: RailBoundPower, where: string,
): number {
  const { id } = component
  const { ohms } = component.parameters
  if (bound === undefined) {
    throw new Error(
      `${where}: this circuit carries potentiometer "${id}", and the rail alone says nothing ` +
        "about it: a wiper reaches 0 ohms at a taper extreme, where the whole rail across the " +
        "section is unbounded power. What would settle it: declare " +
        `${boundPath(id)} - { volts, basis } for the most voltage across its ends (a divider-wired ` +
        "pot, rated over its end-to-end resistance) or { amps, basis } for the most current " +
        "through it - or derive this board's dissipation from an operating point (declare " +
        "bomConditions().environment instead).",
    )
  }
  const rheostat = "volts" in bound ? rheostatWiring(component) : undefined
  if ("volts" in bound && rheostat !== undefined) {
    throw new Error(
      `${where}: potentiometer "${id}" is wired as a rheostat (${rheostat}), so the resistance ` +
        "between its connected terminals reaches 0 ohms, and a voltage bound " +
        `(${boundText(bound)}; basis: ${bound.basis}) says nothing about its dissipation there. It ` +
        `needs an "amps" bound: declare ${boundPath(id)} = { amps, basis } with the most current ` +
        "through it and the reason.",
    )
  }
  const watts = "volts" in bound ? (bound.volts ** 2) / ohms : bound.amps ** 2 * ohms
  // THIS FIGURE IS COMPARED WITH THE BOARD'S RESISTOR CLAIM, NOT THE POT'S OWN RATING.
  // assertBoundedFigureFits checks the doubled figure against railBound's resistor
  // watts (or the bound's `rated`), and the map entry returned here is read by no
  // rating rule: line-input.ts potentiometerInput puts no minWatts on the pot's line,
  // and fit.ts has no watts check for a trimmer. So a trimmer rated 0.1 W fits a line
  // whose bound needs 0.2 W, as long as 0.2 W is under the board's 1/4 W claim. What
  // would close it: put requiredResistorWatts(watts) on the pot's line as minWatts,
  // and give trimmer and pot catalog entries `specs.watts` for fit.ts to compare.
  assertBoundedFigureFits(`potentiometer "${id}" (${ohms} ohms end to end)`, watts, bound, railBound, where)
  return watts
}

/**
 * Component id -> the WORST-CASE dissipation the declaration allows, for every
 * resistor the circuit carries and every potentiometer it bounds - the map
 * `deriveRequiredNeeds` requires, filled from arithmetic rather than from a simulation.
 * An unbounded resistor is rated `railVolts^2 / R`; a bounded part from its bound.
 *
 * **IT REFUSES BEFORE IT RETURNS, and that refusal is the whole value of the
 * declaration.** `railBoundMinimumOhms` turns the claimed rating and the declared rail
 * into the smallest resistance that rating covers; any unbounded resistor below it is
 * refused by name, with its value, the threshold, the rail, the rating and the basis
 * quoted. So the claim fails loudly when a small resistor is added to the circuit AND
 * when the rail is raised enough to move the threshold past the smallest resistor
 * already on it - the two ways a true declaration becomes a false one. A bounded part
 * whose figure the rating does not cover is refused the same way, naming both bases.
 */
export function railBoundResistorWatts(
  network: Network,
  railBound: RailBoundPower,
  where: string,
): ReadonlyMap<string, number> {
  assertSuppliesAreOnDeclaredPorts(network, railBound, where)
  assertBoundsNameBoundableParts(network, railBound, where)
  assertPartRatingsRaiseTheClaim(railBound, where)

  const railVolts = boundingRailVolts(railBound, where)
  const minimumOhms = railBoundMinimumOhms(railVolts, railBound.ratedWatts)
  const bounds = railBound.bounds ?? {}

  const watts = new Map<string, number>()
  for (const component of network.components) {
    const bound = bounds[component.id]
    if (isResistor(component)) {
      watts.set(component.id, boundedResistorWatts(component, bound, railVolts, minimumOhms, railBound, where))
    } else if (isPotentiometer(component)) {
      watts.set(component.id, boundedPotWatts(component, bound, railBound, where))
    }
  }
  return watts
}
