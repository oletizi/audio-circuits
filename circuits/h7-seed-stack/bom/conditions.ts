/**
 * The h7 Seed stack's parts-list operating conditions, shared by the six module boards' `bomConditions` modules
 * (`./power.ts`, `./seed.ts`, `./io.ts`, `./audio-in.ts`, `./audio-out.ts`, `./bypass.ts`; plan "Parts lists for every
 * board" Task 6). Each board's `perfboard.json` names its module as `"bomConditions"`, because the stack's circuit
 * modules are under the plan 2 freeze and cannot carry the export themselves.
 *
 * WHAT THIS DECLARES. Every stack board takes the rail-bound arm (tools/bom/rail-bound.ts): no SPICE operating point,
 * a claimed 1/4 W for every resistor, the worst case for an unbounded resistor the whole of the board's highest rail
 * across it, and a per-part bound (`./<board>.ts`) for each resistor or trimmer the rail alone would refuse.
 *
 * THE RAILS. Every stack board declares the same supplies, because every board carries the same bus (the stacking
 * headers put every rail on every board, and every board's circuit declares each of these nets as a port). Each
 * figure is the rail's HIGHEST voltage, read from the model's own supply figures rather than retyped:
 *
 * - `power_VIN_JACK`, `VIN_MOD`: the adapter at its largest, 12 V + 5 % = 12.6 V (`vaProtoTrackingMax`,
 *   circuits/h7-seed-bench/supplies.ts: module-interface.json S-1 "9-12 V", power.md:252's 5 %). No Schottky drop is
 *   credited to VIN_MOD (the model credits none either).
 * - `VA_PROTO`: 12.6 V (`vaProtoMax`: the larger of the tracking case above and the LM2940's 12.6 V regulated maximum).
 * - `V_COIL`, `V_LED`, `V_MIDI`, `3V3_PU`: the R-78E3.3's branch, 3.3 V + 3 % = 3.399 V (`rail3v3MaxV`).
 * - `VREF_A`: 3.513 V, the module maximum the model budgets VREF_A at (`RAIL_MAX_V`, circuits/h7-platform/rail-budget.ts;
 *   `PIN21_BUDGET_V` in circuits/h7-seed-bench/pin21.ts: a Seed's own tolerance is unpublished, S-10).
 * - `io_VBUS`: 5.50 V, the VBUS figure the platform's VBUS-sense crossing is checked at (docs/h7-platform/architecture.md:257).
 *
 * So the bounding rail on every board is 12.6 V, and an unbounded resistor below
 * `railBoundMinimumOhms(12.6, 0.25)` = 12.6^2 / (0.25 / 2) = 1270 ohms is refused by name.
 */
import { RAIL_MAX_V } from "../../h7-platform/rail-budget.ts"
import { rail3v3MaxV, vaProtoMax, vaProtoTrackingMax } from "../../h7-seed-bench/supplies.ts"
import { LEAD_PROTRUSION, PART_CLEARANCE, STANDOFF, heightLimit } from "../layout/frame.ts"
import type { BomConditions } from "../../../tools/bom/conditions.ts"
import type { PartBound } from "../../../tools/bom/rail-bound.ts"
import type {
  BoardRequirements, Constraint, EnvelopeParameter, PositionRequirement,
} from "../../../tools/bom/requirements.ts"
import type { Role } from "../../../tools/bom/roles.ts"
import type { SupplyModel } from "../../../lib/sim/netlist.ts"

/** The adapter's highest voltage, on the jack and on VIN_MOD (12.6 V). */
export const VIN_MAX_V = vaProtoTrackingMax()
/** VA_PROTO's highest voltage (12.6 V). */
export const VA_MAX_V = vaProtoMax()
/** The R-78E3.3 branch's highest voltage: V_COIL, V_LED, V_MIDI, 3V3_PU (3.399 V). */
export const V3_MAX_V = rail3v3MaxV()
/** VREF_A's highest voltage, and the Seed's own 3.3 V logic levels (3.513 V). */
export const VREF_MAX_V = RAIL_MAX_V
/** USB VBUS at its highest, as the platform checks its VBUS-sense divider (architecture.md:257). */
export const VBUS_MAX_V = 5.5

/** The supplies every stack board declares: one per rail port the bus carries. */
export const STACK_SUPPLIES: readonly SupplyModel[] = [
  { port: "power_VIN_JACK", volts: VIN_MAX_V },
  { port: "VIN_MOD", volts: VIN_MAX_V },
  { port: "VA_PROTO", volts: VA_MAX_V },
  { port: "V_COIL", volts: V3_MAX_V },
  { port: "V_LED", volts: V3_MAX_V },
  { port: "V_MIDI", volts: V3_MAX_V },
  { port: "3V3_PU", volts: V3_MAX_V },
  { port: "VREF_A", volts: VREF_MAX_V },
  { port: "io_VBUS", volts: VBUS_MAX_V },
]

/** The claimed rating for every resistor on every stack board, and its basis. */
export const STACK_RATED_WATTS = 0.25
export const STACK_RATED_BASIS =
  'the parts-list design (docs/superpowers/specs/2026-09-30-bom-design.md, Decisions): "1/4 W is the smallest size the ' +
  'layouts assume"; every resistor on the stack boards is on an R_Axial_DIN0207 footprint, the 1/4 W body'

/**
 * The owner's ruling that R35, R43 (audio-out r_s) and R127 (io r_rc) are bought rated above the stack's 1/4 W claim
 * (docs/known-gaps.md G381), quoted as the basis of each one's own `rated` claim (tools/bom/rail-bound.ts `PartRating`).
 */
export const G381_RATED_BASIS =
  'the owner, 2026-12-26 (docs/known-gaps.md G381), asked "Do you want the 0.6 W parts, or 1/4 W with the faults ' +
  'ruled out of the design?": ".6 watt parts is fine" - R35, R43 and R127 are bought rated at least 0.6 W'

/** Four significant figures, for a figure quoted in a basis. */
export function sig(value: number): string {
  return String(Number(value.toPrecision(4)))
}

const RAIL_TEXT =
  `the stack's rails at their highest: power_VIN_JACK and VIN_MOD ${sig(VIN_MAX_V)} V, VA_PROTO ${sig(VA_MAX_V)} V, ` +
  `V_COIL/V_LED/V_MIDI/3V3_PU ${sig(V3_MAX_V)} V, VREF_A ${sig(VREF_MAX_V)} V, io_VBUS ${sig(VBUS_MAX_V)} V`

/** One board's conditions: the shared rails and rating, the board's own bounds. No controls are resolved on the
 * rail-bound path, so no positions are declared. */
export function stackBomConditions(board: string, bounds: Readonly<Record<string, PartBound>>): BomConditions {
  return {
    description:
      `h7 Seed stack ${board} board on ${RAIL_TEXT}; no controls. Resistor and trimmer power ratings are bounded by ` +
      "the rail and per-part bounds (circuits/h7-seed-stack/bom/), not simulated.",
    railBound: {
      supplies: STACK_SUPPLIES,
      ratedWatts: STACK_RATED_WATTS,
      basis: STACK_RATED_BASIS,
      bounds,
    },
    controlState: { potPositions: {}, switchPositions: {} },
  }
}

/*
 * ---- Parts-selection requirements (docs/superpowers/specs/2026-12-27-part-selection-design.md sections 1, 2, 2b, 2c) ----
 *
 * The pieces every board's `bomRequirements` shares: the operating conditions, the role, envelope and footprint
 * constructors, and the positions every board carries (the two bus sockets). Each board's own positions are in
 * `./<board>.ts`, keyed by the component ids of its network (circuits/h7-seed-stack/drawing/<board>.ts), with a one-line
 * reason citing the model or its design notes. Proposed by one agent and reviewed by another (plan Task 9).
 */

/** Spec section 1, the agent's call the plan carries; the owner's words, 2026-12-27: "This is a low-voltage, low-power
 * device that will not operate in extreme conditions." */
export const STACK_OPERATING: BoardRequirements["operating"] = {
  ambientC: { min: 0, max: 40 },
  statement: "low-voltage, low-power, indoor",
}

/** Where the stack's blocks are modelled: the drawing networks include the bench blocks, prefixed by board. */
export const BLOCKS = "circuits/h7-seed-bench/blocks"

/** A role with no constraints of its own: the role's floor is the whole requirement. */
export function role(r: Role, why: string): PositionRequirement {
  return { kind: "role", role: r, constraints: [], why }
}

/** A role tightened by constraints the model or its notes cite, each with its source. */
export function constrained(r: Role, why: string, constraints: readonly Constraint[]): PositionRequirement {
  return { kind: "role", role: r, constraints, why }
}

/** A tier 1 envelope: the named device from any maker, no parameters. */
export function envelope(named: string, why: string, audioPath: boolean): PositionRequirement {
  return { kind: "envelope", envelope: { named, parameters: [], audioPath, checks: {} }, why }
}

/** A tier 2 envelope: the named device, or any part meeting every parameter (each citing what the stage needs). */
export function envelopeWith(
  named: string, why: string, audioPath: boolean, parameters: readonly EnvelopeParameter[],
): PositionRequirement {
  return { kind: "envelope", envelope: { named, parameters, audioPath, checks: {} }, why }
}

/** A pin header or socket strip whose footprint fixes everything the position depends on. */
export function footprintOnly(why: string): PositionRequirement {
  return { kind: "footprint", why }
}

/** The TLC2272A dual on VA_PROTO. Tier 1 only: the model's headroom figures (circuits/h7-seed-bench/supplies.ts:71-79,
 * TLC2272) cover swing, offset and supply, but no figure states the noise or bandwidth the stages need. The A grade is
 * named because `biasedFollowerVpp` and `powerDownStepV` (circuits/h7-seed-bench/output-paths.ts:134, :152) and
 * `stageHeadroom` take the TLC2272A's VIO 1.5 mV (supplies.ts:77). */
export function tlc2272a(why: string): PositionRequirement {
  return envelope("TLC2272A", `${why}; the A grade's VIO 1.5 mV is in the headroom figures (supplies.ts:77)`, true)
}

/** The 1N4148 small-signal diode, any maker. */
export function diode1n4148(why: string): PositionRequirement {
  return envelope("1N4148", why, false)
}

/** The two bus sockets every stack board carries, ids `bus_<board>_1` (J38) and `bus_<board>_2` (J39). */
export function busPositions(board: string): Readonly<Record<string, PositionRequirement>> {
  const why =
    "a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus " +
    "through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on " +
    "the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58)"
  return {
    [`bus_${board}_1`]: envelope("ESQ-114-14-G-D", `J38, the audio part: ${why}`, false),
    [`bus_${board}_2`]: envelope("ESQ-132-14-G-D", `J39, the digital part: ${why}`, false),
  }
}

/** A board's requirements: its positions, its couplings and the stack's operating conditions. */
export function stackRequirements(
  positions: Readonly<Record<string, PositionRequirement>>,
  couplings: BoardRequirements["couplings"],
): BoardRequirements {
  return { positions, couplings, operating: STACK_OPERATING }
}

/**
 * The tallest body a part on a non-rearmost board's back face may have: the frame's `heightLimit()`
 * (circuits/h7-seed-stack/layout/frame.ts:75-78), the standoff less the next board's lead protrusion and the clearance.
 * It is the very figure `heightCensus` (circuits/h7-seed-stack/layout/heights.ts:133) compares each part's `above`
 * against: `above` is the body's height above the face it sits on at the data sheet's maximum (heights.ts:5), and the
 * census subtracts nothing further from the limit, because the next board's lead trim and the clearance are already
 * inside it. So a candidate's `body-height-mm` is held to it unchanged. The rearmost board, the Seed's (`REARMOST`,
 * heights.ts:114), has nothing behind it and takes no bound.
 *
 * Waived for the prototype (G403): no part is refused for its height, and a pick over the bound is flagged
 * "prototype only" in BOM.md (tools/bom/render-selection.ts).
 */
export const STACK_BODY_HEIGHT_MAX: NonNullable<BoardRequirements["bodyHeightMaxMm"]> = {
  value: heightLimit(),
  source:
    `circuits/h7-seed-stack/layout/frame.ts:75-78 heightLimit(): STANDOFF ${STANDOFF.value} (${STANDOFF.source}) less ` +
    `LEAD_PROTRUSION ${LEAD_PROTRUSION.value} (the next board's trimmed leads, ${LEAD_PROTRUSION.source}) less ` +
    `PART_CLEARANCE ${PART_CLEARANCE.value} (${PART_CLEARANCE.source}) = ${heightLimit()} mm; the limit ` +
    "circuits/h7-seed-stack/layout/heights.ts:133 heightCensus compares every back-face part's `above` (the body's " +
    "height above the face it sits on at its data sheet's maximum, heights.ts:5) against, with nothing subtracted",
  waivedForPrototype:
    'docs/known-gaps.md G403: the owner, "for the prototype, ignore stacking"; the bound still binds any production PCB or BOM',
}

/** A non-rearmost board's requirements: `stackRequirements` with the frame's body-height bound. */
export function boundedStackRequirements(
  positions: Readonly<Record<string, PositionRequirement>>,
  couplings: BoardRequirements["couplings"],
): BoardRequirements {
  return { ...stackRequirements(positions, couplings), bodyHeightMaxMm: STACK_BODY_HEIGHT_MAX }
}
