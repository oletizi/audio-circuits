/**
 * The LAYOUT-APPROVAL.md tables for the six stack boards' shown candidates (G377, G379, approved as layouts after G380),
 * built with tools/pcb/layout-approval.ts layoutApprovalRows from what is on disk, and each input role compared with what
 * that candidate's run.json recorded it ran on. Writes <board>.table.md and prints one line per role that differs.
 *
 *     bun docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/layout-approvals/rows.ts
 */
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig } from "../../../../../tools/pcb/board-config.ts"
import { layoutApprovalRows, layoutApprovalTable } from "../../../../../tools/pcb/layout-approval.ts"

const REPO = path.resolve(import.meta.dir, "../../../../..")
const OUT = import.meta.dir
const SHOWN: Readonly<Record<string, number>> = { power: 1, seed: 6, "audio-in": 8, "audio-out": 6, bypass: 1, io: 1 }
const RENDERS = ["bench-view.png", "bench-view.svg", "both-coppers.svg", "front-copper.svg", "back-copper-pour.svg", "3d-top.png", "3d-bottom.png"]

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

/** The sha256 run.json recorded for each input role. */
function recordedInputs(manifest: string): ReadonlyMap<string, string> {
  const run: unknown = JSON.parse(fs.readFileSync(manifest, "utf8"))
  if (!isRecord(run) || !isRecord(run.inputs)) throw new Error(`${manifest} has no inputs object`)
  const out = new Map<string, string>()
  for (const [role, entry] of Object.entries(run.inputs)) {
    if (!isRecord(entry)) throw new Error(`${manifest}: inputs.${role} is not an object`)
    out.set(role, entry.status === "present" && typeof entry.sha256 === "string" ? entry.sha256 : "not-declared")
  }
  return out
}

for (const [board, seed] of Object.entries(SHOWN)) {
  const dir = path.join(REPO, "drafted/h7-seed-stack", `h7-seed-stack-${board}`)
  const config = loadPcbBoardConfig(dir)
  const runDir = path.join(dir, "runs", String(seed))
  const g372 = path.join(runDir, "shown-g372")
  const renderDir = fs.existsSync(g372) ? path.join(g372, "render") : path.join(runDir, "render")
  const manifest = path.join(runDir, "run.json")
  const rows = await layoutApprovalRows(config, {
    board: path.join(runDir, "final", `h7-seed-stack-${board}.kicad_pcb`),
    manifest,
    renders: RENDERS.map((r) => path.join(renderDir, r)),
  })
  fs.writeFileSync(path.join(OUT, `${board}.table.md`), layoutApprovalTable(rows))
  const recorded = recordedInputs(manifest)
  for (const row of rows) {
    const ran = recorded.get(row.role)
    if (ran !== undefined && ran !== row.sha256) console.log(`${board}: ${row.role} on disk ${row.sha256.slice(0, 16)}, the run recorded ${ran.slice(0, 16)}`)
  }
  console.log(`${board}: ${rows.length} rows written`)
}
