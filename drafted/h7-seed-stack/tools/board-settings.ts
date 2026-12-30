/**
 * A STACK BOARD'S SETTINGS IN ITS PROJECT FILE (plan 4 Task 3). KiCad allows one board per project, and each stack board
 * lives beside its pages as `<board>.kicad_pcb`, so the project file the pages were drawn with (`kicad-pro.ts`'s output,
 * the sha256 the board's `repair/board.sh` records as PRO) gains the board's settings, as the bench's did in its Task 7:
 * the fab standard's rules and severities, the box version's defaults for new items, the `Default` and `Power` classes,
 * and one `Power` pattern per net of `boardPowerNets(board)` (`circuits/h7-seed-stack/layout/net-classes.ts`), by the
 * name the pages' netlist gives it.
 *
 * The writing is the bench's `withBoardSettings` (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/board-settings.ts`),
 * imported so the two cannot drift. Its netlist reading (`netlistFootprints`, not exported, and the bench directory is
 * frozen under plan 2) is restated here. Every Power net must pair with a netlist net, or this refuses by name: a Power
 * net with no name would route at the Default width without anyone being told.
 *
 * NEVER REDIRECT ITS OUTPUT ONTO THE .kicad_pro BESIDE <root.kicad_sch>: the netlist export has kicad-cli save that project
 * by replacing the file, so the redirected stream lands in the replaced inode and the path is left empty (measured in the
 * first replay). Write elsewhere and move it.
 *
 * usage (from the repository root): bun <this file> <board> <pages.kicad_pro> <root.kicad_sch>   (writes JSON to stdout)
 *   <board> is one of LAID_OUT_BOARDS (power, bypass, audio_in, audio_out, io, seed).
 */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { withBoardSettings } from "../../h7-seed-bench/h7-seed-bench/repair/tools/board-settings.ts"
import { STACK_DESIGNATORS } from "../../../circuits/h7-seed-stack/drawing/designators.ts"
import { drawnBoardNetwork } from "../../../circuits/h7-seed-stack/drawing/networks.ts"
import { boardRefs, LAID_OUT_BOARDS, STACK_MODEL_CONTEXT, type LaidOutBoard } from "../../../circuits/h7-seed-stack/layout/model-boards.ts"
import { boardPowerNets } from "../../../circuits/h7-seed-stack/layout/net-classes.ts"
import { importNetlist, type ImportedNetlist } from "../../../lib/kicad/netlist.ts"
import { netCorrespondence, type BoardFootprint } from "../../../tools/pcb/board-model-check.ts"
import { modelParts } from "../../../tools/pcb/model-board.ts"
import { defaultExportNetlist } from "../../../tools/pcb/update-io.ts"

/** The netlist as netCorrespondence reads a board: one footprint per designator, its pads with their nets. */
function netlistFootprints(netlist: ImportedNetlist): readonly BoardFootprint[] {
  const pads = new Map<string, { number: string; net: string }[]>()
  for (const [net, members] of Object.entries(netlist.nets)) {
    for (const member of members) {
      const dot = member.indexOf(".")
      if (dot < 1) throw new Error(`board-settings.ts: netlist member "${member}" on ${net} is not <designator>.<pin>`)
      const ref = member.slice(0, dot)
      const list = pads.get(ref) ?? []
      list.push({ number: member.slice(dot + 1), net })
      pads.set(ref, list)
    }
  }
  return [...pads.entries()].map(([ref, list]) => ({ ref, fpid: "", boardOnly: false, pads: list }))
}

/** Each of the board's Power nets by its name in the pages' netlist; refuses one that has none. */
export function stackPowerPatterns(board: LaidOutBoard, netlist: ImportedNetlist): readonly string[] {
  const parts = modelParts(drawnBoardNetwork(board), STACK_DESIGNATORS, boardRefs(board), STACK_MODEL_CONTEXT)
  const pairs = netCorrespondence(parts, netlistFootprints(netlist))
  return boardPowerNets(board).map((n) => {
    const name = pairs.get(n)
    if (name === undefined) {
      throw new Error(`board-settings.ts: Power net ${n} of the ${board} board pairs with no net of the pages' netlist, so it would route at the Default width unannounced. Check the net is still in the model and on the pages.`)
    }
    return name
  })
}

const isBoard = (b: string): b is LaidOutBoard => LAID_OUT_BOARDS.some((x) => x === b)

if (import.meta.main) {
  const [board, pagesPro, rootSch, ...extra] = process.argv.slice(2)
  if (board === undefined || pagesPro === undefined || rootSch === undefined || extra.length > 0 || !isBoard(board)) {
    console.error(`usage: bun board-settings.ts <${LAID_OUT_BOARDS.join("|")}> <pages.kicad_pro> <root.kicad_sch>`)
    process.exit(2)
  }
  // Read first: exporting the netlist has kicad-cli save the project beside the root, which may be this very file.
  const pages: unknown = JSON.parse(fs.readFileSync(pagesPro, "utf8"))
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "h7-stack-board-settings-"))
  try {
    const out = path.join(scratch, "pages.net")
    defaultExportNetlist(path.resolve(rootSch), out)
    const patterns = stackPowerPatterns(board, importNetlist(fs.readFileSync(out, "utf8")))
    process.stdout.write(withBoardSettings(pages, patterns))
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}
