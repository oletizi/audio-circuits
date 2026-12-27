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
import type { BomConditions } from "../../../tools/bom/conditions.ts"
import type { PartBound } from "../../../tools/bom/rail-bound.ts"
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
