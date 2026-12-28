/**
 * Dispatch for the CLI's `bom` verb: compare this board's derived needs with its
 * bom.json and the shared catalog, print the report, rewrite BOM.md, and exit
 * non-zero unless the list is complete (tools/bom/run.ts).
 *
 * A directory holding `bom-set.json` and no perfboard.json is a SET of boards
 * bought as one order: the verb runs the set instead (tools/bom/run-set.ts) and
 * writes the set's BOM.md. A directory holding both refuses - it would be one
 * directory answering two different questions.
 *
 * `bom --check` compares fresh renderings with the committed ones and writes nothing. In a
 * SET's directory it is the set's check (make/bom-set.mk `check`; tools/bom/run-set.ts
 * `checkBomSet`). On a BOARD it runs the board's parts-list hook (tools/bom/run.ts
 * `checkBoardBom`): a pcb board's `make check` reaches it through make/board.mk's `pcb-bom`,
 * because that branch has no `perfboard.ts check` to carry the hook the way a VeroRoute
 * board's check does. A board with no bom.json has no parts list and passes untouched;
 * unchosen lines do not fail it, a stale BOM.md or upload file, an unmet choice or an unknown
 * catalog id do (the same rule as tools/perfboard/check.ts).
 *
 * `bom --set-paths` prints the directory of every bom-set.json in or under the directory and
 * acts on none. make/aggregate.mk's `check` reads it to run each set's own `make -C <set>
 * check`, so a stale set order file fails the repository-wide check: the board walk finds
 * perfboard.json only, and a set directory has none. Finding no set prints nothing and
 * exits 0, unlike `boards`, which refuses on none: a subtree with no set is ordinary, while a
 * subtree with no board means every declaration was lost.
 *
 * Split out of tools/cli/perfboard.ts to keep that file under the repository's
 * size ceiling. Like every other single-board verb, the directory you are
 * standing in (or -C) is the board. It needs no VeroRoute binary: it reads
 * only the circuit, the catalog and bom.json.
 */
import fs from "node:fs"
import path from "node:path"
import { boardHere, errorMessage, reportLines } from "./perfboard-support.ts"
import { discoverNamedFiles } from "../perfboard/declaration.ts"
import { BOM_SET_FILE } from "../bom/set.ts"
import { checkBoardBom, runBom, type BomDeps, type BomRun } from "../bom/run.ts"
import type { PerfboardDeclaration } from "../perfboard/declaration.ts"
import { bomSetPath, checkBomSet, holdsBomSet, runBomSet } from "../bom/run-set.ts"

async function reported(
  file: string, run: () => Promise<BomRun>, log: (line: string) => void, error: (line: string) => void,
): Promise<number> {
  try {
    const result = await run()
    for (const line of result.output.split("\n")) log(line)
    return result.exitCode
  } catch (caught) {
    error(`FAIL ${file}`)
    for (const line of reportLines(errorMessage(caught))) error(line)
    return 1
  }
}

async function setCheck(cwd: string, deps: BomDeps, error: (line: string) => void): Promise<BomRun> {
  const result = await checkBomSet(cwd, deps)
  const notes = result.notes.join("\n")
  if (result.ok) return { exitCode: 0, written: [], output: `${bomSetPath(cwd)}: BOM.md and upload files are current.\n${notes}` }
  error(`FAIL ${bomSetPath(cwd)}`)
  for (const line of result.report.split("\n")) error(`  ${line}`)
  return { exitCode: 1, written: [], output: notes }
}

async function boardCheck(
  declaration: PerfboardDeclaration, deps: BomDeps, error: (line: string) => void,
): Promise<BomRun> {
  const result = await checkBoardBom(declaration, deps)
  if (!result.applies) {
    return { exitCode: 0, written: [], output: `${declaration.dir}: no bom.json, so there is no parts list to check.` }
  }
  const notes = result.notes.join("\n")
  if (result.ok) return { exitCode: 0, written: [], output: `${declaration.file}: BOM.md and upload files are current.\n${notes}` }
  error(`FAIL ${declaration.file}: parts list (bom.json)`)
  for (const line of result.report.split("\n")) error(`  ${line}`)
  return { exitCode: 1, written: [], output: notes }
}

function setPaths(cwd: string, log: (line: string) => void, error: (line: string) => void): number {
  try {
    for (const file of discoverNamedFiles(cwd, BOM_SET_FILE)) log(path.dirname(file))
    return 0
  } catch (caught) {
    error(`FAIL ${cwd}`)
    for (const line of reportLines(errorMessage(caught))) error(line)
    return 1
  }
}

export async function dispatchBom(
  cwd: string,
  args: readonly string[],
  bomDeps: BomDeps | undefined,
  repoRoot: string | undefined,
  log: (line: string) => void,
  error: (line: string) => void,
): Promise<number> {
  if (args[0] === "--set-paths" && args.length === 1) return setPaths(cwd, log, error)
  const check = args[0] === "--check"
  const unknown = check ? args[1] : args[0]
  if (unknown !== undefined) {
    error(
      `unknown flag "${unknown}" for "bom". It takes only --check (compare, write nothing), run from the ` +
        "board's or the set's directory, or --set-paths alone (list every set's directory beneath here).",
    )
    return 1
  }
  const deps: BomDeps = { ...bomDeps, repoRoot: bomDeps?.repoRoot ?? repoRoot }
  if (holdsBomSet(cwd, deps)) {
    const declarationFile = path.join(cwd, "perfboard.json")
    if (fs.existsSync(declarationFile)) {
      error(
        `${cwd} holds both a perfboard.json and a bom-set.json, so "bom" cannot tell whether to buy the ` +
          "board or the set. A set lives in its own directory beside its boards; move bom-set.json there.",
      )
      return 1
    }
    if (check) return reported(bomSetPath(cwd), () => setCheck(cwd, deps, error), log, error)
    return reported(bomSetPath(cwd), () => runBomSet(cwd, deps), log, error)
  }
  const declaration = boardHere(cwd, "bom", error)
  if (declaration === null) return 1
  if (check) return reported(declaration.file, () => boardCheck(declaration, deps, error), log, error)
  return reported(declaration.file, () => runBom(declaration, deps), log, error)
}
