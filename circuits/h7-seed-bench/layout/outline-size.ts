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
 * understates costs at most about one extra probe. Spec ruling 6 puts every fitted part on the top face, so the bound is
 * one necessary condition: the parts' courtyards must fit the top face, `topArea / 108`, rounded up to the next 5 mm.
 *
 * Until the owner's G343 the board codec's unfitted surface-mount footprints could go on either face, by room (spec ruling
 * 6's second sentence, struck by G343), and the bound was the larger of this and every part's courtyards over the two faces
 * together. Those footprints are not on the board any more, so every part is a top-face part (`lowerBoundAreas`); one
 * found on the bottom face is refused. Board-only hardware (the mounting holes) is not a part. The Seed's plan beyond its
 * two sockets' courtyards is not counted: the rule names courtyards, and that omission understates, the safe direction.
 *
 * The figure in `OUTLINE_SIZE.source` is a transcription; `tests/circuits/h7-seed-bench-geometry.test.ts` re-measures
 * it from the committed board's courtyards (KiCad's pcbnew, `tools/pcb/board-bodies.ts`) on every run and fails if
 * it moves.
 */
import type { GeometryPoint } from "../../../tools/pcb/board-geometry.ts"
import { outlineCandidates } from "../../../tools/pcb/outline-candidates.ts"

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
  readonly top: readonly string[]
  readonly topArea: number
}

/** The board's parts, every one a top-face part (spec ruling 6), with their summed courtyard area. */
export function lowerBoundAreas(bodies: readonly BoundBody[]): BoundAreas {
  const top: string[] = []
  let topArea = 0
  for (const b of bodies) {
    if (b.boardOnly) continue
    if (b.side !== "top") {
      throw new Error(
        `circuits/h7-seed-bench/layout/outline-size.ts: ${b.ref} is on the bottom face, but every part of this board goes on the top face ` +
          "(spec ruling 6: one face to solder from; the board codec's surface-mount footprints that could go on either face are not on the " +
          "board, G343). Move it to the top face; the lower bound does not count a top-face part's area against the bottom.",
      )
    }
    top.push(b.ref)
    topArea += courtyardArea(b.courtyard)
  }
  return { top, topArea }
}

/**
 * CR-BENCH-OUTLINE-SEARCH's lower bound on the depth: the top face's bound (module comment), rounded up to the next
 * 5 mm; past 406.4 is refused. The rounding and the refusal are the size
 * search's own (`tools/pcb/outline-candidates.ts` `outlineCandidates`, its first candidate), so there is one rounding
 * (Task 8 review m6); the area passed is the bound's area at the panel side.
 */
export function outlineLowerBound(areas: BoundAreas): number {
  const area = areas.topArea
  let first: { readonly width: number } | undefined
  try {
    ;[first] = outlineCandidates(area, EURORACK_PANEL_SIDE_MM, EURORACK_MAX_DEPTH_MM, DEPTH_STEP_MM)
  } catch (error) {
    throw new Error(
      `circuits/h7-seed-bench/layout/outline-size.ts: the parts' courtyards (${areas.topArea.toFixed(1)} mm^2, all on the top face) do not fit within the ${EURORACK_MAX_DEPTH_MM} mm the board may reach ` +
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
    "provisional, for the criteria render: CR-BENCH-OUTLINE-SEARCH's lower bound, not a searched size. Since the owner's G343 took " +
    "the board codec's 90 parts off the board, all 229 part footprints are top-face parts, with 8547.5 mm^2 of courtyard " +
    "(pcbnew, measured on the board repopulated at h7 Seed bench plan Task 10): 8547.5 / 108 = 79.14, rounded up to the next 5 mm = " +
    "80 deep. The approved intent's zones first meet their necessary conditions (each block's courtyards grown by half the approved " +
    "part gap a side, each edge zone's wire-pad run, and no two zones on one face overlapping) at 137.3 deep, as " +
    "tests/circuits/h7-seed-bench-zone-fit.test.ts reports from ./zone-fit.ts firstFitDepth (controller ruling R18), so the " +
    "provisional depth is the first 5 mm step at or above it, 140. Below 137.3 the west column's centre_west (to 0.406 of the " +
    "depth) runs into seed_side (from 81.5 mm off the east edge); until G343 the codec_pads zone between them made those depths " +
    "unresolvable, and the first fit was 139.7, binding codec_pads. Without the overlap condition the zones' needs alone first fit " +
    "at 130.1 (controls_north's wire pads). It was 148.3 and 150 at G315's 2 mm (Task 9 fix round 2) until the owner's G341 made " +
    "the gap 0 on this board. Task 10's size search starts there and replaces this with the first size the placer and router both pass at.",
}
