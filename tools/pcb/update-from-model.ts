/**
 * THE MODEL ROUTE TO A BOARD: the instruction file `./update-from-schematic.py` reads, built from the
 * canonical model instead of from a schematic's exported netlist.
 *
 * WHY NOT THE SCHEMATIC ROUTE. The drawn pages are one schematic for the whole model, and a circuit split
 * across several boards needs each board to hold only its own parts. The model restricted to a board's
 * refs is that board's netlist, so this writes from the model directly; `./board-model-check.ts` stands
 * where schematic parity stood (h7 Seed prototype plan 2, Task 5).
 *
 * The footprint is the model's `part.footprint` (its `withFootprints` assignment), each net is the model's
 * net, and a pin the model leaves NC is in no net, so its pad is left on none. A net is named once per
 * board and lists every pad number its pins reach; the Python half nets EVERY pad of that number.
 *
 * NOT A PLACEMENT. Parts land on `PLACEMENT`'s scaffolding grid, as the schematic route's do; outline,
 * anchors and placement are later steps' work.
 */
import type { Network } from "../../lib/model/types.ts"
import { modelParts } from "./model-board.ts"
import type { ModelBoardContext, ModelPart } from "./model-board.ts"
import { PLACEMENT } from "./update-instructions.ts"
import type { InstructionNet, PlacedFootprint, UpdateInstructions } from "./update-instructions.ts"

function placed(part: ModelPart, index: number): PlacedFootprint {
  return {
    libraryDir: part.libraryDir,
    footprintName: part.footprintName,
    fpid: part.fpid,
    reference: part.ref,
    value: part.value,
    // No schematic symbol is linked: the board is the model's, not a page's.
    path: "",
    fields: {},
    flags: [],
    xMm: PLACEMENT.originMm + (index % PLACEMENT.perRow) * PLACEMENT.pitchMm,
    yMm: PLACEMENT.originMm + Math.floor(index / PLACEMENT.perRow) * PLACEMENT.pitchMm,
  }
}

function nets(parts: readonly ModelPart[]): readonly InstructionNet[] {
  const members = new Map<string, { ref: string; pin: string }[]>()
  for (const part of parts) {
    for (const [pad, connection] of part.padConnections) {
      if (connection.kind === "nc") continue
      const list = members.get(connection.net) ?? []
      list.push({ ref: part.ref, pin: pad })
      members.set(connection.net, list)
    }
  }
  return [...members.keys()].sort().map((name, index) => ({ code: index + 1, name, members: members.get(name) ?? [] }))
}

/** How many pads a correct board carries a net on: every file pad whose number the model nets, repeats counted. */
export function expectedNettedPads(parts: readonly ModelPart[]): number {
  let count = 0
  for (const part of parts) {
    for (const pad of part.filePads) {
      const connection = part.padConnections.get(pad.number)
      if (connection !== undefined && connection.kind === "net") count += 1
    }
  }
  return count
}

/**
 * The instructions for the board holding `refs`. `context` carries what the brief's three-argument form
 * left implicit and the model cannot supply by itself: the circuit's pin numbering, its project footprint
 * libraries, the installed footprint root and the mechanical-pad table.
 */
export function modelBoardInstructions(
  network: Network,
  designators: Readonly<Record<string, string>>,
  refs: readonly string[],
  context: ModelBoardContext,
): UpdateInstructions {
  const parts = modelParts(network, designators, refs, context)
  return { footprints: parts.map(placed), nets: nets(parts) }
}
