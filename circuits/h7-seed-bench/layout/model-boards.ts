/**
 * The h7 Seed bench board as the PCB tooling's model check reads it (h7 Seed bench board plan, Task 7): the bench's
 * model, its designators, the board's partition, and what numbering and libraries its footprints need.
 * `drafted/h7-seed-bench/h7-seed-bench/pcb-board.json` names this module (`model`) with the partition key `bench`
 * (`modelBoard`); `make -C <that dir> pcb-model-check` reads it through `tools/pcb/model-source.ts`.
 *
 * The shape is the box version's `layout/model-boards.ts` (lines 21-37 at the fork point 62f46517), written for the
 * bench rather than imported. The bench is ONE board holding every part of `h7SeedBench()`, not-fitted parts and every
 * alternative's options included with their full nets (`../manifest.ts`). The board codec's path, unfitted in
 * seed-default, was on it until the owner's G343 took it off (CR-BENCH-G343).
 *
 * `boardOnlyFootprints` names the board hardware the model holds no part for: the four M3 holes for bench standoffs
 * (CR-BENCH-MOUNTING, which Task 8 places), so the model check does not count them as extra parts.
 */
import { DESIGNATORS, h7SeedBench, PIN_NUMBERS } from "../board.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../footprint-library.ts"
import { MECHANICAL_PADS } from "../../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir } from "../../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../../lib/kicad/netlist.ts"
import { compareRefs, type ModelBoardContext } from "../../../tools/pcb/model-board.ts"
import type { ModelBoardSource } from "../../../tools/pcb/model-source.ts"

export const H7_BENCH_MODEL_CONTEXT: ModelBoardContext = {
  pinNumbers: PIN_NUMBERS,
  projectLibraries: PROJECT_FOOTPRINT_LIBRARIES,
  footprintDir: defaultFootprintDir(KICAD_CLI),
  mechanicalPads: MECHANICAL_PADS,
  boardOnlyFootprints: {
    "MountingHole_3.2mm_M3": "an M3 hole for a bench standoff (CR-BENCH-MOUNTING; MountingHole:MountingHole_3.2mm_M3, NPTH): board hardware, no symbol",
  },
}

/** The one board's model partition: every designator, in reading order. */
export const BOARD_PARTITION: Readonly<Record<"bench", readonly string[]>> = {
  bench: Object.values(DESIGNATORS).sort(compareRefs),
}

export const MODEL_BOARD_SOURCE: ModelBoardSource = {
  network: h7SeedBench,
  designators: DESIGNATORS,
  partition: BOARD_PARTITION,
  context: H7_BENCH_MODEL_CONTEXT,
}
