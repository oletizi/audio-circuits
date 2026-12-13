/**
 * Every figure the repository computes from EC-BOARD-HEIGHT's 10.7 (MC:50, box.ts PANEL_TO_TOP_FACE), recomputed by
 * the repository's own method with the PTV09A-6's depth in its place. Nothing here edits those files: each row reads
 * the module's export, or quotes MC's method, and states both figures. D_NEW is the depth of the board's top face
 * below the top panel's inner face when the pot's body front face (the bushing root) seats on the panel's inner face
 * and its rear plane on the board (./ptv09.ts BODY.rearToBushingRoot, DS p. 3).
 */
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { ACTUATORS, BUILDS, SCREW, SWITCHES, restGapWindow, type Build } from "../../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { heightOf } from "../../../circuits/h7-seed-prototype/layout/heights.ts"
import { TOP_BODIES } from "../front-row-moved/top-bodies.ts"
import { BODY, HARDWARE } from "./ptv09.ts"

export const D_OLD = BOX.topFaceBelowPanel.value
export const D_NEW = BODY.rearToBushingRoot.value
const T = BOX.boardThickness.value
const PANEL = BOX.topPanel.value
const TOL = BOX.tolerance.value
const r2 = (v: number): number => Math.round(v * 1000) / 1000
export interface Row { readonly what: string; readonly old: number; readonly now: number; readonly method: string; readonly verdict: string }
const rows: Row[] = []
const row = (what: string, f: (d: number) => number, method: string, verdict: (v: number) => string): void => {
  const now = r2(f(D_NEW))
  rows.push({ what, old: r2(f(D_OLD)), now, method, verdict: verdict(now) })
}
const none = (): string => ""

// ---------------------------------------------------------------- the pot itself
row("Board top face below the panel's inner face", (d) => d, "EC-BOARD-HEIGHT MC:50; DS p. 3 8.4", none)
row("Board underside below the panel", (d) => d + T, "MC:50, + 1.6", none)
export const THREAD_SPARE = r2(BODY.thread.value - PANEL - HARDWARE.washerThick.value - HARDWARE.nutThick.value)
export const THREAD_SPARE_WORST = r2(BODY.thread.value - PANEL - HARDWARE.washerThick.value - HARDWARE.nutThickMax.value)

// ---------------------------------------------------------------- the button (MC:408-410, FIG-BUTTON-FIT)
const STEM = 17
const proud = (stem: number, d: number): number => stem - d - PANEL
row("TC-6610-17 stem proud of the panel (nominal)", (d) => proud(STEM, d), "MC:410: 17 - D - 2.25", none)
row("TC-6610-17 stem proud, worst (-1 assembly, -0.2 part)", (d) => proud(STEM, d) - TOL - 0.2, "MC:410", none)
/** The stem that restores MC's 4.05 at D_NEW, and the one LCSC lists nearest (TC-6610-13-260G, C2845268, 13 mm, 2.6 N). */
export const STEM_FOR_405 = r2(proud(STEM, D_OLD) + D_NEW + PANEL)
export const STEM_13 = { proud: r2(proud(13, D_NEW)), worst: r2(proud(13, D_NEW) - TOL - 0.2) }
row("Button body top below the panel (cover 2.8 + bosses 0.5 = 3.3 above the board)", (d) => d - 3.3, "MC:404, MC:411 (7.40 today)", none)

// ---------------------------------------------------------------- room under the board (FIG-ROOM-UNDER-BOARD MC:146-154)
row("Room to the back plate's centre face", (d) => BOX.backPlateBelowPanel.value - d - T, "MC:152, 31.0 - D - 1.6", none)
row("Room to the lip's top", (d) => BOX.lipBelowPanel.value - d - T, "MC:153, 28.0 - D - 1.6", none)
row("Room to the box rim", (d) => BOX.rimBelowPanel.value - d - T, "MC:154, 30.0 - D - 1.6", none)
row("Seed (16.08 below the underside) to the back plate, after the tolerance", (d) => BOX.backPlateBelowPanel.value - d - T - 16.08 - TOL, "MC:162, FIG-SEED-IN-SOCKETS", (v) => (v >= 0 ? "clears" : "FAILS"))
row("1/4 in jack bottom below the panel (lip top 28.0)", (d) => d + T + 15.67, "FIG-JACKS-OVER-LIP MC:177, D + 1.6 + 15.67", none)
row("1/4 in jack margin to the lip after the tolerance", (d) => BOX.lipBelowPanel.value - (d + T + 15.67) - TOL, "MC:177 (-0.97 today, accepted on the reference fit)", (v) => (v >= 0 ? "clears without the reference fit" : "rests on the reference fit"))
row("1/4 in jack hole lower tangent below the panel (owner's reference 26.77)", (d) => d + T + 14.04, "FIG-JACK-HOLE-CROSSCHECK MC:186", none)

// ---------------------------------------------------------------- the hung footswitch boards (MC §5, footswitch.ts)
const switchTop = (b: Build, d: number): number => d + T + b.standoff + b.shims * 0.5 - SWITCHES.b3f.height
const win = { alpha: restGapWindow(ACTUATORS.alpha, SWITCHES.b3f), pbs: restGapWindow(ACTUATORS.pbs, SWITCHES.b3f) }
export const WINDOWS = win
const inWin = (v: number, w: { floor: number; ceiling: number }): string => (v >= w.floor && v <= w.ceiling ? "in its window" : "OUTSIDE its window")
for (const b of [BUILDS.A, BUILDS.B]) {
  const tip = ACTUATORS.alpha.tip[b.stackUp]
  const tipP = ACTUATORS.pbs.tip[b.stackUp]
  row(`Rest gap, build ${b.name}, Alpha (B3F; window ${win.alpha.floor.toFixed(2)}..${win.alpha.ceiling.toFixed(2)})`, (d) => switchTop(b, d) - tip, `footswitch.ts restGap: D + 1.6 + ${b.standoff} + ${b.shims} x 0.5 - 4.3 - ${tip}`, (v) => inWin(v, win.alpha))
  row(`Rest gap, build ${b.name}, PBS-24-MP (window ${win.pbs.floor.toFixed(2)}..${win.pbs.ceiling.toFixed(2)})`, (d) => switchTop(b, d) - tipP, `footswitch.ts restGap, tip ${tipP}`, (v) => inWin(v, win.pbs))
}
/** The standoff and shim stack that restores build B's switch top at D_NEW, from the Keystone 5.0 hex M3 F/F lengths. */
export const KEYSTONE_LENGTHS = [5, 6, 8, 10, 12, 15, 18, 20, 25] as const
export const RESTORE_B = ((): { readonly standoff: number; readonly shims: number; readonly alpha: number; readonly pbs: number }[] => {
  const out: { standoff: number; shims: number; alpha: number; pbs: number }[] = []
  for (const L of KEYSTONE_LENGTHS) for (let n = 0; n <= 3; n++) {
    const b: Build = { name: "B", stackUp: "b", standoff: L, shims: n }
    const a = r2(switchTop(b, D_NEW) - ACTUATORS.alpha.tip.b)
    const p = r2(switchTop(b, D_NEW) - ACTUATORS.pbs.tip.b)
    if (a >= win.alpha.floor && a <= win.alpha.ceiling && p >= win.pbs.floor && p <= win.pbs.ceiling) out.push({ standoff: L, shims: n, alpha: a, pbs: p })
  }
  return out
})()
row("Collar allowance on the top face, build B (collar underside 7.09 below the panel)", (d) => d - 7.09 - TOL, "MC:396, footswitch.ts:104 COLLAR_ALLOWANCE", none)
row("  standoff screw head (2.40) under the build B collar: margin", (d) => d - 7.09 - TOL - SCREW.headHeight, "clearances.ts:225, footswitch.ts:132", (v) => (v >= 0 ? "clears" : "FAILS"))
row("Collar allowance, build A (collar underside 5.00)", (d) => d - 5.0 - TOL, "MC:396", none)
row("  screw head under the build A collar: margin", (d) => d - 5.0 - TOL - SCREW.headHeight, "MC:396", (v) => (v >= 0 ? "clears" : "FAILS"))
export const ROWS: readonly Row[] = rows

// ---------------------------------------------------------------- top-face parts taller than the new room
/** Each placed top-face part whose body (heights.ts above) passes D_NEW less the tolerance; open heights listed apart. */
export const TALL_TOP: readonly { readonly ref: string; readonly fpid: string; readonly above: number; readonly margin: number }[] = TOP_BODIES.flatMap((b) => {
  if (b.height === undefined) return []
  const m = r2(D_NEW - TOL - b.height)
  return m < 0 ? [{ ref: b.ref, fpid: b.fpid, above: b.height, margin: m }] : []
})
export const OPEN_TOP: readonly string[] = TOP_BODIES.filter((b) => b.height === undefined).map((b) => b.ref)
/** The parts that pass through the panel (heights.ts PART_HEIGHTS above > D) are excluded by name: the buttons. */
export const BUTTON_FP = "Button_Switch_THT:SW_PUSH_6mm"
export const BUTTON_ABOVE = heightOf(BUTTON_FP).above
