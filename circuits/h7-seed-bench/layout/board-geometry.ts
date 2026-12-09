/**
 * The h7 Seed bench board's fixed geometry, as `tools/pcb/pcb-geometry-cli.ts` takes it
 * (`make -C drafted/h7-seed-bench/h7-seed-bench pcb-geometry`; that directory's `pcb-board.json` names this module as
 * `geometry` and `bench` as `geometryBoard`). h7 Seed bench board plan, Task 8.
 *
 * EVERY SIZE-DEPENDENT INPUT COMES FROM ONE (width, height), through `candidateInputs`: the geometry written onto the
 * board and the layout data a run binds. Task 10's size search reads `CANDIDATE_INPUTS_FOR_SIZE` and stages each
 * candidate from it; the board directory reads `BOARD_GEOMETRY_SOURCE` here and `LAYOUT_DATA_SOURCE` in
 * `./layout-data.ts`, both at `OUTLINE_SIZE` (`./outline-size.ts`). `LAYOUT_DATA_SOURCE` lives there, not here,
 * because this module imports `benchLayoutData` from that one and the reverse import would be a cycle;
 * `tests/circuits/h7-seed-bench-geometry.test.ts` holds it equal to `candidateInputs(OUTLINE_SIZE...).layoutData`.
 *
 * - the outline: a rectangle, origin at the top-left corner, x right and y down (KiCad's frame). The panel faces the
 *   LEFT edge (controller ruling R2);
 * - the anchors: the Seed's socket pair J1 and J2 at `seedPose` (CR-BENCH-SEED-POSE, `./seed-pose.ts`), J2 derived
 *   from J1 (`benchSocketPoses`) and the pair checked (`checkBenchSocketPair`) before anything is returned;
 * - MH1-MH4: four drilled M3 holes for bench standoffs (CR-BENCH-MOUNTING), board-only footprints;
 * - no rule areas, no routed holes, no cut-outs. The holes' keep-out is their footprint's own courtyard.
 */
import type { BoardGeometry } from "../../../tools/pcb/board-geometry.ts"
import type { BenchLayoutData } from "../../../tools/pcb/layout-data.ts"
import { benchLayoutData } from "./layout-data.ts"
import { OUTLINE_SIZE } from "./outline-size.ts"
import { seedPose } from "./seed-pose.ts"
import { benchSeedOutline } from "./volumes.ts"
import { benchSocketPoses, checkBenchSocketPair } from "./seed.ts"

/**
 * CR-BENCH-MOUNTING: KiCad's `MountingHole:MountingHole_3.2mm_M3` (NPTH, 3.2 drill, no annulus; courtyard 3.45 in
 * radius, the M3 screw head), copied byte for byte into the bench's project library, since a board-only footprint is
 * written from a library the board declares (`tools/pcb/place-board-only.ts`).
 */
export const MOUNTING_HOLE_FOOTPRINT = "h7_seed_bench:MountingHole_3.2mm_M3"
/** CR-BENCH-MOUNTING: each hole's centre this far in from both edges at its corner. */
export const MOUNTING_HOLE_INSET = 5.0

const MOUNTING_REASON =
  "a drilled M3 hole for a bench standoff (CR-BENCH-MOUNTING, docs/h7-seed-bench/decisions.md): board hardware with no schematic symbol"

const WHERE = "circuits/h7-seed-bench/layout/board-geometry.ts"

/**
 * Refuses a size the Seed's plan does not fit inside. The Seed's USB end is flush with the right edge, so its board
 * reaches `SEED.board.length` in from it; a narrower board would put the Seed past the left edge.
 */
function requireSeedInside(width: number, height: number, outline: readonly { readonly x: number; readonly y: number }[]): void {
  const off = outline.filter((p) => p.x < -1e-6 || p.x > width + 1e-6 || p.y < -1e-6 || p.y > height + 1e-6)
  if (off.length > 0) {
    throw new Error(
      `${WHERE}: on a ${width} x ${height} board the Seed's board plan reaches (${off.map((p) => `${p.x}, ${p.y}`).join("; ")}), off the outline. ` +
        "The Seed's pose is fixed by the outline (CR-BENCH-SEED-POSE: USB end flush with the right edge, centred on the height), so the board " +
        "must be at least the Seed's 51.15 x 18.00. Pass a larger size; the pose is not moved to make a small one fit.",
    )
  }
}

/** The bench board's geometry on a `width` x `height` outline. */
export function benchGeometry(width: number, height: number): BoardGeometry {
  const j1 = seedPose(width, height)
  requireSeedInside(width, height, benchSeedOutline(j1).polygon)
  const pair = benchSocketPoses(j1)
  checkBenchSocketPair(pair, `${WHERE} benchGeometry(${width}, ${height})`)
  const i = MOUNTING_HOLE_INSET
  const corners: readonly (readonly [string, number, number, string])[] = [
    ["MH1", i, i, "top-left"],
    ["MH2", width - i, i, "top-right"],
    ["MH3", width - i, height - i, "bottom-right"],
    ["MH4", i, height - i, "bottom-left"],
  ]
  return {
    outline: [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }, { x: 0, y: 0 }],
    cutouts: [],
    anchors: (["J1", "J2"] as const).map((ref) => ({ ref, x: pair[ref].x, y: pair[ref].y, rotation: pair[ref].rotation, side: pair[ref].side })),
    keepouts: [],
    holes: [],
    boardOnlyFootprints: corners.map(([ref, x, y, corner]) => ({ ref, footprint: MOUNTING_HOLE_FOOTPRINT, x, y, reason: `the ${corner} hole: ${MOUNTING_REASON}` })),
    parkFirst: [],
    parkOrigin: { x: width, y: 0 },
  }
}

/** Every size-dependent input of one candidate size: the geometry and the layout data, from the same Seed pose. */
export function candidateInputs(width: number, height: number): { readonly geometry: BoardGeometry; readonly layoutData: BenchLayoutData } {
  return { geometry: benchGeometry(width, height), layoutData: benchLayoutData(seedPose(width, height)) }
}

/** Task 10's size search reads this: board name to the function of (width, height). */
export const CANDIDATE_INPUTS_FOR_SIZE = { bench: candidateInputs } as const

export const BOARD_GEOMETRY_SOURCE: Readonly<Record<"bench", BoardGeometry>> = {
  bench: candidateInputs(OUTLINE_SIZE.width, OUTLINE_SIZE.height).geometry,
}
