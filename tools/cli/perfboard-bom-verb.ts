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
 * `bom --check` is a SET's check (make/bom-set.mk `check`): it compares fresh renderings of
 * the set's BOM.md and upload files with the committed ones and writes nothing
 * (tools/bom/run-set.ts `checkBomSet`). A board's parts list is already checked by the
 * board's own `make check` (tools/perfboard/check.ts), so on a board it refuses rather than
 * become a second way to check one thing.
 *
 * Split out of tools/cli/perfboard.ts to keep that file under the repository's
 * size ceiling. Like every other single-board verb, the directory you are
 * standing in (or -C) is the board. It needs no VeroRoute binary: it reads
 * only the circuit, the catalog and bom.json.
 */
import fs from "node:fs"
import path from "node:path"
import { boardHere, errorMessage, reportLines } from "./perfboard-support.ts"
import { runBom, type BomDeps, type BomRun } from "../bom/run.ts"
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
  if (result.ok) return { exitCode: 0, output: `${bomSetPath(cwd)}: BOM.md and upload files are current.` }
  error(`FAIL ${bomSetPath(cwd)}`)
  for (const line of result.report.split("\n")) error(`  ${line}`)
  return { exitCode: 1, output: "" }
}

export async function dispatchBom(
  cwd: string,
  args: readonly string[],
  bomDeps: BomDeps | undefined,
  repoRoot: string | undefined,
  log: (line: string) => void,
  error: (line: string) => void,
): Promise<number> {
  const check = args[0] === "--check"
  const unknown = check ? args[1] : args[0]
  if (unknown !== undefined) {
    error(`unknown flag "${unknown}" for "bom". It takes only --check (in a set's directory); run it from the board's directory.`)
    return 1
  }
  const deps: BomDeps = { ...bomDeps, repoRoot: bomDeps?.repoRoot ?? repoRoot }
  if (check && !holdsBomSet(cwd, deps)) {
    error(
      `"bom --check" checks a set, and ${cwd} holds no bom-set.json. A board's BOM.md and upload files are ` +
        "checked by the board's own make check.",
    )
    return 1
  }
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
  return reported(declaration.file, () => runBom(declaration, deps), log, error)
}
