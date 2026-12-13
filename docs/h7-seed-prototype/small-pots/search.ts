/**
 * The search for this round, run once and held in memory for the page and the report.
 *
 * 1. THE OWNER'S POSE FIRST (his preference, relayed 2026-12-04: "If the pots fit rotated such that the pins of each
 *    row face the pins of the other row, that would be my preference"): rear row pins toward the front (angle 0), front
 *    row pins toward the rear (180), the front row not moved, the Seed moved S_TOL, buttons as today. Every failing
 *    margin is kept (`BLOCKED`).
 * 2. The smallest departure that passes, front-row move preferred over turning pots. Departures tried, each from the
 *    owner's pose: (a) the front row moved d alone; (b) d with the buttons whose pads the lug slots meet turned a
 *    quarter turn about their own stem axis (the pots keep the owner's pose); (c) d with each pot turned the least
 *    angle off the owner's pose that clears, buttons as today. d is scanned in 0.001 steps up to D_KNOB_MAX (MC:279:
 *    27 - d - 19 >= 4). The chosen departure is (a) if it passes, else (b), else (c); the others are reported.
 * 3. The Seed's room at the chosen configuration: the largest s at which every J1/J2 pad keeps 0.25 from every pad.
 */
import { D_KNOB_MAX, S_TOL } from "../front-row-moved/measure.ts"
import { CLEARANCE } from "../seed-vs-hung-boards/measure.ts"
import { copperGap, rectGap } from "../front-row-moved/geom.ts"
import { need } from "../pot-legs-at-seed/parts-data.ts"
import { BOARD_PADS, OWNER_ANGLES, POT_REFS, allMargins, baseMargins, buttonOf, failing, fixedPads, placed, potMargins, pots, type Config, type M, type PotRef } from "./margins.ts"
import { ptv09 } from "./ptv09.ts"
import { axisAt } from "./margins.ts"

export const NO_TURN: ReadonlySet<string> = new Set()
export const OWNER: Config = { angles: OWNER_ANGLES, d: 0, s: S_TOL, turnedButtons: NO_TURN }
export const OWNER_MS = allMargins(OWNER)
export const BLOCKED: readonly M[] = failing(OWNER_MS)
const passes = (c: Config): boolean => failing(allMargins(c)).length === 0
/** The least d (0.001 grid, up to D_KNOB_MAX) at which `c` with that d passes; undefined if none. */
function leastD(c: Config): number | undefined {
  let lo: number | undefined
  for (let d = 0; d <= D_KNOB_MAX + 1e-9; d += 0.05) if (passes({ ...c, d })) { lo = d; break }
  if (lo === undefined) return undefined
  let d = Math.max(0, lo - 0.05)
  while (d < lo && !passes({ ...c, d: Math.round(d * 1000) / 1000 })) d += 0.001
  return Math.round(d * 1000) / 1000
}
/** (a) */
export const D_ALONE = leastD(OWNER)
/** The buttons whose pads a lug slot meets in the owner's pose: the quarter turn is applied to these only. */
export const LUG_BUTTONS: ReadonlySet<string> = new Set(BLOCKED.filter((m) => m.kind === "copper" && /^copper RV\d+ MP/.test(m.what)).map((m) => need(m.what.match(/to (SW\d)/)?.[1], `the button in "${m.what}"`)))
/** (b) */
export const D_TURNED_BUTTONS = leastD({ ...OWNER, turnedButtons: LUG_BUTTONS })
/** (c): per pot, the least turn (1 degree, either way, up to 90) off the owner's pose passing its own tests at d. */
export function leastTurns(d: number): Readonly<Record<PotRef, number | undefined>> {
  const c: Config = { ...OWNER, d }
  const fixed = fixedPads(c)
  const out: Partial<Record<PotRef, number | undefined>> = {}
  for (const r of POT_REFS) {
    let found: number | undefined
    for (let k = 0; k <= 90 && found === undefined; k++) for (const sgn of k === 0 ? [1] : [-1, 1]) {
      const P = ptv09(r, axisAt(r, d), OWNER_ANGLES[r] + sgn * k)
      if (failing(potMargins(P, c, fixed)).length === 0) { found = sgn * k; break }
    }
    out[r] = found
  }
  return { RV5: out.RV5, RV6: out.RV6, RV7: out.RV7, RV8: out.RV8, RV9: out.RV9, RV10: out.RV10 }
}
/** The base (J2 against the buttons, knobs) alone, which no pot changes: the least d it needs, buttons as today. */
export const D_BASE = ((): number => { for (let i = 0; i <= 4000; i++) { const d = i / 1000; if (failing(baseMargins({ ...OWNER, d }, fixedPads({ ...OWNER, d }))).length === 0) return d } return NaN })()

export interface Choice { readonly name: string; readonly config: Config; readonly note: string }
function choose(): Choice {
  if (D_ALONE !== undefined) return { name: "a", config: { ...OWNER, d: D_ALONE }, note: `the front row moved ${D_ALONE.toFixed(3)} toward the rear wall; pots in the owner's pose` }
  if (D_TURNED_BUTTONS !== undefined) return { name: "b", config: { ...OWNER, d: D_TURNED_BUTTONS, turnedButtons: LUG_BUTTONS }, note: `the front row moved ${D_TURNED_BUTTONS.toFixed(3)} toward the rear wall and buttons ${[...LUG_BUTTONS].sort().join(", ")} turned a quarter turn about their stems; pots in the owner's pose` }
  throw new Error("small-pots search.ts: neither the front-row move alone nor with the buttons turned passes; (c) is reported, not chosen, and the page is not drawn for it")
}
export const CHOICE = choose()
export const CHOSEN_MS = allMargins(CHOICE.config)
export const TURNS_AT_CHOICE = leastTurns(CHOICE.config.d)
/** The Seed's largest move at the chosen configuration (0.001 steps from S_TOL): every J1/J2 pad 0.25 from every pad. */
export function seedRoom(c: Config): { readonly s: number; readonly pair: string } {
  const others = [...fixedPads(c).filter((p) => p.ref !== "J1" && p.ref !== "J2"), ...pots(c).flatMap((P) => P.pads.map((q) => ({ ref: q.ref, pad: q.pad, copper: q.copper })))]
  const socks = BOARD_PADS.filter((p) => p.ref === "J1" || p.ref === "J2")
  for (let i = 0; i <= 6000; i++) {
    const s = Math.round((S_TOL + i * 0.001) * 1e6) / 1e6
    for (const p of socks) {
      const a = placed(p, { ...c, s })
      for (const b of others) if (rectGap(a.copper.box, b.copper.box) < CLEARANCE && copperGap(a.copper, b.copper) < CLEARANCE) return { s: Math.round((s - 0.001) * 1000) / 1000, pair: `J${a.ref.slice(1)} pad ${a.pad} / ${b.ref} ${b.pad}` }
    }
  }
  return { s: S_TOL + 6, pair: "none within 6 past S_TOL" }
}
export const ROOM = seedRoom(CHOICE.config)
export const buttonOfPot = buttonOf
