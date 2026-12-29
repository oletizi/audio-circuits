/**
 * `bun tools/pcb/assembly-plot.ts <board.kicad_pcb> <out.pdf>`
 *
 * The printable assembly plot that goes with `docs/pt2399-core/BUILD.md`:
 * the board outline, the front silkscreen and the front copper, at 1:1, from
 * the real `kicad-cli`.
 *
 * **IT IS NOT COMMITTED, AND THAT IS THE POINT OF THE SEPARATE TARGET.**
 * `kicad-cli` stamps a creation date into every PDF it writes, so a committed
 * plot would come back modified on every regeneration - a dirty tree whose
 * diff says nothing, which is the trap `make/board.mk` already records for the
 * netlist export. It goes to the git-ignored `build/` instead, beside the
 * stripboard build packets `.gitignore` puts there for the same reason: it is
 * derived from a committed board and regenerates in seconds.
 *
 * **THE LAYER SET IS THE BUILDER'S SET, not a fabrication set.** Front
 * silkscreen carries the designators and the polarity marks; the outline says
 * where the board ends; front copper puts the pads and the tracks where the
 * eye can relate them to the parts. `F.Fab` is deliberately left out - it
 * repeats every designator and every value in a second position, and on this
 * board its footprint names are long enough to run across their neighbours.
 * There is no scaling: `--scale 1` so a printed sheet can be laid against the
 * board.
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { defaultKicadCli } from "../../lib/kicad/install.ts"

export const PLOT_LAYERS = "Edge.Cuts,F.Silkscreen,F.Cu"

export class AssemblyPlotRefusal extends Error {
  constructor(message: string) {
    super(message)
    this.name = "AssemblyPlotRefusal"
  }
}

function runPlot(boardPath: string, outPath: string, format: "pdf" | "svg", extra: readonly string[]): void {
  if (!fs.existsSync(boardPath)) {
    throw new AssemblyPlotRefusal(`no board at ${boardPath}.`)
  }
  const cli = defaultKicadCli()
  if (!fs.existsSync(cli)) {
    throw new AssemblyPlotRefusal(
      `kicad-cli not found at ${cli}. It is not on PATH; set KICAD_CLI or install KiCad (lib/kicad/install.ts). ` +
        "The plot is not drawn by anything in this repository, so there is nothing to fall back to.",
    )
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  const result = spawnSync(
    cli,
    [
      "pcb", "export", format,
      "--mode-single",
      "--output", outPath,
      "--layers", PLOT_LAYERS,
      "--black-and-white",
      "--drill-shape-opt", "2",
      ...extra,
      boardPath,
    ],
    { encoding: "utf8" },
  )
  if (result.error !== undefined) {
    throw new AssemblyPlotRefusal(`could not run ${cli}: ${result.error.message}`)
  }
  if (result.status !== 0) {
    throw new AssemblyPlotRefusal(`${cli} exited ${result.status}.\n${result.stderr.trim()}`)
  }
  if (!fs.existsSync(outPath)) {
    throw new AssemblyPlotRefusal(`${cli} exited 0 but wrote no file at ${outPath}.`)
  }
}

/**
 * The same plot as SVG, cropped to the board and returned as text so the HTML
 * guide can inline it.
 *
 * **`--page-size-mode 2` IS THE WHOLE REASON THIS IS NOT THE PDF PATH.** A PDF
 * goes on a sheet because it is printed at 1:1 against the board; an inlined
 * figure has to be the board's own extent or it arrives as a postage stamp in
 * the middle of a page of white. The two outputs are therefore the same layers
 * at two different page settings rather than one converted into the other.
 */
export function assemblySvg(boardPath: string, scratchDir: string): string {
  const out = path.join(scratchDir, "assembly-top.svg")
  runPlot(boardPath, out, "svg", ["--page-size-mode", "2", "--exclude-drawing-sheet"])
  return fs.readFileSync(out, "utf8")
}

/** The printable 1:1 plot, on a sheet. */
export function plotAssembly(boardPath: string, outPath: string): void {
  runPlot(boardPath, outPath, "pdf", ["--scale", "1"])
}

if (import.meta.main) {
  const [boardPath, outPath] = process.argv.slice(2)
  if (boardPath === undefined || outPath === undefined) {
    process.stderr.write("usage: bun tools/pcb/assembly-plot.ts <board.kicad_pcb> <out.pdf>\n")
    process.exit(2)
  }
  try {
    plotAssembly(boardPath, outPath)
  } catch (error) {
    if (!(error instanceof AssemblyPlotRefusal)) throw error
    process.stderr.write(`${error.message}\n`)
    process.exit(2)
  }
  process.stdout.write(`wrote ${outPath}\n`)
}
