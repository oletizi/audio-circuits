/**
 * THE INPUT SET OF A LAYOUT RUN: every input a candidate board was made from or is judged against, by role, each with
 * where it is and its sha256 (plan 2 Task 8). A layout run writes it into its manifest; Task 10's approval binds to it
 * and Task 11's export compares against it, so a criterion, a model or a geometry changed after approval is caught
 * while the board's own bytes stay the same (Review Focus 7).
 *
 * THE ROLES, each either PRESENT (a path and a sha256) or NOT DECLARED (a reason): a role is never silently missing,
 * so two sets always compare role by role, and a role that becomes declared later changes the set.
 *
 * - `model-partition`: the model restricted to the board's refs with their footprint assignments, as the canonical
 *   text `./model-partition.ts` writes. It is REGENERATED from the model here and its sha256 is of the regeneration;
 *   the committed `model-partition.json` beside the board must equal it byte for byte, or this refuses - a stale
 *   committed partition would otherwise bind an approval to a model nobody ran.
 * - `kicad-pro`, `kicad-dru`: the board's project and custom rules files (the `.kicad_dru` only when there is one).
 * - `fab-floor`, `intent`, `rules`, `policy`: the files `pcb-board.json` names.
 * - `anchors`, `keepouts`: from the fixed geometry (`./geometry-source.ts`): the anchors and the owner-placed parts;
 *   the keep-outs.
 * - `volumes`, `heights`, `box`, `population`: from the layout data (`./layout-data.ts`). Under the bench profile
 *   (h7 Seed bench board plan, Task 6) the layout data has no box, and `bench-frame`, its bench frame, is bound in the
 *   box's place: the roles are then `BENCH_INPUT_ROLES`. A board with no layout data has the box's roles, each of the
 *   layout data's not declared, as before.
 *   A role taken from a module is hashed as CANONICAL JSON of the loaded value (keys sorted, no whitespace) and its
 *   `path` names the module and the export; a role taken from a file is hashed as the file's bytes.
 *
 * `kicad-pcb`, the candidate board, is not a role of `inputSet`: it does not exist until a run writes it, and
 * `withBoard` adds it then.
 */
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { boardPath, PCB_BOARD_FILE, type PcbBoardConfig } from "./board-config.ts"
import { BOARD_GEOMETRY_EXPORT, loadBoardGeometry } from "./geometry-source.ts"
import { LAYOUT_DATA_EXPORT, loadLayoutData } from "./layout-data.ts"
import { MODEL_PARTITION_FILE, modelPartitionJson } from "./model-partition.ts"
import { loadModelBoardInputs } from "./model-source.ts"

export const INPUT_ROLES = [
  "model-partition", "kicad-pro", "kicad-dru", "fab-floor", "intent", "rules", "policy",
  "anchors", "keepouts", "volumes", "heights", "box", "population",
] as const

export type InputRole = (typeof INPUT_ROLES)[number]

/** The roles under the bench profile: the box's, with `bench-frame` in `box`'s place. */
export const BENCH_INPUT_ROLES = [
  "model-partition", "kicad-pro", "kicad-dru", "fab-floor", "intent", "rules", "policy",
  "anchors", "keepouts", "volumes", "heights", "bench-frame", "population",
] as const

export type BenchInputRole = (typeof BENCH_INPUT_ROLES)[number]

export interface PresentInput {
  readonly role: string
  readonly status: "present"
  readonly path: string
  readonly sha256: string
  /** `file`: the bytes of `path`. `canonical-json`: the loaded value, serialised with sorted keys. `canonical-text`: a generated text. */
  readonly form: "file" | "canonical-json" | "canonical-text"
}

export interface UndeclaredInput {
  readonly role: string
  readonly status: "not-declared"
  readonly reason: string
}

export type InputEntry = PresentInput | UndeclaredInput

export interface InputSet {
  /** Keyed by `INPUT_ROLES` (the box profile, or no layout data) or `BENCH_INPUT_ROLES` (the bench profile), in that order. */
  readonly roles: Readonly<Record<string, InputEntry>>
}

export const sha256Text = (text: string | Buffer): string => createHash("sha256").update(text).digest("hex")

/** JSON with every object's keys sorted, recursively, and no whitespace: one value, one text. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((v) => canonicalJson(v === undefined ? null : v)).join(",")}]`
  if (typeof value === "object" && value !== null) {
    const keys = Object.keys(value).sort()
    const parts: string[] = []
    for (const key of keys) {
      const v: unknown = Reflect.get(value, key)
      if (v === undefined) continue
      parts.push(`${JSON.stringify(key)}:${canonicalJson(v)}`)
    }
    return `{${parts.join(",")}}`
  }
  if (typeof value === "number" && !Number.isFinite(value)) throw new Error(`canonicalJson: ${value} has no JSON form`)
  if (typeof value === "function" || typeof value === "symbol" || typeof value === "bigint") {
    throw new Error(`canonicalJson: a ${typeof value} is not data and cannot be bound into an input set`)
  }
  return JSON.stringify(value)
}

const fileInput = (role: string, file: string): PresentInput => {
  if (!fs.existsSync(file)) throw new Error(`input "${role}": ${file} does not exist`)
  return { role, status: "present", path: file, sha256: sha256Text(fs.readFileSync(file)), form: "file" }
}

const jsonInput = (role: string, where: string, value: unknown): PresentInput =>
  ({ role, status: "present", path: where, sha256: sha256Text(canonicalJson(value)), form: "canonical-json" })

const undeclared = (role: string, reason: string): UndeclaredInput => ({ role, status: "not-declared", reason })

async function modelPartition(config: PcbBoardConfig, file: string): Promise<InputEntry> {
  if (config.model === undefined) {
    return undeclared("model-partition", `${file} declares no "model"; this board is checked against its schematic only`)
  }
  const inputs = await loadModelBoardInputs(config)
  const text = modelPartitionJson(inputs.network, inputs.designators, inputs.refs, inputs.context)
  const committed = path.join(config.dir, MODEL_PARTITION_FILE)
  if (!fs.existsSync(committed) || fs.readFileSync(committed, "utf8") !== text) {
    throw new Error(
      `${committed} is ${fs.existsSync(committed) ? "not" : "missing, so not"} the model's partition. A run binds the model as that file states it, ` +
        `so a stale one would bind an approval to a model nobody ran: review the model change, then make -C ${config.dir} pcb-model-partition.`,
    )
  }
  return { role: "model-partition", status: "present", path: committed, sha256: sha256Text(text), form: "canonical-text" }
}

/** Every role's input for this board. Loads the model, geometry and layout data modules the board names. */
export async function inputSet(config: PcbBoardConfig): Promise<InputSet> {
  const file = path.join(config.dir, PCB_BOARD_FILE)
  const project = path.join(config.dir, `${config.basename}.kicad_pro`)
  const rules = path.join(config.dir, `${config.basename}.kicad_dru`)
  const criterion = (role: "intent" | "rules" | "policy"): InputEntry => {
    const value = config[role]
    return value === undefined ? undeclared(role, `${file} declares no "${role}"`) : fileInput(role, value)
  }

  let anchors: InputEntry = undeclared("anchors", `${file} declares no "geometry"`)
  let keepouts: InputEntry = undeclared("keepouts", `${file} declares no "geometry"`)
  if (config.geometry !== undefined) {
    const geometry = await loadBoardGeometry(config)
    const where = `${config.geometry} ${BOARD_GEOMETRY_EXPORT}.${String(config.geometryBoard)}`
    anchors = jsonInput("anchors", `${where}.anchors+ownerPlaced`, { anchors: geometry.anchors, ownerPlaced: geometry.ownerPlaced ?? [] })
    keepouts = jsonInput("keepouts", `${where}.keepouts`, geometry.keepouts)
  }

  const noLayout = (role: string): UndeclaredInput => undeclared(role, `${file} declares no "layoutData"`)
  let volumes: InputEntry = noLayout("volumes")
  let heights: InputEntry = noLayout("heights")
  let frame: { readonly box: InputEntry } | { readonly "bench-frame": InputEntry } = { box: noLayout("box") }
  let population: InputEntry = noLayout("population")
  if (config.layoutData !== undefined) {
    const data = await loadLayoutData(config)
    const where = `${config.layoutData} ${LAYOUT_DATA_EXPORT}.${String(config.geometryBoard)}`
    volumes = jsonInput("volumes", `${where}.volumes`, data.volumes)
    heights = jsonInput("heights", `${where}.heights`, data.heights)
    frame = data.bench !== undefined ? { "bench-frame": jsonInput("bench-frame", `${where}.bench`, data.bench) } : { box: jsonInput("box", `${where}.box`, data.box) }
    population = jsonInput("population", `${where}.population`, data.population)
  }

  return {
    roles: {
      "model-partition": await modelPartition(config, file),
      "kicad-pro": fileInput("kicad-pro", project),
      "kicad-dru": fs.existsSync(rules) ? fileInput("kicad-dru", rules) : undeclared("kicad-dru", `there is no ${path.basename(rules)} beside the board`),
      "fab-floor": fileInput("fab-floor", config.fabFloor),
      intent: criterion("intent"),
      rules: criterion("rules"),
      policy: criterion("policy"),
      anchors, keepouts, volumes, heights, ...frame, population,
    },
  }
}

/** The set with the candidate board added under `kicad-pcb`, hashed as written. */
export function withBoard(set: InputSet, candidate: string): Readonly<Record<string, InputEntry>> {
  return { ...set.roles, "kicad-pcb": fileInput("kicad-pcb", candidate) }
}

/** The committed board a run seeds from (not a role: the candidate replaces it). */
export const seedInputBoard = (config: PcbBoardConfig): PresentInput => fileInput("seed-input-board", boardPath(config))
