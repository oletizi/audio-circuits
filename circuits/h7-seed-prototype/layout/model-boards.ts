/**
 * The h7 Seed prototype board as the PCB tooling's model check reads it (plan 2, Task 6d): the model, its
 * designators, the board's partition (`./partition.ts`: the one board holds every part), and what numbering and
 * libraries its footprints need. `drafted/h7-seed-prototype/h7-seed-prototype/pcb-board.json` names this module
 * (`model`) with the partition key `panel` (`modelBoard`); `make -C <that dir> pcb-model-check` reads it through
 * `tools/pcb/model-source.ts`.
 *
 * `boardOnlyFootprints` names the board hardware the model holds no part for - the drilled standoff holes and the
 * panel's mouse bites (`./board-geometry.ts`) - so the model check does not count them as extra parts.
 */
import { DESIGNATORS, h7SeedPrototype, PIN_NUMBERS } from "../board.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../footprint-library.ts"
import { MECHANICAL_PADS } from "../../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir } from "../../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../../lib/kicad/netlist.ts"
import type { ModelBoardContext } from "../../../tools/pcb/model-board.ts"
import type { ModelBoardSource } from "../../../tools/pcb/model-source.ts"
import { BOARD_PARTITION } from "./partition.ts"
import { MOUSE_BITE_FOOTPRINT } from "./panel.ts"

export const H7_MODEL_CONTEXT: ModelBoardContext = {
  pinNumbers: PIN_NUMBERS,
  projectLibraries: PROJECT_FOOTPRINT_LIBRARIES,
  footprintDir: defaultFootprintDir(KICAD_CLI),
  mechanicalPads: MECHANICAL_PADS,
  boardOnlyFootprints: {
    "MountingHole_3.2mm_M3_Washer7.0mm": "a drilled M3 standoff hole (CR-SEED-HUNG-STANDOFF; docs/standards/pcbway-fab-rules.md:36): board hardware, no symbol",
    [MOUSE_BITE_FOOTPRINT]: "a mouse-bite tab between the main board and a hung board (CR-SEED-PANEL): panel hardware, no symbol",
  },
}

export const MODEL_BOARD_SOURCE: ModelBoardSource = {
  network: h7SeedPrototype,
  designators: DESIGNATORS,
  partition: BOARD_PARTITION,
  context: H7_MODEL_CONTEXT,
}
