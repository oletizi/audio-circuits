/**
 * The h7 Seed stack's module boards as the PCB tooling's model check reads them (plan 4 Task 3). Each board directory's
 * `pcb-board.json` names one module of `./model-boards/` (`model`), whose `MODEL_BOARD_SOURCE` is `stackModelSource`'s
 * for that board, and the board's own name as the partition key (`modelBoard`). One module per board, because a
 * `ModelBoardSource` carries one network and every board carries its own copy of the bus header under the same
 * designators (J38, J39).
 *
 * The shape is the bench's `circuits/h7-seed-bench/layout/model-boards.ts`. `boardOnlyFootprints` names the M3 holes the
 * stack's standoffs pass through (plan 4 decision 5), which the model holds no part for.
 *
 * The controls board is set aside by the owner (G356) and has no module here.
 */
import { drawnBoardNetwork } from "../drawing/networks.ts"
import { STACK_DESIGNATORS } from "../drawing/designators.ts"
import { STACK_PIN_NUMBERS } from "../drawing/pin-numbers.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../footprint-library.ts"
import { MECHANICAL_PADS } from "../../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir } from "../../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../../lib/kicad/netlist.ts"
import { compareRefs, type ModelBoardContext } from "../../../tools/pcb/model-board.ts"
import type { ModelBoardSource } from "../../../tools/pcb/model-source.ts"

/** The six boards plan 4 lays out (G356 sets the controls board aside). */
export const LAID_OUT_BOARDS = ["power", "bypass", "audio_in", "audio_out", "io", "seed"] as const
export type LaidOutBoard = (typeof LAID_OUT_BOARDS)[number]

export const STACK_MODEL_CONTEXT: ModelBoardContext = {
  pinNumbers: STACK_PIN_NUMBERS,
  projectLibraries: PROJECT_FOOTPRINT_LIBRARIES,
  footprintDir: defaultFootprintDir(KICAD_CLI),
  mechanicalPads: MECHANICAL_PADS,
  boardOnlyFootprints: {
    "MountingHole_3.2mm_M3": "an M3 hole for a stack standoff (plan 4 decision 5; MountingHole:MountingHole_3.2mm_M3, NPTH): board hardware, no symbol",
  },
}

/** The designators on one board, in reading order; refuses a part with no designator. */
export function boardRefs(board: LaidOutBoard): readonly string[] {
  const known = REFS_CACHE.get(board)
  if (known !== undefined) return known
  const refs = drawnBoardNetwork(board).components.map((c) => {
    const ref = STACK_DESIGNATORS[c.id]
    if (ref === undefined) throw new Error(`model-boards: ${c.id} on the ${board} board has no designator in circuits/h7-seed-stack/drawing/designators.ts`)
    return ref
  }).sort(compareRefs)
  REFS_CACHE.set(board, refs)
  return refs
}

/** The model is a pure function of the board, and building a board's network takes a few hundred ms. */
const REFS_CACHE = new Map<LaidOutBoard, readonly string[]>()

export function stackModelSource(board: LaidOutBoard): ModelBoardSource {
  return {
    network: () => drawnBoardNetwork(board),
    designators: STACK_DESIGNATORS,
    partition: { [board]: boardRefs(board) },
    context: STACK_MODEL_CONTEXT,
  }
}
