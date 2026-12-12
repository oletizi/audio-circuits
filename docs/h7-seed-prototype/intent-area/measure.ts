/**
 * THE MAIN BOARD'S AREA BUDGET against the draft placement intent (plan 2 Task 7): how much of the main board is free
 * for the parts the intent places, and how much those parts need, at THE PLACER'S CLEARANCE (the policy's required
 * `place --clearance`, read from placement-policy.json, never typed here: the spacing a candidate is actually placed
 * at), at R25's own bound (courtyards may touch, 0 mm; G326) and, for comparison, at G315's 2 mm.
 *
 *     bun docs/h7-seed-prototype/intent-area/measure.ts
 *
 * The inputs come from the layout model and the intent, never typed in: the main outline (MAIN_OUTLINE), the board
 * keep-outs (BOARD_KEEPOUTS, both faces), the Seed's own volumes at the owner's pose (underside; no USB plug volume,
 * G325), the pot and button anchors for the under-pot lever (POT_BUTTON_PAIRS), and the placed parts with their faces
 * (every block of floorplan-intent.json but seed and enclosure_anchors). The measuring is pcbnew's (./measure.py,
 * which states both methods and the levers), run with KiCad's bundled Python; this refuses if that interpreter is
 * missing rather than reporting nothing.
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { BOARD_KEEPOUTS } from "../../../circuits/h7-seed-prototype/layout/clearances.ts"
import { POT_BUTTON_PAIRS } from "../../../circuits/h7-seed-prototype/layout/drc-rules.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { OWNER_SEED_VOLUMES } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"

const ROOT = path.resolve(import.meta.dir, "../../..")
const DIR = path.join(ROOT, "drafted/h7-seed-prototype/h7-seed-prototype")
const BOARD = path.join(DIR, "h7-seed-prototype.kicad_pcb")
const INTENT = path.join(DIR, "floorplan-intent.json")
const POLICY = path.join(DIR, "placement-policy.json")
const PYTHON = process.env["KICAD_PYTHON"] ?? "/Applications/KiCad/KiCad.app/Contents/Frameworks/Python.framework/Versions/Current/bin/python3"
if (!fs.existsSync(PYTHON)) {
  throw new Error(`no KiCad Python at ${PYTHON}; pcbnew ships only inside KiCad's bundled interpreter. Set KICAD_PYTHON. Nothing was measured.`)
}

/** The policy's required `place --clearance`: the spacing the placer keeps between courtyards (Task 7 re-review N1). */
function placerClearance(): number {
  const where = `${POLICY}: operations.place.required`
  const policy: unknown = JSON.parse(fs.readFileSync(POLICY, "utf8"))
  const operations = typeof policy === "object" && policy !== null && "operations" in policy ? policy.operations : undefined
  const place = typeof operations === "object" && operations !== null && "place" in operations ? operations.place : undefined
  const required = typeof place === "object" && place !== null && "required" in place ? place.required : undefined
  if (!Array.isArray(required)) throw new Error(`${where} is not a list; the placer's clearance is read from it and is not defaulted, since a typed figure is how the fit was once measured at a spacing the placer may not use.`)
  const values = required.flatMap((r: unknown) => (typeof r === "object" && r !== null && "flag" in r && r.flag === "--clearance" && "value" in r ? [r.value] : []))
  const value = values[0]
  if (values.length !== 1 || typeof value !== "string" || !/^\d+(\.\d+)?$/.test(value)) {
    throw new Error(`${where} must carry exactly one --clearance whose value is a plain number of millimetres; found ${JSON.stringify(values)}. Fix the policy; nothing was measured.`)
  }
  return Number(value)
}
const clearance = placerClearance()

interface Block { readonly name: string; readonly refs: readonly string[]; readonly side: "F" | "B" | undefined }
const parsed: unknown = JSON.parse(fs.readFileSync(INTENT, "utf8"))
const blocksOf = (v: unknown): readonly Block[] => {
  const blocks = typeof v === "object" && v !== null && "blocks" in v ? v.blocks : undefined
  if (!Array.isArray(blocks)) throw new Error(`${INTENT}: no blocks array`)
  return blocks.map((b: unknown, i: number): Block => {
    if (typeof b !== "object" || b === null || !("name" in b) || !("refs" in b) || typeof b.name !== "string" || !Array.isArray(b.refs)) {
      throw new Error(`${INTENT}: blocks[${i}] has no name and refs`)
    }
    const side = "side" in b && (b.side === "F" || b.side === "B") ? b.side : undefined
    return { name: b.name, refs: b.refs.map(String), side }
  })
}
const placedBlocks = blocksOf(parsed).filter((b) => b.name !== "seed" && b.name !== "enclosure_anchors")
/** A block with no face (bypass, panel, io) may go either face: "E". */
const sides: Record<string, "F" | "B" | "E"> = {}
for (const b of placedBlocks) for (const r of b.refs) sides[r] = b.side ?? "E"
const inputs = {
  outline: MAIN_OUTLINE,
  keepouts: BOARD_KEEPOUTS.map((k) => ({ polygon: k.polygon, faces: "FB" })),
  seed: OWNER_SEED_VOLUMES.map((v) => v.polygon),
  // R27: only the pots' courtyards open; each position's button land (its courtyard) stays closed.
  levers: { pots: POT_BUTTON_PAIRS.map(([pot]) => pot) },
  placed: placedBlocks.flatMap((b) => b.refs),
  sides,
  placer_clearance: clearance,
  spacings: [...new Set([0, clearance, 2])],
}
const file = path.join(ROOT, "build", "intent-area", "inputs.json")
fs.mkdirSync(path.dirname(file), { recursive: true })
fs.writeFileSync(file, JSON.stringify(inputs))
const run = spawnSync(PYTHON, [path.join(import.meta.dir, "measure.py"), BOARD, file], { encoding: "utf8" })
if (run.status !== 0) throw new Error(`measure.py exited ${String(run.status)}: ${run.stderr}`)
process.stdout.write(run.stdout)
