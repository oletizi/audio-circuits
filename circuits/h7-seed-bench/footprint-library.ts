/**
 * The h7 Seed bench board's project footprint library: the junction footprints, `Junction_1x0N_P2.54mm_<pins>`, written
 * by `./junction-footprints.ts` (bench plan Task 2; CR-BENCH-JUNCTION-FOOTPRINTS in docs/h7-seed-bench/decisions.md).
 *
 * The fork copied the prototype's PTV09A-6 pot and PJ-057AH DC jack footprints here; bench plan Task 3 moved both parts
 * off the board and deleted the two footprints (CR-BENCH-FORK; supersede means delete).
 *
 * It also carries the h7-platform library (`../h7-platform/footprint-library.ts`), which holds the bypass relay's
 * footprint (G351).
 *
 * The nickname is `h7_seed_bench`, so an fpid is `h7_seed_bench:<Name>`. Pass
 * `PROJECT_FOOTPRINT_LIBRARIES` to `footprintPadKinds` / `isThroughHole` (`lib/kicad/footprint-pads.ts`);
 * the footprint-name sweep (`tests/kicad/footprint-library.ts`) reads the same map.
 */
import path from "node:path"
import type { ProjectFootprintLibraries } from "../../lib/kicad/footprint-pads.ts"
import { PROJECT_FOOTPRINT_LIBRARIES as PLATFORM_FOOTPRINT_LIBRARIES } from "../h7-platform/footprint-library.ts"

export const H7_SEED_BENCH_LIBRARY = path.join(import.meta.dir, "footprints.pretty")

export const PROJECT_FOOTPRINT_LIBRARIES: ProjectFootprintLibraries = {
  ...PLATFORM_FOOTPRINT_LIBRARIES,
  h7_seed_bench: H7_SEED_BENCH_LIBRARY,
}
