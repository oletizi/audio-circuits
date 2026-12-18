/**
 * The PCB tooling's one answer to "which board, and which of its files".
 *
 * A board directory holds a `pcb-board.json`; nothing under `tools/pcb/` or
 * `make/pcb.mk` names a board. The directory is the whole of the context, the
 * same way `make/board.mk` treats `$(CURDIR)`: there is no `BOARD=` variable and
 * no environment variable, because two ways to say which board is two places for
 * one fact to be wrong.
 *
 * ```json
 * {
 *   "basename": "pt2399-core",
 *   "intent": "floorplan-intent.json",
 *   "rules": "placement-rules.json",
 *   "policy": "placement-policy.json",
 *   "fabFloor": "route-fab-floor.txt",
 *   "projectLibraries": { "pt2399-core": "pt2399-core.pretty" }
 * }
 * ```
 *
 * Every path is relative to the board directory and is returned absolute.
 *
 * WHY EACH KEY IS REQUIRED OR OPTIONAL.
 * - `basename` and `fabFloor` and `projectLibraries` are required: the board and
 *   its schematic and project share one basename (DRC needs it), the router has
 *   no standing floor without a declared one, and a board that draws no
 *   footprints of its own says so with `{}` rather than by omission.
 * - `model` and `modelBoard` are optional: a board checked against the canonical model
 *   as well as its schematic (`make pcb-model-check`, `./model-check-cli.ts`) names the
 *   circuit module that exports its `MODEL_BOARD_SOURCE` (a path, like the others) and
 *   which of that module's partitions it is (a NAME, not a path). See `./model-source.ts`.
 * - `geometry` and `geometryBoard` are optional, and paired the same way: a board with a fixed outline, anchors and
 *   keep-outs (`make pcb-geometry`, `./pcb-geometry-cli.ts`) names the circuit module exporting its
 *   `BOARD_GEOMETRY_SOURCE` and which of its boards this is. See `./geometry-source.ts`.
 * - `layoutData` is optional: a board in a box names the circuit module exporting `LAYOUT_DATA_SOURCE` (the mechanical
 *   volumes, part heights, box and population manifest; `./layout-data.ts`), which a layout run binds into its input
 *   set (`./input-set.ts`) and the box view draws (`./box-view.ts`). A board with no box declares none.
 * - `pourSubject` is optional: `{ groundNet, supplyNet, icReference }`, what a layout run's pour measurement is about
 *   (`./pour.ts`). Without it the run records that check as refused, by name, rather than measuring another board's
 *   subject.
 * - `routeKeepouts` is optional: rule areas the layout runner draws over placed parts before routing (G370,
 *   `./route-keepout-config.ts`). A board without it is routed as before.
 * - `intent`, `rules` and `policy` are optional because they are the criteria a
 *   board's placement is graded against, and criteria reach an artifact only
 *   after independent review and owner approval (CLAUDE.md). A board without
 *   them has none yet; a verb that needs one refuses by name (`requireKey`).
 *
 * An unknown key is refused, never ignored: a mistyped `fabflor` would otherwise
 * read as "not declared". Adding a key is one entry in `KEYS` below and one
 * field on `PcbBoardConfig`; the loader does not otherwise change.
 */
import fs from "node:fs"
import path from "node:path"
import { parseRouteKeepouts, type RouteKeepoutDecl } from "./route-keepout-config.ts"

export const PCB_BOARD_FILE = "pcb-board.json"

export interface PcbBoardConfig {
  /** The board directory, absolute. */
  readonly dir: string
  /** The shared basename of `<basename>.kicad_pcb`, `.kicad_sch` and `.kicad_pro` in `dir`. */
  readonly basename: string
  readonly intent?: string
  readonly rules?: string
  readonly policy?: string
  /**
   * The board's custom design rules, `<basename>.kicad_dru` beside it, when it declares them as a criterion (h7 Seed
   * bench board plan, Task 9 fix round 1): `./approval-record.ts` then binds them like the intent, rules and policy.
   */
  readonly customRules?: string
  readonly fabFloor: string
  /** Footprint library nickname to its `.pretty` directory, for footprints this board draws itself. */
  readonly projectLibraries: Readonly<Record<string, string>>
  /** The circuit module exporting `MODEL_BOARD_SOURCE`, for a board checked against the model. */
  readonly model?: string
  /** Which board of that module's partition this directory is. */
  readonly modelBoard?: string
  /** The circuit module exporting `BOARD_GEOMETRY_SOURCE`, for a board with a fixed geometry. */
  readonly geometry?: string
  /** Which of that module's boards this directory is. */
  readonly geometryBoard?: string
  /**
   * The circuit module exporting `LAYOUT_DATA_SOURCE` (`./layout-data.ts`): the volumes, heights, box and population
   * manifest a layout run binds and the box view draws. Absent for a board with no box.
   */
  readonly layoutData?: string
  /**
   * What the pour measurement (`./pour.ts`) is about on this board: its ground net, its supply net and the IC the
   * continuity figure is taken round. A layout run measures the final board's pour only when it is declared; it is
   * a measurement subject, not a threshold (the owner declined pour thresholds, G314).
   */
  readonly pourSubject?: { readonly groundNet: string; readonly supplyNet: string; readonly icReference: string }
  /** Keep-outs the layout runner draws over placed parts before routing (`./route-keepout-config.ts`, G370). */
  readonly routeKeepouts?: readonly RouteKeepoutDecl[]
}

/** A key a verb needs and the board did not declare. */
export type OptionalKey = "intent" | "rules" | "policy"

const REQUIRED_KEYS = ["basename", "fabFloor", "projectLibraries"] as const
const OPTIONAL_KEYS = ["intent", "rules", "policy", "customRules", "model", "modelBoard", "geometry", "geometryBoard", "layoutData", "pourSubject", "routeKeepouts"] as const
const KEYS: ReadonlySet<string> = new Set<string>([...REQUIRED_KEYS, ...OPTIONAL_KEYS])

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function stringKey(raw: Readonly<Record<string, unknown>>, key: string, file: string): string | undefined {
  const value = raw[key]
  if (value === undefined) return undefined
  if (typeof value !== "string" || value === "") {
    throw new Error(`${file}: key "${key}" must be a non-empty string, got ${JSON.stringify(value)}.`)
  }
  return value
}

function requiredString(raw: Readonly<Record<string, unknown>>, key: string, file: string): string {
  const value = stringKey(raw, key, file)
  if (value === undefined) throw new Error(`${file}: required key "${key}" is missing.`)
  return value
}

export function loadPcbBoardConfig(dir: string): PcbBoardConfig {
  const absoluteDir = path.resolve(dir)
  const file = path.join(absoluteDir, PCB_BOARD_FILE)
  if (!fs.existsSync(file)) {
    throw new Error(
      `${file} does not exist. A directory the PCB tooling acts on declares its board there ` +
        `(keys: ${[...REQUIRED_KEYS].join(", ")} required; ${[...OPTIONAL_KEYS].join(", ")} optional). ` +
        "No board is assumed: naming one here would make the tooling serve exactly one circuit again.",
    )
  }
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (!isRecord(raw)) throw new Error(`${file} must hold a JSON object.`)
  for (const key of Object.keys(raw)) {
    if (!KEYS.has(key)) {
      throw new Error(`${file}: unknown key "${key}". Known keys: ${[...KEYS].join(", ")}. It is refused rather than ignored so a typo cannot read as "not declared".`)
    }
  }
  for (const key of REQUIRED_KEYS) {
    if (raw[key] === undefined) {
      throw new Error(`${file}: required key "${key}" is missing. Declare it; it is not defaulted, because a default is a board's name written into the tooling.`)
    }
  }

  const basename = requiredString(raw, "basename", file)
  const fabFloor = requiredString(raw, "fabFloor", file)
  const libraries = raw["projectLibraries"]
  if (!isRecord(libraries)) {
    throw new Error(`${file}: key "projectLibraries" must be an object of nickname to .pretty directory (use {} for none).`)
  }
  const projectLibraries: Record<string, string> = {}
  for (const [nickname, relative] of Object.entries(libraries)) {
    if (typeof relative !== "string" || relative === "") {
      throw new Error(`${file}: projectLibraries["${nickname}"] must be a non-empty directory path, got ${JSON.stringify(relative)}.`)
    }
    projectLibraries[nickname] = path.resolve(absoluteDir, relative)
  }

  const resolveOptional = (key: OptionalKey): string | undefined => {
    const value = stringKey(raw, key, file)
    return value === undefined ? undefined : path.resolve(absoluteDir, value)
  }
  const intent = resolveOptional("intent")
  const rules = resolveOptional("rules")
  const policy = resolveOptional("policy")
  const customRulesValue = stringKey(raw, "customRules", file)
  const customRules = customRulesValue === undefined ? undefined : path.resolve(absoluteDir, customRulesValue)
  if (customRules !== undefined && customRules !== path.join(absoluteDir, `${basename}.kicad_dru`)) {
    throw new Error(
      `${file}: "customRules" is ${customRulesValue}, and KiCad loads a board's custom rules only from ${basename}.kicad_dru beside it. ` +
        "A declared rules file KiCad never reads would be an approved criterion nothing checks.",
    )
  }
  const modelValue = stringKey(raw, "model", file)
  const model = modelValue === undefined ? undefined : path.resolve(absoluteDir, modelValue)
  const modelBoard = stringKey(raw, "modelBoard", file)
  if ((model === undefined) !== (modelBoard === undefined)) {
    throw new Error(`${file}: "model" and "modelBoard" are declared together or not at all; one without the other names no board.`)
  }
  const geometryValue = stringKey(raw, "geometry", file)
  const geometry = geometryValue === undefined ? undefined : path.resolve(absoluteDir, geometryValue)
  const geometryBoard = stringKey(raw, "geometryBoard", file)
  if ((geometry === undefined) !== (geometryBoard === undefined)) {
    throw new Error(`${file}: "geometry" and "geometryBoard" are declared together or not at all; one without the other names no board.`)
  }
  const layoutDataValue = stringKey(raw, "layoutData", file)
  const layoutData = layoutDataValue === undefined ? undefined : path.resolve(absoluteDir, layoutDataValue)
  const pourRaw = raw["pourSubject"]
  let pourSubject: PcbBoardConfig["pourSubject"]
  if (pourRaw !== undefined) {
    if (!isRecord(pourRaw)) throw new Error(`${file}: "pourSubject" must be an object { groundNet, supplyNet, icReference }.`)
    pourSubject = {
      groundNet: requiredString(pourRaw, "groundNet", `${file} pourSubject`),
      supplyNet: requiredString(pourRaw, "supplyNet", `${file} pourSubject`),
      icReference: requiredString(pourRaw, "icReference", `${file} pourSubject`),
    }
  }
  const routeKeepouts = raw["routeKeepouts"] === undefined ? undefined : parseRouteKeepouts(raw["routeKeepouts"], file)
  return {
    dir: absoluteDir,
    basename,
    ...(intent !== undefined ? { intent } : {}),
    ...(rules !== undefined ? { rules } : {}),
    ...(policy !== undefined ? { policy } : {}),
    ...(customRules !== undefined ? { customRules } : {}),
    ...(model !== undefined ? { model } : {}),
    ...(modelBoard !== undefined ? { modelBoard } : {}),
    ...(geometry !== undefined ? { geometry } : {}),
    ...(geometryBoard !== undefined ? { geometryBoard } : {}),
    ...(layoutData !== undefined ? { layoutData } : {}),
    ...(pourSubject !== undefined ? { pourSubject } : {}),
    ...(routeKeepouts !== undefined ? { routeKeepouts } : {}),
    fabFloor: path.resolve(absoluteDir, fabFloor),
    projectLibraries,
  }
}

/** The board's `.kicad_pcb`, beside its schematic under one basename. */
export function boardPath(config: PcbBoardConfig): string {
  return path.join(config.dir, `${config.basename}.kicad_pcb`)
}

export function schematicPath(config: PcbBoardConfig): string {
  return path.join(config.dir, `${config.basename}.kicad_sch`)
}

/** Where derived artifacts for this board go: `build/pcb/<basename>` under the repository root. */
export function buildDir(config: PcbBoardConfig, repoRoot: string): string {
  return path.join(repoRoot, "build", "pcb", config.basename)
}

/** An optional criterion a verb needs. Refuses by name when the board declared none. */
export function requireKey(config: PcbBoardConfig, key: OptionalKey, verb: string): string {
  const value = config[key]
  if (value === undefined) {
    throw new Error(
      `${path.join(config.dir, PCB_BOARD_FILE)} declares no "${key}", and ${verb} needs one. ` +
        "Criteria are not invented by the agent producing the board: add the file after review and owner approval, then declare it.",
    )
  }
  return value
}
