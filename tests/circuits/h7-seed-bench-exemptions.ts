/**
 * The bench-only ids a fitted rig is compared with (plan Task 4 fix round 1, review finding I-1): every junction, unfiltered, so
 * `benchDifferences` still refuses a junction missing from the rig; and the test pads, less those the manifest does not fit in this
 * configuration (the codec path's pads in the Seed default), so a pad missing for any other reason still throws.
 */
import { h7SeedBench } from "../../circuits/h7-seed-bench/board.ts"
import { JUNCTIONS, junctionBoardId } from "../../circuits/h7-seed-bench/junctions.ts"
import { MANIFEST } from "../../circuits/h7-seed-bench/manifest.ts"
import type { Configuration } from "../../circuits/h7-seed-bench/population.ts"
import { testPointIds } from "../../circuits/h7-seed-bench/test-points.ts"

export function benchOnlyIds(config: Configuration): string[] {
  const notFitted = new Set(MANIFEST.notFitted[config])
  return [...JUNCTIONS.map(junctionBoardId), ...testPointIds(h7SeedBench()).filter((id) => !notFitted.has(id))]
}
