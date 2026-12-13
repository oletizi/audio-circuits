/**
 * THE CONTROL POSITIONS' CLEARANCES, from the layout data (the owner's G331, adopting panel 1 of
 * docs/h7-seed-prototype/small-pots/small-pots.png). The small-pots round measured its panel 1 on its own copy of the
 * board (docs/h7-seed-prototype/small-pots/margins.ts: the committed board's pads, moved and turned in memory) and
 * reported 176 tests passing; this module re-states every one of those tests against what the layout data now says -
 * the anchors (`./anchors.ts`), the Seed's sockets moved by G331 (`SEED_SOCKETS`, `./owner-placement.ts`), and the
 * footprint files on disk - so a later change that breaks a clearance fails a test.
 *
 * Each test is a MARGIN: the measured figure less its limit, so a negative margin fails.
 * - copper pad to pad >= 0.25 (`RULE_MINIMUMS.min_clearance`): every pot pad against every other pad within CAP of it
 *   (its own position's button included: its copper is on the board whether or not it is fitted); and every pad of a
 *   part G331 moved or turned (J1, J2, SW1-SW6) against every other part's pad within CAP;
 * - pot copper to the main board's edge >= 0.5 (`RULE_MINIMUMS.min_copper_edge_clearance`);
 * - a pot body (on the top face: the PTV09A-6's rear plane sits on the board) at least 1 (`BOX.tolerance`, MC:279) from
 *   any other part's pad copper within CAP, and from any other top-face body within CAP, its own position's button
 *   excepted (a position fits a pot or a button, never both: CR-SEED-POT-BUTTON-ALTERNATIVES);
 * - each pot's pin and lug tails, on the underside, at least 1 from J1's and J2's socket bodies;
 * - pot against pot: copper 0.25, bodies 1 apart, a body 1 from the other pot's pads;
 * - knobs at least 4 apart (MC:286) and at least 10 from a footswitch nut (MC:287).
 *
 * CAP is the round's own filter: a pair whose bounding boxes are more than 3 apart is not listed (it cannot be near any
 * limit here). The parts read are the ones the layout data places on the main board: layout B's anchors, the rear-wall
 * anchors, the Seed's sockets and the main board's hardware (`BOARD_GEOMETRY_SOURCE.panel.boardOnlyFootprints`).
 */
import { defaultFootprintDir, defaultKicadCli } from "../../../lib/kicad/install.ts"
import { footprintFilePath } from "../../../lib/kicad/footprint-pads.ts"
import { RULE_MINIMUMS } from "../../../tools/pcb/fab-standard.ts"
import { h7SeedPrototype } from "../board.ts"
import { DESIGNATORS } from "../designators.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../footprint-library.ts"
import { FOOTSWITCH_AXES, LAYOUT_B_ANCHORS, type Anchor } from "./anchors.ts"
import { BOARD_GEOMETRY_SOURCE } from "./board-geometry.ts"
import { BOX } from "./box.ts"
import { readFootprintGeometry } from "./footprint-geometry.ts"
import { MAIN_OUTLINE } from "./outline.ts"
import { SEED_SOCKETS } from "./owner-placement.ts"
import { copperGap, outlineGap, placedPads, rectCopper, rectGap, type Copper, type PlacedPad } from "./pad-copper.ts"
import { placeLocal, placeRect, type Point, type Pose } from "./pose.ts"
import { REAR_WALL_ANCHORS } from "./rear-wall.ts"

export interface Margin {
  /** Measured less the limit, mm; negative fails. */
  readonly value: number
  readonly what: string
  readonly kind: "copper" | "edge" | "underside" | "body-pad" | "body-body" | "knob"
}

const need = <T>(v: T | undefined, what: string): T => {
  if (v === undefined) throw new Error(`control-clearances.ts: ${what} is missing; the clearances are not computed without it`)
  return v
}
const CLEARANCE = need(RULE_MINIMUMS["min_clearance"], "RULE_MINIMUMS.min_clearance")
const EDGE = need(RULE_MINIMUMS["min_copper_edge_clearance"], "RULE_MINIMUMS.min_copper_edge_clearance")
const TOL = BOX.tolerance.value
const CAP = 3
/** MC:279, 19 mm knobs; MC:286 at least 4 between knobs; MC:287 at least 10 knob to footswitch nut. */
export const KNOB = { diameter: 19, gapMin: 4, nutMin: 10 } as const
/** MC:393, the PBS-24-MP's nut 13.65 across the flats, taken across its corners (13.65 / cos 30), as the round took it. */
const NUT_D = 13.65 / Math.cos(Math.PI / 6)
const MOVED_BY_G331: ReadonlySet<string> = new Set(["J1", "J2", "SW1", "SW2", "SW3", "SW4", "SW5", "SW6"])

const network = h7SeedPrototype()
const idOf: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(DESIGNATORS).map(([id, ref]) => [ref, id]))
const FP_DIR = defaultFootprintDir(defaultKicadCli())
function fileOf(ref: string): string {
  const fp = network.components.find((c) => c.id === idOf[ref])?.part?.footprint
  return footprintFilePath(need(fp, `${ref}'s footprint in h7SeedPrototype()`), FP_DIR, PROJECT_FOOTPRINT_LIBRARIES)
}

interface Part { readonly ref: string; readonly pose: Pose; readonly file: string }
const inMainBox = (x: number, y: number): boolean =>
  x >= Math.min(...MAIN_OUTLINE.map((p) => p.x)) && x <= Math.max(...MAIN_OUTLINE.map((p) => p.x)) && y >= Math.min(...MAIN_OUTLINE.map((p) => p.y)) && y <= Math.max(...MAIN_OUTLINE.map((p) => p.y))
/** The main board's parts as the layout data places them. */
const LAYOUT_PARTS: readonly Part[] = [
  ...[...LAYOUT_B_ANCHORS, ...REAR_WALL_ANCHORS].filter((a) => !FOOTSWITCH_AXES.includes(a.ref)).map((a: Anchor): Part => ({ ref: a.ref, pose: a, file: fileOf(a.ref) })),
  ...(["J1", "J2"] as const).map((ref): Part => ({ ref, pose: SEED_SOCKETS[ref], file: fileOf(ref) })),
  ...BOARD_GEOMETRY_SOURCE.panel.boardOnlyFootprints.filter((h) => inMainBox(h.x, h.y))
    .map((h): Part => ({ ref: h.ref, pose: { x: h.x, y: h.y, rotation: 0, side: "top" }, file: footprintFilePath(h.footprint, FP_DIR, PROJECT_FOOTPRINT_LIBRARIES) })),
]
/**
 * Top-face bodies: every top-face part but the pots and the board hardware (a mounting hole or a mouse-bite tab has no
 * body above the board; its copper is among the pads).
 */
const HARDWARE: ReadonlySet<string> = new Set(BOARD_GEOMETRY_SOURCE.panel.boardOnlyFootprints.map((h) => h.ref))
const isPot = (ref: string): boolean => /^RV\d+$/.test(ref)
const fabOf = (p: Part) => readFootprintGeometry(p.file)
/** A part's axis: its footprint's F.Fab circles' common centre (the pot shaft, the button stem). */
function axisOf(p: Part): Point {
  const [c, ...rest] = fabOf(p).fabCircles
  if (c === undefined) throw new Error(`control-clearances.ts: ${p.ref} draws no F.Fab circle, so it states no axis`)
  for (const o of rest) if (Math.hypot(o.cx - c.cx, o.cy - c.cy) > 1e-9) throw new Error(`control-clearances.ts: ${p.ref}'s F.Fab circles are not concentric`)
  return placeLocal(p.pose, { x: c.cx, y: c.cy })
}
const bodyOf = (p: Part): Copper => rectCopper(placeRect(p.pose, fabOf(p).fabBounds))
const near = (a: Copper, b: Copper): boolean => rectGap(a.box, b.box) <= CAP
const gap = (a: Copper, b: Copper): number => { const r = rectGap(a.box, b.box); return r > CAP ? r : copperGap(a, b) }

/**
 * Every margin of the control positions as the layout data places them, least first. `poses` replaces a part's pose by
 * reference (a candidate move, or a negative control); a reference the layout data does not place refuses.
 */
export function controlClearances(poses: Readonly<Record<string, Pose>> = {}): readonly Margin[] {
  for (const ref of Object.keys(poses)) if (!LAYOUT_PARTS.some((p) => p.ref === ref)) throw new Error(`control-clearances.ts: no part ${ref} in the layout data to move`)
  const parts = LAYOUT_PARTS.map((p) => ({ ...p, pose: poses[p.ref] ?? p.pose }))
  const pots = parts.filter((p) => isPot(p.ref))
  if (pots.length !== 6) throw new Error(`control-clearances.ts: ${pots.length} control pots among the anchors, not six`)
  const padsOf = new Map(parts.map((p) => [p.ref, placedPads(p.ref, p.file, p.pose)] as const))
  const pads = (ref: string): readonly PlacedPad[] => need(padsOf.get(ref), `${ref}'s pads`)
  const otherPads: readonly PlacedPad[] = parts.filter((p) => !isPot(p.ref)).flatMap((p) => pads(p.ref))
  const socketBodies = (["J1", "J2"] as const).map((ref) => ({ ref, body: bodyOf(need(parts.find((p) => p.ref === ref), ref)) }))
  const topBodies = parts.filter((p) => p.pose.side === "top" && !isPot(p.ref) && !HARDWARE.has(p.ref))
  /** The button on a pot's axis: the position's other fit, read from the poses rather than transcribed. */
  const ownButton = (pot: Part): string => {
    const a = axisOf(pot)
    const on = parts.filter((p) => /^SW\d+$/.test(p.ref) && p.pose.side === "top").filter((b) => { const q = axisOf(b); return Math.hypot(q.x - a.x, q.y - a.y) < 1e-6 })
    if (on.length !== 1) throw new Error(`control-clearances.ts: ${on.length} buttons on ${pot.ref}'s axis, not one`)
    return need(on[0], `${pot.ref}'s button`).ref
  }
  const out: Margin[] = []
  // the parts G331 moved or turned (J1, J2, SW1-SW6) against every other part's pads, each pair once
  for (const a of otherPads.filter((p) => MOVED_BY_G331.has(p.ref))) {
    for (const b of otherPads) {
      if (a.ref === b.ref || (MOVED_BY_G331.has(b.ref) && b.ref < a.ref) || !near(a.copper, b.copper)) continue
      out.push({ value: copperGap(a.copper, b.copper) - CLEARANCE, what: `copper ${a.ref} pad ${a.pad} to ${b.ref} pad ${b.pad}`, kind: "copper" })
    }
  }
  out.push(...knobMargins(pots.map((p) => ({ ref: p.ref, at: axisOf(p) }))))
  for (const pot of pots) {
    const own = ownButton(pot)
    for (const a of pads(pot.ref)) {
      for (const b of otherPads) if (near(a.copper, b.copper)) out.push({ value: copperGap(a.copper, b.copper) - CLEARANCE, what: `copper ${pot.ref} ${a.pad} to ${b.ref} pad ${b.pad}`, kind: "copper" })
      out.push({ value: outlineGap(a.copper, MAIN_OUTLINE, `${pot.ref} ${a.pad}`) - EDGE, what: `copper ${pot.ref} ${a.pad} to the board edge`, kind: "edge" })
      for (const s of socketBodies) out.push({ value: gap(a.copper, s.body) - TOL, what: `${pot.ref} ${a.pad} (underside tail) to ${s.ref}'s socket body, less ${TOL}`, kind: "underside" })
    }
    const body = bodyOf(pot)
    for (const b of otherPads) if (b.ref !== own && near(body, b.copper)) out.push({ value: gap(body, b.copper) - TOL, what: `${pot.ref} body to ${b.ref} pad ${b.pad}, less ${TOL}`, kind: "body-pad" })
    for (const t of topBodies) {
      const tb = bodyOf(t)
      if (t.ref !== own && near(body, tb)) out.push({ value: gap(body, tb) - TOL, what: `${pot.ref} body to ${t.ref}'s body, less ${TOL}`, kind: "body-body" })
    }
  }
  // pot against pot: copper, bodies, a body against the other's pads
  pots.forEach((A, i) => pots.slice(i + 1).forEach((B) => {
    for (const a of pads(A.ref)) for (const b of pads(B.ref)) if (near(a.copper, b.copper)) out.push({ value: copperGap(a.copper, b.copper) - CLEARANCE, what: `copper ${A.ref} ${a.pad} to ${B.ref} ${b.pad}`, kind: "copper" })
    out.push({ value: gap(bodyOf(A), bodyOf(B)) - TOL, what: `${A.ref} body to ${B.ref} body, less ${TOL}`, kind: "body-body" })
    for (const [X, Y] of [[A, B], [B, A]] as const) for (const p of pads(Y.ref)) if (near(bodyOf(X), p.copper)) out.push({ value: gap(bodyOf(X), p.copper) - TOL, what: `${X.ref} body to ${Y.ref} ${p.pad}, less ${TOL}`, kind: "body-pad" })
  }))
  for (const m of out) if (!Number.isFinite(m.value)) throw new Error(`control-clearances.ts: "${m.what}" measured ${m.value}; a check that cannot be computed is not passed`)
  return out.sort((a, b) => a.value - b.value)
}

/** Knobs on the pot shafts: at least 4 apart (MC:286), at least 10 from a footswitch nut (MC:287). */
function knobMargins(knobs: readonly { readonly ref: string; readonly at: Point }[]): Margin[] {
  let knobGap = Infinity
  let knobPair = ""
  knobs.forEach((a, i) => knobs.slice(i + 1).forEach((b) => { const g = Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y) - KNOB.diameter; if (g < knobGap) { knobGap = g; knobPair = `${a.ref}-${b.ref}` } }))
  let nutGap = Infinity
  let nutPair = ""
  for (const k of knobs) for (const f of LAYOUT_B_ANCHORS.filter((a) => FOOTSWITCH_AXES.includes(a.ref))) {
    const g = Math.hypot(k.at.x - f.x, k.at.y - f.y) - KNOB.diameter / 2 - NUT_D / 2
    if (g < nutGap) { nutGap = g; nutPair = `${k.ref} knob to the nut at (${f.x}, ${f.y})` }
  }
  return [
    { value: knobGap - KNOB.gapMin, what: `knob gap ${knobPair}, less ${KNOB.gapMin}`, kind: "knob" },
    { value: nutGap - KNOB.nutMin, what: `${nutPair}, less ${KNOB.nutMin}`, kind: "knob" },
  ]
}
