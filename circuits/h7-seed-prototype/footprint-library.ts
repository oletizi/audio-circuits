/**
 * The h7 Seed prototype's project footprint library (plan Task 4b): footprints for through-hole
 * parts the installed KiCad libraries do not ship, each drawn from its manufacturer's drawing, which
 * its `descr` and `docs/h7-seed-prototype/decisions.md` cite.
 *
 * - `Potentiometer_Bourns_PTV09A-6_Single_Vertical`: CR-SEED-POT-PTV09 (written by
 *   docs/h7-seed-prototype/small-pots/footprint.ts).
 * - `BarrelJack_CUI_PJ-057AH_Horizontal`: CR-SEED-DC-JACK.
 *
 * It also carries the h7-platform library (`../h7-platform/footprint-library.ts`), which holds the bypass relay's
 * footprint (G351).
 *
 * The nickname is `h7_seed_prototype`, so an fpid is `h7_seed_prototype:<Name>`. Pass
 * `PROJECT_FOOTPRINT_LIBRARIES` to `footprintPadKinds` / `isThroughHole` (`lib/kicad/footprint-pads.ts`);
 * the footprint-name sweep (`tests/kicad/footprint-library.ts`) reads the same map.
 */
import path from "node:path"
import type { ProjectFootprintLibraries } from "../../lib/kicad/footprint-pads.ts"
import { PROJECT_FOOTPRINT_LIBRARIES as PLATFORM_FOOTPRINT_LIBRARIES } from "../h7-platform/footprint-library.ts"

export const H7_SEED_PROTOTYPE_LIBRARY = path.join(import.meta.dir, "footprints.pretty")

export const PROJECT_FOOTPRINT_LIBRARIES: ProjectFootprintLibraries = {
  ...PLATFORM_FOOTPRINT_LIBRARIES,
  h7_seed_prototype: H7_SEED_PROTOTYPE_LIBRARY,
}
