/**
 * POPULATE A BOARD FROM THE MODEL: every part a board's refs name, on an EMPTY board, with every pad netted
 * as the model says - then verified off the written file before the board is replaced.
 *
 * The instructions come from `./update-from-model.ts`; `./update-from-schematic.py` (KiCad's own `pcbnew`)
 * places and nets them and writes the file, so no footprint s-expression is hand-authored here. What
 * landed is then checked three ways, from the bytes on disk and never from the writer's summary:
 * the footprint count, the netted-pad count (every pad of a repeated number counted), and the full
 * `boardAgainstModel` comparison, which must find nothing. Only then is the board replaced.
 *
 * LIKE THE SCHEMATIC ROUTE, IT REFUSES A BOARD THAT HOLDS FOOTPRINTS: it does not do incremental updates.
 * Every h7 Seed prototype board directory's empty board is the bytes of
 * `tests/fixtures/pcb/pt2399-core-empty/pt2399-core.kicad_pcb` (the same layer stack and setup block),
 * so copying that file over a board is the route back to an empty one.
 *
 * A refusal exits 2 from `./populate-cli.ts`, as the update tool's do.
 */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { defaultKicadPython } from "../../lib/kicad/install.ts"
import type { Network } from "../../lib/model/types.ts"
import { boardAgainstModel } from "./board-model-check.ts"
import { surveyBoard } from "./board-survey.ts"
import { modelParts } from "./model-board.ts"
import type { ModelBoardContext } from "./model-board.ts"
import { expectedNettedPads, modelBoardInstructions } from "./update-from-model.ts"
import type { UpdateInstructions } from "./update-instructions.ts"
import { lostSetupKeys, PYTHON_SCRIPT } from "./update-io.ts"

export class PopulateRefusal extends Error {
  constructor(message: string) {
    super(message)
    this.name = "PopulateRefusal"
  }
}

export interface ModelBoardInputs {
  readonly network: Network
  readonly designators: Readonly<Record<string, string>>
  readonly refs: readonly string[]
  readonly context: ModelBoardContext
}

export interface PopulateResult {
  readonly footprints: number
  readonly nettedPads: number
}

function interpreter(): string {
  const python = defaultKicadPython()
  try {
    fs.accessSync(python, fs.constants.X_OK)
  } catch {
    throw new PopulateRefusal(
      `no executable KiCad Python interpreter at ${python}. pcbnew ships only inside KiCad's bundled interpreter; ` +
        "set KICAD_PYTHON to one that can import it.",
    )
  }
  return python
}

/**
 * Runs the `pcbnew` half on `instructions`, reading `boardIn` and writing `boardOut`. Verifies nothing:
 * `populateBoardFromModel` is the verified route, and this is exported so a test can inspect exactly what
 * KiCad wrote.
 */
export function writeBoardFromInstructions(boardIn: string, boardOut: string, instructions: UpdateInstructions): void {
  const python = interpreter()
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "pcb-populate-"))
  try {
    const file = path.join(scratch, "instructions.json")
    fs.writeFileSync(file, JSON.stringify({ boardIn: path.resolve(boardIn), boardOut: path.resolve(boardOut), ...instructions }, null, 2))
    const run = spawnSync(python, [PYTHON_SCRIPT, file], { encoding: "utf8" })
    if (run.error !== undefined) throw new PopulateRefusal(`could not run ${python}: ${run.error.message}`)
    if (run.status !== 0) {
      throw new PopulateRefusal(`${python} ${PYTHON_SCRIPT} exited ${run.status}; nothing was written to ${boardOut}.\n${run.stderr.trim()}`)
    }
    if (!fs.existsSync(boardOut)) throw new PopulateRefusal(`${PYTHON_SCRIPT} exited 0 and wrote no board at ${boardOut}.`)
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}

/** Populates the empty board at `boardPath` in place, or refuses and leaves it as it was. */
export function populateBoardFromModel(boardPath: string, inputs: ModelBoardInputs): PopulateResult {
  if (!fs.existsSync(boardPath)) throw new PopulateRefusal(`no board at ${boardPath}.`)
  const before = surveyBoard(boardPath)
  if (before.footprints !== 0) {
    throw new PopulateRefusal(
      `${boardPath} already holds ${before.footprints} footprint(s), and populating does not do incremental updates. ` +
        "Put the empty board back first (see tools/pcb/populate-from-model.ts's header for the bytes), then run it again.",
    )
  }
  const { network, designators, refs, context } = inputs
  const parts = modelParts(network, designators, refs, context)
  const instructions = modelBoardInstructions(network, designators, refs, context)
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "pcb-populate-"))
  const written = path.join(scratch, path.basename(boardPath))
  let keep = false
  try {
    writeBoardFromInstructions(boardPath, written, instructions)
    const after = surveyBoard(written)
    const wantPads = expectedNettedPads(parts)
    if (after.footprints !== parts.length || after.nettedPads !== wantPads) {
      keep = true
      throw new PopulateRefusal(
        `the written board at ${written} holds ${after.footprints} footprint(s) for ${parts.length} part(s) and ` +
          `${after.nettedPads} netted pad(s) for the model's ${wantPads}; ${boardPath} is unchanged.`,
      )
    }
    const lost = lostSetupKeys(before.setupKeys, after.setupKeys)
    if (lost.length > 0) {
      keep = true
      throw new PopulateRefusal(`loading and saving dropped (setup) key(s) ${lost.join(", ")} (written board kept at ${written}); ${boardPath} is unchanged.`)
    }
    const check = boardAgainstModel(written, network, designators, refs, context)
    const findings = Object.entries(check).filter(([, list]) => Array.isArray(list) && list.length > 0)
    if (findings.length > 0) {
      keep = true
      throw new PopulateRefusal(
        `the written board at ${written} disagrees with the model: ${JSON.stringify(Object.fromEntries(findings))}. ` +
          `${boardPath} is unchanged.`,
      )
    }
    fs.copyFileSync(written, boardPath)
    return { footprints: after.footprints, nettedPads: after.nettedPads }
  } finally {
    if (!keep) fs.rmSync(scratch, { recursive: true, force: true })
  }
}
