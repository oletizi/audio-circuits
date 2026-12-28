/**
 * Whether a board is a member of a set (final review I1 and I2), read from the set definitions
 * themselves, never from a board's name.
 *
 * - `setsListing`: every set whose `bom-set.json` lists the board. A set lives in its own directory
 *   beside its boards (tools/bom/set.ts; the select verb's refusal of a directory holding both says
 *   so), so the board's sibling directories are where its sets are. A set kept anywhere else is not
 *   found here; the board's `chosenFor` (below) still names it once that set's select has run.
 * - `chosenForSet`: the set a board's bom.json says chose its picks (`chosenFor`, written by that
 *   set's select), checked against that set's own definition. A `chosenFor` naming a directory with
 *   no bom-set.json, or a set that no longer lists the board, refuses: the claim would be stale.
 */
import path from "node:path"
import type { BoardBom } from "./board-bom.ts"
import { REAL_BOM_FS, type BomDeps, type BomFs } from "./board-inputs.ts"
import { BOM_SET_FILE, parseBomSet, type BomSet } from "./set.ts"
import { moduleRepoRoot } from "../perfboard/repo-root.ts"

function readSet(file: string, fs: BomFs): BomSet {
  let json: unknown
  try {
    json = JSON.parse(fs.readText(file))
  } catch (error) {
    throw new Error(`${file}: could not parse as JSON: ${error instanceof Error ? error.message : String(error)}`)
  }
  return parseBomSet(json, file)
}

/** The directories (absolute) of every set beside `boardDir` whose bom-set.json lists it, sorted. */
export function setsListing(boardDir: string, deps: BomDeps): readonly string[] {
  const fs = deps.fs ?? REAL_BOM_FS
  const board = path.resolve(boardDir)
  const parent = path.dirname(board)
  const found: string[] = []
  for (const name of [...fs.listDir(parent)].sort()) {
    const file = path.join(parent, name, BOM_SET_FILE)
    if (!fs.exists(file)) continue
    const set = readSet(file, fs)
    if (set.boards.includes(board)) found.push(set.dir)
  }
  return found
}

/** The repo-relative form of a set directory, as `chosenFor` records it and BOM.md names it. */
export function setDirName(setDir: string, deps: BomDeps): string {
  return path.relative(deps.repoRoot ?? moduleRepoRoot(), setDir)
}

/** The set a board's picks were chosen for, verified against that set's definition; undefined when
 * its own select chose them. */
export function chosenForSet(bom: BoardBom, boardDir: string, bomFile: string, deps: BomDeps): string | undefined {
  const named = bom.chosenFor
  if (named === undefined) return undefined
  const fs = deps.fs ?? REAL_BOM_FS
  const setDir = path.resolve(deps.repoRoot ?? moduleRepoRoot(), named)
  const file = path.join(setDir, BOM_SET_FILE)
  const rerun = "Run make select in the set's directory if the board is still a member, or in the board's directory if it is not."
  if (!fs.exists(file)) {
    throw new Error(`${bomFile}: chosenFor says the picks were chosen for the order in ${named}, but ${file} does not exist. ${rerun}`)
  }
  if (!readSet(file, fs).boards.includes(path.resolve(boardDir))) {
    throw new Error(`${bomFile}: chosenFor says the picks were chosen for the order in ${named}, but that set no longer lists this board. ${rerun}`)
  }
  return named
}
