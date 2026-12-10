/**
 * A SIZE-SEARCH CANDIDATE, STAGED AS ONE COHERENT BOARD DIRECTORY (h7 Seed bench board plan, Task 10).
 *
 * The layout runner does not apply a board's geometry; its consumers each resolve the board's own configuration:
 * `verifyApproval` matches rows by `path.relative(config.dir, file)` (`./approval-record.ts`), `loadBoardGeometry` and
 * `loadLayoutData` import the modules `pcb-board.json` names, and `prepareSeedInput` stages the board in `config.dir`
 * and checks its locks (`./run-stage.ts`). So a candidate size is a DIRECTORY that all of them read, and every
 * size-dependent input in it comes from one (width, height) through the geometry module's `CANDIDATE_INPUTS_FOR_SIZE`:
 *
 * - `candidate-inputs.json`: that function's geometry and layout data at the size, with the module and size they came
 *   from; `candidate-inputs.ts` exports `BOARD_GEOMETRY_SOURCE` and `LAYOUT_DATA_SOURCE` from it, and the staged
 *   `pcb-board.json` names it as `geometry` and `layoutData`, so the run binds the candidate's anchors, keep-outs,
 *   volumes and bench frame and not the board directory's;
 * - the staged board: the committed board copied, then that geometry written onto it by the `pcb-geometry` writer
 *   (`./pcb-geometry.ts`): Edge.Cuts, the mounting holes, the keep-outs and the anchors, relocated and locked;
 * - COPIED BYTE-IDENTICAL, under the same names: the project, the sheets, the model partition, every criteria file
 *   (intent, rules, policy, fab floor and the custom rules, which DRC reads beside the board and the approval binds as
 *   `customRules`) and `APPROVAL.md`, so `verifyApproval` matches each row by its approved name and sha256. The
 *   approval record is never edited.
 *
 * ONE DEPARTURE FROM BYTE-IDENTICAL, and it is not a criterion: the library tables. `fp-lib-table` and `sym-lib-table`
 * reach the project libraries through `${KIPRJMOD}/../../..`, which from a candidate directory two levels deeper names
 * nothing. They are written with `${KIPRJMOD}` replaced by the board directory, which is what `stageBoard` already does
 * to every stage a run makes (`./run-stage.ts`); no input-set role hashes them.
 *
 * The staged `pcb-board.json` keeps every other key, its paths re-written relative to the candidate directory so they
 * name the same files.
 */
import fs from "node:fs"
import path from "node:path"
import { APPROVAL_FILE } from "./approval-record.ts"
import { boardPath, loadPcbBoardConfig, PCB_BOARD_FILE, type PcbBoardConfig } from "./board-config.ts"
import { boardGeometry, type BoardGeometry } from "./board-geometry.ts"
import { BOARD_GEOMETRY_EXPORT, loadBoardGeometry } from "./geometry-source.ts"
import { LAYOUT_DATA_EXPORT, layoutData } from "./layout-data.ts"
import { MODEL_PARTITION_FILE } from "./model-partition.ts"
import { writeBoardGeometry } from "./pcb-geometry.ts"

export const CANDIDATE_INPUTS_EXPORT = "CANDIDATE_INPUTS_FOR_SIZE"
export const CANDIDATE_INPUTS_JSON = "candidate-inputs.json"
export const CANDIDATE_INPUTS_MODULE = "candidate-inputs.ts"
const LIBRARY_TABLES = ["fp-lib-table", "sym-lib-table"] as const

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

export interface CandidateInputs {
  readonly geometry: BoardGeometry
  /** The layout data as the function returned it, checked by `layoutData`; `undefined` for a board that declares none. */
  readonly layoutData: unknown
}

/** The geometry module's `CANDIDATE_INPUTS_FOR_SIZE[geometryBoard](width, height)`, each half checked by its reader. */
export async function candidateInputsFor(config: PcbBoardConfig, width: number, height: number): Promise<CandidateInputs> {
  const file = path.join(config.dir, PCB_BOARD_FILE)
  if (config.geometry === undefined || config.geometryBoard === undefined) {
    throw new Error(`${file} declares no "geometry" and "geometryBoard"; a size search stages a candidate's geometry from the module that names it, and there is none.`)
  }
  const module: unknown = await import(config.geometry)
  const table = isRecord(module) ? module[CANDIDATE_INPUTS_EXPORT] : undefined
  if (!isRecord(table)) {
    throw new Error(
      `${config.geometry} (named by ${file}) exports no ${CANDIDATE_INPUTS_EXPORT} (board name to a function of (width, height) ` +
        "returning { geometry, layoutData }). A size search stages every size-dependent input of a candidate from one size through it; " +
        `${BOARD_GEOMETRY_EXPORT} alone is the board at one size, and staging from it would bind one size's inputs to another's board. Nothing is staged.`,
    )
  }
  const fn = table[config.geometryBoard]
  if (typeof fn !== "function") {
    throw new Error(`${config.geometry}'s ${CANDIDATE_INPUTS_EXPORT} has no function for board "${config.geometryBoard}" (named by ${file}). Its boards: ${Object.keys(table).join(", ")}.`)
  }
  const result: unknown = Reflect.apply(fn, undefined, [width, height])
  if (!isRecord(result)) throw new Error(`${config.geometry} ${CANDIDATE_INPUTS_EXPORT}.${config.geometryBoard}(${width}, ${height}) returned no { geometry, layoutData } object`)
  const where = `${config.geometry} ${CANDIDATE_INPUTS_EXPORT}.${config.geometryBoard}(${width}, ${height})`
  const geometry = boardGeometry(result["geometry"], `${where}.geometry`)
  if (config.layoutData !== undefined) layoutData(result["layoutData"], `${where}.layoutData`)
  return { geometry, layoutData: config.layoutData === undefined ? undefined : result["layoutData"] }
}

/** A path inside `config.dir`, by its name there; refuses a criterion kept elsewhere, since the approval matches by that name. */
function nameInside(config: PcbBoardConfig, file: string, role: string): string {
  const name = path.relative(config.dir, file)
  if (name.startsWith("..") || path.isAbsolute(name)) {
    throw new Error(`${config.dir}/${PCB_BOARD_FILE}: ${role} is ${file}, outside the board directory. A candidate copies it under its name there, which is how APPROVAL.md names it; one outside has no such name.`)
  }
  return name
}

function copyNamed(from: string, to: string, name: string): void {
  const source = path.join(from, name)
  if (!fs.existsSync(source)) throw new Error(`${source} does not exist; a candidate copies it byte-identical and does not stage without it`)
  fs.mkdirSync(path.dirname(path.join(to, name)), { recursive: true })
  fs.copyFileSync(source, path.join(to, name))
}

/** The generated module the staged `pcb-board.json` names: both exports read the JSON beside it on every access. */
function moduleText(board: string): string {
  return [
    "/**",
    ` * GENERATED by tools/pcb/candidate.ts stageCandidate: this size-search candidate's geometry and layout data, read from`,
    ` * ./${CANDIDATE_INPUTS_JSON} on every access (a getter, so a re-staged directory is never served from a module cache).`,
    " * Do not edit; re-stage the candidate.",
    " */",
    'import fs from "node:fs"',
    'import path from "node:path"',
    "",
    "function field(key: string): unknown {",
    `  const raw: unknown = JSON.parse(fs.readFileSync(path.join(import.meta.dir, ${JSON.stringify(CANDIDATE_INPUTS_JSON)}), "utf8"))`,
    "  const value: unknown = typeof raw === \"object\" && raw !== null ? Reflect.get(raw, key) : undefined",
    `  if (value === undefined) throw new Error(\`\${import.meta.dir}/${CANDIDATE_INPUTS_JSON} carries no \${key}; re-stage the candidate\`)`,
    "  return value",
    "}",
    "",
    `export const ${BOARD_GEOMETRY_EXPORT} = {`,
    `  get ${JSON.stringify(board)}(): unknown {`,
    '    return field("geometry")',
    "  },",
    "}",
    "",
    `export const ${LAYOUT_DATA_EXPORT} = {`,
    `  get ${JSON.stringify(board)}(): unknown {`,
    '    return field("layoutData")',
    "  },",
    "}",
    "",
  ].join("\n")
}

/**
 * Stages the candidate of size `width` x `height` in `dir` (module comment) and returns its configuration. `dir` may
 * hold an earlier staging of a candidate: every staged file is rewritten, and anything else there (a `runs/` directory)
 * is left alone.
 */
export async function stageCandidate(config: PcbBoardConfig, width: number, height: number, dir: string): Promise<PcbBoardConfig> {
  if (!(Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0)) throw new Error(`stageCandidate: ${width} x ${height} mm is not a size (both must be finite and positive). Pass a size from outlineCandidates; none is defaulted, since a guessed size would stage a board nobody asked for.`)
  const target = path.resolve(dir)
  if (target === config.dir) throw new Error(`${target} is the board directory itself; a candidate is staged beside it, never over it`)
  const inputs = await candidateInputsFor(config, width, height)
  fs.mkdirSync(target, { recursive: true })

  const criteria: Record<string, string> = {}
  for (const role of ["intent", "rules", "policy", "customRules"] as const) {
    const file = config[role]
    if (file !== undefined) criteria[role] = nameInside(config, file, role)
  }
  const fabFloor = nameInside(config, config.fabFloor, "fabFloor")
  const copies = [
    `${config.basename}.kicad_pro`, `${config.basename}.kicad_pcb`, APPROVAL_FILE, fabFloor, ...Object.values(criteria),
    // DRC reads the custom rules beside the board whether or not the board declares them as a criterion.
    ...(fs.existsSync(path.join(config.dir, `${config.basename}.kicad_dru`)) ? [`${config.basename}.kicad_dru`] : []),
    ...fs.readdirSync(config.dir).filter((name) => name.endsWith(".kicad_sch")),
    ...(config.model !== undefined ? [MODEL_PARTITION_FILE] : []),
  ]
  for (const name of new Set(copies)) copyNamed(config.dir, target, name)
  for (const table of LIBRARY_TABLES) {
    const file = path.join(config.dir, table)
    if (fs.existsSync(file)) fs.writeFileSync(path.join(target, table), fs.readFileSync(file, "utf8").split("${KIPRJMOD}").join(config.dir))
  }

  const relative = (file: string): string => path.relative(target, file)
  const libraries = Object.fromEntries(Object.entries(config.projectLibraries).map(([nickname, abs]) => [nickname, relative(abs)]))
  const staged = {
    basename: config.basename,
    ...criteria,
    fabFloor,
    projectLibraries: libraries,
    ...(config.model !== undefined ? { model: relative(config.model), modelBoard: config.modelBoard } : {}),
    geometry: CANDIDATE_INPUTS_MODULE,
    geometryBoard: config.geometryBoard,
    ...(config.layoutData !== undefined ? { layoutData: CANDIDATE_INPUTS_MODULE } : {}),
    ...(config.pourSubject !== undefined ? { pourSubject: config.pourSubject } : {}),
  }
  fs.writeFileSync(path.join(target, PCB_BOARD_FILE), `${JSON.stringify(staged, null, 2)}\n`)
  const record = { from: config.geometry, board: config.geometryBoard, width, height, geometry: inputs.geometry, ...(inputs.layoutData !== undefined ? { layoutData: inputs.layoutData } : {}) }
  fs.writeFileSync(path.join(target, CANDIDATE_INPUTS_JSON), `${JSON.stringify(record, null, 2)}\n`)
  fs.writeFileSync(path.join(target, CANDIDATE_INPUTS_MODULE), moduleText(String(config.geometryBoard)))

  const candidate = loadPcbBoardConfig(target)
  const geometry = await loadBoardGeometry(candidate)
  writeBoardGeometry(boardPath(candidate), candidate.basename, geometry, candidate.projectLibraries)
  return candidate
}
