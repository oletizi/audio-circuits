/**
 * THE BENCH BOARD'S SIZE (spec ruling 8; CR-BENCH-OUTLINE-SEARCH, h7 Seed bench board plan Task 10).
 *
 * The board fits orthogonally behind a Eurorack front panel (G335, G336). The panel faces the board's LEFT edge
 * (controller ruling R2), so the side parallel to the panel is the board's HEIGHT, fixed at `EURORACK_PANEL_SIDE_MM`;
 * the depth behind the panel is its WIDTH, which may not exceed `EURORACK_MAX_DEPTH_MM`.
 *
 * Task 10's size search steps the depth up in 5 mm from a lower bound: the summed top-face courtyard area of the
 * fitted parts divided by 108, rounded up to the next 5 mm (`outlineLowerBound`). Until that search sets
 * `OUTLINE_SIZE`, the size is that lower bound, for the criteria render only.
 *
 * WHICH PARTS COUNT. Every part footprint on the board: the population manifest's `board-codec` variant fits all of
 * them (`../manifest.ts`), so each is a fitted part in some variant and the board must hold it. Board-only hardware
 * (the mounting holes) is not a part. The Seed's plan beyond its two sockets' courtyards is not counted: the rule
 * names courtyards, and a lower bound that is low only costs the search one more step.
 *
 * The figure in `OUTLINE_SIZE.source` is a transcription; `tests/circuits/h7-seed-bench-geometry.test.ts` re-measures
 * it from the committed board's courtyards (KiCad's pcbnew, `tools/pcb/board-bodies.ts`) on every run and fails if
 * it moves.
 */
import type { GeometryPoint } from "../../../tools/pcb/board-geometry.ts"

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

/** CR-BENCH-OUTLINE-SEARCH's lower bound on the depth: `area / 108`, rounded up to the next 5 mm; past 406.4 is refused. */
export function outlineLowerBound(area: number): number {
  const exact = area / EURORACK_PANEL_SIDE_MM
  const depth = Math.ceil(Math.round(exact * 1e6) / 1e6 / DEPTH_STEP_MM) * DEPTH_STEP_MM
  if (depth > EURORACK_MAX_DEPTH_MM) {
    throw new Error(
      `circuits/h7-seed-bench/layout/outline-size.ts: the parts' courtyards (${area.toFixed(1)} mm^2) need ${depth} mm of depth at ` +
        `${EURORACK_PANEL_SIDE_MM} mm, past the ${EURORACK_MAX_DEPTH_MM} mm the board may reach behind the panel (G336). No size fits; ` +
        "the envelope is the owner's (CR-BENCH-OUTLINE-SEARCH), and is not widened here.",
    )
  }
  return depth
}

/** The outline's size in mm: width is the depth behind the panel (x), height the side along it (y). */
export const OUTLINE_SIZE: { readonly width: number; readonly height: number; readonly source: string } = {
  width: 90,
  height: EURORACK_PANEL_SIDE_MM,
  source:
    "provisional, for the criteria render: CR-BENCH-OUTLINE-SEARCH's lower bound, not a searched size. The 319 part footprints on the " +
    "committed board have 9316.7 mm^2 of top-face courtyard (pcbnew, measured at Task 8); / 108 = 86.27, rounded up to the next 5 mm " +
    "= 90 deep. Task 10's size search replaces this with the first size the placer and router both pass at.",
}
