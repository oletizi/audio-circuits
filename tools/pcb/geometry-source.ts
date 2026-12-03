/**
 * WHERE A BOARD DIRECTORY'S FIXED GEOMETRY COMES FROM. A board with a fixed outline, anchors and keep-outs declares,
 * in its `pcb-board.json`, the circuit module that holds them (`geometry`) and which of that module's boards it is
 * (`geometryBoard`). The module exports `BOARD_GEOMETRY_SOURCE`, board name to `BoardGeometry`.
 *
 * The module is loaded by path, so its export arrives untyped and is checked here field by field
 * (`./board-geometry.ts`'s readers) before anything writes a board from it.
 */
import path from "node:path"
import { boardGeometry, type BoardGeometry } from "./board-geometry.ts"
import { PCB_BOARD_FILE, type PcbBoardConfig } from "./board-config.ts"

export const BOARD_GEOMETRY_EXPORT = "BOARD_GEOMETRY_SOURCE"

export async function loadBoardGeometry(config: PcbBoardConfig): Promise<BoardGeometry> {
  const file = path.join(config.dir, PCB_BOARD_FILE)
  if (config.geometry === undefined || config.geometryBoard === undefined) {
    throw new Error(
      `${file} declares no "geometry" and "geometryBoard", so there is no fixed geometry to write onto this board. ` +
        "A board with a fixed outline and anchors names the circuit module holding them and which of its boards this is.",
    )
  }
  const module: unknown = await import(config.geometry)
  const source = typeof module === "object" && module !== null ? Reflect.get(module, BOARD_GEOMETRY_EXPORT) : undefined
  if (typeof source !== "object" || source === null) {
    throw new Error(`${config.geometry} (named by ${file}) exports no ${BOARD_GEOMETRY_EXPORT} object (board name to BoardGeometry; see tools/pcb/board-geometry.ts).`)
  }
  const board: unknown = Reflect.get(source, config.geometryBoard)
  if (board === undefined) {
    throw new Error(`${config.geometry}'s ${BOARD_GEOMETRY_EXPORT} has no board "${config.geometryBoard}" (named by ${file}). Its boards: ${Object.keys(source).join(", ")}.`)
  }
  return boardGeometry(board, `${config.geometry} ${BOARD_GEOMETRY_EXPORT}.${config.geometryBoard}`)
}
