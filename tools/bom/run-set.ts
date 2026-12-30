/**
 * The `bom` command in a set's directory: evaluate every member board exactly as its own
 * `make bom` does (its bom.json's picks, extras and exclusions; tools/bom/run.ts
 * `evaluate`), price every member's picks as one order at the set's purchasing
 * (tools/bom/picked.ts), and write the set's `BOM.md` (tools/bom/render-set.ts) and its supplier
 * upload files (tools/bom/upload.ts) - the latter only once bom-set.json records a live check.
 * `checkBomSet` is the set's `check`: it compares fresh renderings of both with the
 * committed files, the same rule a board's check applies, and writes nothing.
 *
 * WHAT IT WRITES: the set's BOM.md and upload files (removing a known upload file the
 * order no longer needs), and nothing else - not a member's BOM.md (that is the
 * member's own `make bom`, under the member's own purchasing), never a bom.json or the
 * catalog, and never touches the network. A refusal (no bom-set.json, a member with no
 * perfboard.json or no bom.json) writes nothing.
 *
 * The set is complete only when every member is: the exit code is 1 while any member's
 * own list is incomplete, and each incomplete member is named with its own report.
 */
import path from "node:path"
import { boardName, loadDeclaration, type PerfboardDeclaration } from "../perfboard/declaration.ts"
import { staleArtifacts, writeArtifacts } from "./artifacts.ts"
import { cheaperNote, liveCheckNote, offlineSitePlan, type CheaperInput } from "./order-notes.ts"
import { pickedOrder, type PickedBoard, type PickedOrder } from "./picked.ts"
import { renderSetMarkdown, type RenderedMember } from "./render-set.ts"
import { flagRows, heightWaiver, orderSiteNotes, type FlaggedBoard } from "./render-selection.ts"
import { isComplete, reportText } from "./report.ts"
import { evaluate, readJson, REAL_BOM_FS, type BomDeps, type BomRun, type Evaluation } from "./run.ts"
import { selectionInputFromBom } from "./selection.ts"
import { BOM_SET_FILE, parseBomSet, type BomSet } from "./set.ts"
import { gatedUploadFiles, setUploadGate, withheldOutput, type UploadGate } from "./upload.ts"

export function bomSetPath(dir: string): string {
  return path.join(dir, BOM_SET_FILE)
}

/** Whether `dir` holds a set's `bom-set.json`, read through the same filesystem as the run. */
export function holdsBomSet(dir: string, deps: BomDeps = {}): boolean {
  return (deps.fs ?? REAL_BOM_FS).exists(bomSetPath(dir))
}

export function readBomSet(dir: string, deps: BomDeps): BomSet {
  const fs = deps.fs ?? REAL_BOM_FS
  const file = bomSetPath(dir)
  if (!fs.exists(file)) {
    throw new Error(
      `${file}: no bom-set.json, so there is no set here to buy. A set's directory holds one naming its ` +
        'boards: { "boards": ["../<board>", ...], "sets": 1, "purchasing": { ...as in a board\'s bom.json } }',
    )
  }
  return parseBomSet(readJson(file, fs), file)
}

/** A member's declaration, refusing a listed directory that is not a board. */
export function memberDeclaration(boardDir: string, setFile: string, deps: BomDeps): PerfboardDeclaration {
  const fs = deps.fs ?? REAL_BOM_FS
  const declarationFile = path.join(boardDir, "perfboard.json")
  if (!fs.exists(declarationFile)) {
    throw new Error(
      `${declarationFile} does not exist, so ${boardDir}, listed in ${setFile}, is not a board. ` +
        "Fix the path in bom-set.json, or remove the entry.",
    )
  }
  return (deps.loadDeclaration ?? loadDeclaration)(declarationFile)
}

async function evaluateMember(boardDir: string, setFile: string, deps: BomDeps): Promise<{
  readonly member: RenderedMember
  readonly report: string
  readonly evaluation: Evaluation
}> {
  const declaration = memberDeclaration(boardDir, setFile, deps)
  const evaluation = await evaluate(declaration, deps)
  return {
    member: {
      name: boardName(declaration), lines: evaluation.lines, bom: evaluation.bom, catalog: evaluation.catalog,
      nothingToBuy: evaluation.nothingToBuy, complete: isComplete(evaluation.report),
    },
    report: reportText(evaluation.report),
    evaluation,
  }
}

function indent(text: string): readonly string[] {
  return text.split("\n").map((line) => `  ${line}`)
}

interface SetEvaluation {
  readonly set: BomSet
  readonly evaluated: readonly Awaited<ReturnType<typeof evaluateMember>>[]
  readonly members: readonly RenderedMember[]
  readonly order: PickedOrder
  readonly notes: readonly string[]
  readonly markdown: string
  readonly uploads: ReadonlyMap<string, string>
  readonly uploadGate: UploadGate
}

async function evaluateMembers(dir: string, deps: BomDeps): Promise<{
  readonly set: BomSet
  readonly evaluated: readonly Awaited<ReturnType<typeof evaluateMember>>[]
  readonly members: readonly RenderedMember[]
  readonly pickedBoards: readonly FlaggedBoard[]
  readonly order: PickedOrder
}> {
  const set = readBomSet(dir, deps)
  const file = bomSetPath(dir)
  const evaluated = []
  for (const boardDir of set.boards) evaluated.push(await evaluateMember(boardDir, file, deps))
  const members = evaluated.map((entry) => entry.member)
  const pickedBoards: readonly FlaggedBoard[] = evaluated.map(({ member, evaluation }) =>
    ({ board: member.name, lines: evaluation.lines, bom: member.bom, catalog: member.catalog, heightWaiver: heightWaiver(evaluation.inputs.requirements) }))
  return { set, evaluated, members, pickedBoards, order: pickedOrder(pickedBoards, set.purchasing, set.sets) }
}

/** Every member's picks and the one combined order they make, as `make bom` in the set's directory prices it. */
export async function setPickedOrder(dir: string, deps: BomDeps): Promise<{
  readonly set: BomSet
  readonly boards: readonly PickedBoard[]
  readonly order: PickedOrder
  /** Each member whose own list is not complete, with the report `make bom` prints for it. */
  readonly incomplete: readonly { readonly board: string; readonly report: string }[]
}> {
  const { set, evaluated, pickedBoards, order } = await evaluateMembers(dir, deps)
  const incomplete = evaluated.filter((entry) => !entry.member.complete).map((entry) => ({ board: entry.member.name, report: entry.report }))
  return { set, boards: pickedBoards, order, incomplete }
}

async function evaluateSet(dir: string, deps: BomDeps): Promise<SetEvaluation> {
  const { set, evaluated, members, pickedBoards, order } = await evaluateMembers(dir, deps)
  const complete = members.every((member) => member.complete)
  const uploadGate = setUploadGate(members.filter((member) => !member.complete).map((member) => member.name), set.liveCheck)
  const first = evaluated[0]?.evaluation
  if (first === undefined) throw new Error(`${bomSetPath(dir)}: the set has no members - parseBomSet refuses this.`)
  const cheaper: CheaperInput = {
    inputs: evaluated.map(({ evaluation: { inputs, bom } }) =>
      selectionInputFromBom(inputs.name, inputs.lines, inputs.requirements, bom, inputs.where)),
    catalog: first.catalog, exists: first.inputs.exists, purchasing: set.purchasing, sets: set.sets,
    recorded: order, complete, liveCheck: set.liveCheck,
  }
  const offline = offlineSitePlan(cheaper)
  const notes = [liveCheckNote(set.liveCheck), ...cheaperNote(cheaper, offline)]
  return {
    set, evaluated, members, order, notes,
    markdown: renderSetMarkdown(path.basename(set.dir), set, members, order, uploadGate, {
      liveCheck: set.liveCheck, orderSite: orderSiteNotes({ order, offline, boards: pickedBoards, purchasing: set.purchasing, sets: set.sets }),
      flags: flagRows(pickedBoards, true, offline),
      operating: evaluated.map(({ evaluation }) => ({ board: evaluation.inputs.name, operating: evaluation.inputs.requirements.operating })),
    }),
    uploads: gatedUploadFiles(order.cost.parts.map((part) => part.item), order.cost.plan, uploadGate),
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
  const { set, evaluated, members, markdown, uploads, uploadGate, notes } = await evaluateSet(dir, deps)
  const written = writeArtifacts(set.dir, markdown, uploads, deps.fs ?? REAL_BOM_FS)

  const output: string[] = [`Set: ${members.map((member) => member.name).join(", ")} (sets: ${set.sets})`, ""]
  for (const { member, report } of evaluated) {
    output.push(member.complete ? `${member.name} is complete.` : `${member.name} is incomplete:`)
    if (!member.complete) output.push(...indent(report))
  }
  const complete = members.every((member) => member.complete)
  output.push("", complete ? "Every member is complete." : "The set is incomplete until every member is.")
  output.push("", ...notes, ...withheldOutput(uploadGate), ...written.map((target) => `wrote ${target}`))
  return { exitCode: complete ? 0 : 1, output: output.join("\n"), written }
}

export interface BomSetCheck {
  readonly ok: boolean
  readonly report: string
  readonly notes: readonly string[]
}

/**
 * The set's `check`: fails when the committed BOM.md or an upload file is missing or differs
 * from a fresh rendering, or an upload file the order no longer needs is still there. An
 * incomplete member does not fail it - that is `make bom`'s to report, as for a board.
 * Writes nothing.
 */
export async function checkBomSet(dir: string, deps: BomDeps = {}): Promise<BomSetCheck> {
  const { set, markdown, uploads, notes } = await evaluateSet(dir, deps)
  const problems = staleArtifacts(set.dir, markdown, uploads, deps.fs ?? REAL_BOM_FS)
  return { ok: problems.length === 0, report: problems.join("\n"), notes }
}
