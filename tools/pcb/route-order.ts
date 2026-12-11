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
 *
 * THE SECOND PASS MAY NOT UNDO THE FIRST (controller ruling R33c, Task 10 fix round 2). As first built, the second pass
 * routed "--nets *" over the first pass's output and was free to rip and re-route the nets the first pass had just
 * connected; route.py's improvement gate shipped the result because it connected more than it broke (measured, the
 * route log's IMPROVEMENT GATE: 6 nets broken on the 405 x 108 run-final, 4 on run-fix1, /3V3_CODEC among them). The
 * second pass is now "--nets * !<net> ...": every net the first pass FULLY connected is excluded by name, and route.py
 * treats a "!"-negated net as hands-off - it is neither routed nor a rip candidate (route.py, "'!'-negated in the
 * caller's --nets = an explicit hands-off"). Which nets the first pass connected is read from its OWN
 * JSON_SUMMARY_MIN (its failed_single, open_single, pad_pairs_open and terminal_restores_broken lists), never typed. A fine-pitch net the first
 * pass left open or partly routed is NOT excluded: the second pass routes it, with authority over its partial copper,
 * because excluding it would freeze an unfinished net as an obstacle.
 */
import fs from "node:fs"
import { parseSexpr } from "../../lib/kicad/sexpr.ts"
import { operationPolicy } from "./policy-flags.ts"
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
  /** The first-pass nets that TIE pads of one fine-pitch part round another net's pad (`tiesOf`), sorted. */
  readonly tieNets: readonly string[]
}

type BoardPad = ReturnType<typeof readPads>[number]

/**
 * THE TIES ON ONE FINE-PITCH PART (CR-BENCH-ROUTE-TIES): the nets with two pads on the part and another pad of the part
 * between them - a pad whose centre lies within half the part's pitch of the straight line joining the two, strictly
 * between them. Such a net closes a loop round that pad, and the loop has room only before the enclosed pads' own
 * escapes are laid: measured on the 405 x 108 seed 1 placement, U8's pin pairs 5/10 (Net-(U8-BCK1)) and 6/9
 * (/XO_OUT) were the two nets the fine-pitch pass left open, the 3.3 V escape of pin 7 having taken the room under
 * the body that the 6/9 tie needed; routed in a pass of their own first, all four ties and then all 25 other
 * fine-pitch nets connected. The pour net and nets with fewer than two pads on the board are excluded as in the first
 * pass. Geometry only: no reference, pin number or net name is typed.
 */
function tiesOf(own: readonly BoardPad[], pitchMm: number, pourNet: string, routable: (net: string) => boolean): Set<string> {
  const ties = new Set<string>()
  for (let i = 0; i < own.length; i += 1) {
    for (let j = i + 1; j < own.length; j += 1) {
      const p = own[i]
      const q = own[j]
      if (p === undefined || q === undefined || p.net === null || p.net !== q.net || p.net === pourNet || !routable(p.net)) continue
      const [px, py] = p.outline.centre
      const dx = q.outline.centre[0] - px
      const dy = q.outline.centre[1] - py
      const length = Math.hypot(dx, dy)
      if (!(length > 1e-6)) continue
      const between = own.some((r) => {
        if (r.net === p.net) return false
        const rx = r.outline.centre[0] - px
        const ry = r.outline.centre[1] - py
        const along = (rx * dx + ry * dy) / length
        const across = Math.abs(rx * dy - ry * dx) / length
        return along > 1e-6 && along < length - 1e-6 && across < pitchMm / 2
      })
      if (between) ties.add(p.net)
    }
  }
  return ties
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
  const ties = new Set<string>()
  const routable = (net: string): boolean => (padsOnNet.get(net) ?? 0) >= 2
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
      if (pad.net !== null && pad.net !== pourNet && routable(pad.net)) nets.add(pad.net)
    }
    for (const net of tiesOf(own, pitch, pourNet, routable)) ties.add(net)
  }
  return { thresholdMm, fineParts, firstNets: [...nets].sort(), tieNets: [...ties].sort() }
}

/** One route.py pass before the whole-board pass: its step name and the nets it routes. */
export interface FinePass {
  readonly name: string
  readonly nets: readonly string[]
}

/**
 * The passes before the whole-board pass, in order (CR-BENCH-ROUTE-TIES): the ties alone, then EVERY first-pass net,
 * the ties included. The second pass is the one whose summary decides the whole-board pass's exclusions, so it must
 * have every fine-pitch net in its scope: a tie it rips and cannot restore is then reported open by that summary and
 * routed again, never excluded as connected on the ties pass's word (R33c). A pass with no nets is left out, so a board
 * with no tie runs the one fine-pitch pass it always did.
 */
export function finePasses(order: RouteOrder): readonly FinePass[] {
  return [
    { name: "route-fine-pitch-ties", nets: order.tieNets },
    { name: "route-fine-pitch", nets: order.firstNets },
  ].filter((p) => p.nets.length > 0)
}

/** The first pass's own verdict, from the JSON_SUMMARY_MIN line route.py prints. */
export interface FirstPassVerdict {
  /** First-pass nets the first pass fully connected: the second pass excludes them. */
  readonly connected: readonly string[]
  /** First-pass nets it left failed or open: the second pass routes them. */
  readonly open: readonly string[]
}

const isStringList = (x: unknown): x is readonly string[] => Array.isArray(x) && x.every((v) => typeof v === "string")

function summaryOf(routeLog: string, where: string): Readonly<Record<string, unknown>> {
  const line = routeLog.split("\n").filter((l) => l.startsWith("JSON_SUMMARY_MIN: ")).at(-1)
  if (line === undefined) {
    throw new Error(
      `${where}: the first route pass printed no JSON_SUMMARY_MIN line, so which of its nets it connected is unknown. ` +
        "The second pass is not run on a guess: excluding a net it did not connect would leave it open, routing over one it " +
        "did connect could break it (R33c).",
    )
  }
  const parsed: unknown = JSON.parse(line.slice("JSON_SUMMARY_MIN: ".length))
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error(`${where}: JSON_SUMMARY_MIN is not an object`)
  return Object.fromEntries(Object.entries(parsed))
}

/** A name list route.py capped ("+N more", route_summary._names): it no longer names every net. */
const CAPPED = /^\+\d+ more$/

/**
 * Which first-pass nets the first pass connected and which it left open, from its own log (module comment, R33c). A
 * net is open when the summary names it in failed_single, open_single, pad_pairs_open.nets or terminal_restores_broken
 * (a victim restored as a stub or still open, which the engine says "ships broken"; fix round 4, M2-1). The verdict is
 * refused, never guessed, when a list is missing or capped, or when the pass reports failures but no pad_pairs_open.
 */
export function firstPassVerdict(firstNets: readonly string[], routeLog: string, where: string): FirstPassVerdict {
  const summary = summaryOf(routeLog, where)
  const failed = summary["failed_single"]
  const openSingle = summary["open_single"]
  const broken = summary["terminal_restores_broken"]
  if (!isStringList(failed) || !isStringList(openSingle) || !isStringList(broken)) {
    throw new Error(
      `${where}: the first pass's JSON_SUMMARY_MIN lacks failed_single, open_single or terminal_restores_broken as name ` +
        "lists; the second pass's exclusions are read from them and are not defaulted (R33c).",
    )
  }
  const pairs = summary["pad_pairs_open"]
  const pairNets = typeof pairs === "object" && pairs !== null && !Array.isArray(pairs) ? Object.fromEntries(Object.entries(pairs))["nets"] : undefined
  let pairList: readonly string[] = []
  if (isStringList(pairNets)) {
    pairList = pairNets
  } else {
    const reportsFailure =
      failed.length > 0 || openSingle.length > 0 || broken.length > 0 ||
      (typeof summary["failed"] === "number" && summary["failed"] > 0) ||
      (typeof summary["multipoint_deficit"] === "number" && summary["multipoint_deficit"] > 0)
    if (reportsFailure) {
      throw new Error(
        `${where}: the first pass reports failures but its JSON_SUMMARY_MIN carries no pad_pairs_open.nets list (route.py ` +
          "builds it in a block that can fail silently), so which of its nets are still open is unknown; the second pass is " +
          "not run on a guess (R33c, fix round 4 M2-1).",
      )
    }
  }
  const lists = [failed, openSingle, broken, pairList]
  if (lists.some((l) => l.some((n) => CAPPED.test(n)))) {
    throw new Error(
      `${where}: a name list in the first pass's JSON_SUMMARY_MIN is capped ("+N more"), so it does not name every open ` +
        "net; excluding the unnamed ones would freeze them open (R33c).",
    )
  }
  const open = new Set(lists.flat())
  return { connected: firstNets.filter((n) => !open.has(n)), open: firstNets.filter((n) => open.has(n)) }
}

/** The route.py flag that sets the router's grid step. */
export const GRID_STEP_FLAG = "--grid-step"

/**
 * THE FINE-PITCH PASS'S GRID STEP (h7 Seed bench board plan, Task 10, CR-BENCH-ROUTE-GRID; the 405 x 108 diagnosis's
 * option R2, under owner decision G338). Measured on the 405 x 108 seed 1 placement: the fine-pitch pass at route.py's
 * own 0.1 mm grid left six of U8's pin nets boxed in by the neighbouring pads ("boxed_in_static"), and the same pass at
 * 0.05 mm left two. A finer grid is not a criterion: the clearance, track width, via and fab floor are unchanged, and
 * every check after routing grades the copper the same way.
 *
 * The step is the approved policy's: route.allowed's `--grid-step` entry, whose `value` is the number, read here and
 * passed on the FIRST pass only. A board whose policy lists no `--grid-step` gets none (its first pass runs at the
 * router's own grid, as before). One listed without a single literal number is refused: the runner does not choose a
 * grid the policy did not state. The second pass keeps the router's own grid: it routes the whole board, where a
 * board-global finer grid costs memory in proportion to the outline's area (measured: 2.9 GB peak at 0.1, 4.1 GB at
 * 0.05 for the 29-net pass on the 405 x 108 board) for nets the coarse grid already routes.
 */
export function finePassGridStep(policyPath: string): string | null {
  const entries = operationPolicy(policyPath, "route").allowed.filter((f) => f.flag === GRID_STEP_FLAG)
  if (entries.length === 0) return null
  const [only] = entries
  if (entries.length !== 1 || only === undefined || only.value === undefined || !/^\d+(\.\d+)?$/.test(only.value) || !(Number(only.value) > 0)) {
    throw new Error(
      `${policyPath} operations.route.allowed lists ${GRID_STEP_FLAG} without exactly one positive literal "value". The runner ` +
        "passes the fine-pitch pass's grid step as the policy states it (tools/pcb/route-order.ts finePassGridStep) and does " +
        "not default it: a grid nobody approved is a routing option nobody approved (G338).",
    )
  }
  return only.value
}

/** The second pass's --nets: every net, less each fully connected first-pass net by a literal "!" pattern. */
export function secondPassNets(connected: readonly string[]): readonly string[] {
  return ["*", ...connected.map((name) => {
    if (name.startsWith("!")) {
      throw new Error(
        `net "${name}" starts with "!", which route.py reads as a literal active-low name only when it is prefixed again; ` +
          "the runner does not build an exclusion for it rather than risk naming the wrong net (R33c)",
      )
    }
    return `!${literalNetPattern(name)}`
  })]
}
