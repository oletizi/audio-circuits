/**
 * The h7 Seed bench board's layout data, as the shared layout tooling takes it (tools/pcb/layout-data.ts): the bench
 * profile's frame, the Seed's volumes and outline, the part heights and the population manifest.
 *
 * A FUNCTION OF THE SEED'S POSE (`benchLayoutData(j1)`), so every input that depends on where the Seed sits comes from
 * one place: the layout step chooses the pose (CR-BENCH-SEED-POSE) and the outline size, and the plan's Task 8
 * assembles `LAYOUT_DATA_SOURCE` from this function at that pose. `pcb-board.json` names this module (`layoutData`)
 * now so the declaration is complete; until Task 8 adds that export, a reader of `LAYOUT_DATA_SOURCE` refuses by name
 * (tools/pcb/layout-data.ts `loadLayoutData`), which is the state the board is in.
 *
 * - `bench`: CR-BENCH-FRAME (docs/h7-seed-bench/decisions.md). The board is 1.6 thick, the fab standard's; every room
 *   is judged net of a 1.0 tolerance, the box profile's R39 measurement margin carried over; every fitted part is on
 *   the top face (spec ruling 6).
 * - `volumes`: the Seed's three (`benchSeedVolumes`, `./volumes.ts`).
 * - `outlines`: the Seed's board plan at the pose (`benchSeedOutline`).
 * - `heights`: `BENCH_HEIGHTS` (`./heights.ts`).
 * - `population`: the bench's population manifest (`MANIFEST`, `../manifest.ts`).
 */
import type { BenchFrame, BenchLayoutData } from "../../../tools/pcb/layout-data.ts"
import { MANIFEST } from "../manifest.ts"
import { BENCH_HEIGHTS } from "./heights.ts"
import { checkBenchSocketPair, benchSocketPoses, type SocketPose } from "./seed.ts"
import { benchSeedOutline, benchSeedVolumes } from "./volumes.ts"

/** CR-BENCH-FRAME. */
export const BENCH_FRAME: BenchFrame = {
  thickness: 1.6,
  tolerance: 1.0,
  fittedFace: "top",
  source:
    "CR-BENCH-FRAME (docs/h7-seed-bench/decisions.md, controller ruling, the owner may override): 1.6 thick, the fab standard's board " +
    "(docs/standards/pcbway-fab-rules.md); tolerance 1.0, the box profile's R39 measurement margin carried over; every fitted part on the " +
    "top face (spec ruling 6)",
}

/** The bench board's layout data with the Seed's sockets at `j1` (checked as a pair the Seed mates with). */
export function benchLayoutData(j1: SocketPose): BenchLayoutData {
  checkBenchSocketPair(benchSocketPoses(j1), "benchLayoutData")
  return {
    bench: BENCH_FRAME,
    volumes: benchSeedVolumes(j1),
    outlines: [benchSeedOutline(j1)],
    heights: BENCH_HEIGHTS,
    population: MANIFEST,
  }
}
