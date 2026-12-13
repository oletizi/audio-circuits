/**
 * WHERE A BOARD DIRECTORY'S MODEL COMES FROM. A board checked against the canonical model (`./model-check-cli.ts`,
 * `./board-model-check.ts`) declares, in its `pcb-board.json`, the circuit module that holds its model (`model`) and
 * which of that module's partitions it is (`modelBoard`). The module exports `MODEL_BOARD_SOURCE`, a
 * `ModelBoardSource`.
 *
 * The module is loaded by path, so its export arrives untyped and is checked here field by field before
 * anything uses it: a module that exports the wrong shape refuses by name rather than failing deep inside
 * the check.
 */
import path from "node:path"
import type { Network } from "../../lib/model/types.ts"
import type { PcbBoardConfig } from "./board-config.ts"
import { PCB_BOARD_FILE } from "./board-config.ts"
import type { ModelBoardContext } from "./model-board.ts"

export const MODEL_BOARD_EXPORT = "MODEL_BOARD_SOURCE"

/** One board's model inputs: the network, its designators, the refs the board holds, and the context. */
export interface ModelBoardInputs {
  readonly network: Network
  readonly designators: Readonly<Record<string, string>>
  readonly refs: readonly string[]
  readonly context: ModelBoardContext
}

export interface ModelBoardSource {
  readonly network: () => Network
  readonly designators: Readonly<Record<string, string>>
  /** Board name -> the designators on it. Every model part is on exactly one. */
  readonly partition: Readonly<Record<string, readonly string[]>>
  readonly context: ModelBoardContext
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isStringRecord(value: unknown): value is Readonly<Record<string, string>> {
  return isRecord(value) && Object.values(value).every((v) => typeof v === "string")
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string")
}

function isContext(value: unknown): value is ModelBoardContext {
  return (
    isRecord(value) &&
    isRecord(value["pinNumbers"]) &&
    Object.values(value["pinNumbers"]).every(isStringRecord) &&
    isStringRecord(value["projectLibraries"]) &&
    typeof value["footprintDir"] === "string" &&
    isRecord(value["mechanicalPads"]) &&
    Object.values(value["mechanicalPads"]).every(isStringArray) &&
    isStringRecord(value["boardOnlyFootprints"])
  )
}

/** A function is accepted as the network factory; what it returns is the model's own `done()`-validated network. */
function isSource(value: unknown): value is ModelBoardSource {
  return (
    isRecord(value) &&
    typeof value["network"] === "function" &&
    isStringRecord(value["designators"]) &&
    isRecord(value["partition"]) &&
    Object.values(value["partition"]).every(isStringArray) &&
    isContext(value["context"])
  )
}

/** The board's model inputs, from the module its `pcb-board.json` names. */
export async function loadModelBoardInputs(config: PcbBoardConfig): Promise<ModelBoardInputs> {
  const file = path.join(config.dir, PCB_BOARD_FILE)
  if (config.model === undefined || config.modelBoard === undefined) {
    throw new Error(
      `${file} declares no "model" and "modelBoard", so there is no model to check this board against. ` +
        "A board checked against the model names the circuit module holding it and which of its boards this is.",
    )
  }
  const module: unknown = await import(config.model)
  const source = isRecord(module) ? module[MODEL_BOARD_EXPORT] : undefined
  if (!isSource(source)) {
    throw new Error(
      `${config.model} (named by ${file}) exports no ${MODEL_BOARD_EXPORT} of the ModelBoardSource shape ` +
        "(network(), designators, partition, context: see tools/pcb/model-source.ts).",
    )
  }
  const refs = source.partition[config.modelBoard]
  if (refs === undefined) {
    throw new Error(
      `${file} names modelBoard "${config.modelBoard}", which ${config.model}'s partition does not hold ` +
        `(it holds: ${Object.keys(source.partition).join(", ")}).`,
    )
  }
  return { network: source.network(), designators: source.designators, refs, context: source.context }
}
