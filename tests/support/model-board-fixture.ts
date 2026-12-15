/**
 * FIXTURE BOARDS WRITTEN STRAIGHT FROM A MODEL, for the model-level board check's own tests
 * (`integration/pcb/board-model-check.test.ts`).
 *
 * THIS WAS THE PRODUCTION MODEL ROUTE (`tools/pcb/update-from-model.ts`, `populate-from-model.ts`, `populate-cli.ts`,
 * `make pcb-populate`), which wrote the h7 Seed prototype's three model-populated boards. Plan 2 Task 6d superseded
 * those boards with one board populated from the schematic, so the production route is deleted; what is kept is
 * the part a test needs to make a board the check can be run against: the model restricted to some refs, as the
 * instruction file `tools/pcb/update-from-schematic.py` reads, written by real pcbnew. Model net names, an NC pin on
 * no net, every pad of a repeated number netted.
 */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { defaultKicadPython } from "../../lib/kicad/install.ts"
import type { Network } from "../../lib/model/types.ts"
import { modelParts } from "../../tools/pcb/model-board.ts"
import type { ModelBoardContext, ModelPart } from "../../tools/pcb/model-board.ts"
import { PLACEMENT } from "../../tools/pcb/update-instructions.ts"
import type { InstructionNet, PlacedFootprint, UpdateInstructions } from "../../tools/pcb/update-instructions.ts"
import { PYTHON_SCRIPT } from "../../tools/pcb/update-io.ts"

function placed(part: ModelPart, index: number): PlacedFootprint {
  return {
    libraryDir: part.libraryDir,
    footprintName: part.footprintName,
    fpid: part.fpid,
    reference: part.ref,
    value: part.value,
    path: "",
    fields: {},
    flags: [],
    xMm: PLACEMENT.originMm + (index % PLACEMENT.perRow) * PLACEMENT.pitchMm,
    yMm: PLACEMENT.originMm + Math.floor(index / PLACEMENT.perRow) * PLACEMENT.pitchMm,
  }
}

function nets(parts: readonly ModelPart[]): readonly InstructionNet[] {
  const members = new Map<string, { ref: string; pin: string }[]>()
  for (const part of parts) {
    for (const [pad, connection] of part.padConnections) {
      if (connection.kind === "nc") continue
      const list = members.get(connection.net) ?? []
      list.push({ ref: part.ref, pin: pad })
      members.set(connection.net, list)
    }
  }
  return [...members.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([name, list], index) => ({ code: index + 1, name, members: list }))
}

/** The instructions for a board holding `refs`, from the model. */
export function modelBoardInstructions(
  network: Network,
  designators: Readonly<Record<string, string>>,
  refs: readonly string[],
  context: ModelBoardContext,
): UpdateInstructions {
  const parts = modelParts(network, designators, refs, context)
  return { footprints: parts.map(placed), nets: nets(parts) }
}

/** Runs the pcbnew half on `instructions`, reading `boardIn` and writing `boardOut`. Verifies nothing: it is a fixture. */
export function writeBoardFromInstructions(boardIn: string, boardOut: string, instructions: UpdateInstructions): void {
  const python = defaultKicadPython()
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "model-board-fixture-"))
  try {
    const file = path.join(scratch, "instructions.json")
    fs.writeFileSync(file, JSON.stringify({ boardIn: path.resolve(boardIn), boardOut: path.resolve(boardOut), ...instructions }, null, 2))
    const run = spawnSync(python, [PYTHON_SCRIPT, file], { encoding: "utf8" })
    if (run.status !== 0 || !fs.existsSync(boardOut)) {
      throw new Error(`${python} ${PYTHON_SCRIPT} exited ${run.status} writing the fixture board ${boardOut}:\n${run.stderr.trim()}`)
    }
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}
