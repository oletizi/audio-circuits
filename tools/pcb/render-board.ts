/**
 * THE VIEWS OF A BOARD FOR THE OWNER (plan 2 Task 8), ported from the phase-1 probe's `render.sh`
 * (`docs/superpowers/plans/2026-11-12-agent-pcb-place-and-route-phase-1-execution/task-10-probe/scripts/render.sh`):
 * five views, because a two-layer board with a ground pour cannot be read from one - both coppers, the front copper,
 * the back copper mirrored (where the pour is), and a 3D raytrace of each side - and the mechanical view
 * (`./box-view.ts`): for a board in a box the box view (`box-view.svg`), for a board under the bench profile the bench
 * view (`bench-view.svg`: outline, holes, the Seed's outline, volumes, courtyards; h7 Seed bench board plan, Task 6).
 *
 * The kicad-cli arguments are render.sh's, unchanged. A board whose `pcb-board.json` declares no `layoutData` has no
 * mechanical frame, and the result says so by name (`boxView` carries the reason) rather than leaving the view out
 * silently.
 *
 *     bun tools/pcb/render-board.ts <board-dir> <seed> [<seed> ...]
 *
 * renders `<board-dir>/runs/<seed>/final/<basename>.kicad_pcb` into `<board-dir>/runs/<seed>/render/`; it is what
 * `make -C <board-dir> pcb-render SEEDS="..."` runs.
 *
 * NO JUDGEMENT IS ATTACHED TO ANYTHING THIS PRODUCES (EVALUATING-DRAWINGS.md). It exists so the owner can look.
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { loadPcbBoardConfig, type PcbBoardConfig } from "./board-config.ts"
import { viewKind, writeBoxView } from "./box-view.ts"
import { RUNS_DIR } from "./run-layout.ts"

export const VIEWS: readonly { readonly file: string; readonly args: readonly string[] }[] = [
  { file: "both-coppers.svg", args: ["pcb", "export", "svg", "--mode-single", "--page-size-mode", "2", "--exclude-drawing-sheet", "--layers", "F.Cu,B.Cu,F.SilkS,Edge.Cuts"] },
  { file: "front-copper.svg", args: ["pcb", "export", "svg", "--mode-single", "--page-size-mode", "2", "--exclude-drawing-sheet", "--layers", "F.Cu,F.SilkS,Edge.Cuts"] },
  { file: "back-copper-pour.svg", args: ["pcb", "export", "svg", "--mode-single", "--page-size-mode", "2", "--exclude-drawing-sheet", "--mirror", "--layers", "B.Cu,Edge.Cuts"] },
  { file: "3d-top.png", args: ["pcb", "render", "--side", "top", "--width", "1600", "--height", "1100", "--quality", "high"] },
  { file: "3d-bottom.png", args: ["pcb", "render", "--side", "bottom", "--width", "1600", "--height", "1100", "--quality", "high"] },
]

export interface Rendered {
  readonly board: string
  readonly files: readonly string[]
  /** The mechanical view's files (the box view, or the bench view for a bench board), or the reason the board has none. */
  readonly boxView: { readonly kind: "box" | "bench"; readonly files: readonly string[] } | { readonly notDrawn: string }
}

export async function renderBoard(config: PcbBoardConfig, board: string, dest: string): Promise<Rendered> {
  if (!fs.existsSync(board)) throw new Error(`${board} does not exist; there is nothing to render`)
  const cli = defaultKicadCli()
  fs.mkdirSync(dest, { recursive: true })
  const files: string[] = []
  for (const view of VIEWS) {
    const out = path.join(dest, view.file)
    fs.rmSync(out, { force: true })
    const run = spawnSync(cli, [...view.args, "--output", out, board], { encoding: "utf8", maxBuffer: 1 << 28 })
    if (run.error !== undefined || run.status !== 0 || !fs.existsSync(out)) {
      throw new Error(`${cli} ${view.args.slice(0, 3).join(" ")} did not write ${out} (exit ${String(run.status)}): ${run.error?.message ?? run.stderr.trim()}`)
    }
    files.push(out)
  }
  if (config.layoutData === undefined) {
    return { board, files, boxView: { notDrawn: `${config.dir}/pcb-board.json declares no "layoutData", so this board has no box to draw it in` } }
  }
  const kind = await viewKind(config)
  return { board, files, boxView: { kind, files: await writeBoxView(config, board, path.join(dest, `${kind}-view`)) } }
}

if (import.meta.main) {
  const [dir, ...seedArgs] = process.argv.slice(2)
  if (dir === undefined || seedArgs.length === 0) {
    console.error('usage: bun tools/pcb/render-board.ts <board-dir> <seed> [<seed> ...]   (make -C <board-dir> pcb-render SEEDS="1 2")')
    process.exit(2)
  }
  const config = loadPcbBoardConfig(dir)
  for (const seed of seedArgs) {
    const runDir = path.join(config.dir, RUNS_DIR, seed)
    const rendered = await renderBoard(config, path.join(runDir, "final", `${config.basename}.kicad_pcb`), path.join(runDir, "render"))
    for (const file of rendered.files) console.log(`wrote ${file}`)
    if ("files" in rendered.boxView) for (const file of rendered.boxView.files) console.log(`wrote ${file}`)
    else console.log(`BOX VIEW NOT DRAWN: ${rendered.boxView.notDrawn}`)
  }
}
