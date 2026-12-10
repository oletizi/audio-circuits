/**
 * `bun tools/pcb/drc-cli.ts <board.kicad_pcb> <schematic.kicad_sch> parity | drc --routed | drc --unrouted`
 *
 * `parity` prints the schematic-parity findings and exits non-zero if any.
 * `drc` takes --routed or --unrouted (required) and prints the full verdict
 * under the three-class policy, exiting non-zero unless it passes. A refusal (the check could not establish its own evidence)
 * exits 2 with the guard that refused, which is never the same as a failing
 * board.
 */

import fs from "node:fs"
import path from "node:path"
import { runDrc, verdictOf, DrcRefusal } from "./drc.ts"
import { loadPcbBoardConfig, PCB_BOARD_FILE } from "./board-config.ts"
import type { CrossBoardSpec } from "./board-geometry.ts"
import { loadBoardGeometry } from "./geometry-source.ts"

/**
 * The panel's cross-board allowance, when the board's directory declares a fixed geometry that carries one
 * (`crossBoard`, `./board-geometry.ts`). A board directory without a `pcb-board.json`, or one whose geometry names no
 * panel, has none, and every unconnected item counts as before.
 */
async function crossBoardOf(boardFile: string): Promise<CrossBoardSpec | undefined> {
  const dir = path.dirname(path.resolve(boardFile))
  if (!fs.existsSync(path.join(dir, PCB_BOARD_FILE))) return undefined
  const config = loadPcbBoardConfig(dir)
  if (config.geometry === undefined) return undefined
  return (await loadBoardGeometry(config)).crossBoard
}

const USAGE = "usage: bun tools/pcb/drc-cli.ts <board.kicad_pcb> <schematic.kicad_sch> parity | drc --routed | drc --unrouted"
const [board, schematic, mode, flag, ...extra] = process.argv.slice(2)
if (board === undefined || schematic === undefined || extra.length > 0) {
  console.error(USAGE)
  process.exit(2)
}
// The policy is explicit and never defaulted: an unrecognised flag must not select the weaker one.
const routed = flag === "--routed" ? true : flag === "--unrouted" ? false : undefined
if (!(mode === "parity" && flag === undefined) && !(mode === "drc" && routed !== undefined)) {
  console.error(USAGE)
  process.exit(2)
}

try {
  const report = runDrc(board, { parity: "kicad", schematicPath: schematic })
  const crossBoard = await crossBoardOf(board)
  const verdict = verdictOf(report, { routed: routed === true, ...(crossBoard !== undefined ? { crossBoard } : {}) })
  console.log(`report: ${report.reportPath} (KiCad ${report.kicadVersion}, ${report.netlistComponents} schematic components)`)
  console.log(JSON.stringify(verdict.counts))
  if (mode === "parity") {
    for (const item of report.schematicParity) console.log(`  parity: ${item.description}`)
    process.exit(report.counts.schematicParity === 0 ? 0 : 1)
  }
  for (const gap of verdict.expectedCrossBoard) console.log(`  expected cross-board gap: ${gap}`)
  for (const failure of verdict.failures) console.log(`  FAIL: ${failure}`)
  if (verdict.leftUnrouted !== undefined) console.log(`  unrouted candidate: ${verdict.leftUnrouted} connection(s) left undone`)
  process.exit(verdict.pass ? 0 : 1)
} catch (error) {
  if (error instanceof DrcRefusal) {
    console.error(`REFUSED: ${error.message}`)
    process.exit(2)
  }
  throw error
}
