/**
 * A PART'S ROTATION AS A CRITERION (h7 Seed bench board plan, Task 9 fix round 1, review C-1 and I-2).
 *
 * The engine's intent has no rotation rule, and its seeder keeps a part's input rotation when it fits and turns it to
 * the 90-degree lattice when it does not (.tools/krt/py_placer/placement/README.md, "Rotations"). A rotation the
 * criteria require is therefore stated in the board's placement-rules.json as `orientations.required`, each entry
 * `{ refs, rotation, silkscreen_text_angle?, why }`, and held twice:
 *
 * - `setOrientations` sets it on the seed input before seeding (the runner, `./run-stage.ts`), with KiCad's pcbnew
 *   (`./footprint-orientations.py`). When the entry states a `silkscreen_text_angle` it also clears KiCad's keep-upright
 *   on the part's silkscreen text, because KiCad otherwise flips text past 90 degrees back toward the reader at the
 *   bottom of the screen: measured on the bench board, a junction at rotation 270 draws its pin names at 90 with
 *   keep-upright on and at 270 with it off. It then SETS the angle of every silkscreen text the check reads whose drawn
 *   angle is still not the stated one (G345): a junction at rotation 0 draws its text at 0 (J27, measured), so the
 *   compact proposal's five west-edge junctions at rotation 0 with text 270 need the text turned as well, about its own
 *   anchor. A text already drawn at the stated angle is not touched, so a part at 270 with text 270 is written as before.
 * - `orientationFindings` reads every candidate and names each required part whose rotation, or whose silkscreen text's
 *   DRAWN angle, is not the stated one. It is the `orientations` check of every run (`./run-checks-layout.ts`).
 *
 * A locked part is an anchor and is never turned: one already at its rotation is left alone, one that is not refuses.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { defaultKicadPython } from "../../lib/kicad/install.ts"
import { writtenPoses } from "./place-anchors.ts"

const SCRIPT = path.join(import.meta.dir, "footprint-orientations.py")
const RIGHT = [0, 90, 180, 270] as const

export interface Orientation {
  readonly ref: string
  readonly rotation: number
  /** The angle every silkscreen text of the part must be DRAWN at; absent when the rule states none. */
  readonly textAngle?: number
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function angle(value: unknown, what: string): number {
  if (typeof value !== "number" || !RIGHT.some((r) => r === value)) throw new Error(`${what} ${JSON.stringify(value)}: a required rotation is one of 0, 90, 180 or 270 degrees`)
  return value
}

/** `orientations.required` of a parsed placement-rules.json, one entry per ref; none declared is an empty list. */
export function declaredOrientations(rules: unknown, where: string): readonly Orientation[] {
  const block = isRecord(rules) ? rules["orientations"] : undefined
  if (block === undefined) return []
  const required = isRecord(block) ? block["required"] : undefined
  if (!Array.isArray(required)) throw new Error(`${where}: orientations.required is not a list`)
  const out: Orientation[] = []
  required.forEach((entry: unknown, i) => {
    const at = `${where}: orientations.required[${i}]`
    if (!isRecord(entry) || !Array.isArray(entry["refs"]) || entry["refs"].length === 0) throw new Error(`${at} has no refs`)
    if (typeof entry["why"] !== "string" || entry["why"].length === 0) throw new Error(`${at} states no why; a required rotation carries its reason`)
    const rotation = angle(entry["rotation"], `${at} rotation`)
    const text = entry["silkscreen_text_angle"] === undefined ? undefined : angle(entry["silkscreen_text_angle"], `${at} silkscreen_text_angle`)
    for (const ref of entry["refs"]) {
      if (typeof ref !== "string") throw new Error(`${at}: a ref is not a string`)
      if (out.some((o) => o.ref === ref)) throw new Error(`${at}: ${ref} is required twice; one part, one rotation`)
      out.push(text === undefined ? { ref, rotation } : { ref, rotation, textAngle: text })
    }
  })
  return out
}

/** `orientations.required` of the placement-rules.json at `rulesPath`. */
export const orientationsOf = (rulesPath: string): readonly Orientation[] => declaredOrientations(JSON.parse(fs.readFileSync(rulesPath, "utf8")), rulesPath)

interface Read {
  readonly rotation: number
  readonly locked: boolean
  readonly texts: readonly { readonly text: string; readonly layer: string; readonly draw: number }[]
}

function readOrientations(board: string, refs: readonly string[]): ReadonlyMap<string, Read | null> {
  const python = defaultKicadPython()
  const run = spawnSync(python, [SCRIPT, "read", board, ...refs], { encoding: "utf8", maxBuffer: 1 << 26 })
  if (run.error !== undefined || run.status !== 0) throw new Error(`${python} ${SCRIPT} read ${board} failed: ${run.error?.message ?? run.stderr}`)
  const raw: unknown = JSON.parse(run.stdout)
  if (!isRecord(raw)) throw new Error(`${SCRIPT} printed no object`)
  const out = new Map<string, Read | null>()
  for (const ref of refs) {
    const v = raw[ref]
    if (v === null || v === undefined) { out.set(ref, null); continue }
    if (!isRecord(v) || typeof v["rotation"] !== "number" || typeof v["locked"] !== "boolean" || !Array.isArray(v["texts"])) throw new Error(`${SCRIPT}: ${ref} is malformed`)
    const texts = v["texts"].map((t: unknown) => {
      if (!isRecord(t) || typeof t["text"] !== "string" || typeof t["layer"] !== "string" || typeof t["draw"] !== "number") throw new Error(`${SCRIPT}: a text of ${ref} is malformed`)
      return { text: t["text"], layer: t["layer"], draw: t["draw"] }
    })
    out.set(ref, { rotation: v["rotation"], locked: v["locked"], texts })
  }
  return out
}

/** Every way `board` departs from the required orientations; empty when it holds them all. */
export function orientationFindings(board: string, required: readonly Orientation[]): readonly string[] {
  if (required.length === 0) return []
  const read = readOrientations(board, required.map((o) => o.ref))
  const out: string[] = []
  for (const o of required) {
    const r = read.get(o.ref)
    if (r === null || r === undefined) { out.push(`${o.ref}: not on the board`); continue }
    if (r.rotation !== o.rotation) out.push(`${o.ref}: rotation ${r.rotation}, required ${o.rotation}`)
    if (o.textAngle === undefined) continue
    if (r.texts.length === 0) out.push(`${o.ref}: no silkscreen text to read, and its rule requires text drawn at ${o.textAngle}`)
    for (const t of r.texts) if (t.draw !== o.textAngle) out.push(`${o.ref}: silkscreen text "${t.text}" drawn at ${t.draw}, required ${o.textAngle}`)
  }
  return out
}

/**
 * Each required part turned to its rotation, its silkscreen keep-upright cleared and its texts set to the angle when the
 * rule states a text angle; the board is replaced only when the written copy holds every orientation and no footprint
 * moved, flipped or changed lock.
 */
export function setOrientations(board: string, required: readonly Orientation[]): void {
  const before = writtenPoses(fs.readFileSync(board, "utf8"), board)
  const todo: Orientation[] = []
  for (const o of required) {
    const p = before.find((b) => b.ref === o.ref)
    if (p === undefined) throw new Error(`${board}: ${o.ref} is not on the board; nothing was written`)
    if (p.locked) {
      if (p.rotation !== o.rotation) throw new Error(`${board}: ${o.ref} is locked at rotation ${p.rotation} and its rule requires ${o.rotation}; a locked footprint is an anchor and is never turned. Nothing was written.`)
      continue
    }
    todo.push(o)
  }
  if (todo.length === 0) return
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "pcb-orient-"))
  try {
    const out = path.join(scratch, path.basename(board))
    const spec = path.join(scratch, "spec.json")
    // null on the wire means "the rule states no text angle": the script then leaves the part's text as KiCad turns it
    fs.writeFileSync(spec, JSON.stringify(todo.map((o) => ({ ref: o.ref, rotation: o.rotation, textUpright: o.textAngle === undefined ? null : false, textAngle: o.textAngle === undefined ? null : o.textAngle }))))
    const python = defaultKicadPython()
    const run = spawnSync(python, [SCRIPT, "write", path.resolve(board), out, spec], { encoding: "utf8" })
    if (run.error !== undefined || run.status !== 0) throw new Error(`${python} ${SCRIPT} write failed; ${board} is unchanged: ${run.error?.message ?? run.stderr.trim()}`)
    const written = fs.readFileSync(out, "utf8")
    const after = writtenPoses(written, out)
    const problems: string[] = []
    if (after.length !== before.length) problems.push(`${before.length} footprints before, ${after.length} after`)
    for (const p of after) {
      const was = before.find((b) => b.ref === p.ref)
      if (was === undefined) { problems.push(`${p.ref}: not on the board before`); continue }
      if (was.x !== p.x || was.y !== p.y || was.side !== p.side || was.locked !== p.locked) problems.push(`${p.ref}: moved, flipped or changed lock`)
      const want = todo.find((o) => o.ref === p.ref)
      if (want === undefined && was.rotation !== p.rotation) problems.push(`${p.ref}: turned, and no rule names it`)
    }
    problems.push(...orientationFindings(out, todo))
    if (problems.length > 0) throw new Error(`${board}: the written board does not hold the orientations asked; it is unchanged.\n  ${problems.join("\n  ")}`)
    fs.writeFileSync(board, written)
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}
