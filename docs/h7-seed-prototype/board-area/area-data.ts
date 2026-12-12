/**
 * The figures for board-area.ts, computed from the committed board and the layout modules, never typed in.
 *
 * Inputs: the main outline (MAIN_OUTLINE), the Seed's own volumes at the owner's pose (OWNER_SEED_VOLUMES; no USB plug
 * volume, by the owner's G325), the pots and buttons (layout B's anchors whose designator is RV or SW), and the parts
 * still to place (every block of the committed floorplan-intent.json but seed and enclosure_anchors). The measuring is
 * pcbnew's exact polygon arithmetic (./area.py, which states the method), run with KiCad's bundled Python.
 *
 * CROSS-CHECK. The same quantities were measured independently by the Task 7 reviewer
 * (.superpowers/sdd/2026-12-02-h7-seed-prototype-layout/task-7-review.md). Those figures are held below ONLY to be
 * compared against; nothing drawn reads them. A disagreement beyond the stated tolerance throws, naming both.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { LAYOUT_B_ANCHORS } from "../../../circuits/h7-seed-prototype/layout/anchors.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { OWNER_SEED_VOLUMES } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { defaultKicadPython } from "../../../lib/kicad/install.ts"
import type { Pt } from "../pot-legs-at-seed/svg.ts"

export const REPO = path.resolve(import.meta.dir, "../../..")
const DIR = path.join(REPO, "drafted/h7-seed-prototype/h7-seed-prototype")
export const BOARD = path.join(DIR, "h7-seed-prototype.kicad_pcb")
export const INTENT = path.join(DIR, "floorplan-intent.json")
/** The owner's finger spacing, courtyard to courtyard (G315). */
export const SPACING = 2.0
const GROWTHS = [SPACING / 2, 0] as const

// ---------------------------------------------------------------- the intent's blocks
export interface Block { readonly name: string; readonly refs: readonly string[] }
function readBlocks(): readonly Block[] {
  const parsed: unknown = JSON.parse(fs.readFileSync(INTENT, "utf8"))
  const blocks = typeof parsed === "object" && parsed !== null && "blocks" in parsed ? parsed.blocks : undefined
  if (!Array.isArray(blocks)) throw new Error(`${INTENT}: no blocks array; the drawing groups parts by it`)
  return blocks.map((b: unknown, i: number): Block => {
    if (typeof b !== "object" || b === null || !("name" in b) || !("refs" in b) || typeof b.name !== "string" || !Array.isArray(b.refs)) {
      throw new Error(`${INTENT}: blocks[${i}] has no name and refs`)
    }
    return { name: b.name, refs: b.refs.map(String) }
  })
}
const NOT_PLACED = new Set(["seed", "enclosure_anchors"])
export const BLOCKS = readBlocks().filter((b) => !NOT_PLACED.has(b.name))
const placedRefs = BLOCKS.flatMap((b) => b.refs)
if (new Set(placedRefs).size !== placedRefs.length) throw new Error(`${INTENT}: a part is in two blocks; its area would be counted twice`)
const openTop = LAYOUT_B_ANCHORS.map((a) => a.ref).filter((r) => /^(RV|SW)\d+$/.test(r))

// ---------------------------------------------------------------- pcbnew
const pts = (rs: readonly { x: number; y: number }[]): number[][] => rs.map((p) => [p.x, p.y])
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "board-area-"))
const inputs = path.join(tmpDir, "inputs.json")
fs.writeFileSync(inputs, JSON.stringify({ outline: pts(MAIN_OUTLINE), seed: OWNER_SEED_VOLUMES.map((v) => pts(v.polygon)), open_top: openTop, placed: placedRefs, growths: GROWTHS }))
const run = spawnSync(defaultKicadPython(), ["-I", path.join(import.meta.dir, "area.py"), BOARD, inputs], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
fs.rmSync(tmpDir, { recursive: true, force: true })
if (run.error !== undefined || run.status !== 0) throw new Error(`area.py exited ${String(run.status)}: ${run.error?.message ?? run.stderr}`)
const raw: unknown = JSON.parse(run.stdout)

// ---------------------------------------------------------------- parsing
const obj = (v: unknown, what: string): Record<string, unknown> => {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new Error(`area.py: ${what} is not an object`)
  return Object.fromEntries(Object.entries(v))
}
const num = (v: unknown, what: string): number => {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`area.py: ${what} is not a number`)
  return v
}
const arr = (v: unknown, what: string): readonly unknown[] => {
  if (!Array.isArray(v)) throw new Error(`area.py: ${what} is not an array`)
  return v
}
const ringsOf = (v: unknown, what: string): Pt[][] =>
  arr(v, what).map((r, i) => arr(r, `${what}[${i}]`).map((p, k): Pt => {
    const q = arr(p, `${what}[${i}][${k}]`)
    return [num(q[0], `${what} x`), num(q[1], `${what} y`)]
  }))

const top = obj(raw, "the output")
export const MAIN_BOARD_MM2 = num(top["main_board_mm2"], "main_board_mm2")
export const MAIN_BOARD = ringsOf(top["main_board"], "main_board")
interface Measure { readonly g: number; readonly F: number; readonly B: number; readonly F_opened: number; readonly B_opened: number }
const measures: readonly Measure[] = arr(top["measures"], "measures").map((m, i) => {
  const o = obj(m, `measures[${i}]`)
  return { g: num(o["g"], "g"), F: num(o["F"], "F"), B: num(o["B"], "B"), F_opened: num(o["F_opened"], "F_opened"), B_opened: num(o["B_opened"], "B_opened") }
})
const at = (g: number): Measure => {
  const m = measures.find((q) => q.g === g)
  if (m === undefined) throw new Error(`area.py measured no free area at growth ${g}`)
  return m
}
const regionsRaw = obj(top["regions"], "regions")
export const REGIONS = {
  F: ringsOf(regionsRaw["F"], "regions.F"), B: ringsOf(regionsRaw["B"], "regions.B"),
  F_opened: ringsOf(regionsRaw["F_opened"], "regions.F_opened"), B_opened: ringsOf(regionsRaw["B_opened"], "regions.B_opened"),
}
export interface Fixed { readonly ref: string; readonly locked: boolean; readonly pads: Pt[][]; readonly courtyards: { readonly F?: Pt[][]; readonly B?: Pt[][] } }
export const FIXED: readonly Fixed[] = arr(top["fixed"], "fixed").map((f, i) => {
  const o = obj(f, `fixed[${i}]`)
  const c = obj(o["courtyards"], `fixed[${i}].courtyards`)
  const ref = String(o["ref"])
  return {
    ref, locked: o["locked"] === true, pads: ringsOf(o["pads"], `${ref} pads`),
    courtyards: { ...(c["F"] === undefined ? {} : { F: ringsOf(c["F"], `${ref} F`) }), ...(c["B"] === undefined ? {} : { B: ringsOf(c["B"], `${ref} B`) }) },
  }
})
export interface Keepout { readonly name: string; readonly faces: readonly string[]; readonly rings: Pt[][] }
export const KEEPOUTS: readonly Keepout[] = arr(top["keepouts"], "keepouts").map((k, i) => {
  const o = obj(k, `keepouts[${i}]`)
  return { name: String(o["name"]), faces: arr(o["faces"], "faces").map(String), rings: ringsOf(o["rings"], `keepouts[${i}]`) }
})
interface Placed { readonly ref: string; readonly w: number; readonly h: number; readonly smd: boolean }
const placed: readonly Placed[] = arr(top["placed"], "placed").map((p, i) => {
  const o = obj(p, `placed[${i}]`)
  return { ref: String(o["ref"]), w: num(o["w"], "w"), h: num(o["h"], "h"), smd: o["smd"] === true }
})
export const OPEN_TOP = openTop

// ---------------------------------------------------------------- the figures
const need = (s: number, ps: readonly Placed[]): number => ps.reduce((a, p) => a + (p.w + s) * (p.h + s), 0)
const byRef = new Map(placed.map((p) => [p.ref, p]))
const partsOf = (b: Block): readonly Placed[] => b.refs.map((r) => {
  const p = byRef.get(r)
  if (p === undefined) throw new Error(`area.py returned no courtyard box for ${r} (block ${b.name})`)
  return p
})
const g1 = at(SPACING / 2)
export const FIG = {
  parts: placed.length,
  free: { F: g1.F, B: g1.B, total: g1.F + g1.B },
  opened: { F: g1.F_opened, B: g1.B_opened, total: g1.F_opened + g1.B_opened },
  freeAtZero: at(0).F + at(0).B,
  demandBare: need(0, placed),
  demandSpaced: need(SPACING, placed),
}
export interface Group { readonly name: string; readonly count: number; readonly smd: number; readonly spaced: number; readonly bare: number }
export const GROUPS: readonly Group[] = BLOCKS.map((b) => {
  const ps = partsOf(b)
  return { name: b.name, count: ps.length, smd: ps.filter((p) => p.smd).length, spaced: need(SPACING, ps), bare: need(0, ps) }
}).sort((a, b) => b.spaced - a.spaced)

// ---------------------------------------------------------------- the reviewer's figures, compared
/** task-7-review.md, "My figures (g = 1.0, the 2 mm case)" and I1's spacing table; rounded there to whole mm2. */
const REVIEWER = [
  { what: "parts still to place", mine: FIG.parts, theirs: 268, tol: 0 },
  { what: "free top face at 2 mm", mine: FIG.free.F, theirs: 3857, tol: 0.01 },
  { what: "free underside at 2 mm", mine: FIG.free.B, theirs: 4079, tol: 0.01 },
  { what: "free total at 2 mm", mine: FIG.free.total, theirs: 7936, tol: 0.01 },
  { what: "free total, pots/buttons and Seed opened", mine: FIG.opened.total, theirs: 10967, tol: 0.01 },
  { what: "room under the pots and buttons", mine: FIG.opened.F - FIG.free.F, theirs: 2522, tol: 0.02 },
  { what: "room under the Seed", mine: FIG.opened.B - FIG.free.B, theirs: 510, tol: 0.02 },
  { what: "free total at no spacing", mine: FIG.freeAtZero, theirs: 10181, tol: 0.01 },
  { what: "demand at 2 mm", mine: FIG.demandSpaced, theirs: 15219.3, tol: 0.001 },
  { what: "courtyards alone", mine: FIG.demandBare, theirs: 7968.0, tol: 0.001 },
] as const
/** The tolerance is relative: 1% for a free area (arc approximation and inflation corners differ between two
 *  measurers), 2% for the two lever sizes (each a difference of two such areas), 0.1% for the demand (a sum of
 *  rectangles, which both measurers read from the same courtyards). */
export const CROSS_CHECK = REVIEWER.map((r) => {
  const off = Math.abs(r.mine - r.theirs) / r.theirs
  if (off > r.tol) {
    throw new Error(`board-area: ${r.what} measures ${r.mine.toFixed(1)} here but ${r.theirs} in task-7-review.md (off ${(off * 100).toFixed(2)}%, tolerance ${(r.tol * 100).toFixed(1)}%). Two independent measurements disagree; find out which is wrong before drawing either.`)
  }
  return { ...r, off }
})
