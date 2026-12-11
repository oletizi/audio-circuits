/**
 * THE BENCH BOARD'S SIZE (spec ruling 8; CR-BENCH-OUTLINE-SEARCH, h7 Seed bench board plan Task 10).
 *
 * The board fits orthogonally behind a Eurorack front panel (G335, G336). The panel faces the board's LEFT edge
 * (controller ruling R2), so the side parallel to the panel is the board's HEIGHT, fixed at `EURORACK_PANEL_SIDE_MM`;
 * the depth behind the panel is its WIDTH, which may not exceed `EURORACK_MAX_DEPTH_MM`.
 *
 * Task 10's size search takes its candidates in 5 mm steps of depth from a lower bound up to the envelope; it never probes below it. `outlineLowerBound` below is the courtyard-area
 * bound; the search starts higher, at the approved intent's first fit (`OUTLINE_SEARCH`, `./board-geometry.ts`;
 * Task 10 dispatch resolution R-a), which is never below it. Until that search sets `OUTLINE_SIZE`, the size is the
 * first 5 mm step at or above that first fit, for the criteria render only.
 *
 * THE METHOD (the section "CR-BENCH-OUTLINE-SEARCH, courtyard-area bound", docs/h7-seed-bench/decisions.md). The search never probes
 * below its lower bound, so a bound that overstates the minimum loses the shortest board without a signal, while one that
 * understates costs at most about one extra probe. Spec ruling 6 puts every fitted part on the top face but lets the board codec's unfitted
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
import type { GeometryPoint } from "../../../tools/pcb/board-geometry.ts"
import { outlineCandidates } from "../../../tools/pcb/outline-candidates.ts"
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

/**
 * CR-BENCH-OUTLINE-SEARCH's lower bound on the depth: the larger of the top face's bound and the two faces' bound
 * (module comment), rounded up to the next 5 mm; past 406.4 is refused. The rounding and the refusal are the size
 * search's own (`tools/pcb/outline-candidates.ts` `outlineCandidates`, its first candidate), so there is one rounding
 * (Task 8 review m6); the area passed is the bound's area at the panel side.
 */
export function outlineLowerBound(areas: BoundAreas): number {
  const area = Math.max(areas.topOnlyArea, (areas.topOnlyArea + areas.eitherFaceArea) / 2)
  let first: { readonly width: number } | undefined
  try {
    ;[first] = outlineCandidates(area, EURORACK_PANEL_SIDE_MM, EURORACK_MAX_DEPTH_MM, DEPTH_STEP_MM)
  } catch (error) {
    throw new Error(
      `circuits/h7-seed-bench/layout/outline-size.ts: the parts' courtyards (top face only ${areas.topOnlyArea.toFixed(1)} mm^2, all ` +
        `${(areas.topOnlyArea + areas.eitherFaceArea).toFixed(1)} mm^2) do not fit within the ${EURORACK_MAX_DEPTH_MM} mm the board may reach ` +
        `behind the panel (G336); the envelope is the owner's (CR-BENCH-OUTLINE-SEARCH) and is not widened here. ${error instanceof Error ? error.message : String(error)}`,
    )
  }
  if (first === undefined) throw new Error("circuits/h7-seed-bench/layout/outline-size.ts: outlineCandidates returned no size and did not refuse")
  return first.width
}

/** The outline's size in mm: width is the depth behind the panel (x), height the side along it (y). */
export const OUTLINE_SIZE: { readonly width: number; readonly height: number; readonly source: string } = {
  width: 140,
  height: EURORACK_PANEL_SIDE_MM,
  source:
    "provisional, for the criteria render: CR-BENCH-OUTLINE-SEARCH's lower bound, not a searched size. Of the 319 part footprints on the " +
    "committed board (pcbnew, measured at Task 8 fix round 1), 236 are top-face only with 8596.6 mm^2 of courtyard and 83 are the codec's " +
    "either-face surface-mount footprints with 720.0, 9316.7 in all: max(8596.6 / 108 = 79.60, 9316.7 / 216 = 43.13) = 79.60, rounded " +
    "up to the next 5 mm = 80 deep. The approved intent's zones first meet their necessary conditions (each block's courtyards grown " +
    "by half the approved part gap a side, each edge zone's wire-pad run) at 139.7 deep, as tests/circuits/h7-seed-bench-zone-fit.test.ts " +
    "reports from ./zone-fit.ts firstFitDepth (controller ruling R18), so the provisional depth is the first 5 mm step at or above it, 140. " +
    "It was 148.3 and 150 at G315's 2 mm (Task 9 fix round 2) until the owner's G341 made the gap 0 on this board (courtyards may touch; " +
    "docs/h7-seed-bench/decisions.md CR-BENCH-PART-SPACING-COURTYARD). Task 10's size search starts there and replaces this with the first " +
    "size the placer and router both pass at.",
}
