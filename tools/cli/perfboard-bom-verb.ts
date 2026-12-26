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
 * Split out of tools/cli/perfboard.ts to keep that file under the repository's
 * size ceiling. Like every other single-board verb, the directory you are
 * standing in (or -C) is the board. It needs no VeroRoute binary: it reads
 * only the circuit, the catalog and bom.json.
 */
import fs from "node:fs"
import path from "node:path"
import { boardHere, errorMessage, reportLines } from "./perfboard-support.ts"
import { runBom, type BomDeps, type BomRun } from "../bom/run.ts"
import { bomSetPath, holdsBomSet, runBomSet } from "../bom/run-set.ts"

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

export async function dispatchBom(
  cwd: string,
  args: readonly string[],
  bomDeps: BomDeps | undefined,
  repoRoot: string | undefined,
  log: (line: string) => void,
  error: (line: string) => void,
): Promise<number> {
  const unknown = args[0]
  if (unknown !== undefined) {
    error(`unknown flag "${unknown}" for "bom". It takes no flags; run it from the board's directory.`)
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
    return reported(bomSetPath(cwd), () => runBomSet(cwd, deps), log, error)
  }
  const declaration = boardHere(cwd, "bom", error)
  if (declaration === null) return 1
  return reported(declaration.file, () => runBom(declaration, deps), log, error)
}
