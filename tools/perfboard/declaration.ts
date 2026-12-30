/**
 * A `perfboard.json` sitting beside a stripboard layout, naming the circuit
 * that layout is supposed to match and the `.vrt` that holds it.
 *
 * All paths resolve against the declaration's own directory, so a declaration
 * is readable from anywhere in the tree and says the same thing however it was
 * reached.
 *
 * `export` is REQUIRED and is not defaulted. A module may export several
 * circuits, and guessing which one a board was built from is exactly the class
 * of silent wrong answer this workflow exists to prevent.
 *
 * `sch` and `netlist` are OPTIONAL, and only ever come as a pair. Together
 * they name the dependency edge upstream of `circuit`: `sch` is the
 * hand-authored KiCad schematic, `netlist` is the s-expression export make
 * can regenerate from it. A board that declares neither keeps working
 * exactly as before this pair existed - a clone of this repository without
 * the schematic's own repository must still be able to run `make check`
 * against the checked-in netlist fixture. A board that declares only one of
 * the two has a broken declaration, not a partial one: half a dependency
 * edge names nothing.
 *
 * **A `pcb` board's `sch` may name a HIERARCHICAL ROOT SHEET (design change
 * C3), and the declaration says so by nothing more than naming it.** A
 * multi-page board's `sch` is its root `.kicad_sch` - the file whose sheets
 * name the block pages - and its `netlist` is `kicad-cli`'s export of that
 * root, which reads every page through it; both behave here exactly as a
 * one-page board's do. There is deliberately no field saying "this is a
 * root": whether a board is multi-page is read from its circuit module, which
 * exports `drawingPages()` (`tools/draught/draw-intent.ts`
 * `resolveDrawingPages`), never guessed from this file or from the sheet. A
 * second statement of the same fact here would be a second place for it to
 * be wrong. `TOOLING.md`, design change C3, states it.
 */
import fs from "node:fs"
import path from "node:path"
import { VENDORED_CHECKOUT_NAMES } from "../../lib/not-source.ts"

/**
 * What a declared board IS. A `perfboard` is a hand-built stripboard with a
 * VeroRoute layout; a `pcb` is a board whose artifact is a KiCad design with
 * no VeroRoute layout (design change C1 of the H7 carrier plan). The kind is
 * REQUIRED and never defaulted: a declaration that omitted it would silently
 * become one or the other, and the two have different checks.
 */
export type BoardKind = "perfboard" | "pcb"

interface DeclarationCommon {
  /** Absolute path to the perfboard.json itself. */
  readonly file: string
  /** The directory holding it, which relative fields resolve against. */
  readonly dir: string
  /** Absolute path to the circuit module, resolved from `dir`. */
  readonly circuitPath: string
  /** The named export in that module which returns the Network. */
  readonly exportName: string
  /**
   * Absolute path to the hand-authored KiCad schematic this board's netlist
   * export comes from, when declared. Present iff `netlistPath` is present.
   */
  readonly schPath?: string
  /**
   * Absolute path to the schematic's netlist export, when declared. `make`
   * regenerates this file from `schPath` when the schematic is newer; it is
   * NOT required to exist here (loading a declaration never touches the
   * filesystem beyond the declaration itself) - a schematic that has moved
   * out from under a stale export is exactly the case this pair exists to
   * let `make` catch.
   */
  readonly netlistPath?: string
  /**
   * Absolute path to a module exporting `bomConditions()`, resolved from `dir`,
   * when declared. Present, the parts-list derivation reads the board's operating
   * conditions from it INSTEAD of the circuit module (`tools/bom/run.ts`); absent,
   * the circuit module holds them, exactly as before the field existed. Not
   * defaulted to a sibling file: a board keeps its conditions beside its circuit
   * only by saying so, which is what lets a board whose circuit module is frozen
   * still declare them.
   */
  readonly bomConditionsPath?: string
}

export interface PerfboardBoardDeclaration extends DeclarationCommon {
  readonly kind: "perfboard"
  /** Absolute path to the VeroRoute layout, resolved from `dir`. */
  readonly vrtPath: string
}

export interface PcbBoardDeclaration extends DeclarationCommon {
  readonly kind: "pcb"
}

export type PerfboardDeclaration = PerfboardBoardDeclaration | PcbBoardDeclaration

/**
 * Narrow to a perfboard, refusing a pcb board loudly. For every caller that
 * only makes sense on a VeroRoute layout: a pcb board has none, and answering
 * with an empty path would be a fallback.
 */
export function requirePerfboard(
  declaration: PerfboardDeclaration, verb: string,
): PerfboardBoardDeclaration {
  if (declaration.kind === "perfboard") return declaration
  throw new Error(
    `${declaration.file}: "${verb}" acts on a VeroRoute layout, and this board is kind "pcb", ` +
      "which has none. A pcb board is checked by its netlist agreement and its " +
      "tests/circuits/<board>.test.ts only (see TOOLING.md, board kinds).",
  )
}

// `dist` is this walker's own build-output name; `VENDORED_CHECKOUT_NAMES`
// (`lib/not-source.ts`) is the fetched, not-authored-here half - `.tools`
// and `copperhead` - shared with every other repository-wide walker. Before
// Task 3 fix round 1, a `perfboard.json` fetched inside `copperhead`'s own
// checkout would have been discovered as though this repository had
// declared it; nothing has NAMED one yet, which is luck rather than a rule.
const SKIP_DIRECTORIES = new Set(["node_modules", ".git", "dist", ...VENDORED_CHECKOUT_NAMES])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/**
 * Read one required string field.
 *
 * Absent, wrong-typed and empty are three different mistakes with three
 * different fixes, so they get three different messages. Every message names
 * the field and the file: a declaration is the only place these paths are
 * written down, and a message that does not name the field leaves the operator
 * diffing three-line JSON files by eye.
 */
function readString(parsed: unknown, key: string, file: string): string {
  if (!isRecord(parsed)) throw new Error(`${file}: expected a JSON object at the top level`)
  const value = parsed[key]
  if (value === undefined) throw new Error(`${file}: missing required string field "${key}"`)
  if (typeof value !== "string") {
    throw new Error(
      `${file}: field "${key}" must be a string, got ${value === null ? "null" : typeof value}`,
    )
  }
  if (value.trim() === "") throw new Error(`${file}: field "${key}" must not be empty`)
  return value
}

/**
 * Read one optional string field: `undefined` when absent, the same
 * wrong-typed/empty checks as `readString` otherwise. Absence is not an
 * error here - pairing absence with its partner field is `loadDeclaration`'s
 * job, not this function's.
 */
function readOptionalString(parsed: unknown, key: string, file: string): string | undefined {
  if (!isRecord(parsed)) throw new Error(`${file}: expected a JSON object at the top level`)
  const value = parsed[key]
  if (value === undefined) return undefined
  if (typeof value !== "string") {
    throw new Error(
      `${file}: field "${key}" must be a string, got ${value === null ? "null" : typeof value}`,
    )
  }
  if (value.trim() === "") throw new Error(`${file}: field "${key}" must not be empty`)
  return value
}

/**
 * Read the required `kind`. There is no default: a declaration that does not
 * say which kind of board it is would be guessed into one, and the two kinds
 * run different checks.
 */
function readKind(parsed: unknown, file: string): BoardKind {
  const value = readString(parsed, "kind", file)
  if (value === "perfboard" || value === "pcb") return value
  throw new Error(
    `${file}: field "kind" must be "perfboard" or "pcb", got "${value}". "perfboard" is a ` +
      'hand-built stripboard with a VeroRoute layout ("vrt"); "pcb" is a board with no layout.',
  )
}

/**
 * Load one perfboard.json.
 *
 * Nothing is defaulted or guessed. The named circuit and layout are NOT
 * required to exist here: this function answers "what does this declaration
 * say", and the check that consumes it is what has to open those files and
 * fail naming them.
 */
export function loadDeclaration(file: string): PerfboardDeclaration {
  const abs = path.resolve(file)

  let contents: string
  try {
    contents = fs.readFileSync(abs, "utf8")
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`${abs}: could not read perfboard.json: ${detail}`)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(contents)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`${abs}: perfboard.json is not valid JSON: ${detail}`)
  }

  const dir = path.dirname(abs)

  const kind = readKind(parsed, abs)
  const sch = readOptionalString(parsed, "sch", abs)
  const netlist = readOptionalString(parsed, "netlist", abs)
  if ((sch === undefined) !== (netlist === undefined)) {
    throw new Error(
      `${abs}: "sch" and "netlist" must be declared together - together they name the ` +
        'dependency edge from the schematic to its export, and half of it means nothing. ' +
        (sch === undefined ? 'Add "sch", or remove "netlist".' : 'Add "netlist", or remove "sch".'),
    )
  }

  const bomConditions = readOptionalString(parsed, "bomConditions", abs)

  const common = {
    file: abs,
    dir,
    circuitPath: path.resolve(dir, readString(parsed, "circuit", abs)),
    exportName: readString(parsed, "export", abs),
    ...(sch !== undefined ? { schPath: path.resolve(dir, sch) } : {}),
    ...(netlist !== undefined ? { netlistPath: path.resolve(dir, netlist) } : {}),
    ...(bomConditions !== undefined ? { bomConditionsPath: path.resolve(dir, bomConditions) } : {}),
  }

  if (kind === "pcb") {
    if (isRecord(parsed) && parsed["vrt"] !== undefined) {
      throw new Error(
        `${abs}: a "pcb" declaration must not declare "vrt". A pcb board has no VeroRoute ` +
          "layout, so a layout field on it is a contradiction rather than an extra. Remove " +
          '"vrt", or change "kind" to "perfboard" if this board is a stripboard layout.',
      )
    }
    return { kind, ...common }
  }
  return { kind, ...common, vrtPath: path.resolve(dir, readString(parsed, "vrt", abs)) }
}

/**
 * The name an operator types for a declared board: its directory's basename.
 *
 * Derived, never stored, so a renamed directory renames the board and a board
 * cannot end up answering to a name nothing on disk agrees with.
 */
export function boardName(declaration: PerfboardDeclaration): string {
  return path.basename(declaration.dir)
}

/**
 * Every perfboard.json under `root`, as absolute sorted paths.
 *
 * The match is on the EXACT basename: `pt2399-core.perfboard.json` is not a
 * declaration, and picking one up would check a board nobody declared.
 */
export function discoverDeclarations(root: string): string[] {
  return discoverNamedFiles(root, "perfboard.json")
}

/**
 * Every file whose basename is exactly `fileName` under `root`, as absolute
 * sorted paths: the one walk behind both board discovery (perfboard.json) and
 * set discovery (bom-set.json, tools/cli/perfboard-bom-verb.ts `--set-paths`),
 * so the two can never skip different directories.
 */
export function discoverNamedFiles(root: string, fileName: string): string[] {
  const found: string[] = []
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isSymbolicLink()) {
        // A symlinked directory is neither `entry.isDirectory()` (that reflects the
        // link itself, not its target) nor named `fileName`, so the loop below
        // would silently step over it: a declaration reachable only through the symlink
        // would be neither descended into nor reported, and the run would exit 0
        // having checked fewer boards than exist. A skipped check must never look
        // like a passing one, so this refuses rather than following - following
        // would need cycle detection this repository has no symlinked board tree to
        // justify.
        let resolvesToDirectory: boolean
        try {
          resolvesToDirectory = fs.statSync(fullPath).isDirectory()
        } catch (error) {
          const detail = error instanceof Error ? error.message : String(error)
          throw new Error(`${fullPath}: symlink could not be resolved: ${detail}`)
        }
        if (resolvesToDirectory) {
          throw new Error(
            `${fullPath}: is a symlink to a directory. Discovery does not follow ` +
              `symlinked directories, because a ${fileName} reachable only through one ` +
              "would otherwise be silently skipped. Replace the symlink with a real directory if " +
              "this board needs to live there.",
          )
        }
        if (entry.name === fileName) found.push(fullPath)
        continue
      }
      if (entry.isDirectory()) {
        if (SKIP_DIRECTORIES.has(entry.name) || entry.name.endsWith("-backups")) continue
        walk(fullPath)
      } else if (entry.name === fileName) {
        found.push(fullPath)
      }
    }
  }
  walk(path.resolve(root))
  return found.sort()
}

/**
 * Load a declaration and narrow it to a perfboard in one step, refusing a pcb
 * board by name. For every caller whose whole job is a VeroRoute layout.
 */
export function loadPerfboardDeclaration(file: string, verb: string): PerfboardBoardDeclaration {
  return requirePerfboard(loadDeclaration(file), verb)
}
