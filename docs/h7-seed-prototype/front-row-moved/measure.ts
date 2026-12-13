/**
 * The figures for an owner question: move the front row of control positions (POS4-POS6: pots RV8, RV9, RV10 and
 * buttons SW4, SW5, SW6) a distance d toward the rear wall, x kept, so the Daisy Seed (J1, J2 and the module as one)
 * can move s toward the rear wall and clear the hung footswitch boards. Box frame (x from the left wall's inner face,
 * y from the rear wall toward the player); "toward the rear" is y decreasing. NOTHING HERE IS THE CHANGE: anchors.ts and
 * the board are untouched; every move is applied to copies of their figures.
 *
 * Sources, nothing positional typed in:
 * - every pad's copper outline: the committed board via pcbnew (./board-copper.py, GetEffectivePolygon, arcs
 *   approximated outside the true shape so a gap is never overstated);
 * - which parts are the front row: LAYOUT_B_ANCHORS rows citing MC:270 (circuits/h7-seed-prototype/layout/anchors.ts),
 *   held equal to the board's pad 1 positions; pot shafts and button axes from the anchors' footprint figures;
 * - the pot can's plan and the room under it: HEIGHT_CHECK_DATA.potBodies (layout/height-check-data.ts), LEAD_TRIM
 *   (layout/heights.ts);
 * - the Seed, the sockets, the hung boards, the 0.25 clearance (RULE_MINIMUMS.min_clearance) and the 1 mm tolerance
 *   (BOX.tolerance): ../seed-vs-hung-boards/measure.ts, which names its own sources;
 * - the knob and nut figures: MC (docs/h7-platform/mechanical-and-controls.md) lines cited at each constant.
 * A missing or disagreeing figure throws, naming it.
 */
import { spawnSync } from "node:child_process"
import path from "node:path"
import { defaultKicadPython } from "../../../lib/kicad/install.ts"
import { LAYOUT_B_ANCHORS, type Anchor } from "../../../circuits/h7-seed-prototype/layout/anchors.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { placeLocal, type Point, type Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { BOARD_FILE } from "../pot-terminals/board-data.ts"
import { REPO, need } from "../pot-legs-at-seed/parts-data.ts"
import { CLEARANCE, HUNG, NEEDED, TOL } from "../seed-vs-hung-boards/measure.ts"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { boxOf, copperGap, copperOf, rectGap, shiftCopper, type Copper } from "./geom.ts"

const fail = (what: string): never => { throw new Error(`front-row-moved measure.ts: ${what}; the drawing does not default it`) }

// ---------------------------------------------------------------- the board's pads (pcbnew)
export interface Pad { readonly ref: string; readonly fpid: string; readonly side: string; readonly pad: string; readonly net: string; readonly at: Point; readonly copper: Copper }
const run = spawnSync(defaultKicadPython(), ["-I", path.join(import.meta.dir, "board-copper.py"), path.join(REPO, BOARD_FILE)], { encoding: "utf8", maxBuffer: 1 << 27 })
if (run.status !== 0) fail(`board-copper.py exited ${String(run.status)}: ${run.stderr}`)
const parsed: unknown = JSON.parse(run.stdout)
const field = (o: unknown, k: string): unknown => (typeof o === "object" && o !== null ? Reflect.get(o, k) : undefined)
const num = (v: unknown, what: string): number => (typeof v === "number" ? v : fail(`${what} is not a number in board-copper.py's output`))
const str = (v: unknown, what: string): string => (typeof v === "string" ? v : fail(`${what} is not a string in board-copper.py's output`))
const padsRaw = field(parsed, "pads")
const tracksRaw = field(parsed, "tracks")
if (!Array.isArray(padsRaw) || !Array.isArray(tracksRaw)) throw new Error("front-row-moved measure.ts: board-copper.py printed no pads or no tracks list")
/** The board carries no tracks or vias today; every copper figure here is pad to pad, and the page says so. */
export const TRACK_COUNT = tracksRaw.length
const ALL: readonly Pad[] = padsRaw.map((p: unknown, i): Pad => {
  const poly = field(p, "poly")
  if (!Array.isArray(poly) || poly.length < 3) return fail(`pad ${i}'s outline`)
  return {
    ref: str(field(p, "ref"), `pad ${i}.ref`), fpid: str(field(p, "fpid"), `pad ${i}.fpid`), side: str(field(p, "side"), `pad ${i}.side`),
    pad: str(field(p, "pad"), `pad ${i}.pad`), net: str(field(p, "net"), `pad ${i}.net`), at: { x: num(field(p, "x"), `pad ${i}.x`), y: num(field(p, "y"), `pad ${i}.y`) },
    copper: copperOf(poly.map((q: unknown, k) => (Array.isArray(q) ? { x: num(q[0], `pad ${i} point ${k}`), y: num(q[1], `pad ${i} point ${k}`) } : fail(`pad ${i} point ${k}`)))),
  }
})
const frontEdge = boxOf(MAIN_OUTLINE).yMax
/** Main-board pads: a hung board's pads sit in the panel frame, past the main board's front edge (panel.ts). */
export const MAIN: readonly Pad[] = ALL.filter((p) => p.at.y <= frontEdge)
for (const r of ["SW7", "SW8", "J13", "J15"]) if (MAIN.some((p) => p.ref === r)) fail(`hung-board part ${r} reads as a main-board pad`)
/**
 * Parts with a pad outside the box's inside (BOX.insideX x BOX.insideY): the board's parts not yet placed sit beside it.
 * They are measured like any other pad (none is near the parts this page moves), and the page and report say how many
 * there are, since every "nothing else nearby" figure here holds only for the parts placed so far.
 */
const inBox = (p: Point): boolean => p.x >= 0 && p.x <= BOX.insideX.value && p.y >= 0 && p.y <= BOX.insideY.value
export const OFF_BOARD_REFS: readonly string[] = [...new Set(MAIN.filter((p) => !inBox(p.at)).map((p) => p.ref))].sort()

// ---------------------------------------------------------------- the front row, and the rear row it moves toward
const isFront = (a: Anchor): boolean => a.source.startsWith("MC:270 ")
const isRear = (a: Anchor): boolean => a.source.startsWith("MC:269 ")
export const FRONT: readonly Anchor[] = LAYOUT_B_ANCHORS.filter(isFront)
export const REAR: readonly Anchor[] = LAYOUT_B_ANCHORS.filter(isRear)
const want = ["RV8", "RV9", "RV10", "SW4", "SW5", "SW6"]
if (FRONT.map((a) => a.ref).sort().join() !== [...want].sort().join()) fail(`the MC:270 anchors are ${FRONT.map((a) => a.ref).join(", ")}, not ${want.join(", ")}`)
export const MOVED_REFS: ReadonlySet<string> = new Set(want)
const isPot = (a: Anchor): boolean => a.ref.startsWith("RV")
/** Pot shaft: the RV16AF-41's F.Fab circle at (5, -16) (anchors.ts POT_FP); button stem: (3.25, 2.25) (BTN_FP). */
export const axisOf = (a: Anchor): Point => placeLocal(a, isPot(a) ? { x: 5, y: -16 } : { x: 3.25, y: 2.25 })
for (const a of [...FRONT, ...REAR]) {
  const p1 = need(MAIN.find((p) => p.ref === a.ref && p.pad === "1" && Math.hypot(p.at.x - a.x, p.at.y - a.y) < 1e-3), `${a.ref} pad 1 on the board at the anchor's origin (${a.x}, ${a.y})`)
  if (p1.side !== a.side) fail(`${a.ref} is on the board's ${p1.side} side, the anchor's ${a.side}`)
}
for (const a of FRONT) if (Math.abs(axisOf(a).y - 49) > 1e-9) fail(`${a.ref}'s axis is at y ${axisOf(a).y}, not MC:270's 49`)

/**
 * The RV16AF-41's can as this round read it from HEIGHT_CHECK_DATA.potBodies and LEAD_TRIM.underPotBody at a67692b8:
 * Ø17 centred on the footprint's (5, -16), starting 1.6 above the top face, the leads under it trimmed to 0.6. The
 * PTV09A-6 superseded that part (docs/known-gaps.md G329-G331, CR-SEED-POT-PTV09) and the live data no longer carries
 * it, so this record states the figures it was drawn with. The committed drawing is the record of this round.
 */
const POT_BODY = { centre: { x: 5, y: -16 }, diameter: 17 } as const
export const POT_BODY_R = POT_BODY.diameter / 2
/** The can's centre: the footprint's F.Fab circle, the same point as the shaft. */
export const potBodyCentre = (a: Anchor): Point => placeLocal(a, POT_BODY.centre)
/** The room between the top face and the can, net of the box tolerance (R39): what a lead under it is trimmed to. */
export const UNDER_POT_ROOM = 0.6

// ---------------------------------------------------------------- the knob and nut figures (MC)
/** MC:279, "8 between 19 mm knobs (the common MXR and Davies 1510 size)". */
export const KNOB_D = 19
/** MC:286, "Space between knobs | at least 4". */
export const KNOB_GAP_MIN = 4
/** MC:287, "Knob to footswitch nut | at least 10". */
export const KNOB_NUT_MIN = 10
/**
 * MC:393, the PBS-24-MP's nut is 13.65 across the flats; across its corners 13.65 / cos 30 = 15.762. Taken as a circle
 * of that diameter; NOT ON RECORD as MC's own method, but it reproduces MC:279's "knobs 10.78 from the nearest
 * footswitch nut" at layout B's positions, which this module checks below.
 */
export const NUT_D = 13.65 / Math.cos(Math.PI / 6)
/** MC:393, the ISO 7089 M12 washer under the outside nut, OD 24. */
export const WASHER_D = 24
export const FSW_AXES: readonly Point[] = LAYOUT_B_ANCHORS.filter((a) => a.ref.endsWith("_AXIS")).map((a) => ({ x: a.x, y: a.y }))
if (FSW_AXES.length !== 2) fail(`${FSW_AXES.length} footswitch axes in LAYOUT_B_ANCHORS`)
export const knobs = (d: number): readonly { readonly ref: string; readonly at: Point; readonly front: boolean }[] =>
  [...REAR, ...FRONT].filter(isPot).map((a) => ({ ref: a.ref, front: isFront(a), at: { x: axisOf(a).x, y: axisOf(a).y - (isFront(a) ? d : 0) } }))
export function knobFigures(d: number): { readonly knobGap: number; readonly knobGapPair: string; readonly nutGap: number; readonly nutPair: string; readonly washerGap: number } {
  const ks = knobs(d)
  let knobGap = Infinity
  let knobGapPair = ""
  ks.forEach((a, i) => ks.slice(i + 1).forEach((b) => {
    const g = Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y) - KNOB_D
    if (g < knobGap) { knobGap = g; knobGapPair = `${a.ref}-${b.ref}` }
  }))
  let nutGap = Infinity
  let nutPair = ""
  let washerGap = Infinity
  for (const k of ks) for (const f of FSW_AXES) {
    const c = Math.hypot(k.at.x - f.x, k.at.y - f.y)
    if (c - KNOB_D / 2 - NUT_D / 2 < nutGap) { nutGap = c - KNOB_D / 2 - NUT_D / 2; nutPair = `${k.ref} knob to the nut at (${f.x}, ${f.y})` }
    washerGap = Math.min(washerGap, c - KNOB_D / 2 - WASHER_D / 2)
  }
  return { knobGap, knobGapPair, nutGap, nutPair, washerGap }
}
if (Math.abs(knobFigures(0).nutGap - 10.78) > 0.005) fail(`the nut taken as Ø${NUT_D.toFixed(3)} gives ${knobFigures(0).nutGap.toFixed(3)} at layout B, not MC:279's 10.78`)
if (Math.abs(knobFigures(0).knobGap - 8) > 1e-9) fail(`layout B's knob gap reads ${knobFigures(0).knobGap}, not MC:279's 8`)
/** The largest d the knob-gap rule allows: the front-rear gap is 27 - d - 19 (MC:279's 27 front to back). */
export const D_KNOB_MAX = knobFigures(0).knobGap - KNOB_GAP_MIN

// ---------------------------------------------------------------- moving
const SOCKETS = new Set(["J1", "J2"])
/** A pad where it is after the front row moves d and the Seed (J1, J2) moves s, both toward the rear wall. */
export function moved(p: Pad, d: number, s: number): Pad {
  const dy = MOVED_REFS.has(p.ref) ? -d : SOCKETS.has(p.ref) ? -s : 0
  return dy === 0 ? p : { ...p, at: { x: p.at.x, y: p.at.y + dy }, copper: shiftCopper(p.copper, dy) }
}
const SOCKET_PADS = MAIN.filter((p) => SOCKETS.has(p.ref))
const FRONT_PADS = MAIN.filter((p) => MOVED_REFS.has(p.ref))
const FIXED_PADS = MAIN.filter((p) => !SOCKETS.has(p.ref) && !MOVED_REFS.has(p.ref))
export interface PadGap { readonly a: Pad; readonly b: Pad; readonly gap: number }
function gapsUnder(as: readonly Pad[], bs: readonly Pad[], limit: number): PadGap[] {
  const out: PadGap[] = []
  for (const a of as) for (const b of bs) {
    if (rectGap(a.copper.box, b.copper.box) >= limit) continue
    const gap = copperGap(a.copper, b.copper)
    if (gap < limit) out.push({ a, b, gap })
  }
  return out.sort((x, y) => x.gap - y.gap)
}
/** Socket pads within CLEARANCE of a pad that does not move: no front-row move can fix these. */
export const socketVsFixed = (s: number): readonly PadGap[] => gapsUnder(SOCKET_PADS.map((p) => moved(p, 0, s)), FIXED_PADS, CLEARANCE)
export const socketVsFront = (d: number, s: number): readonly PadGap[] => gapsUnder(SOCKET_PADS.map((p) => moved(p, d, s)), FRONT_PADS.map((p) => moved(p, d, s)), CLEARANCE)
export const frontVsFixed = (d: number): readonly PadGap[] => gapsUnder(FRONT_PADS.map((p) => moved(p, d, 0)), FIXED_PADS, CLEARANCE)

export const STEP = 0.001
const SCAN_MAX = 10
/** The d values (on a STEP grid, 0..SCAN_MAX) at which `ok` holds, as closed intervals. */
function intervals(ok: (d: number) => boolean): readonly (readonly [number, number])[] {
  const out: [number, number][] = []
  let start: number | undefined
  for (let i = 0; i <= SCAN_MAX / STEP; i++) {
    const d = Math.round(i * STEP * 1e6) / 1e6
    if (ok(d)) { if (start === undefined) start = d } else if (start !== undefined) { out.push([start, Math.round((d - STEP) * 1e6) / 1e6]); start = undefined }
  }
  if (start !== undefined) out.push([start, SCAN_MAX])
  return out
}
export interface Solve {
  readonly s: number
  readonly fixedBlockers: readonly PadGap[]
  /** d at which every J1/J2 pad is at least CLEARANCE from every pad (the brief's criterion). */
  readonly socketOk: readonly (readonly [number, number])[]
  /** ...and every moved front-row pad is at least CLEARANCE from every pad that does not move. */
  readonly allOk: readonly (readonly [number, number])[]
  readonly dMin: number | undefined
  readonly dMinAll: number | undefined
}
const frontFixedOk = new Map<number, boolean>()
const frontClear = (d: number): boolean => {
  const k = Math.round(d / STEP)
  const v = frontFixedOk.get(k) ?? frontVsFixed(d).length === 0
  frontFixedOk.set(k, v)
  return v
}
/** d values at which the moved front row is itself at least CLEARANCE from every pad that does not move. */
export const FRONT_ALONE_OK = intervals(frontClear)
export function solve(s: number): Solve {
  const fixedBlockers = socketVsFixed(s)
  const socketOk = fixedBlockers.length > 0 ? [] : intervals((d) => socketVsFront(d, s).length === 0)
  const allOk = fixedBlockers.length > 0 ? [] : intervals((d) => socketVsFront(d, s).length === 0 && frontClear(d))
  return { s, fixedBlockers, socketOk, allOk, dMin: socketOk[0]?.[0], dMinAll: allOk[0]?.[0] }
}
export const S_CLEAR = NEEDED
export const S_TOL = Math.round((NEEDED + TOL) * 1e6) / 1e6
export const SOLVES: readonly Solve[] = [solve(S_TOL), solve(S_CLEAR)]

// ---------------------------------------------------------------- the figures at a chosen d and s
export interface PartPairGap { readonly a: string; readonly b: string; readonly gap: number; readonly padA: string; readonly padB: string; readonly before: number }
/** Every pad pair under `limit` between a moved part and any part it is not rigid with (each pair once). */
export function closePadGaps(d: number, s: number, limit: number): readonly PartPairGap[] {
  const group = (ref: string): string => (MOVED_REFS.has(ref) ? "front" : SOCKETS.has(ref) ? "seed" : ref)
  const movers = MAIN.filter((p) => MOVED_REFS.has(p.ref) || SOCKETS.has(p.ref))
  const out: PartPairGap[] = []
  for (const a0 of movers) for (const b0 of MAIN) {
    if (group(a0.ref) === group(b0.ref)) continue
    if (MOVED_REFS.has(b0.ref) && SOCKETS.has(a0.ref)) continue
    const a = moved(a0, d, s)
    const b = moved(b0, d, s)
    if (rectGap(a.copper.box, b.copper.box) >= limit) continue
    const gap = copperGap(a.copper, b.copper)
    if (gap < limit) out.push({ a: a.ref, b: b.ref, gap, padA: a.pad, padB: b.pad, before: copperGap(a0.copper, b0.copper) })
  }
  return out.sort((x, y) => x.gap - y.gap)
}
/** The least of `closePadGaps` per part pair. */
export function closeGaps(d: number, s: number, limit: number): readonly PartPairGap[] {
  const best = new Map<string, PartPairGap>()
  for (const g of closePadGaps(d, s, limit)) if (!best.has(`${g.a}|${g.b}`)) best.set(`${g.a}|${g.b}`, g)
  return [...best.values()]
}

/** Pads whose centre (the lead) lies inside a pot can's plan, with the front row at d and the Seed at s. */
export interface UnderCan { readonly pot: string; readonly pad: Pad; readonly depth: number }
export function underCans(d: number, s: number): readonly UnderCan[] {
  const out: UnderCan[] = []
  for (const a of [...REAR, ...FRONT].filter(isPot)) {
    const c0 = potBodyCentre(a)
    const c = { x: c0.x, y: c0.y - (isFront(a) ? d : 0) }
    for (const p0 of MAIN) {
      if (p0.ref === a.ref) continue
      const p = moved(p0, d, s)
      const r = Math.hypot(p.at.x - c.x, p.at.y - c.y)
      if (r < POT_BODY_R) out.push({ pot: a.ref, pad: p, depth: POT_BODY_R - r })
    }
  }
  return out
}

export const HUNG_RECTS: readonly { readonly label: string; readonly rect: Rect; readonly zTop: number; readonly zUnder: number }[] = HUNG.map((h) => ({ label: h.label, rect: h.rect, zTop: h.zTop, zUnder: h.zUnder }))
export const MAIN_PADS = MAIN
