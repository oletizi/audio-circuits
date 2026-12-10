/**
 * WHICH NETS A LAYOUT RUN ROUTES FIRST (h7 Seed bench board plan, Task 10, controller ruling R33 step 5; the 405 x 108
 * diagnosis's option R1). The runner routes in two passes, the fine-pitch parts' nets and then every net, because the
 * board codec's pads (a TSSOP-28 and a VSSOP-8 at 0.65 mm pitch) cannot escape on the router's 0.1 mm main grid and
 * were deferred to its fine-grid rescue after the rest of the board had been routed round them: 18 open pad pairs on
 * the 405 x 108 seed 1 board, 3 when those nets were routed first on a copy of the same board (measured).
 *
 * WHICH PARTS ARE FINE-PITCH COMES FROM THE BOARD, never from a list of references: a footprint is fine-pitch when
 * the smallest centre-to-centre distance between two of its copper pads (its pitch) is below the fab floor's via
 * diameter (`via_diameter` in the board's approved fab floor file, the one `--fab-overrides` hands the router).
 *
 * WHY THAT THRESHOLD. A via of the floor's diameter cannot stand beside a pad row whose pitch is smaller than itself
 * without reaching across the next pad, so every escape from such a row is a track squeezed out between its pads on
 * the main grid - the escape the router fails to find once copper has been laid round the part. The router states the
 * same fact for the bench's codec ("Under-pad: WARNING via 0.80mm is large for 0.65mm pitch"). On the bench the
 * floor's via is 0.8 mm: measured on the 405 x 108 seed 1 board, U8, U12 and U15 (0.65 mm) are fine-pitch; the USB-C
 * receptacle J19 (a through-hole GCT USB4085 at a 0.85 mm minimum pitch), the 1.27 mm SOICs and the 2.54 mm headers
 * are not. The threshold is read from the floor file and is not defaulted: a board with no
 * via_diameter there is refused by name.
 *
 * THE NETS of the first pass are the nets on those parts' pads, less the board's pour net (the ground plane, which
 * the second pass's in-run plane finalize joins and which reaches every part on the board) and less any net with
 * fewer than two pads on the board (nothing to route). Names are passed escaped so the router's fnmatch reads each
 * one literally.
 */
import fs from "node:fs"
import { parseSexpr } from "../../lib/kicad/sexpr.ts"
import { copperLayersOf } from "./pour-read.ts"
import { readPads } from "./pour-read-pads.ts"
import { readFabFloor } from "./routed-survey.ts"

/** The fab floor key whose value is the fine-pitch threshold (module comment). */
export const FINE_PITCH_FLOOR_KEY = "via_diameter"

export interface FinePitchPart {
  readonly ref: string
  readonly pitchMm: number
}

export interface RouteOrder {
  readonly thresholdMm: number
  /** Every fine-pitch footprint with its measured pitch, by reference. */
  readonly fineParts: readonly FinePitchPart[]
  /** The first pass's nets, by name, sorted; empty when the board has no fine-pitch part with a routable net. */
  readonly firstNets: readonly string[]
}

/** The fine-pitch threshold from the board's approved fab floor file. */
export function finePitchThresholdMm(fabFloor: string): number {
  const value = readFabFloor(fabFloor).get(FINE_PITCH_FLOOR_KEY)
  if (value === undefined || !(value > 0)) {
    throw new Error(
      `${fabFloor} declares no positive ${FINE_PITCH_FLOOR_KEY}. The runner takes the fine-pitch threshold for its routing ` +
        "order from the floor's via diameter (tools/pcb/route-order.ts) and does not default it: a guessed threshold would " +
        "choose which nets route first by a number nobody approved.",
    )
  }
  return value
}

/** A net name as a pattern route.py's `--nets` (fnmatch, with a leading "!" meaning exclusion) matches literally. */
export function literalNetPattern(name: string): string {
  const escaped = name.replace(/[[*?]/g, (c) => `[${c}]`)
  return escaped.startsWith("!") ? `\\${escaped}` : escaped
}

/** The routing order for `board` (module comment). */
export function routeOrder(board: string, fabFloor: string, pourNet: string): RouteOrder {
  const thresholdMm = finePitchThresholdMm(fabFloor)
  const root = parseSexpr(fs.readFileSync(board, "utf8"))
  const pads = readPads(root, board, copperLayersOf(root, board), () => true).filter((p) => p.type !== "np_thru_hole")
  const byRef = new Map<string, typeof pads[number][]>()
  const padsOnNet = new Map<string, number>()
  for (const pad of pads) {
    byRef.set(pad.ref, [...(byRef.get(pad.ref) ?? []), pad])
    if (pad.net !== null) padsOnNet.set(pad.net, (padsOnNet.get(pad.net) ?? 0) + 1)
  }
  const fineParts: FinePitchPart[] = []
  const nets = new Set<string>()
  for (const [ref, own] of [...byRef].sort(([a], [b]) => a.localeCompare(b))) {
    let pitch = Infinity
    for (let i = 0; i < own.length; i += 1) {
      for (let j = i + 1; j < own.length; j += 1) {
        const a = own[i]
        const b = own[j]
        if (a === undefined || b === undefined) continue
        const d = Math.hypot(a.outline.centre[0] - b.outline.centre[0], a.outline.centre[1] - b.outline.centre[1])
        // Two pads at one point are one land drawn twice (a thermal pad's paste segments), not a pitch.
        if (d > 1e-6 && d < pitch) pitch = d
      }
    }
    if (!(pitch < thresholdMm)) continue
    fineParts.push({ ref, pitchMm: Math.round(pitch * 1e4) / 1e4 })
    for (const pad of own) {
      if (pad.net !== null && pad.net !== pourNet && (padsOnNet.get(pad.net) ?? 0) >= 2) nets.add(pad.net)
    }
  }
  return { thresholdMm, fineParts, firstNets: [...nets].sort() }
}
