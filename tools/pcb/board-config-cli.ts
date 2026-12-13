/**
 * `bun tools/pcb/board-config-cli.ts <board-dir> --field <name>`
 *
 * Prints one resolved value from a board directory's `pcb-board.json`, so
 * `make/pcb.mk` never parses JSON itself (the same arrangement `make/board.mk`
 * has with `perfboard.ts board-info --field`). A key the board does not
 * declare refuses, naming it; nothing is defaulted.
 */
import path from "node:path"
import { boardPath, buildDir, loadPcbBoardConfig, requireKey, schematicPath } from "./board-config.ts"

const FIELDS = ["basename", "board", "schematic", "intent", "rules", "policy", "fabFloor", "buildDir"] as const

const USAGE = `usage: bun tools/pcb/board-config-cli.ts <board-dir> --field <${FIELDS.join("|")}>`
const [dir, flag, field, ...extra] = process.argv.slice(2)
if (dir === undefined || flag !== "--field" || field === undefined || extra.length > 0) {
  console.error(USAGE)
  process.exit(2)
}

try {
  const config = loadPcbBoardConfig(dir)
  const repoRoot = path.resolve(import.meta.dir, "../..")
  switch (field) {
    case "basename": console.log(config.basename); break
    case "board": console.log(boardPath(config)); break
    case "schematic": console.log(schematicPath(config)); break
    case "intent": console.log(requireKey(config, "intent", "this verb")); break
    case "rules": console.log(requireKey(config, "rules", "this verb")); break
    case "policy": console.log(requireKey(config, "policy", "this verb")); break
    case "fabFloor": console.log(config.fabFloor); break
    case "buildDir": console.log(buildDir(config, repoRoot)); break
    default:
      console.error(`unknown field "${field}".\n${USAGE}`)
      process.exit(2)
  }
} catch (error) {
  console.error(`REFUSED: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(2)
}
