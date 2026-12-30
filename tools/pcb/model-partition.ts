/**
 * THE MODEL RESTRICTED TO ONE BOARD, as a canonical text: each ref's footprint (`Library:Name`) and every
 * pin's pad and net, `null` for a pin the model leaves NC. `make pcb-model-check` (`./model-check-cli.ts
 * --write-partition`) writes it beside the board as `model-partition.json` and it is committed, so a model change
 * that reaches a board shows as a diff of this file (controller ruling R1, plan 2 Task 5; one file for the one h7
 * Seed prototype board since Task 6d).
 *
 * BYTE-STABLE BY CONSTRUCTION: refs in reading order, pins by pad then pin key, keys in a fixed order,
 * two-space indentation and one trailing newline. Nothing in it depends on the order refs are given in,
 * on a clock or on a path. A later step regenerates it and refuses when the committed bytes differ, so a
 * non-deterministic byte here would be a false refusal there; integration/circuits/h7-seed-prototype-board.test.ts
 * holds two generations identical.
 */
import type { Network } from "../../lib/model/types.ts"
import { compareRefs, modelParts } from "./model-board.ts"
import type { ModelBoardContext } from "./model-board.ts"

export const MODEL_PARTITION_FILE = "model-partition.json"

export function modelPartitionJson(
  network: Network,
  designators: Readonly<Record<string, string>>,
  refs: readonly string[],
  context: ModelBoardContext,
): string {
  const parts = modelParts(network, designators, refs, context).map((part) => ({
    ref: part.ref,
    id: part.id,
    footprint: part.fpid,
    pins: [...part.pins]
      .sort((a, b) => compareRefs(a.pad, b.pad) || compareRefs(a.pin, b.pin))
      .map((pin) => ({ pad: pin.pad, pin: pin.pin, net: pin.connection.kind === "nc" ? null : pin.connection.net })),
  }))
  return `${JSON.stringify({ parts }, null, 2)}\n`
}
