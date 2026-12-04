/**
 * THE MAIN BOARD'S AREA BUDGET against the draft placement intent (plan 2 Task 7): how much of the main board is free
 * for the parts the intent places, and how much those parts need at the owner's 2 mm finger spacing (G315).
 *
 *     bun docs/h7-seed-prototype/intent-area/measure.ts
 *
 * The inputs come from the layout model and the intent, never typed in: the main outline (MAIN_OUTLINE), the keep-out
 * rectangles (each board keep-out's plan bounds on both faces; the Seed's own volumes at the owner's pose and every
 * possible USB plug turn's volumes on the underside), and the placed parts (every block of floorplan-intent.json but
 * seed and enclosure_anchors). The measuring is pcbnew's (./measure.py, which states the method), run with KiCad's
 * bundled Python; this refuses if that interpreter is missing rather than reporting nothing.
 */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { BOARD_KEEPOUTS } from "../../../circuits/h7-seed-prototype/layout/clearances.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { OWNER_SEED_VOLUMES, OWNER_USB_PLUG_OPTIONS } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"

const ROOT = path.resolve(import.meta.dir, "../../..")
const DIR = path.join(ROOT, "drafted/h7-seed-prototype/h7-seed-prototype")
const BOARD = path.join(DIR, "h7-seed-prototype.kicad_pcb")
const INTENT = path.join(DIR, "floorplan-intent.json")
const PYTHON = process.env["KICAD_PYTHON"] ?? "/Applications/KiCad/KiCad.app/Contents/Frameworks/Python.framework/Versions/Current/bin/python3"
if (!fs.existsSync(PYTHON)) {
  throw new Error(`no KiCad Python at ${PYTHON}; pcbnew ships only inside KiCad's bundled interpreter. Set KICAD_PYTHON. Nothing was measured.`)
}

const bounds = (pts: readonly { x: number; y: number }[]): [number, number, number, number] => [
  Math.min(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.y)),
]
const rects: (number | string)[][] = [
  ...BOARD_KEEPOUTS.map((k) => [...bounds(k.polygon), "FB"]),
  ...OWNER_SEED_VOLUMES.map((v) => [...bounds(v.polygon), "B"]),
  ...Object.values(OWNER_USB_PLUG_OPTIONS).flatMap((vs) => vs ?? []).map((v) => [...bounds(v.polygon), "B"]),
]

interface Block { readonly name: string; readonly refs: readonly string[] }
const parsed: unknown = JSON.parse(fs.readFileSync(INTENT, "utf8"))
const blocksOf = (v: unknown): readonly Block[] => {
  const blocks = typeof v === "object" && v !== null && "blocks" in v ? v.blocks : undefined
  if (!Array.isArray(blocks)) throw new Error(`${INTENT}: no blocks array`)
  return blocks.map((b: unknown, i: number): Block => {
    if (typeof b !== "object" || b === null || !("name" in b) || !("refs" in b) || typeof b.name !== "string" || !Array.isArray(b.refs)) {
      throw new Error(`${INTENT}: blocks[${i}] has no name and refs`)
    }
    return { name: b.name, refs: b.refs.map(String) }
  })
}
const placedBlocks = blocksOf(parsed).filter((b) => b.name !== "seed" && b.name !== "enclosure_anchors")
const inputs = {
  outline: MAIN_OUTLINE,
  rects,
  placed: placedBlocks.flatMap((b) => b.refs),
  groups: Object.fromEntries(placedBlocks.map((b) => [b.name, b.refs])),
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "intent-area-"))
const file = path.join(tmp, "inputs.json")
fs.writeFileSync(file, JSON.stringify(inputs))
const run = spawnSync(PYTHON, [path.join(import.meta.dir, "measure.py"), BOARD, file], { encoding: "utf8" })
if (run.status !== 0) throw new Error(`measure.py exited ${String(run.status)}: ${run.stderr}`)
process.stdout.write(run.stdout)
