/**
 * WHAT THE PLAN 2 TASK 9 HEIGHT, VOLUME AND KEPT-PARTS CHECKS READ, gathered from a board directory's `pcb-board.json`
 * once, for the run registry (`./run-checks-layout.ts`) and the checks' CLIs alike:
 * - the layout data (`layoutData`): volumes, heights, box, population manifest;
 * - the height rules and box faces read from it (`./height-rules.ts`);
 * - the main board's outline, when the board's geometry is a panel (`crossBoard`'s board named "main");
 * - the population manifest (`./kept-parts-check.ts`) and its alternatives as groups of designators, through the
 *   model's designators, so a pot and the button on its axis are known never to be fitted together.
 *
 * Each input refuses by name when the board does not declare it: a board with no layout data has nothing to hold a
 * height or a volume against, and that is a refusal of the check, not a pass of it.
 */
import type { GeometryPoint } from "./board-geometry.ts"
import type { PcbBoardConfig } from "./board-config.ts"
import { loadBoardGeometry } from "./geometry-source.ts"
import { boxRules, heightRules, type BoxRules, type HeightRules } from "./height-rules.ts"
import { population, type Population } from "./kept-parts-check.ts"
import { loadLayoutData, type LayoutData } from "./layout-data.ts"
import { loadModelBoardInputs, type ModelBoardInputs } from "./model-source.ts"

export interface LayoutCheckInputs {
  readonly data: LayoutData
  readonly rules: HeightRules
  readonly box: BoxRules
  readonly population: Population
  readonly model: ModelBoardInputs
  /** Each alternative as its options, each option its parts as designators. */
  readonly related: readonly (readonly (readonly string[])[])[]
  readonly mainBoard?: readonly GeometryPoint[]
  readonly crossBoard?: readonly { readonly name: string; readonly outline: readonly GeometryPoint[] }[]
}

export async function layoutCheckInputs(config: PcbBoardConfig): Promise<LayoutCheckInputs> {
  const data = await loadLayoutData(config)
  const where = `${config.layoutData ?? "layoutData"}`
  const model = await loadModelBoardInputs(config)
  const manifest = population(data.population, `${where} population`)
  const related = manifest.alternatives.map((a) => Object.values(a.options).map((ids) => ids.map((id) => {
    const ref = model.designators[id]
    if (ref === undefined) throw new Error(`${where}: the population manifest's alternative ${a.id} names ${id}, which has no designator in the model (${config.model ?? "model"}); a part nobody can find on the board cannot be grouped`)
    return ref
  })))
  const geometry = config.geometry === undefined ? undefined : await loadBoardGeometry(config)
  const boards = geometry?.crossBoard?.boards
  const main = boards?.find((b) => b.name === "main")
  if (boards !== undefined && main === undefined) {
    throw new Error(`${config.geometry ?? "geometry"}: a panel whose crossBoard names no board "main" (${boards.map((b) => b.name).join(", ")}); the box's frame is the main board's, so the checks cannot tell which parts it holds`)
  }
  return {
    data, model, related,
    rules: heightRules(data.heights, `${where} heights`),
    box: boxRules(data.box, `${where} box`),
    population: manifest,
    ...(main !== undefined ? { mainBoard: main.outline } : {}),
    ...(boards !== undefined ? { crossBoard: boards } : {}),
  }
}
