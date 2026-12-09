/**
 * THE BENCH BOARD'S SIZE (spec ruling 8; CR-BENCH-OUTLINE-SEARCH, h7 Seed bench board plan Task 10).
 *
 * The board fits orthogonally behind a Eurorack front panel (G335, G336). The panel faces the board's LEFT edge
 * (controller ruling R2), so the side parallel to the panel is the board's HEIGHT, fixed at `EURORACK_PANEL_SIDE_MM`;
 * the depth behind the panel is its WIDTH, which may not exceed `EURORACK_MAX_DEPTH_MM`.
 *
 * Task 10's size search steps the depth up in 5 mm from a lower bound (`outlineLowerBound`). Until that search sets
 * `OUTLINE_SIZE`, the size is that lower bound, for the criteria render only.
 *
 * THE METHOD (CR-BENCH-OUTLINE-SEARCH's implementation note, docs/h7-seed-bench/decisions.md). The search only steps
 * UP, so a bound that overstates the minimum loses the shortest board without a signal, while one that understates
 * costs only extra steps. Spec ruling 6 puts every fitted part on the top face but lets the board codec's unfitted
 * surface-mount footprints go on either face, by room, so their area is not necessarily top-face area. The bound is
 * the larger of two, each a necessary condition:
 * - the top-face-only parts' courtyards must fit the top face: `topOnlyArea / 108`;
 * - every part's courtyards must fit the two faces together: `(topOnlyArea + eitherFaceArea) / (2 x 108)`;
 * rounded up to the next 5 mm.
 *
 * WHICH PARTS ARE EITHER-FACE (`lowerBoundAreas`): a part of the codec path (`CODEC_PATH_IDS`, not fitted in the
 * `seed-default` variant, `../manifest.ts`) with no through-hole pad. The codec path's through-hole test pads stay
 * top-face parts. Every other part is top-face only; one found on the bottom face is refused. Board-only hardware
 * (the mounting holes) is not a part. The Seed's plan beyond its two sockets' courtyards is not counted: the rule
 * names courtyards, and that omission understates, the safe direction.
 *
 * The figure in `OUTLINE_SIZE.source` is a transcription; `tests/circuits/h7-seed-bench-geometry.test.ts` re-measures
 * it from the committed board's courtyards (KiCad's pcbnew, `tools/pcb/board-bodies.ts`) on every run and fails if
 * it moves.
 */
import fs from "node:fs"
import path from "node:path"
import type { GeometryPoint } from "../../../tools/pcb/board-geometry.ts"
import { declaredSizeBounds } from "../../../tools/pcb/zone-bounds.ts"
import { DESIGNATORS } from "../designators.ts"
import { CODEC_PATH_IDS } from "../manifest.ts"

/** The side parallel to the panel, between a Eurorack frame's rails (spec ruling 8, a controller ruling from secondary sources). */
export const EURORACK_PANEL_SIDE_MM = 108
/** The depth behind the panel may be up to 16 in (G336). */
export const EURORACK_MAX_DEPTH_MM = 406.4
/** The size search's depth step (CR-BENCH-OUTLINE-SEARCH). */
export const DEPTH_STEP_MM = 5

/** A polygon's area by the shoelace formula; a closing repeat of the first point adds nothing. */
function ringArea(ring: readonly GeometryPoint[]): number {
  let twice = 0
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    if (b !== undefined) twice += a.x * b.y - b.x * a.y
  })
  return Math.abs(twice) / 2
}

/**
 * A footprint's courtyard area, mm^2, from its rings as `tools/pcb/board-bodies.ts` reads them. Refuses anything but
 * one ring: a courtyard with a hole in it, or two islands, is not summed here by guessing which ring subtracts.
 */
export function courtyardArea(rings: readonly (readonly GeometryPoint[])[]): number {
  const [ring, ...rest] = rings
  if (ring === undefined || rest.length > 0) {
    throw new Error(
      `circuits/h7-seed-bench/layout/outline-size.ts: a courtyard of ${rings.length} rings; the lower bound sums one outer ring per footprint ` +
        "and does not guess how several combine. Give the footprint a single closed courtyard on its face, or extend this with a test.",
    )
  }
  return ringArea(ring)
}

/** A footprint as the lower bound reads it; `tools/pcb/board-bodies.ts`'s `BoardBody` is one. */
export interface BoundBody {
  readonly ref: string
  readonly side: "top" | "bottom"
  readonly boardOnly: boolean
  readonly courtyard: readonly (readonly GeometryPoint[])[]
  readonly pads: readonly { readonly through: boolean }[]
}

export interface BoundAreas {
  readonly topOnly: readonly string[]
  readonly eitherFace: readonly string[]
  readonly topOnlyArea: number
  readonly eitherFaceArea: number
}

const CODEC_PATH_REFS: ReadonlySet<string> = new Set(
  CODEC_PATH_IDS.map((id) => {
    const ref = DESIGNATORS[id]
    if (ref === undefined) throw new Error(`circuits/h7-seed-bench/layout/outline-size.ts: codec-path part ${id} has no designator (circuits/h7-seed-bench/designators.ts); every model part has one`)
    return ref
  }),
)

/** The board's parts split into top-face-only and either-face (spec ruling 6), with their summed courtyard areas. */
export function lowerBoundAreas(bodies: readonly BoundBody[]): BoundAreas {
  const topOnly: string[] = []
  const eitherFace: string[] = []
  let topOnlyArea = 0
  let eitherFaceArea = 0
  for (const b of bodies) {
    if (b.boardOnly) continue
    const either = CODEC_PATH_REFS.has(b.ref) && !b.pads.some((p) => p.through)
    if (!either && b.side !== "top") {
      throw new Error(
        `circuits/h7-seed-bench/layout/outline-size.ts: ${b.ref} is on the bottom face, but only the board codec's unfitted surface-mount ` +
          "footprints may go there (spec ruling 6: every fitted part on the top face, one face to solder from). Move it to the top face; the " +
          "lower bound does not count a top-face part's area against the bottom.",
      )
    }
    const area = courtyardArea(b.courtyard)
    if (either) {
      eitherFace.push(b.ref)
      eitherFaceArea += area
    } else {
      topOnly.push(b.ref)
      topOnlyArea += area
    }
  }
  return { topOnly, eitherFace, topOnlyArea, eitherFaceArea }
}

const r6 = (v: number): number => Math.round(v * 1e6) / 1e6

/**
 * CR-BENCH-OUTLINE-SEARCH's lower bound on the depth: the larger of the top face's bound and the two faces' bound
 * (module comment), rounded up to the next 5 mm; past 406.4 is refused.
 */
export function outlineLowerBound(areas: BoundAreas): number {
  const total = areas.topOnlyArea + areas.eitherFaceArea
  const exact = Math.max(areas.topOnlyArea / EURORACK_PANEL_SIDE_MM, total / (2 * EURORACK_PANEL_SIDE_MM))
  const depth = Math.ceil(r6(exact) / DEPTH_STEP_MM) * DEPTH_STEP_MM
  if (depth > EURORACK_MAX_DEPTH_MM) {
    throw new Error(
      `circuits/h7-seed-bench/layout/outline-size.ts: the parts' courtyards (top face only ${areas.topOnlyArea.toFixed(1)} mm^2, all ${total.toFixed(1)} mm^2) need ${depth} mm of depth at ` +
        `${EURORACK_PANEL_SIDE_MM} mm, past the ${EURORACK_MAX_DEPTH_MM} mm the board may reach behind the panel (G336). No size fits; ` +
        "the envelope is the owner's (CR-BENCH-OUTLINE-SEARCH), and is not widened here.",
    )
  }
  return depth
}

const INTENT = path.resolve(import.meta.dir, "../../../drafted/h7-seed-bench/h7-seed-bench/floorplan-intent.json")

/**
 * The approved intent's zone floor: its envelope.size_bounds_mm.width.min, the depth below which its fixed-width columns
 * cannot hold their parts' junctions (controller ruling R13; the intent's context.outline_derivation.why_these_widths).
 * Read from the intent, never restated here.
 */
export const INTENT_WIDTH_MIN: number = (() => {
  const min = declaredSizeBounds(JSON.parse(fs.readFileSync(INTENT, "utf8")), INTENT)?.width.min
  if (min === undefined) throw new Error(`${INTENT} declares no envelope.size_bounds_mm.width.min; the provisional depth takes the intent's zone floor from it, and it is not defaulted`)
  return min
})()

/** The first 5 mm step at or above both the area bound and the intent's zone floor; past 406.4 is refused. */
export function provisionalDepth(areaDepth: number, intentMin: number): number {
  const depth = Math.ceil(r6(Math.max(areaDepth, intentMin)) / DEPTH_STEP_MM) * DEPTH_STEP_MM
  if (depth > EURORACK_MAX_DEPTH_MM) {
    throw new Error(`circuits/h7-seed-bench/layout/outline-size.ts: the provisional depth ${depth} mm is past the ${EURORACK_MAX_DEPTH_MM} mm the board may reach behind the panel (G336); the envelope is the owner's and is not widened here.`)
  }
  return depth
}

/** The outline's size in mm: width is the depth behind the panel (x), height the side along it (y). */
export const OUTLINE_SIZE: { readonly width: number; readonly height: number; readonly source: string } = {
  width: 240,
  height: EURORACK_PANEL_SIDE_MM,
  source:
    "provisional, for the criteria render: CR-BENCH-OUTLINE-SEARCH's lower bound, not a searched size. Of the 319 part footprints on the " +
    "committed board (pcbnew, measured at Task 8 fix round 1), 236 are top-face only with 8596.6 mm^2 of courtyard and 83 are the codec's " +
    "either-face surface-mount footprints with 720.0, 9316.7 in all: max(8596.6 / 108 = 79.60, 9316.7 / 216 = 43.13) = 79.60, rounded " +
    "up to the next 5 mm = 80 deep. The approved intent's fixed-width columns first hold their junctions at 236.9 deep (its " +
    "envelope.size_bounds_mm.width.min, controller ruling R13), so the provisional depth is the first 5 mm step at or above both, 240 " +
    "(Task 9 fix round 1). Task 10's size search replaces this with the first size the placer and router both pass at.",
}
