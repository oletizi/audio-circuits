/**
 * `bun tools/pcb/fab-export-cli.ts <board-dir>` - the fabrication package of the layout the owner approved
 * (`./fab-export.ts`, h7 Seed bench board plan Task 11), written to `<board-dir>/fab/`. `make pcb-fab` runs it.
 *
 * Exit 0 with the package written; exit 2 when it refuses (no record, a record that no longer binds, a profile check
 * that did not pass, an export KiCad would not make), with nothing written to `fab/`.
 */
import path from "node:path"
import { loadPcbBoardConfig } from "./board-config.ts"
import { exportFab } from "./fab-export.ts"

const [dir, ...extra] = process.argv.slice(2)
if (dir === undefined || extra.length > 0) {
  console.error("usage: bun tools/pcb/fab-export-cli.ts <board-dir>")
  process.exit(2)
}

try {
  const pkg = await exportFab(loadPcbBoardConfig(path.resolve(dir)))
  console.log(`board: ${pkg.board} (sha256 ${pkg.boardSha256})`)
  console.log(`checks: ${pkg.checks.map((c) => `${c.name} ${c.status}`).join(", ")}`)
  console.log(`size: ${pkg.widthMm} x ${pkg.heightMm} mm; ${pkg.priceBreak}`)
  for (const f of pkg.files) console.log(`  ${f.name}  ${f.what}`)
  console.log(`wrote ${pkg.zip}`)
  console.log(`wrote ${pkg.manifest}`)
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(2)
}
