/**
 * WHAT THE PLAN 2 TASK 9 HEIGHT, VOLUME AND KEPT-PARTS CHECKS READ, gathered from a board directory's `pcb-board.json`
 * once, for the run registry (`./run-checks-layout.ts`) and the checks' CLIs alike:
 * - the layout data (`layoutData`): volumes, heights, box or bench frame, population manifest;
 * - the height rules and the mechanical profile read from it (`./height-rules.ts`): the box profile, with the box's
 *   faces, or the bench profile, with none (h7 Seed bench board plan, Task 6); the heights are held to the profile
 *   here, so a bench board whose heights carry an enclosure notion refuses before any check runs;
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
import { heightRules, profileRules, requireProfileHeights, type HeightRules, type MechanicalProfile } from "./height-rules.ts"
import { population, type Population } from "./kept-parts-check.ts"
import { loadLayoutData, type LayoutData } from "./layout-data.ts"
import { loadModelBoardInputs, type ModelBoardInputs } from "./model-source.ts"

export interface LayoutCheckInputs {
  readonly data: LayoutData
  readonly rules: HeightRules
  readonly profile: MechanicalProfile
  readonly population: Population
  readonly model: ModelBoardInputs
  /** Each alternative as its options, each option its parts as designators. */
  readonly related: readonly (readonly (readonly string[])[])[]
  readonly mainBoard?: readonly GeometryPoint[]
  readonly crossBoard?: readonly { readonly name: string; readonly outline: readonly GeometryPoint[] }[]
}

type Boards = readonly { readonly name: string; readonly outline: readonly GeometryPoint[] }[]

/** The inputs from layout data and a model already in hand; `where` names the layout data in a refusal. */
export function layoutCheckInputsFrom(data: LayoutData, model: ModelBoardInputs, where: string, boards?: Boards): LayoutCheckInputs {
  const manifest = population(data.population, `${where} population`)
  const related = manifest.alternatives.map((a) => Object.values(a.options).map((ids) => ids.map((id) => {
    const ref = model.designators[id]
    if (ref === undefined) throw new Error(`${where}: the population manifest's alternative ${a.id} names ${id}, which has no designator in the model; a part nobody can find on the board cannot be grouped`)
    return ref
  })))
  const main = boards?.find((b) => b.name === "main")
  if (boards !== undefined && main === undefined) {
    throw new Error(`${where}: a panel whose crossBoard names no board "main" (${boards.map((b) => b.name).join(", ")}); the box's frame is the main board's, so the checks cannot tell which parts it holds`)
  }
  const rules = heightRules(data.heights, `${where} heights`)
  const profile = profileRules(data, where)
  requireProfileHeights(rules, profile, `${where} heights`)
  return {
    data, model, related, rules, profile,
    population: manifest,
    ...(main !== undefined ? { mainBoard: main.outline } : {}),
    ...(boards !== undefined ? { crossBoard: boards } : {}),
  }
}

export async function layoutCheckInputs(config: PcbBoardConfig): Promise<LayoutCheckInputs> {
  const data = await loadLayoutData(config)
  const where = `${config.layoutData ?? "layoutData"}`
  const model = await loadModelBoardInputs(config)
  const geometry = config.geometry === undefined ? undefined : await loadBoardGeometry(config)
  return layoutCheckInputsFrom(data, model, where, geometry?.crossBoard?.boards)
}
