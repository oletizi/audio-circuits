/**
 * The footswitch stack-up reworked for the Omron B3F-1000 (plan 2, Task 4; CR-SEED-FOOTSWITCH-STACKUP and
 * CR-SEED-HUNG-STANDOFF in docs/h7-seed-prototype/decisions.md).
 *
 * The method is MC's (`docs/h7-platform/mechanical-and-controls.md` FIG-REST-GAP-WINDOWS, MC:343-348), unchanged;
 * only the switch's figures change. The rest gap is the spring tip's height above the switch actuator at rest. Two
 * rules, each in the worst case of the +/-1 tolerance:
 * 1. at rest the preload, at the stiffest spring and the smallest gap, is at most 30 % of the switch's smallest
 *    operating force;
 * 2. at a full stomp the weakest spring at the largest gap, compressed until the cap seats, less the switch's largest
 *    travel, pushes at least the switch's largest operating force.
 * The spring rate is FIG-SPRING-RATE's (MC:339-341): the Alpha's 650 +/-200 gf read over its 5.1 cap travel. The test
 * checks that this module reproduces MC's own windows from the Schurter figures before trusting it with the B3F.
 *
 * switch top below the panel = underside depth + standoff + shims - switch height (FIG-FOOTSWITCH-BUILDS, MC:352);
 * rest gap = switch top - spring tip.
 *
 * AT THIS PROTOTYPE'S BOARD DEPTH THE STACK IS OPEN (CR-SEED-BOARD-DEPTH): `BUILDS` and `STANDOFF` are the stack
 * CR-SEED-HUNG-STANDOFF chose for a board 10.7 below the panel, and at 8.4 they give a rest gap outside the window and
 * screw heads taller than the collar allows. Which stack replaces them is the owner's question, so `switchTopBelowPanel`
 * and `restGap` refuse with it (`./open-at-board-depth.ts`) rather than compute a height nobody chose. `restGapWindow`
 * does not depend on the depth and still answers.
 */
import { BOX } from "./box.ts"
import { refuseOpen } from "./open-at-board-depth.ts"
import { cite } from "./sources.ts"
import type { Point, Pose } from "./pose.ts"

const GF = 9.80665 / 1000 // N per gram-force
const CAP_TRAVEL_ALPHA = 5.1

/** FIG-SPRING-RATE (MC:339-341): 450 gf / 5.1 and 850 gf / 5.1, in N/mm. */
export const SPRING_RATE = {
  min: (450 * GF) / CAP_TRAVEL_ALPHA,
  max: (850 * GF) / CAP_TRAVEL_ALPHA,
  source: "MC:339-341 FIG-SPRING-RATE (the Alpha SF12030F's 650 +/-200 gf over its 5.1 cap travel)",
} as const

export interface Actuator {
  readonly name: string
  /** Spring tip below the panel's inner face in stack-up (a) and (b), MC:330-331. */
  readonly tip: { readonly a: number; readonly b: number }
  readonly capTravel: number
}

export const ACTUATORS = {
  alpha: { name: "Alpha SF12030F", tip: { a: 11.0, b: 13.0 }, capTravel: 5.1 },
  pbs: { name: "DAIER PBS-24-MP", tip: { a: 10.9, b: 13.09 }, capTravel: 4.97 },
} as const satisfies Readonly<Record<string, Actuator>>

export interface TactSwitch {
  readonly name: string
  readonly forceMin: number
  readonly forceMax: number
  readonly travelMax: number
  readonly height: number
  readonly source: string
}

export const SWITCHES = {
  schurter: { name: "Schurter LSH (MC §5.3)", forceMin: 1.1, forceMax: 2.1, travelMax: 0.45, height: 4.3, source: "MC:335 (1.6 +/-0.5 N; travel 0.25 +0.2/-0.1)" },
  b3f: {
    name: "Omron B3F-1000", forceMin: 0.98 - 0.29, forceMax: 0.98 + 0.29, travelMax: 0.25 + 0.2, height: 4.3,
    source: `${cite("omron-b3f", "p. 3", "operating force 0.98 +/-0.29 N; pretravel 0.25 +0.2/-0.1 mm; total travel not printed")}; ${cite("omron-b3f", "p. 4", "height 4.3 +/-0.2; plunger Ø3.5")}`,
  },
} as const satisfies Readonly<Record<string, TactSwitch>>

export interface Window {
  readonly floor: number
  readonly ceiling: number
}

export function restGapWindow(act: Actuator, sw: TactSwitch): Window {
  const tol = BOX.tolerance.value
  return {
    floor: tol - (0.3 * sw.forceMin) / SPRING_RATE.max,
    ceiling: act.capTravel - tol - sw.travelMax - sw.forceMax / SPRING_RATE.min,
  }
}

export interface Build {
  readonly name: "A" | "B"
  readonly stackUp: "a" | "b"
  readonly standoff: number
  readonly shims: number
}

const SHIM = 0.5

export const BUILDS = {
  A: { name: "A", stackUp: "a", standoff: 5.0, shims: 0 },
  B: { name: "B", stackUp: "b", standoff: 6.0, shims: 1 },
} as const satisfies Readonly<Record<string, Build>>

/** The build this board is laid out for (CR-SEED-FOOTSWITCH chose build B's 4.3 height). */
export const CHOSEN_BUILD = "B" as const

/** Refuses: the hung boards' stack at this board depth is the owner's open question (CR-SEED-BOARD-DEPTH). */
export function switchTopBelowPanel(b: Build, sw: TactSwitch): number {
  return refuseOpen("hungStack", `switchTopBelowPanel(build ${b.name}, ${sw.name}) with the board ${BOX.topFaceBelowPanel.value} below the panel`)
}

/** Refuses with `switchTopBelowPanel`. */
export function restGap(b: Build, act: Actuator, sw: TactSwitch): number {
  return switchTopBelowPanel(b, sw) - act.tip[b.stackUp]
}

/** The collar's underside below the panel's inner face (MC:375-385 FIG-FOOTSWITCH-BUILDS): build A 5.00 (Alpha), build B 7.09 (PBS). */
const COLLAR_UNDERSIDE = { A: 5.0, B: 7.09 } as const
const allowance = (collar: number): number => Math.round((BOX.topFaceBelowPanel.value - collar - BOX.tolerance.value) * 1e6) / 1e6
/**
 * Parts on the top face under a collar stay at or under the collar's underside less the tolerance (MC:396's method),
 * in the z frame: at this prototype's depth (CR-SEED-BOARD-DEPTH) build A 8.4 - 5.00 - 1 = 2.40, build B 8.4 - 7.09 - 1
 * = 0.31. The collar hangs from the panel, so this does not depend on the hung boards' open stack.
 */
export const COLLAR_ALLOWANCE = { A: allowance(COLLAR_UNDERSIDE.A), B: allowance(COLLAR_UNDERSIDE.B) } as const

/** The hung-board standoff (CR-SEED-HUNG-STANDOFF): a through-hole M3 female/female hex, screwed through both boards. */
export const STANDOFF = {
  part: "Keystone 24391 (brass, nickel plate; 5.0 hex, M3, female/female, 6.0 long)",
  acrossFlats: 5.0,
  length: BUILDS.B.standoff,
  source: cite("keystone-k75-p87", "p. 87", "metric standoffs, 5.0 hex dia. (M3 thread), female, L 6.0: stainless 24471, brass 24391, aluminium 24431; the shortest female length listed is 5.0"),
} as const

export const SCREW = {
  part: "M3 pan head, ISO 7045 (for example Keystone 29311, steel zinc, 6.00 below the head)",
  headDiameter: 5.6,
  headHeight: 2.4,
  source: cite("iso-7045", "p. 7, Table 1", "M3: dk max. 5.6, k max. 2.40"),
} as const

export const SHIM_WASHER = {
  part: "ISO 7092 M3 washer, one per screw on the hung board's side (build B)",
  thickness: SHIM,
  /** d2, the outside diameter at its nominal (max.) figure (plan 2 Task 7 fix round 3; ruling R26 checks against it). */
  outsideDiameter: 6.0,
  source: cite("iso-7092", "p. 7, Table 1", "nominal size 3: h 0.5 (0.45-0.55); d2 6,0 nom. (max.), 5,7 min. (read 2026-12-03, sha256 09a0441f...b0c6)"),
} as const

/**
 * Standoff centres, 8.5 either side of each footswitch axis along x, on the hung board's centre line y 78 (MC:277).
 * On the hung board the B3F body (6 x 6 centred on the axis) is 2.6 from each hex; on the main board each screw head
 * sits partly under the collar. At 10.7 `COLLAR_ALLOWANCE` covered it (head 2.40 <= 2.61); at this prototype's 8.4 it
 * does not (2.40 > 0.31), which is part of the open hung-board question (CR-SEED-BOARD-DEPTH).
 */
const OFFSET = 8.5
const standoffs = (axisX: number): readonly Point[] => [{ x: axisX - OFFSET, y: 78 }, { x: axisX + OFFSET, y: 78 }]
export const STANDOFF_POSITIONS: Readonly<Record<"fsw1" | "fsw2", readonly Point[]>> = {
  fsw1: standoffs(25.5),
  fsw2: standoffs(87.16),
}

/**
 * The hung boards' switches as anchors (plan 2 Task 6; CR-SEED-HUNG-SWITCH in docs/h7-seed-prototype/decisions.md):
 * each B3F-1000 on its hung board's top face, its body centred on the footswitch axis (MC:271; the plunger under the
 * spring, MC:395), turned 90 degrees so its pads run across the board (MC:397, "On the hung board the switch is
 * turned 90°, its pads across the board"). The pose is in the box frame, which is each hung board's own frame too
 * (`./outline.ts` gives FSW1_OUTLINE and FSW2_OUTLINE there).
 *
 * Footprint `Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x` (KiCad 10 library): pads 1 at (0, 0) and (6.5, 0), 2 at
 * (0, 4.5) and (6.5, 4.5); F.Fab body 0.25..6.25 x -0.75..5.25, centre (3.25, 2.25). On the top face at rotation 90 a
 * local (u, v) lands at origin + (v, -u) (`./pose.ts`), so the centre lands at origin + (2.25, -3.25): origin = axis -
 * (2.25, -3.25), and the 6.5 pad span runs along y, across the 15-wide board.
 *
 * The lead's end on the hung board (J13, J15) was left open here until ruling R26 placed it: since Task 6c it is a
 * solder-wire pad pair on the underside (CR-SEED-FSW-WIRE-PADS), anchored by `HUNG_LEAD_ANCHORS` below.
 */
const B3F_CENTRE = { x: 3.25, y: 2.25 } as const
const hungSwitch = (ref: string, axisName: string, axis: Point): Pose & { readonly ref: string; readonly source: string } => ({
  ref, x: Math.round((axis.x - B3F_CENTRE.y) * 1e4) / 1e4, y: Math.round((axis.y + B3F_CENTRE.x) * 1e4) / 1e4, rotation: 90, side: "top",
  source: `CR-SEED-HUNG-SWITCH: ${axisName} at (${axis.x}, ${axis.y}) (MC:271); B3F F.Fab body centre (3.25, 2.25) on it, rotation 90 (MC:397, pads across the board); origin = axis - (2.25, -3.25)`,
})
/**
 * The soldered footswitch lead's pads on each hung board, J13 and J15 (controller ruling R26, plan 2 Task 7 fix round 3;
 * CR-SEED-FSW-WIRE-PADS, R14, for the footprint and the underside). Footprint
 * `Connector_Wire:SolderWire-0.25sqmm_1x02_P4.2mm_D0.65mm_OD1.7mm` (KiCad 10 library): pad 1 at (0, 0), pad 2 at
 * (4.2, 0), each 1.85 x 1.85 on a 0.85 drill. On the underside at rotation 0 a local (u, v) lands at origin + (u, -v)
 * (`./pose.ts`: mirrored about the footprint's x axis, then not turned), so both pads stay on the footprint's y: origin
 * = (axis - 2.1, 83.5) puts them at axis -/+ 2.1, y 83.5. Pad copper reaches y 84.425, 1.075 inside the hung board's
 * 85.5 edge (the fab standard's floor is 0.5), and x axis -/+ 3.025, clear of the standoffs' washers (ISO 7092 d2 6.0,
 * centred axis -/+ 8.5, reaching axis -/+ 5.5) and of the B3F pads (y 73.75..80.25).
 * tests/circuits/h7-seed-prototype-hung-leads.test.ts re-derives each figure from the footprint files.
 */
const hungLead = (ref: string, axisName: string, axisX: number): Pose & { readonly ref: string; readonly source: string } => ({
  ref, x: Math.round((axisX - 2.1) * 1e4) / 1e4, y: 83.5, rotation: 0, side: "bottom",
  source: `R26: ${axisName} at x ${axisX}; SolderWire 1x02 P4.2 pads at (0, 0) and (4.2, 0), underside rotation 0 maps (u, v) to (u, -v); origin = (axis - 2.1, 83.5), pads at x ${axisX} -/+ 2.1, y 83.5`,
})
export const HUNG_LEAD_ANCHORS: Readonly<Record<"fsw1" | "fsw2", Pose & { readonly ref: string; readonly source: string }>> = {
  fsw1: hungLead("J13", "FSW1_AXIS", 25.5),
  fsw2: hungLead("J15", "FSW2_AXIS", 87.16),
}

export const HUNG_BOARD_ANCHORS: Readonly<Record<"fsw1" | "fsw2", readonly (Pose & { readonly ref: string; readonly source: string })[]>> = {
  fsw1: [hungSwitch("SW7", "FSW1_AXIS", { x: 25.5, y: 77 }), HUNG_LEAD_ANCHORS.fsw1],
  fsw2: [hungSwitch("SW8", "FSW2_AXIS", { x: 87.16, y: 77 }), HUNG_LEAD_ANCHORS.fsw2],
}
