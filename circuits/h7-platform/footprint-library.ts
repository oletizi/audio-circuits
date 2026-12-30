/**
 * The h7-platform project footprint library, `./footprints.pretty`, nickname `h7_platform`: NOT the symbol library's
 * `h7-platform` (`./h7-platform.kicad_sym`). One nickname for both made every `h7-platform:<symbol>` literal in the
 * repository read as a footprint claim to tests/kicad/footprint-sweep.ts, which sweeps any `<Library>:<Name>` whose
 * library is a footprint library; KiCad's own libraries keep the two apart (`Relay` symbols, `Relay_THT` footprints),
 * and this repository's other project footprint libraries are underscored the same way (`h7_seed_prototype`,
 * `h7_seed_bench`, `h7_seed_stack`).
 *
 * It holds one footprint, `Relay_DPDT_Omron_G6K-2P-Y`, copied byte for byte from KiCad 10.0.5's
 * `Relay_THT.pretty` (gitlab.com/kicad/libraries/kicad-footprints, tag 10.0.5), with the relay's symbol `G6K-2` copied
 * the same way from that tag's `Relay.kicad_symdir` into `./h7-platform.kicad_sym`. Owner decision G351
 * (docs/known-gaps.md): KiCad's libraries renamed the symbol to `Omron_G6K-2` and renumbered the footprint's pads from
 * 1-8 to 11/12/14/21/22/24/A1/A2 between tags 10.0.5 and 10.0.9 (kicad-footprints, "Improve and Fix
 * Relay_DPDT_Omron_G6K series", 2026-10-27), and the boards' relay pins are numbered 1-8 by the 10.0.5 symbol and the
 * Omron data sheet (K106-E1-11 p. 6). Holding both here keeps the approved numbering on any KiCad.
 *
 * Pass `PROJECT_FOOTPRINT_LIBRARIES` to `footprintPads` / `isThroughHole` (`lib/kicad/footprint-pads.ts`); each board
 * that fits the relay spreads it into its own map.
 */
import path from "node:path"
import type { ProjectFootprintLibraries } from "../../lib/kicad/footprint-pads.ts"

export const H7_PLATFORM_FOOTPRINT_LIBRARY = path.join(import.meta.dir, "footprints.pretty")

export const PROJECT_FOOTPRINT_LIBRARIES: ProjectFootprintLibraries = {
  h7_platform: H7_PLATFORM_FOOTPRINT_LIBRARY,
}
