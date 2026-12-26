/**
 * The `bom` command in a set's directory: evaluate every member board exactly as its own
 * `make bom` does (its bom.json's choices, extras and exclusions; tools/bom/run.ts
 * `evaluate`), sum the bought parts by catalog id (tools/bom/set.ts), and write the set's
 * `BOM.md` (tools/bom/render-set.ts) and its supplier upload files (tools/bom/upload.ts).
 * `checkBomSet` is the set's `check`: it compares fresh renderings of both with the
 * committed files, the same rule a board's check applies, and writes nothing.
 *
 * WHAT IT WRITES: the set's BOM.md and upload files (removing a known upload file the
 * order no longer needs), and nothing else - not a member's BOM.md (that is the
 * member's own `make bom`, under the member's own purchasing), never a bom.json or the
 * catalog. A refusal (no bom-set.json, a member with no perfboard.json or no bom.json)
 * writes nothing.
 *
 * The set is complete only when every member is: the exit code is 1 while any member's
 * own list is incomplete, and each incomplete member is named with its own report.
 */
import path from "node:path"
import { boardName, loadDeclaration } from "../perfboard/declaration.ts"
import { staleArtifacts, writeArtifacts } from "./artifacts.ts"
import { planBuys } from "./bulk.ts"
import { renderSetMarkdown, type RenderedMember } from "./render-set.ts"
import { isComplete, reportText } from "./report.ts"
import { evaluate, REAL_BOM_FS, type BomDeps, type BomRun } from "./run.ts"
import { BOM_SET_FILE, parseBomSet, sumSetParts, type BomSet } from "./set.ts"
import { gatedUploadFiles, setUploadGate, withheldOutput, type UploadGate } from "./upload.ts"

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

interface SetEvaluation {
  readonly set: BomSet
  readonly evaluated: readonly Awaited<ReturnType<typeof evaluateMember>>[]
  readonly members: readonly RenderedMember[]
  readonly markdown: string
  readonly uploads: ReadonlyMap<string, string>
  readonly uploadGate: UploadGate
}

async function evaluateSet(dir: string, deps: BomDeps): Promise<SetEvaluation> {
  const set = readBomSet(dir, deps)
  const file = bomSetPath(dir)
  const evaluated = []
  for (const boardDir of set.boards) evaluated.push(await evaluateMember(boardDir, file, deps))
  const members = evaluated.map((entry) => entry.member)
  const items = sumSetParts(members, set.sets, set.purchasing).map((part) => part.item)
  const uploadGate = setUploadGate(members.filter((member) => !member.complete).map((member) => member.name))
  return {
    set, evaluated, members,
    markdown: renderSetMarkdown(path.basename(set.dir), set, members),
    uploads: gatedUploadFiles(items, planBuys(items, set.purchasing), uploadGate),
    uploadGate,
  }
}

/**
 * Evaluate the set in `dir`, report each incomplete member, and rewrite the set's BOM.md and
 * upload files. BOM.md is written whether or not the set is complete, so the gap shows in the
 * file too; the upload files only when every member is complete (tools/bom/upload.ts), and
 * any left from before are removed otherwise.
 */
export async function runBomSet(dir: string, deps: BomDeps = {}): Promise<BomRun> {
  const { set, evaluated, members, markdown, uploads, uploadGate } = await evaluateSet(dir, deps)
  const written = writeArtifacts(set.dir, markdown, uploads, deps.fs ?? REAL_BOM_FS)

  const output: string[] = [`Set: ${members.map((member) => member.name).join(", ")} (sets: ${set.sets})`, ""]
  for (const { member, report } of evaluated) {
    output.push(member.complete ? `${member.name} is complete.` : `${member.name} is incomplete:`)
    if (!member.complete) output.push(...indent(report))
  }
  const complete = members.every((member) => member.complete)
  output.push("", complete ? "Every member is complete." : "The set is incomplete until every member is.")
  output.push("", ...withheldOutput(uploadGate), ...written.map((target) => `wrote ${target}`))
  return { exitCode: complete ? 0 : 1, output: output.join("\n") }
}

export interface BomSetCheck {
  readonly ok: boolean
  readonly report: string
}

/**
 * The set's `check`: fails when the committed BOM.md or an upload file is missing or differs
 * from a fresh rendering, or an upload file the order no longer needs is still there. An
 * incomplete member does not fail it - that is `make bom`'s to report, as for a board.
 * Writes nothing.
 */
export async function checkBomSet(dir: string, deps: BomDeps = {}): Promise<BomSetCheck> {
  const { set, markdown, uploads } = await evaluateSet(dir, deps)
  const problems = staleArtifacts(set.dir, markdown, uploads, deps.fs ?? REAL_BOM_FS)
  return { ok: problems.length === 0, report: problems.join("\n") }
}
