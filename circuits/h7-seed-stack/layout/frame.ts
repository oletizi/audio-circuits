/**
 * The frame every h7 Seed stack board shares (plan 4 Task 1, decisions 1, 3, 4 and 5;
 * docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md): the outline, where it sits behind the panel, the
 * board-to-board pitch and the standoff that sets it, the height a part may reach toward the next board, and the
 * standoff holes. Every figure is cited, derived from cited figures, or named as a controller ruling.
 *
 * THE STACK FRAME is the panel's (`../panel/case.ts`): the stack seen from the front, origin at the panel's top-left
 * corner, x right, y down, mm. A board's own KiCad frame is that frame shifted to the board's top-left corner, and,
 * for a board whose KiCad front (F.Cu) faces away from the panel, mirrored in x: KiCad draws a board from its front, so a
 * board turned to face backwards is seen from behind. `toBoardFrame` makes that turn explicit, so a pose shared by every
 * board is written once, in the stack frame, and never copied between boards' own frames by hand.
 *
 * THE FACES. Each board's ESQ socket body stands on its back face (the face away from the panel) and its tails leave its
 * front face into the socket of the board in front (Samtec F-226: "PC/104 J1/P1 'Stackthrough' Connectors"). Parts sit on
 * the back face, beside the socket body, facing the next board's front face, which carries only its THT leads and the
 * socket tails. The controls board is the exception: its panel parts face the panel, on its front, and its socket body is
 * on its back like every other board's.
 */
import { PANEL_ARRANGEMENT } from "../panel/arrangement.ts"
import { PANEL_CASE } from "../panel/case.ts"
import type { Cited } from "../panel/case.ts"
import type { Point } from "../panel/geometry.ts"

const F226 = "samtec-f226 (docs/h7-seed-stack/panel/sources/README.md): Samtec ESW/ESQ sheet F-226 Rev 16JUN26"

/** The ESQ -14 lead style's two dimensions and the insertion depth, as F-226 prints them; the figure shows B from the seating plane up to the socket's top and A from the seating plane down to the tail's tip. */
export const ESQ_14 = {
  body: { value: 11.05, source: `${F226}, LEAD STYLE table row "– 14 | – 39 | (12.19) .480 | (11.05) .435", column B` },
  tail: { value: 12.19, source: `${F226}, the same row, column A` },
  insertion: { value: { min: 3.68, max: 6.35 }, source: `${F226}, SPECIFICATIONS: "Insertion Depth: (3.68 mm) .145\\" to (6.35 mm) .250\\""` },
  tailSquare: { value: 0.64, source: `${F226}, figure: ESQ tail "(0.64) .025 SQ"` },
} as const satisfies Record<string, Cited<unknown>>

export const BOARD_THICKNESS: Cited<number> = { value: 1.6, source: "the fab standard's 1.6, as the bench board's CR-BENCH-FRAME (circuits/h7-seed-bench/layout/layout-data.ts)" }

/**
 * The standoff between two boards, from one board's back face to the next one's front. Controller ruling: 16, an M3
 * spacer length sold as standard, inside the range the ESQ allows (`pitchRange`); PC/104's 0.6 in (15.24) spacer would
 * seat the tail 6.43 deep, past F-226's 6.35.
 */
export const STANDOFF: Cited<number> = {
  value: 16.0,
  source: "controller ruling: a standard M3 spacer length inside the ESQ -14's seating range (pitchRange); the owner may override",
}

/**
 * The longest a THT lead may stand off a board's front face once trimmed. Controller ruling, stated in the build notes:
 * leads are trimmed to 2.0, so the board in front keeps its clearance. Not from a source.
 */
export const LEAD_PROTRUSION: Cited<number> = { value: 2.0, source: "controller ruling: THT leads trimmed to 2.0 at most on every board's front face (build notes)" }

/** The clearance kept between a part's top and the next board's lead tips. Controller ruling, the panel criteria's 1.0 (backGap). */
export const PART_CLEARANCE: Cited<number> = { value: 1.0, source: "controller ruling: the approved panel criteria's backGap, 1.0 (drafted/h7-seed-stack/panel/panel-rules.json)" }

/** The board-to-board pitches the ESQ -14 seats at: A + B less the insertion depth, front face to front face. */
export function pitchRange(): { readonly min: number; readonly max: number } {
  const sum = ESQ_14.tail.value + ESQ_14.body.value
  return { min: round(sum - ESQ_14.insertion.value.max), max: round(sum - ESQ_14.insertion.value.min) }
}

/** The pitch the standoff sets, refused when the ESQ cannot seat at it. */
export function pitch(standoff: number = STANDOFF.value): number {
  const p = round(standoff + BOARD_THICKNESS.value)
  const r = pitchRange()
  if (p < r.min || p > r.max) {
    throw new Error(`frame: a ${standoff} standoff gives a ${p} pitch, outside the ${r.min}..${r.max} the ESQ -14 seats at (F-226: A + B less an insertion of 3.68..6.35); choose a standoff inside it`)
  }
  return p
}

/** How deep the tail seats at a pitch. */
export const insertionAt = (p: number): number => round(ESQ_14.tail.value + ESQ_14.body.value - p)

/** The tallest a part on a board's back face may stand: the standoff less the next board's lead protrusion and the clearance. */
export function heightLimit(standoff: number = STANDOFF.value): number {
  return round(standoff - LEAD_PROTRUSION.value - PART_CLEARANCE.value)
}

/**
 * The outline every board shares (decision 1): the rail aperture less the approved apertureMargin at each rail, and the
 * panel's width less the approved backEdgeMargin at each side, rounded down to 0.5.
 */
export function outline(apertureMargin: number, backEdgeMargin: number, hp: number = PANEL_ARRANGEMENT.hp): { readonly width: number; readonly height: number; readonly origin: Point } {
  const panelWidth = PANEL_CASE.widthForHp(hp)
  const width = Math.floor((panelWidth - 2 * backEdgeMargin) * 2) / 2
  const height = round(PANEL_CASE.railAperture.value - 2 * apertureMargin)
  return { width, height, origin: { x: round((panelWidth - width) / 2), y: round((PANEL_CASE.height.value - height) / 2) } }
}

export type Facing = "front-to-panel" | "back-to-panel"

/** A point in the stack frame, in a board's own KiCad frame: shifted to its corner, and mirrored in x when its KiCad front faces away from the panel. */
export function toBoardFrame(p: Point, board: { readonly origin: Point; readonly width: number }, facing: Facing): Point {
  const x = round(p.x - board.origin.x)
  return { x: facing === "front-to-panel" ? x : round(board.width - x), y: round(p.y - board.origin.y) }
}

/** The inverse of `toBoardFrame`. */
export function toStackFrame(p: Point, board: { readonly origin: Point; readonly width: number }, facing: Facing): Point {
  const x = facing === "front-to-panel" ? p.x : round(board.width - p.x)
  return { x: round(x + board.origin.x), y: round(p.y + board.origin.y) }
}

/**
 * The bus header's pose in the stack frame. It is placed clear of the controls board's locked panel parts (plan 4 Task 4)
 * and is refused until then, so nothing is laid out on a guessed position.
 */
export function busHeaderPose(): never {
  throw new Error("frame: the bus header's pose is set by plan 4 Task 4, clear of the controls board's locked panel parts; it is not defaulted")
}

const round = (v: number): number => Math.round(v * 1e6) / 1e6
