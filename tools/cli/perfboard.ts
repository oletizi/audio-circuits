/**
 * The perfboard verbs.
 *
 * THE DIRECTORY YOU ARE STANDING IN IS THE CONTEXT. A directory holding a
 * perfboard.json is a BOARD and the verbs act on it; any other directory is an
 * aggregate and `check` walks down from there. There is deliberately no
 * BOARD=<name> flag: two ways to say which board is two places for one fact to
 * be wrong. To act on a board from elsewhere, cd to it - or, when that is not
 * possible (`bun run` chdirs to the package root before running any script,
 * so `cd boards/x && bun run perfboard board-info` never sees boards/x), pass
 * `-C <dir>`. That is a PATH, not a second way to name a board: see
 * `resolveDirectoryFlag` in `./perfboard-support.ts`.
 *
 * WHAT WRITES: `check`, `cuts`, `board-info` and `boards` write nothing, and
 * `place` writes only under `build/stripboard/<board>/<stamp>/`.
 * `update` and `stripboard` write the declared layout IN PLACE, because git is
 * the undo and a verb that wrote a copy somewhere else and told you to move it
 * into position would hand you the one step that can go wrong. `guide` never
 * touches the layout; it replaces the board's git-ignored `guide/` directory.
 * `bom` writes the board's `BOM.md` and never its `bom.json` or the catalog
 * (`./perfboard-bom-verb.ts`).
 *
 * `cuts`, `import`, `update`, `stripboard`, `edit`, `guide` and `veroroute` dispatch through
 * `./perfboard-binary-verbs.ts` - the coherent, binary-backed half of this
 * CLI, split out to keep this file under the repository's size ceiling. `place`
 * dispatches through `./perfboard-stripboard-verbs.ts` for the same reason; it
 * writes only under `build/stripboard/`, never the layout, which is why it
 * takes no `--allow-dirty`.
 */
import path from "node:path"
import { isMain } from "./entrypoint.ts"
import { checkPerfboard, type PerfboardResult, type Env } from "../perfboard/check.ts"
import {
  boardName, loadDeclaration, loadPerfboardDeclaration,
  type PerfboardBoardDeclaration, type PerfboardDeclaration,
} from "../perfboard/declaration.ts"
import {
  readPin as defaultReadPin,
  resolveBinary as defaultResolveBinary,
  acquire as defaultAcquire,
  builtCommit as defaultBuiltCommit,
  type Pin,
  type BinaryResolution,
  type AcquireOptions,
} from "../perfboard/acquire.ts"
import type { VerbDeps } from "../perfboard/verbs.ts"
import { moduleRepoRoot } from "../perfboard/repo-root.ts"
import { errorMessage, reportLines, resolveDirectoryFlag, safeTargets, validateDeclaredCircuit } from "./perfboard-support.ts"
import {
  dispatchCuts, dispatchEdit, dispatchGuide, dispatchImport, dispatchUpdate, dispatchStripboard,
  dispatchVerorouteVerb, defaultBinaryExists,
} from "./perfboard-binary-verbs.ts"
import type { GuideDeps } from "../guide/packet.ts"
import { dispatchNetlistSync } from "./perfboard-netlist-verb.ts"
import { dispatchWiring } from "./perfboard-wiring-verb.ts"
import { dispatchScaffoldMembership } from "./perfboard-scaffold-verb.ts"
import type { NetlistSyncDeps } from "../perfboard/netlist-sync.ts"
import { dispatchSchematicNotice } from "./perfboard-netlist-verb.ts"
import { dispatchBom } from "./perfboard-bom-verb.ts"
import { dispatchSelect } from "./perfboard-select-verb.ts"
import { dispatchAvailability } from "./perfboard-availability-verb.ts"
import type { BomDeps } from "../bom/run.ts"
import type { SelectDeps } from "../bom/select.ts"
import { dispatchAdopt, dispatchPlace, type PlaceDeps } from "./perfboard-stripboard-verbs.ts"
import type { AdoptDeps } from "../stripboard/adopt.ts"

const VERBS = [
  ["check", "check this layout against the circuit it was built from"],
  ["cuts", "print the cut list and solder bridges"],
  ["import", "create this board's first layout from its circuit"],
  ["update", "apply the circuit to this layout, in place"],
  ["stripboard", "convert this layout to strip mode, in place"],
  ["edit", "open this layout in the forked VeroRoute"],
  ["guide", "write this board's printable build packet into its guide/ directory"],
  ["bom", "compare needs with bom.json and the catalog; rewrite BOM.md and upload files"],
  ["select", "choose every part by rule, check stock live, write bom.json's picks (the network)"],
  ["availability", "check every approved pick is still available at its site; writes nothing (the network)"],
  ["place", "run the stripboard pipeline on this board and print its report"],
  ["adopt", "admit a pipeline-produced layout into this board, in place"],
  ["board-info", "what this directory declares"],
  ["boards", "every declared board under this directory"],
  ["veroroute", "acquire the pinned VeroRoute fork (a no-op if already built)"],
  ["wiring", "regenerate this board's panel wiring guide from its circuit"],
  ["netlist-sync", "regenerate a netlist export and reconcile it with its fixture (used by make)"],
  ["schematic-notice", "print the no-schematic-declared notice (used by make)"],
  ["scaffold-membership", "check this board's scaffold doc against the parts its layout holds"],
] as const

const USAGE = [
  "perfboard - keep a hand-built stripboard layout in step with its circuit.",
  "",
  "Usage: bun run perfboard <verb> [flags]",
  "",
  "The directory you are standing in is the context: run a verb inside a board's",
  "directory to act on that board, or higher up to walk down to every board.",
  "cuts, import, update, stripboard, edit, guide and bom act on exactly one declared board,",
  "never a batch: run them from that board's directory.",
  "",
  "`bun run perfboard` runs from the REPOSITORY ROOT, not the directory you",
  "typed it in: `bun run <script>` chdirs there before running anything, for",
  "every package.json script. `cd boards/x && bun run perfboard board-info`",
  "therefore acts on the repo root, not boards/x. Direct invocation",
  '(`bun tools/cli/perfboard.ts board-info`) genuinely runs from where you',
  "stand; through bun run, use -C to say where from:",
  "",
  "  bun run perfboard -C boards/pt2399-core board-info",
  "",
  "Verbs:",
  ...VERBS.map(([name, description]) => `  ${name.padEnd(12)} ${description}`),
  "",
  "Flags:",
  "  -C <dir>, --directory <dir>",
  "                           act as though standing in <dir> instead of the",
  "                           process's own directory. A path, never a board",
  "                           name - there is deliberately no BOARD=<name>",
  "                           lookup. Refuses if <dir> does not exist or is not",
  "                           a directory, rather than falling back to cwd.",
  "  --allow-dirty            update, stripboard, adopt: accept that this write",
  "                           cannot be undone through git.",
  "  --run <dir>              adopt: the run directory `place` printed, holding",
  "                           the run.json whose provenance is checked. REQUIRED,",
  "                           with no default: adopting off the most recent",
  "                           directory would be adopting off whatever the clock",
  "                           last named. A relative path resolves against the",
  "                           REPOSITORY ROOT, not the board directory, because",
  "                           a run directory is build/stripboard/<board>/<stamp>",
  "                           by construction.",
  "  --candidate <vrt>        adopt: which .vrt in that run directory to admit.",
  "                           Optional - run.json identifies it by sha256, so it",
  "                           is found rather than typed; name it only when two",
  "                           files hold the same bytes.",
  "  --strips horizontal|vertical",
  "                           stripboard: which way the strips run. There is no",
  "                           default; it is a fact about the board in hand.",
  "  --paths                  boards: print each declared board's own directory",
  "                           instead of its name, for a caller that acts on",
  "                           every discovered board (e.g. `make -C <dir>`).",
  "  --force                  veroroute: rebuild even if a binary already exists",
  "                           at the resolved path.",
  "  --kicad-cli <path> --html-to-pdf <path> --pdf-merge <path>",
  "                           guide: the kicad-cli that exports the schematic",
  "                           page, the headless browser that prints the guide's",
  "                           own pages, and the qpdf-compatible tool that merges",
  "                           them into ONE guide.pdf. ALL THREE required, none",
  "                           defaulted here; `make guide` passes its KICAD_CLI,",
  "                           HTML_TO_PDF and PDF_MERGE. The packet is",
  "                           guide/layout-designators.svg, layout-values.svg,",
  "                           copper-side.svg, guide.html and guide.pdf - one",
  "                           printable document, with the schematic as its",
  "                           page 2 on every board that has one. Refuses while",
  "                           the cuts are unresolved, any part is unplaced, any",
  "                           tool is missing, or the merge drops or resizes a",
  "                           page - a packet that reads as complete and is not",
  "                           is never written.",
  "  --sch, --netlist, --kicad-cli <path>",
  "                           netlist-sync: the resolved schematic, netlist fixture and kicad-cli",
  "                           paths. make/board.mk passes all three - this verb never re-derives",
  "                           them from a directory, so it is not meant to be typed by hand.",
  "  --seed-arm constructed|import|random",
  "                           place: which starting arm the run takes. REQUIRED,",
  "                           with no default: the three are an experiment with",
  "                           random as its control, so an arm chosen for you",
  "                           would be a comparison nobody named.",
  "  --frozen <fixture> --netlist <export>",
  "                           place: run the FROZEN hand layout's benchmark",
  "                           instead of this directory's board - the fixture",
  "                           under tests/fixtures/stripboard/ and the export of",
  "                           the model it was built against. Both or neither.",
  "  --sweep                  place: run one search per seed of",
  "                           stripboard/rules.json's seeds and report how many",
  "                           reached the board's own clause. It is a DIAGNOSTIC",
  "                           and no number is attached to it; it costs the full",
  "                           evaluation cap per seed.",
  "  --set-paths              bom: print every bom-set.json's directory beneath",
  "                           here, for make/aggregate.mk's check; none is exit 0.",
  "  --validate               board-info: build the declared circuit; fail naming",
  "                           the module and export if either does not exist.",
  "  --field sch|netlist|kind board-info: print only that resolved path (or an",
  "                           empty line if it was not declared), for scripts.",
  "",
  "Environment:",
  "  This tool needs no configuration to find its own veroroute binary: run",
  "  \"bun run perfboard veroroute\" once (it clones and builds the pinned fork",
  "  under .tools/, locating Homebrew's qt@5 itself), and every other verb",
  "  finds it with nothing set. A run that cannot find it stops naming the",
  "  \"veroroute\" verb, rather than passing a board nothing was run against.",
  "",
  "  VEROROUTE    override: point at your OWN veroroute-perfboard checkout",
  "               instead of the one this repository builds and manages. Set",
  "               only when you are developing against your own build; leave",
  "               it unset for the normal, zero-configuration road above.",
  "  QMAKE        override: point at your OWN qmake instead of the one the",
  "               \"veroroute\" verb locates via \"brew --prefix qt@5\". Set only",
  "               when you have a non-Homebrew Qt5 you want the build to use.",
  "",
  "Exit codes:",
  "  0  every declared layout checked clean (or --help was given)",
  "  1  an unknown verb, or a layout that was not shown to be in sync. A board",
  "     that could not be checked at all is a failure here and never a skip.",
  "     bom: 1 while any line is unchosen, removed, unmet or unknown",
  "     (BOM.md is still written), or when the board has no bom.json (refused,",
  "     nothing written).",
  "     select: 1 when a line has nothing to buy, a pin no longer fits, or a",
  "     supplier refused a lookup; nothing is written then.",
  "     check: a board with a bom.json also fails when its BOM.md or an upload",
  "     file is stale or a chosen part no longer meets its line.",
  "     place: the outcome's own code (CRITERIA REP5) - 0 only for an admissible",
  "     layout, 1 for invalid AND for valid-below-target, and 1 for an",
  "     admissible layout whose run hit Q5's backstop. A missing --seed-arm or a",
  "     refusal anywhere in the chain is also 1, with the refusal printed whole.",
  "     adopt: 0 only when the layout is in place AND `make check` exited 0 on",
  "     it. Any of the gate's ten refusals is 1 with nothing adopted, and a",
  "     `make check` that fails after the copy is 1 with the copy reverted.",
].join("\n")

export interface RunCliOptions {
  /**
   * The process's own directory: `process.cwd()` in production, an injected
   * stand-in for it in tests. `-C`/`--directory` on the command line, when
   * given, WINS over this for the effective directory every verb treats as
   * its context - `cwd` only anchors a relative `-C` (see
   * `resolveDirectoryFlag` in `./perfboard-support.ts`). Without `-C`, this
   * is exactly the directory every verb acts on, as always.
   */
  readonly cwd?: string
  readonly log?: (line: string) => void
  readonly error?: (line: string) => void
  /** Injected so the CLI is testable without a veroroute binary. */
  readonly check?: (declaration: PerfboardBoardDeclaration) => Promise<PerfboardResult>
  /** Injected so `cuts`, `update`, `stripboard` and `edit` never touch a real spawn or git checkout in tests. */
  readonly verbDeps?: VerbDeps
  /** Injected so `veroroute` never reads the real process environment in tests. */
  readonly env?: Env
  /**
   * Injected so `veroroute` and `check` never resolve against this
   * repository's own root in tests. Also flows into `verbDeps.repoRoot` for
   * `cuts`, `update`, `stripboard` and `edit` (see `./perfboard-binary-verbs.ts`)
   * when the caller did not already set one there directly.
   */
  readonly repoRoot?: string
  /** Injected so `veroroute` never reads a real veroroute.pin in tests. */
  readonly readPin?: (file: string) => Pin
  /** Injected so `veroroute` never touches the real filesystem layout in tests. */
  readonly resolveBinary?: (env: Env, repoRoot: string) => BinaryResolution
  /** Injected so `veroroute` never checks the real filesystem for a binary in tests. */
  readonly binaryExists?: (binaryPath: string) => boolean
  /** Injected so `veroroute` never reads a real build stamp in tests. */
  readonly builtCommit?: (repoRoot: string) => string | undefined
  /** Injected so no test ever clones or builds the real fork. */
  readonly acquire?: (pin: Pin, opts: AcquireOptions) => string
  /** Injected so no test spawns the real kicad-cli for `netlist-sync`. */
  readonly netlistSyncDeps?: NetlistSyncDeps
  /**
   * Injected so `guide` needs no real binary, kicad-cli, headless browser,
   * circuit module or filesystem in tests.
   */
  readonly guideDeps?: Omit<GuideDeps, "kicadCli" | "htmlToPdf" | "pdfMerge">
  /** Injected so `bom` needs no real circuit module, simulator, catalog or filesystem in tests. */
  readonly bomDeps?: BomDeps
  /** Injected so `select` needs no circuit module, catalog, filesystem or supplier network in tests. */
  readonly selectDeps?: SelectDeps
  readonly availabilityDeps?: SelectDeps
  /** Injected so `place` needs no fork, circuit module or search in tests. */
  readonly placeDeps?: PlaceDeps
  /**
   * Injected so `adopt` never spawns git or `make`, and never reads the real
   * pin or build stamp, in tests. **It is also the only way a test can let
   * `adopt` run at all without writing under the repository's own `boards/`**,
   * which is the one thing that verb exists to do.
   */
  readonly adoptDeps?: AdoptDeps
}

async function runCheck(
  cwd: string,
  check: (declaration: PerfboardBoardDeclaration) => Promise<PerfboardResult>,
  log: (line: string) => void,
  error: (line: string) => void,
): Promise<number> {
  const files = safeTargets(cwd, error)
  if (files === null) return 1
  if (files.length === 0) {
    // NOT exit 0. A discovery that finds nothing and succeeds is a gate that is
    // permanently green while looking exactly like a passing one.
    error(`no perfboard.json found in or under ${cwd}; nothing was checked.`)
    return 1
  }

  let failed = false
  for (const file of files) {
    let declaration: PerfboardBoardDeclaration | null = null
    let result: PerfboardResult
    try {
      const loaded = loadDeclaration(file)
      if (loaded.kind === "pcb") {
        // Said out loud, never skipped silently: a pcb board has no VeroRoute layout, so this
        // walk has nothing to check for it. This is neither an `ok` nor a FAIL and does not
        // change the exit status; the board's own check is the make target named here.
        log(`SKIP ${boardName(loaded)}: kind "pcb" has no VeroRoute layout; its check is make -C boards/${boardName(loaded)} check`)
        continue
      }
      declaration = loadPerfboardDeclaration(file, "check")
      result = await check(declaration)
    } catch (caught) {
      failed = true
      // A failing check names the layout; a failing load has no layout path to
      // name, because reading one out of the declaration is what just failed.
      error(`FAIL ${declaration === null ? file : declaration.vrtPath}`)
      for (const line of reportLines(errorMessage(caught))) error(line)
      continue
    }
    if (result.ok) {
      log(`ok ${result.declaration.vrtPath}`)
      continue
    }
    failed = true
    error(`FAIL ${result.declaration.vrtPath}`)
    for (const line of reportLines(result.report)) error(line)
  }
  return failed ? 1 : 0
}

export async function runCli(argv: string[], opts: RunCliOptions = {}): Promise<number> {
  const baseCwd = opts.cwd ?? process.cwd()
  const log = opts.log ?? ((line: string) => console.log(line))
  const error = opts.error ?? ((line: string) => console.error(line))

  // -C/--directory, if given, wins over baseCwd as the effective directory
  // every verb below treats as its context; baseCwd is only the anchor a
  // relative -C resolves against. See resolveDirectoryFlag's doc comment.
  const directory = resolveDirectoryFlag(argv, baseCwd, error)
  if (directory === null) return 1
  const cwd = directory.cwd
  const args = directory.rest

  const check =
    opts.check ??
    ((declaration: PerfboardBoardDeclaration) => checkPerfboard(declaration, { repoRoot: opts.repoRoot }))

  const verb = args[0]
  if (verb === undefined || verb === "--help" || verb === "-h" || verb === "help") {
    log(USAGE)
    return 0
  }

  if (verb === "check") return runCheck(cwd, check, log, error)

  if (verb === "boards") {
    const flags = args.slice(1)
    const unknownFlag = flags.find((flag) => flag !== "--paths")
    if (unknownFlag !== undefined) {
      error(`unknown flag "${unknownFlag}" for "boards". Run with --help to see the flags this verb accepts.`)
      return 1
    }
    // --paths prints each board's own directory instead of its name, so a
    // caller that needs to ACT on every discovered board (make/aggregate.mk's
    // `check`, recursing as `make -C <dir> check`) can do that without
    // reimplementing the discovery walk itself. The plain name stays the
    // default because it is what an operator reads.
    const emitPaths = flags.includes("--paths")
    const files = safeTargets(cwd, error)
    if (files === null) return 1
    if (files.length === 0) {
      error(`no perfboard.json found in or under ${cwd}`)
      return 1
    }
    let failed = false
    for (const file of files) {
      try {
        const declaration = loadDeclaration(file)
        log(emitPaths ? declaration.dir : boardName(declaration))
      } catch (caught) {
        failed = true
        error(`FAIL ${file}`)
        for (const line of reportLines(errorMessage(caught))) error(line)
      }
    }
    return failed ? 1 : 0
  }

  if (verb === "board-info") {
    const here = path.join(cwd, "perfboard.json")
    const files = safeTargets(cwd, error)
    if (files === null) return 1
    if (!files.includes(here)) {
      error(`${cwd} declares no board. Run this from a directory holding a perfboard.json.`)
      return 1
    }
    let declaration: PerfboardDeclaration
    try {
      declaration = loadDeclaration(here)
    } catch (caught) {
      error(`FAIL ${here}`)
      for (const line of reportLines(errorMessage(caught))) error(line)
      return 1
    }

    if (args.includes("--validate")) return validateDeclaredCircuit(declaration, log, error)

    // `--field <name>` is the machine-readable form make/board.mk uses to
    // pull SCH and NETLIST out of the declaration without reimplementing
    // this module's JSON parsing. It prints exactly one line - the resolved
    // path, or nothing when the field was not declared - and nothing else,
    // so `$(shell ...)` can capture it directly as a make variable.
    const fieldIndex = args.indexOf("--field")
    if (fieldIndex !== -1) {
      const field = args[fieldIndex + 1]
      if (field === "sch") {
        log(declaration.schPath ?? "")
        return 0
      }
      if (field === "netlist") {
        log(declaration.netlistPath ?? "")
        return 0
      }
      if (field === "kind") {
        log(declaration.kind)
        return 0
      }
      error(`--field "${field ?? ""}" is not a known field. Valid fields: sch, netlist, kind.`)
      return 1
    }

    log(`board:   ${boardName(declaration)}`)
    log(`circuit: ${declaration.circuitPath} (${declaration.exportName})`)
    log(declaration.kind === "perfboard" ? `layout:  ${declaration.vrtPath}` : "layout:  none (kind pcb)")
    log(`kind:    ${declaration.kind}`)
    if (declaration.schPath !== undefined) log(`sch:     ${declaration.schPath}`)
    if (declaration.netlistPath !== undefined) log(`netlist: ${declaration.netlistPath}`)
    return 0
  }

  if (verb === "cuts") return dispatchCuts(cwd, args.slice(1), opts.verbDeps, opts.repoRoot, log, error)
  if (verb === "edit") return dispatchEdit(cwd, args.slice(1), opts.verbDeps, opts.repoRoot, log, error)
  if (verb === "import") return dispatchImport(cwd, args.slice(1), opts.verbDeps, opts.repoRoot, log, error)
  if (verb === "update") return dispatchUpdate(cwd, args.slice(1), opts.verbDeps, opts.repoRoot, log, error)
  if (verb === "stripboard") {
    return dispatchStripboard(cwd, args.slice(1), opts.verbDeps, opts.repoRoot, log, error)
  }

  if (verb === "guide") return dispatchGuide(cwd, args.slice(1), opts.guideDeps, opts.repoRoot, log, error)

  if (verb === "bom") return dispatchBom(cwd, args.slice(1), opts.bomDeps, opts.repoRoot, log, error)
  if (verb === "select") return dispatchSelect(cwd, args.slice(1), opts.selectDeps, opts.repoRoot, log, error)

  if (verb === "availability") return dispatchAvailability(cwd, args.slice(1), opts.availabilityDeps, opts.repoRoot, log, error)

  if (verb === "wiring") return dispatchWiring(cwd, log, error)

  if (verb === "scaffold-membership") {
    return dispatchScaffoldMembership(cwd, opts.repoRoot, log, error)
  }

  if (verb === "place") {
    return dispatchPlace({ cwd, args: args.slice(1), log, error }, opts.placeDeps)
  }

  if (verb === "adopt") {
    // NO `?? defaultAdoptDeps()` HERE: `dispatchAdopt`'s own parameter default
    // is the production path, and resolving it a second time in this file would
    // be two places deciding which pin and which build stamp the gate reads.
    return opts.adoptDeps === undefined
      ? dispatchAdopt({ cwd, args: args.slice(1), log, error })
      : dispatchAdopt({ cwd, args: args.slice(1), log, error }, opts.adoptDeps)
  }

  if (verb === "netlist-sync") return dispatchNetlistSync(args.slice(1), opts.netlistSyncDeps, log, error)

  if (verb === "schematic-notice") return dispatchSchematicNotice(cwd, args, log, error)

  if (verb === "veroroute") {
    const env = opts.env ?? process.env
    const repoRoot = opts.repoRoot ?? moduleRepoRoot()
    return dispatchVerorouteVerb(
      args.slice(1),
      repoRoot,
      env,
      {
        readPin: opts.readPin ?? defaultReadPin,
        resolveBinary: opts.resolveBinary ?? defaultResolveBinary,
        binaryExists: opts.binaryExists ?? defaultBinaryExists,
        builtCommit: opts.builtCommit ?? defaultBuiltCommit,
        acquire: opts.acquire ?? defaultAcquire,
      },
      log,
      error,
    )
  }

  error(`unknown verb "${verb}". Run with --help to see the verbs.`)
  return 1
}

if (isMain(import.meta.url)) {
  process.exit(await runCli(process.argv.slice(2)))
}
