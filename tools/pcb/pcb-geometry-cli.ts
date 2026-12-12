/**
 * `bun tools/pcb/pcb-geometry-cli.ts <board-dir>` - what `make -C <board-dir> pcb-geometry` runs: the board
 * directory's fixed geometry (`./geometry-source.ts`) written onto its `.kicad_pcb` by `./pcb-geometry.ts`.
 *
 * Exits 0 on success and 2 on a refusal.
 */
import { boardPath, loadPcbBoardConfig } from "./board-config.ts"
import { loadBoardGeometry } from "./geometry-source.ts"
import { writeBoardGeometry } from "./pcb-geometry.ts"

const [dir, ...extra] = process.argv.slice(2)
if (dir === undefined || extra.length > 0) {
  console.error("usage: bun tools/pcb/pcb-geometry-cli.ts <board-dir>")
  process.exit(2)
}

try {
  const config = loadPcbBoardConfig(dir)
  const geometry = await loadBoardGeometry(config)
  const board = boardPath(config)
  const w = writeBoardGeometry(board, config.basename, geometry, config.projectLibraries)
  console.log(`footprint Edge.Cuts stripped: ${w.stripped.length === 0 ? "none" : w.stripped.map((f) => `${f.ref} (${f.count})`).join(", ")}`)
  console.log(`anchored and locked: ${geometry.anchors.length} (${geometry.anchors.map((a) => a.ref).join(", ")})`)
  const owner = geometry.ownerPlaced ?? []
  console.log(`placed by hand, checked and left where they are: ${owner.length}${owner.length > 0 ? ` (${owner.map((a) => a.ref).join(", ")})` : ""}`)
  console.log(`parked off the board, unlocked: ${w.parked.length}${w.parked.length > 0 ? `, first ${w.parked.slice(0, 3).join(", ")}` : ""}`)
  console.log(`outline: a ${geometry.outline.length - 1}-vertex polygon (replaced ${w.outlineReplaced} Edge.Cuts shape(s))`)
  console.log(`rule areas: ${w.ruleAreas}; routed holes: ${w.holes}; cut-outs: ${w.cutouts}; board-only footprints: ${w.boardOnly}`)
  console.log(`wrote ${board}`)
  process.exit(0)
} catch (error) {
  console.error(`REFUSED: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(2)
}
