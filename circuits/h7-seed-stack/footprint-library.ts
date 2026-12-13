/**
 * The h7 Seed stack's project footprint library (plan 1 Task 2; CR-STACK-PANEL-PARTS in docs/h7-seed-stack/decisions.md):
 * the panel-mount parts KiCad ships no footprint for, drawn by `./footprints.ts` from their data sheets.
 *
 * The nickname is `h7_seed_stack`, so an fpid is `h7_seed_stack:<Name>`. Pass `PROJECT_FOOTPRINT_LIBRARIES` to
 * `footprintPads` / `isThroughHole` (`lib/kicad/footprint-pads.ts`); the footprint-name sweep
 * (`tests/kicad/footprint-library.ts`) reads the same map.
 */
import path from "node:path"
import type { ProjectFootprintLibraries } from "../../lib/kicad/footprint-pads.ts"

export const H7_SEED_STACK_LIBRARY = path.join(import.meta.dir, "footprints.pretty")

export const PROJECT_FOOTPRINT_LIBRARIES: ProjectFootprintLibraries = {
  h7_seed_stack: H7_SEED_STACK_LIBRARY,
}
