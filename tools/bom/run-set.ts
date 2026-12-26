/**
 * The `bom` command in a set's directory: evaluate every member board exactly as its own
 * `make bom` does (its bom.json's choices, extras and exclusions; tools/bom/run.ts
 * `evaluate`), sum the bought parts by catalog id (tools/bom/set.ts), and write the set's
 * `BOM.md` (tools/bom/render-set.ts).
 *
 * WHAT IT WRITES: the set's BOM.md, and nothing else - not a member's BOM.md (that is the
 * member's own `make bom`, under the member's own purchasing), never a bom.json or the
 * catalog. A refusal (no bom-set.json, a member with no perfboard.json or no bom.json)
 * writes nothing.
 *
 * The set is complete only when every member is: the exit code is 1 while any member's
 * own list is incomplete, and each incomplete member is named with its own report.
 */
import path from "node:path"
import { boardName, loadDeclaration } from "../perfboard/declaration.ts"
import { renderSetMarkdown, type RenderedMember } from "./render-set.ts"
import { isComplete, reportText } from "./report.ts"
import { evaluate, REAL_BOM_FS, type BomDeps, type BomRun } from "./run.ts"
import { BOM_SET_FILE, parseBomSet, type BomSet } from "./set.ts"

export function bomSetPath(dir: string): string {
  return path.join(dir, BOM_SET_FILE)
}

/** Whether `dir` holds a set's `bom-set.json`, read through the same filesystem as the run. */
export function holdsBomSet(dir: string, deps: BomDeps = {}): boolean {
  return (deps.fs ?? REAL_BOM_FS).exists(bomSetPath(dir))
}

function readBomSet(dir: string, deps: BomDeps): BomSet {
  const fs = deps.fs ?? REAL_BOM_FS
  const file = bomSetPath(dir)
  if (!fs.exists(file)) {
    throw new Error(
      `${file}: no bom-set.json, so there is no set here to buy. A set's directory holds one naming its ` +
        'boards: { "boards": ["../<board>", ...], "sets": 1, "purchasing": { ...as in a board\'s bom.json } }',
    )
  }
  let json: unknown
  try {
    json = JSON.parse(fs.readText(file))
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`${file}: could not parse as JSON: ${detail}`)
  }
  return parseBomSet(json, file)
}

async function evaluateMember(boardDir: string, setFile: string, deps: BomDeps): Promise<{
  readonly member: RenderedMember
  readonly report: string
}> {
  const fs = deps.fs ?? REAL_BOM_FS
  const declarationFile = path.join(boardDir, "perfboard.json")
  if (!fs.exists(declarationFile)) {
    throw new Error(
      `${declarationFile} does not exist, so ${boardDir}, listed in ${setFile}, is not a board. ` +
        "Fix the path in bom-set.json, or remove the entry.",
    )
  }
  const declaration = (deps.loadDeclaration ?? loadDeclaration)(declarationFile)
  const evaluation = await evaluate(declaration, deps)
  return {
    member: {
      name: boardName(declaration), lines: evaluation.lines, bom: evaluation.bom, catalog: evaluation.catalog,
      nothingToBuy: evaluation.nothingToBuy, complete: isComplete(evaluation.report),
    },
    report: reportText(evaluation.report),
  }
}

function indent(text: string): readonly string[] {
  return text.split("\n").map((line) => `  ${line}`)
}

/**
 * Evaluate the set in `dir`, report each incomplete member, and rewrite the set's BOM.md.
 * BOM.md is written whether or not the set is complete, so the gap shows in the file too.
 */
export async function runBomSet(dir: string, deps: BomDeps = {}): Promise<BomRun> {
  const set = readBomSet(dir, deps)
  const file = bomSetPath(dir)
  const evaluated = []
  for (const boardDir of set.boards) evaluated.push(await evaluateMember(boardDir, file, deps))
  const members = evaluated.map((entry) => entry.member)

  const markdown = renderSetMarkdown(path.basename(set.dir), set, members)
  const target = path.join(set.dir, "BOM.md")
  ;(deps.fs ?? REAL_BOM_FS).writeText(target, markdown)

  const output: string[] = [`Set: ${members.map((member) => member.name).join(", ")} (sets: ${set.sets})`, ""]
  for (const { member, report } of evaluated) {
    output.push(member.complete ? `${member.name} is complete.` : `${member.name} is incomplete:`)
    if (!member.complete) output.push(...indent(report))
  }
  const complete = members.every((member) => member.complete)
  output.push("", complete ? "Every member is complete." : "The set is incomplete until every member is.")
  output.push("", `wrote ${target}`)
  return { exitCode: complete ? 0 : 1, output: output.join("\n") }
}
