/**
 * `bun tools/pcb/model-check-cli.ts <board-dir> [--write-partition]` - what `make -C <board-dir> pcb-model-check`
 * runs: the board against the canonical model (`./board-model-check.ts`), the second check beside KiCad's schematic
 * parity, and the board's `model-partition.json` (`./model-partition.ts`) held to the model.
 *
 * The board directory's `pcb-board.json` names the model module and the board's partition key (`model`,
 * `modelBoard`; `./model-source.ts`).
 *
 * - Any finding of the model check exits 1, printing the findings.
 * - Without `--write-partition` the committed `model-partition.json` must equal a regeneration from the model, byte
 *   for byte; a difference or a missing file exits 1. With it, the file is written - only after the board passes, so
 *   the committed partition and the board always describe one model.
 * A refusal (the inputs could not be loaded) exits 2.
 */
import fs from "node:fs"
import path from "node:path"
import { boardPath, loadPcbBoardConfig } from "./board-config.ts"
import { boardAgainstModel } from "./board-model-check.ts"
import { MODEL_PARTITION_FILE, modelPartitionJson } from "./model-partition.ts"
import { loadModelBoardInputs } from "./model-source.ts"

const [dir, flag, ...extra] = process.argv.slice(2)
if (dir === undefined || extra.length > 0 || (flag !== undefined && flag !== "--write-partition")) {
  console.error("usage: bun tools/pcb/model-check-cli.ts <board-dir> [--write-partition]")
  process.exit(2)
}

let inputs: Awaited<ReturnType<typeof loadModelBoardInputs>>
let config: ReturnType<typeof loadPcbBoardConfig>
try {
  config = loadPcbBoardConfig(dir)
  inputs = await loadModelBoardInputs(config)
} catch (error) {
  console.error(`REFUSED: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(2)
}

const board = boardPath(config)
const check = boardAgainstModel(board, inputs.network, inputs.designators, inputs.refs, inputs.context)
const findings = Object.entries(check).filter(([, list]) => Array.isArray(list) && list.length > 0)
console.log(`model check: ${board} against ${inputs.refs.length} model part(s)`)
if (findings.length > 0) {
  console.log(JSON.stringify(Object.fromEntries(findings), null, 2))
  console.log(`FAIL: ${findings.map(([k, v]) => `${k} ${Array.isArray(v) ? v.length : "?"}`).join(", ")}`)
  process.exit(1)
}
console.log("  no finding")

const partition = path.join(config.dir, MODEL_PARTITION_FILE)
const regenerated = modelPartitionJson(inputs.network, inputs.designators, inputs.refs, inputs.context)
if (flag === "--write-partition") {
  fs.writeFileSync(partition, regenerated)
  console.log(`wrote ${partition}`)
  process.exit(0)
}
if (!fs.existsSync(partition) || fs.readFileSync(partition, "utf8") !== regenerated) {
  console.log(`FAIL: ${partition} is ${fs.existsSync(partition) ? "not" : "missing, so not"} the model's partition; regenerate it with --write-partition after reviewing the model change.`)
  process.exit(1)
}
console.log(`  ${MODEL_PARTITION_FILE} equals the model's`)
process.exit(0)
