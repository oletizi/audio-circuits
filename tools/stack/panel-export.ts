/**
 * The panel board file's two exports (plan 3 Task 6, decisions 1, 5, 9), the kicad-cli flags in one place for the Makefile
 * and the template test: the PDF at scale 1 in one file over the drawing layers, and the DXF in millimetres.
 *
 *   bun tools/stack/panel-export.ts pdf <board> <out.pdf> [scale]
 *   bun tools/stack/panel-export.ts dxf <board> <out.dxf>
 */
import { execFileSync } from "node:child_process"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { DRAWING_LAYERS, KICAD_LAYER } from "./panel-board.ts"

export const EXPORT_LAYERS = DRAWING_LAYERS.map((l) => KICAD_LAYER[l].name).join(",")

export function exportPdf(board: string, out: string, scale = 1): void {
  execFileSync(defaultKicadCli(), ["pcb", "export", "pdf", "--mode-single", "--scale", String(scale), "--black-and-white", "-l", EXPORT_LAYERS, "-o", out, board], { stdio: "pipe" })
}

export function exportDxf(board: string, out: string): void {
  execFileSync(defaultKicadCli(), ["pcb", "export", "dxf", "--mode-single", "--output-units", "mm", "-l", EXPORT_LAYERS, "-o", out, board], { stdio: "pipe" })
}

if (import.meta.main) {
  const [kind, board, out, scale] = process.argv.slice(2)
  if (board === undefined || out === undefined || (kind !== "pdf" && kind !== "dxf")) throw new Error("usage: panel-export.ts pdf|dxf <board> <out> [scale]")
  if (kind === "pdf") exportPdf(board, out, scale === undefined ? 1 : Number(scale))
  else exportDxf(board, out)
}
