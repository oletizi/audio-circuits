/**
 * The anchors every h7 Seed stack module board shares (plan 4 Task 4, decisions 2 and 5;
 * docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md): the bus header's two ESQ parts and the four M3 standoff
 * holes, posed once in the stack frame (`./frame.ts`) and carried into each board's own KiCad frame by `toBoardFrame`.
 *
 * THE BOARDS ARE NOT ONE SIZE (owner, G358): each is sized to its own parts and shares only this interface, the header
 * and the four holes, so every board is MODULE_WIDTH wide with its top edge in one place, and its depth its own (at
 * least LOW_HOLE_Y + HOLE_INSET). The low pair of holes sits at a depth every board reaches (the owner's choice, G358).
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
import { outline, toBoardFrame, toStackFrame, type Facing } from "./frame.ts"
import type { AnchorPose, QuarterTurn } from "../../../tools/pcb/board-geometry.ts"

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
 * The columns from the first part's column 1 to the second part's (its header column 21). Derived: the least whole
 * number of 2.54 columns at which the two bodies do not overlap. At 20 they overlap by the 0.51 F-226 adds to every body;
 * at 21 they stand 2.03 apart. Kept on the 2.54 grid so the extender and the rig read the header as one 0.1 in field.
 */
export function partSpacingColumns(): number {
  const first = BUS_HEADER_PARTS[0].columns
  for (let n = first; n <= first + 2; n++) if (bodyGap(n) > 0) return n
  throw new Error(`anchors: no spacing of ${first} to ${first + 2} columns keeps the two ESQ bodies apart (F-226 body length); the header is not packed by guessing`)
}

/** The gap between the two bodies when the second part's column 1 is `n` columns past the first's (negative: overlap). */
export function bodyGap(n: number): number {
  const [first, second] = BUS_HEADER_PARTS
  // how far a body reaches past its own end column
  const reach = (columns: number): number => (ESQ_BODY_LENGTH.value(columns) - (columns - 1) * COLUMN_PITCH) / 2
  return round(n * COLUMN_PITCH - (first.columns - 1) * COLUMN_PITCH - reach(first.columns) - reach(second.columns))
}

/**
 * Controller ruling: the header lies along the board's top edge, its body's centre line this far in from the edge, the
 * bench's hole inset (CR-BENCH-MOUNTING), so the header and the two top holes share one line. The top edge, not the
 * bottom: the released panel's lowest parts (the footswitches and LEDs, `arrangement.ts`, y 104) reach into a strip along
 * the bottom edge, and its highest (MIDI and USB, y 27.5) stand 11 below the top strip; the controls board is set aside
 * (G356), so that is a reason for the choice, not a check that it clears.
 */
export const HEADER_EDGE_INSET: Cited<number> = {
  value: 5.0,
  source: "controller ruling: the header's body centre line 5.0 in from the top edge, the bench's hole inset (CR-BENCH-MOUNTING); the top edge, clear of the panel's lowest row of parts (arrangement.ts y 104)",
}

/** Controller ruling: each standoff hole's centre 5.0 in from both edges at its corner, the bench's CR-BENCH-MOUNTING. */
export const HOLE_INSET: Cited<number> = { value: 5.0, source: "controller ruling: the bench board's CR-BENCH-MOUNTING inset (circuits/h7-seed-bench/layout/board-geometry.ts MOUNTING_HOLE_INSET), from the side edges" }

/**
 * Controller ruling (G358): every module board's width. The header's courtyard runs 102.6 (KiCad's stand-in footprints
 * at the 21-column spacing); 108 leaves 2.7 each side, past the fab's 0.5 edge clearance with the panel criteria's 1.0
 * mechanical tolerance to spare. Centred on the panel, as the header is.
 */
export const MODULE_WIDTH: Cited<number> = { value: 108, source: "controller ruling (G358): the header's 102.6 courtyard plus 2.7 each side" }

/**
 * Controller ruling (G358): the top pair's centres this far below the top edge, just below the header's two ends. The
 * header's courtyard ends 8.04 below the edge; the washer keep-out's 3.5 radius and G315's 2.0 put a centre at 13.54 or
 * lower, rounded to 14.0.
 */
export const TOP_HOLE_Y: Cited<number> = { value: 14.0, source: "controller ruling (G358): below the header's courtyard (8.04) by G315's 2.0 plus the washer's 3.5 radius, rounded up" }

/** The owner's G358: the low pair at a common depth of about 40 mm, which every board reaches. */
export const LOW_HOLE_Y: Cited<number> = { value: 40.0, source: "owner, G358: \"two more at a common depth of about 40 mm\"" }

/** The least depth a module board may have: the low pair plus the side inset. */
export const MIN_DEPTH = LOW_HOLE_Y.value + HOLE_INSET.value

/** The board-only hole footprint: KiCad's `MountingHole_3.2mm_M3`, from the bench's project library, a byte-for-byte copy. */
export const MOUNTING_HOLE_FOOTPRINT = "h7_seed_bench:MountingHole_3.2mm_M3"

/** G312: the washer's 7.0 mm outside diameter (docs/standards/pcbway-fab-rules.md, "Mounting holes"); an M3 spacer's 5.5 hex is inside it. */
export const WASHER_KEEPOUT_DIAMETER = 7.0

/** Each module board's facing: the KiCad front away from the panel. */
export const MODULE_FACING: Facing = "back-to-panel"

/** The outline every board shares, with the approved panel criteria's margins (decision 1). */
/**
 * The frame every module board's own frame is taken from: MODULE_WIDTH wide, centred in the panel's envelope, its top
 * where the envelope's is. Its height is the envelope's, the most any board may reach; each board's own depth is in
 * `board-geometry.ts` and is never more.
 */
export function stackOutline(): ReturnType<typeof outline> {
  if (OUTLINE.length === 0) {
    const rules = loadRules()
    const envelope = outline(rules.apertureMargin.value, rules.backEdgeMargin.value, PANEL_ARRANGEMENT.hp)
    const width = MODULE_WIDTH.value
    if (width > envelope.width) throw new Error(`anchors: a ${width} module board is wider than the ${envelope.width} the panel allows`)
    OUTLINE.push({ width, height: envelope.height, origin: { x: round(envelope.origin.x + (envelope.width - width) / 2), y: envelope.origin.y } })
  }
  const [o] = OUTLINE
  if (o === undefined) throw new Error("anchors: the outline was not computed")
  return o
}

/** The released panel criteria do not change in a run, and every pin's point reads the outline. */
const OUTLINE: ReturnType<typeof outline>[] = []

/** The first column's x in the stack frame: the whole pad span centred on the board's width. */
function firstColumnX(): number {
  const board = stackOutline()
  const last = BUS_HEADER_PARTS[1].columns - 1 + partSpacingColumns()
  return round(board.origin.x + (board.width - last * COLUMN_PITCH) / 2)
}

/** The odd row's y in the stack frame (the even row is one pitch nearer the top edge). */
function oddRowY(): number {
  return round(stackOutline().origin.y + HEADER_EDGE_INSET.value + COLUMN_PITCH / 2)
}

/** Where one pin of one header part sits in the stack frame, by the part's own pin number. */
export function partPinStackPoint(part: number, pin: number): Point {
  if (part !== 1 && part !== 2) throw new Error(`anchors: the header has parts 1 and 2 (BUS_HEADER_PARTS), not ${part}`)
  const columns = BUS_HEADER_PARTS[part - 1].columns
  if (!Number.isInteger(pin) || pin < 1 || pin > 2 * columns) throw new Error(`anchors: part ${part} has pins 1 to ${2 * columns}, not ${pin}`)
  const column = Math.ceil(pin / 2) - 1 + (part === 2 ? partSpacingColumns() : 0)
  return { x: round(firstColumnX() + column * COLUMN_PITCH), y: round(oddRowY() - (pin % 2 === 0 ? COLUMN_PITCH : 0)) }
}

/** Where a bus pin (`BUS_PINS` numbering) sits in the stack frame. */
export const busPinStackPoint = (busPin: number): Point => {
  const at = busPinPlacement(busPin)
  return partPinStackPoint(at.part, at.pin)
}

/**
 * The header parts' poses in a module board's own frame: pin 1 at the part's pin-1 point, rotation 270, so the
 * footprint's columns (its +y) run to the board frame's -x, which is the stack frame's +x on a mirrored board.
 */
export const HEADER_ROTATION: QuarterTurn = 270

export function busHeaderPose(refs: readonly [string, string] = ["J38", "J39"]): readonly AnchorPose[] {
  const board = stackOutline()
  return refs.map((ref, i) => ({ ref, ...toBoardFrame(partPinStackPoint(i + 1, 1), board, MODULE_FACING), rotation: HEADER_ROTATION, side: "top" as const }))
}

/** The four standoff holes in the stack frame, corner order top-left, top-right, bottom-right, bottom-left. */
export function standoffHoles(): readonly { readonly ref: string; readonly at: Point; readonly corner: string }[] {
  const b = stackOutline()
  const i = HOLE_INSET.value
  const at = (x: number, y: number): Point => ({ x: round(b.origin.x + x), y: round(b.origin.y + y) })
  return [
    { ref: "MH1", at: at(i, TOP_HOLE_Y.value), corner: "top-left" },
    { ref: "MH2", at: at(b.width - i, TOP_HOLE_Y.value), corner: "top-right" },
    { ref: "MH3", at: at(b.width - i, LOW_HOLE_Y.value), corner: "low right" },
    { ref: "MH4", at: at(i, LOW_HOLE_Y.value), corner: "low left" },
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
    const p = toStackFrame({ x: round(x), y: round(y) }, stackOutline(), MODULE_FACING)
    out.set(Number(pad.atoms[0]), p)
  }
  return out
}

const round = (v: number): number => Math.round(v * 1e6) / 1e6
