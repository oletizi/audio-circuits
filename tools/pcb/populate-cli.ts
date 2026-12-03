/**
 * `bun tools/pcb/populate-cli.ts <board-dir>` - what `make -C <board-dir> pcb-populate` runs.
 *
 * Populates the board directory's EMPTY `<basename>.kicad_pcb` from the model its `pcb-board.json` names
 * (`./model-source.ts`, `./populate-from-model.ts`), verified off the written file, then writes the
 * board's `model-partition.json` (`./model-partition.ts`). The partition is written only after the board
 * passes, so the two committed files always describe one model.
 *
 * Exits 0 on success and 2 on a refusal, the convention `./update-cli.ts` uses.
 */
import fs from "node:fs"
import path from "node:path"
import { boardPath, loadPcbBoardConfig } from "./board-config.ts"
import { MODEL_PARTITION_FILE, modelPartitionJson } from "./model-partition.ts"
import { loadModelBoardInputs } from "./model-source.ts"
import { populateBoardFromModel, PopulateRefusal } from "./populate-from-model.ts"

const [dir, ...extra] = process.argv.slice(2)
if (dir === undefined || extra.length > 0) {
  console.error("usage: bun tools/pcb/populate-cli.ts <board-dir>")
  process.exit(2)
}

try {
  const config = loadPcbBoardConfig(dir)
  const inputs = await loadModelBoardInputs(config)
  const board = boardPath(config)
  const result = populateBoardFromModel(board, inputs)
  const partition = path.join(config.dir, MODEL_PARTITION_FILE)
  fs.writeFileSync(partition, modelPartitionJson(inputs.network, inputs.designators, inputs.refs, inputs.context))
  console.log(`wrote: ${board} and ${partition}`)
  console.log(JSON.stringify({ parts: inputs.refs.length, footprints: result.footprints, nettedPads: result.nettedPads }))
  process.exit(0)
} catch (error) {
  if (error instanceof PopulateRefusal) {
    console.error(`REFUSED: ${error.message}`)
    process.exit(2)
  }
  throw error
}
