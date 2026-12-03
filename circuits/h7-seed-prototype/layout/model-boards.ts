/**
 * The h7 Seed prototype's boards as the PCB tooling reads them (plan 2, Task 5): the model, its
 * designators, which board each part is on (`./partition.ts`), and what numbering and libraries its
 * footprints need. Each board directory under `../pcb/` names this module in its `pcb-board.json`
 * (`model`) with its own partition key (`modelBoard`); `make -C <board-dir> pcb-populate` reads it
 * through `tools/pcb/model-source.ts`.
 */
import { DESIGNATORS, h7SeedPrototype, PIN_NUMBERS } from "../board.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../footprint-library.ts"
import { MECHANICAL_PADS } from "../../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir } from "../../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../../lib/kicad/netlist.ts"
import type { ModelBoardContext } from "../../../tools/pcb/model-board.ts"
import type { ModelBoardSource } from "../../../tools/pcb/model-source.ts"
import { BOARD_PARTITION } from "./partition.ts"

export const H7_MODEL_CONTEXT: ModelBoardContext = {
  pinNumbers: PIN_NUMBERS,
  projectLibraries: PROJECT_FOOTPRINT_LIBRARIES,
  footprintDir: defaultFootprintDir(KICAD_CLI),
  mechanicalPads: MECHANICAL_PADS,
}

export const MODEL_BOARD_SOURCE: ModelBoardSource = {
  network: h7SeedPrototype,
  designators: DESIGNATORS,
  partition: BOARD_PARTITION,
  context: H7_MODEL_CONTEXT,
}
