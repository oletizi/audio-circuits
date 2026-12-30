/**
 * The h7 Seed bench board's layout data, as the shared layout tooling takes it (tools/pcb/layout-data.ts): the bench
 * profile's frame, the Seed's volumes and outline, the part heights and the population manifest.
 *
 * A FUNCTION OF THE SEED'S POSE (`benchLayoutData(j1)`), so every input that depends on where the Seed sits comes from
 * one place: the pose is a function of the outline (`seedPose`, CR-BENCH-SEED-POSE), and `LAYOUT_DATA_SOURCE` is this
 * function at `seedPose(OUTLINE_SIZE)`. `pcb-board.json` names this module (`layoutData`). The same (width, height)
 * gives the geometry through `candidateInputs` (`./board-geometry.ts`), which imports this module, so
 * `LAYOUT_DATA_SOURCE` is assembled here rather than imported from there (that would be an import cycle);
 * `integration/circuits/h7-seed-bench-geometry.test.ts` holds the two equal.
 *
 * - `bench`: CR-BENCH-FRAME (docs/h7-seed-bench/decisions.md). The board is 1.6 thick, the fab standard's; every room
 *   is judged net of a 1.0 tolerance, the box profile's R39 measurement margin carried over; every fitted part is on
 *   the top face (spec ruling 6).
 * - `volumes`: the Seed's three (`benchSeedVolumes`, `./volumes.ts`), and J19's plug in front of its mouth
 *   (`usbPlugVolume`, `./usb-receptacle.ts`, CR-BENCH-USB-RECEPTACLE).
 * - `outlines`: the Seed's board plan at the pose (`benchSeedOutline`).
 * - `heights`: `BENCH_HEIGHTS` (`./heights.ts`).
 * - `population`: the bench's population manifest (`MANIFEST`, `../manifest.ts`).
 */
import type { BenchFrame, BenchLayoutData } from "../../../tools/pcb/layout-data.ts"
import { MANIFEST } from "../manifest.ts"
import { BENCH_HEIGHTS } from "./heights.ts"
import { checkBenchSocketPair, benchSocketPoses, type SocketPose } from "./seed.ts"
import { OUTLINE_SIZE } from "./outline-size.ts"
import { seedPose } from "./seed-pose.ts"
import { benchSeedOutline, benchSeedVolumes } from "./volumes.ts"
import { usbPlugVolume } from "./usb-receptacle.ts"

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
    volumes: [...benchSeedVolumes(j1), usbPlugVolume(j1)],
    outlines: [benchSeedOutline(j1)],
    heights: BENCH_HEIGHTS,
    population: MANIFEST,
  }
}

/** The bench board's layout data at its outline (`OUTLINE_SIZE`, `./outline-size.ts`), as `tools/pcb/layout-data.ts` loads it. */
export const LAYOUT_DATA_SOURCE: Readonly<Record<"bench", BenchLayoutData>> = {
  bench: benchLayoutData(seedPose(OUTLINE_SIZE.width, OUTLINE_SIZE.height)),
}
