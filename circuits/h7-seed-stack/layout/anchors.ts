/**
 * The anchors every h7 Seed stack module board shares (plan 4 Task 4, decisions 2 and 5;
 * docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md): the bus header's two ESQ parts and the four M3 standoff
 * holes, posed once in the stack frame (`./frame.ts`) and carried into each board's own KiCad frame by `toBoardFrame`.
 *
 * THE BOARDS ARE NOT ONE SIZE (owner, G358): each is sized to its own parts and shares only this interface, the header
 * and the four holes. THE HEADER IS ARRANGED ON THE DIAGONAL (owner, G361; docs/h7-seed-stack/header-arrangement/): seen
 * as KiCad draws a module board (its front, away from the panel), J38, the audio socket, lies along the west edge at the
 * north, and J39, the digital socket, along a line parallel to it that reaches the south. So every board shares its west
 * edge and its top edge, and its width and depth are its own (`board-geometry.ts`), never less than the header and the
 * holes need (`MIN_WIDTH`, `MIN_DEPTH`).
 *
 * THE CONTROLS BOARD IS SET ASIDE (owner, G356), so these poses are chosen for the six module boards alone (plan 4's
 * G356 amendment). When the controls board is taken up again it is laid out around them, or they move on all six boards
 * and the six go back to the owner. `docs/h7-seed-stack/decisions.md`, "Anchors", records the rulings and their cost.
 *
 * THE FACES. Every module board's KiCad front (F.Cu, where `pcb-update` puts its parts) faces away from the panel
 * ("back-to-panel", `./frame.ts`): the ESQ socket body stands there beside the parts, and its tails leave the KiCad back
 * into the board in front. So each header part is a top-side anchor, and the board frame is the stack frame mirrored in x.
 */
import fs from "node:fs"
import { BUS_HEADER_PARTS, busPinPlacement } from "../bus.ts"
import { PANEL_ARRANGEMENT } from "../panel/arrangement.ts"
import type { Cited } from "../panel/case.ts"
import type { Point } from "../panel/geometry.ts"
import { child, children, parseSexpr } from "../../../lib/kicad/sexpr.ts"
import { footprintFilePath } from "../../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../../lib/kicad/install.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../footprint-library.ts"
import { toBoard } from "../../../tools/pcb/pour-geometry.ts"
import { loadRules } from "../../../tools/stack/panel-rules.ts"
import { outline, toStackFrame, type Facing } from "./frame.ts"
import type { AnchorPose, QuarterTurn } from "../../../tools/pcb/board-geometry.ts"

const round = (v: number): number => Math.round(v * 1e6) / 1e6

const F226 = "samtec-f226 (docs/h7-seed-stack/panel/sources/README.md): Samtec ESW/ESQ sheet F-226 Rev 16JUN26"

/** The header's column and row pitch, F-226's "(2.54) .100 TYP". */
export const COLUMN_PITCH = 2.54

/** The ESQ body's length along its columns, F-226: "(2.54) .100 X No. of Positions + (0.51) .020". */
export const ESQ_BODY_LENGTH: Cited<(positions: number) => number> = {
  value: (positions: number) => round(COLUMN_PITCH * positions + 0.51),
  source: `${F226}, the body length dimension "(2.54) .100 X No. of Positions + (0.51) .020"`,
}

/** The ESQ -D body's width across its two rows, F-226's "(4.95) .195" beside "-D". */
export const ESQ_BODY_WIDTH: Cited<number> = { value: 4.95, source: `${F226}, the row figure "-D (4.95) .195"` }

/**
 * Controller ruling: each header part's courtyard this far in from the board edges it lies along: the fab's 0.5 edge
 * clearance with the panel criteria's 1.0 mechanical tolerance, as the G358 width ruling gave each side.
 */
export const HEADER_EDGE_INSET: Cited<number> = {
  value: 1.5,
  source: "controller ruling: the fab's 0.5 edge clearance plus the approved panel criteria's 1.0 mechanical tolerance (the G358 width ruling's margin)",
}

/**
 * The columns from J38's pin column to J39's, across the board (20 x 2.54 = 50.8), on the 2.54 grid so the two parts read
 * as one 0.1 in field. PROPOSED by the Task 5 criteria drafter (round 8), for the controller to lock: the spacing at which
 * the six boards' ZONED fit has the least total area (integration/circuits/h7-seed-stack-zone-fit.test.ts packing; the
 * sweep over 13 to 23 columns is placement-rules.json board_sizes.socket_spacing). It replaced the provisional 16 from
 * the one-zone measurement, which is a lower bound: at 16 the power board's VMID buffer has no room on the audio side and
 * the audio boards do not pack up to the rails. ROUND 9: the committed search (docs/h7-seed-stack/header-arrangement/round-8/,
 * results/table.md), widened and at one resolution, puts the least total at 19 under round 8's zones and at 20 with the
 * audio boards held west of J39's binding line. ROUND 11: THE OWNER'S, G362 (docs/known-gaps.md), who chose "~11 mm,
 * 20 cols (Recommended)": the sockets 20 columns apart, every audio-board zone west of J39's binding line.
 */
export const PART_SPACING_COLUMNS: Cited<number> = {
  value: 20,
  source: "the owner, G362: \"~11 mm, 20 cols (Recommended)\" (proposed by the Task 5 criteria drafter in round 8 from the zoned fit over 19 to 26 columns under three readings, placement-rules.json board_sizes.socket_spacing)",
}

/** The header's footprint courtyard about pin 1, read from the KiCad library's PinSocket_2xNN_P2.54mm_Vertical (rotation 0: columns run +y, the even row at -x). */
const COURTYARD = { west: 4.31, east: 1.77, north: 1.77, beyondLastColumn: 1.77 } as const

/** Each part's pin 1 in a module board's own frame (rotation 0), the same on every board. */
function partOrigin(part: number): Point {
  if (part !== 1 && part !== 2) throw new Error(`anchors: the header has parts 1 and 2 (BUS_HEADER_PARTS), not ${part}`)
  const x = HEADER_EDGE_INSET.value + COURTYARD.west + (part === 2 ? PART_SPACING_COLUMNS.value * COLUMN_PITCH : 0)
  return { x: round(x), y: round(HEADER_EDGE_INSET.value + COURTYARD.north) }
}

/** A part's courtyard in a module board's own frame: [x0, y0, x1, y1]. */
export function partCourtyard(part: number): readonly [number, number, number, number] {
  const o = partOrigin(part)
  const columns = BUS_HEADER_PARTS[part - 1]?.columns ?? 0
  return [round(o.x - COURTYARD.west), round(o.y - COURTYARD.north), round(o.x + COURTYARD.east), round(o.y + (columns - 1) * COLUMN_PITCH + COURTYARD.beyondLastColumn)]
}

/** Controller ruling: each standoff hole's centre 5.0 in from the edge at its corner where an edge binds it, the bench's CR-BENCH-MOUNTING. */
export const HOLE_INSET: Cited<number> = { value: 5.0, source: "controller ruling: the bench board's CR-BENCH-MOUNTING inset (circuits/h7-seed-bench/layout/board-geometry.ts MOUNTING_HOLE_INSET)" }

/** The owner's G358 top pair, kept at 14.0 (the G358 ruling's figure) now that no header runs along the top edge. */
export const TOP_HOLE_Y: Cited<number> = { value: 14.0, source: "controller ruling (G358), kept under G361: the top pair at 14.0" }

/** The owner's G358: the low pair at a common depth of about 40 mm, which every board reaches. */
export const LOW_HOLE_Y: Cited<number> = { value: 40.0, source: "owner, G358: \"two more at a common depth of about 40 mm\"" }

/** The board-only hole footprint: KiCad's `MountingHole_3.2mm_M3`, from the bench's project library, a byte-for-byte copy. */
export const MOUNTING_HOLE_FOOTPRINT = "h7_seed_bench:MountingHole_3.2mm_M3"

/** G312: the washer's 7.0 mm outside diameter (docs/standards/pcbway-fab-rules.md, "Mounting holes"); an M3 spacer's 5.5 hex is inside it. */
export const WASHER_KEEPOUT_DIAMETER = 7.0

/**
 * The 2.0 kept between a courtyard and a washer keep-out: derived at G315's 2.0, kept under G369. G369 replaced G315's
 * 2 mm part spacing on these boards (courtyards may touch, never overlap) and kept the anchors, so the holes stay where
 * this figure put them, 2.0 clear of the sockets' courtyards.
 */
const HOLE_COURTYARD_GAP = 2.0

/**
 * Controller ruling (G361): the holes' columns, between the two sockets: the west pair the washer radius and G315's 2.0
 * east of J38's courtyard, rounded up to 0.5; the east pair the same west of J39's, rounded down (derived at G315's 2.0,
 * kept under G369). The drawing the owner chose put them there.
 */
export function holeColumns(): { readonly west: number; readonly east: number } {
  const reach = WASHER_KEEPOUT_DIAMETER / 2 + HOLE_COURTYARD_GAP
  const west = Math.ceil((partCourtyard(1)[2] + reach) * 2) / 2
  const east = Math.floor((partCourtyard(2)[0] - reach) * 2) / 2
  if (east - west < WASHER_KEEPOUT_DIAMETER + HOLE_COURTYARD_GAP) {
    throw new Error(`anchors: the holes' columns ${west} and ${east} leave no room for two washer keep-outs between the sockets; widen PART_SPACING_COLUMNS or move the holes, not by guessing`)
  }
  return { west, east }
}

/** The least width a module board may have: J39's courtyard and the edge inset past it. */
export const MIN_WIDTH = round(partCourtyard(2)[2] + HEADER_EDGE_INSET.value)

/** The least depth a module board may have: J39's courtyard and the edge inset past it, and never above the low holes. */
export const MIN_DEPTH = round(Math.max(partCourtyard(2)[3] + HEADER_EDGE_INSET.value, LOW_HOLE_Y.value + HOLE_INSET.value))

/** Each module board's facing: the KiCad front away from the panel. */
export const MODULE_FACING: Facing = "back-to-panel"

/** The panel's envelope: the most any board may reach (decision 1). */
export function stackEnvelope(): ReturnType<typeof outline> {
  if (ENVELOPE.length === 0) {
    const rules = loadRules()
    ENVELOPE.push(outline(rules.apertureMargin.value, rules.backEdgeMargin.value, PANEL_ARRANGEMENT.hp))
  }
  const [o] = ENVELOPE
  if (o === undefined) throw new Error("anchors: the envelope was not computed")
  return o
}

/** The released panel criteria do not change in a run. */
const ENVELOPE: ReturnType<typeof outline>[] = []

/**
 * A module board's outline in the stack frame. Controller ruling (G361): the boards' shared west edge (KiCad's view)
 * is the envelope's edge on that side, so a board may widen to the whole envelope. On a back-to-panel board KiCad's west
 * is the stack frame's east, so every board's right edge, seen from the front, is the envelope's.
 */
export function boardOutline(width: number): ReturnType<typeof outline> {
  const e = stackEnvelope()
  if (width < MIN_WIDTH || width > e.width) throw new Error(`anchors: a module board ${width} wide is outside ${MIN_WIDTH} (the header) to ${e.width} (the envelope)`)
  return { width, height: e.height, origin: { x: round(e.origin.x + e.width - width), y: e.origin.y } }
}

/** Where one pin of one header part sits in a module board's own frame, by the part's own pin number: the same on every board. */
export function partPinBoardPoint(part: number, pin: number): Point {
  const spec = BUS_HEADER_PARTS[part - 1]
  if (spec === undefined) throw new Error(`anchors: the header has parts 1 and 2 (BUS_HEADER_PARTS), not ${part}`)
  if (!Number.isInteger(pin) || pin < 1 || pin > 2 * spec.columns) throw new Error(`anchors: part ${part} has pins 1 to ${2 * spec.columns}, not ${pin}`)
  const o = partOrigin(part)
  return { x: round(o.x - (pin % 2 === 0 ? COLUMN_PITCH : 0)), y: round(o.y + (Math.ceil(pin / 2) - 1) * COLUMN_PITCH) }
}

/** Where one pin sits in the stack frame: the same on every board, whatever its width, since the boards share KiCad's west edge. */
export function partPinStackPoint(part: number, pin: number): Point {
  const any = boardOutline(MIN_WIDTH)
  return toStackFrame(partPinBoardPoint(part, pin), any, MODULE_FACING)
}

/** Where a bus pin (`BUS_PINS` numbering) sits in the stack frame. */
export const busPinStackPoint = (busPin: number): Point => {
  const at = busPinPlacement(busPin)
  return partPinStackPoint(at.part, at.pin)
}

/**
 * The header parts' rotation in a board's own frame: 0, the library's, columns running south from pin 1. Controller
 * ruling (G361): both parts' column 1 at the north, so J38's audio inputs (its columns 1-6) sit across from J39's slow
 * nets (VREF_A, POS, FSW) and J38's supplies (columns 13-14) across from J39's switched supplies (V_LED, V_MIDI), not
 * its audio pins; with column 1 at the south, J38's inputs would sit across from V_LED and V_MIDI.
 */
export const HEADER_ROTATION: QuarterTurn = 0

export function busHeaderPose(refs: readonly [string, string] = ["J38", "J39"]): readonly AnchorPose[] {
  return refs.map((ref, i) => ({ ref, ...partPinBoardPoint(i + 1, 1), rotation: HEADER_ROTATION, side: "top" as const }))
}

/** The four standoff holes in a module board's own frame, corner order (KiCad's view) top-west, top-east, low east, low west. */
export function standoffHoles(): readonly { readonly ref: string; readonly at: Point; readonly corner: string }[] {
  const c = holeColumns()
  return [
    { ref: "MH1", at: { x: c.west, y: TOP_HOLE_Y.value }, corner: "top-west" },
    { ref: "MH2", at: { x: c.east, y: TOP_HOLE_Y.value }, corner: "top-east" },
    { ref: "MH3", at: { x: c.east, y: LOW_HOLE_Y.value }, corner: "low east" },
    { ref: "MH4", at: { x: c.west, y: LOW_HOLE_Y.value }, corner: "low west" },
  ]
}

/**
 * Every pad of a placed header part, from the KiCad footprint file's own pad positions turned by its pose, back in the
 * stack frame: what a board built to `busHeaderPose` actually puts where. Tests compare it with `partPinStackPoint`.
 */
export function placedPartPads(part: number, pose: AnchorPose): ReadonlyMap<number, Point> {
  const spec = BUS_HEADER_PARTS[part - 1]
  const file = footprintFilePath(spec.footprint, defaultFootprintDir(defaultKicadCli()), PROJECT_FOOTPRINT_LIBRARIES)
  const out = new Map<number, Point>()
  for (const pad of children(parseSexpr(fs.readFileSync(file, "utf8")), "pad")) {
    const at = child(pad, "at")?.atoms ?? []
    const [x, y] = toBoard([Number(at[0]), Number(at[1])], [pose.x, pose.y], pose.rotation)
    const p = toStackFrame({ x: round(x), y: round(y) }, boardOutline(MIN_WIDTH), MODULE_FACING)
    out.set(Number(pad.atoms[0]), p)
  }
  return out
}
