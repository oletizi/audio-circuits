/**
 * The figures ./criteria-amendment-2.ts draws, each read from the file it names or, for a figure that exists only in
 * the proposal, typed with the proposal's item beside it. The proposal is ./proposal.md (revision 2, copied here so the
 * text the owner approves is in the repository); none of it is applied, and nothing here edits the board, the criteria
 * files or the layout data.
 *
 * Old figures (before the pot swap) are read from the approved criteria files where they still stand there
 * (floorplan-intent.json, placement-rules.json, both unedited); new figures come from the layout data that already
 * carries the owner's decisions (box.ts at 8.4, anchors.ts at G331's poses, owner-placement.ts's SEED_SOCKETS) and are
 * checked against the proposal's own figures, so a disagreement throws instead of drawing one side of it.
 */
import fs from "node:fs"
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { heightOf } from "../../../circuits/h7-seed-prototype/layout/heights.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { child, parseSexpr } from "../../../lib/kicad/sexpr.ts"

export const REPO = path.join(import.meta.dir, "..", "..", "..")
const DIR = "drafted/h7-seed-prototype/h7-seed-prototype"
export const BOARD_REL = `${DIR}/h7-seed-prototype.kicad_pcb`
const INTENT_REL = `${DIR}/floorplan-intent.json`
const RULES_REL = `${DIR}/placement-rules.json`

function fail(what: string): never {
  throw new Error(`criteria-amendment-2 figures.ts: ${what}; the drawing does not default it`)
}
const near = (a: number, b: number, tol: number, what: string): void => {
  if (Math.abs(a - b) > tol) fail(`${what}: ${a} against ${b}`)
}
const r2 = (v: number): number => Math.round(v * 100) / 100

// ---------------------------------------------------------------- depths (z: the lid's inner face is depth 0)
/** placement-rules.json:33 (R-2's old text): "The panel's inner face is 10.7 above the top face (MC:50 ...)". */
export const OLD_DEPTH = 10.7
export const NEW_DEPTH = BOX.z.panelInnerFace.value
near(NEW_DEPTH, 8.4, 1e-9, "BOX.z.panelInnerFace is not R-2's new 8.4")
export const TOL = BOX.tolerance.value
export const BOARD_T = BOX.boardThickness.value
export const PANEL_T = BOX.topPanel.value
export const BACK_PLATE = BOX.backPlateBelowPanel.value
export const LIP_TOP = BOX.lipBelowPanel.value
export const LIP_BAND = BOX.lipBandWidth.value

const rulesText = fs.readFileSync(path.join(REPO, RULES_REL), "utf8")
const rulesLines = rulesText.split("\n")
const lineHas = (lines: readonly string[], n: number, s: string, file: string): string => {
  const l = lines[n - 1] ?? fail(`${file} has no line ${n}`)
  if (!l.includes(s)) fail(`${file}:${n} no longer reads "${s}" (the proposal cites it at cf77c54c)`)
  return l
}
/** placement-rules.json:32, the approved top-face limit. */
lineHas(rulesLines, 32, '"value_mm": 9.7', RULES_REL)
export const OLD_TOP_LIMIT = 9.7
near(OLD_TOP_LIMIT, OLD_DEPTH - TOL, 1e-9, "the old top limit is not 10.7 less the tolerance")
/** R-2's new limit: 8.4 less the 1 mm tolerance (MC:285). */
export const NEW_TOP_LIMIT = r2(NEW_DEPTH - TOL)
near(NEW_TOP_LIMIT, 7.4, 1e-9, "the new top limit is not R-2's 7.4")
/** placement-rules.json:48, the approved underside rooms. */
lineHas(rulesLines, 48, "18.7 below the underside in the centre, and 15.7 within 4 of a wall", RULES_REL)
export const OLD_ROOM = { centre: 18.7, lip: 15.7 }
near(OLD_ROOM.centre, BACK_PLATE - OLD_DEPTH - BOARD_T, 1e-9, "the old centre room")
near(OLD_ROOM.lip, LIP_TOP - OLD_DEPTH - BOARD_T, 1e-9, "the old lip-band room")
export const NEW_ROOM = { centre: BOX.rooms.centre.room.value, lip: BOX.rooms.lipBand.room.value }
near(NEW_ROOM.centre, 21.0, 1e-9, "BOX.rooms.centre is not R-5's 21.0")
near(NEW_ROOM.lip, 18.0, 1e-9, "BOX.rooms.lipBand is not R-5's 18.0")

// ---------------------------------------------------------------- zones (fractions of the main outline's bounding box)
export const BBOX: Rect = {
  xMin: Math.min(...MAIN_OUTLINE.map((p) => p.x)), xMax: Math.max(...MAIN_OUTLINE.map((p) => p.x)),
  yMin: Math.min(...MAIN_OUTLINE.map((p) => p.y)), yMax: Math.max(...MAIN_OUTLINE.map((p) => p.y)),
}
near(BBOX.xMin, 1.5, 1e-9, "the main outline's x min (floorplan-intent.json envelope)")
near(BBOX.xMax, 111.16, 1e-9, "the main outline's x max")
near(BBOX.yMin, 0.6, 1e-9, "the main outline's y min")
near(BBOX.yMax, 85.66, 1e-9, "the main outline's y max")
export type Frac = readonly [number, number, number, number]
export const toMm = (f: Frac): Rect => ({
  xMin: BBOX.xMin + f[0] * (BBOX.xMax - BBOX.xMin), yMin: BBOX.yMin + f[1] * (BBOX.yMax - BBOX.yMin),
  xMax: BBOX.xMin + f[2] * (BBOX.xMax - BBOX.xMin), yMax: BBOX.yMin + f[3] * (BBOX.yMax - BBOX.yMin),
})
const intentLines = fs.readFileSync(path.join(REPO, INTENT_REL), "utf8").split("\n")
const fracAt = (n: number, name: string): Frac => {
  const l = lineHas(intentLines, n, `"${name}": [`, INTENT_REL)
  const m = /\[([^\]]+)\]/.exec(l) ?? fail(`${INTENT_REL}:${n} has no fraction list`)
  const inner = m[1] ?? fail(`${INTENT_REL}:${n} has an empty fraction list`)
  const v = inner.split(",").map((s) => Number(s.trim()))
  const [a, b, c, d] = v
  if (v.length !== 4 || a === undefined || b === undefined || c === undefined || d === undefined || v.some((x) => !Number.isFinite(x))) fail(`${INTENT_REL}:${n} is not four numbers`)
  return [a, b, c, d]
}
export interface Zone { readonly name: string; readonly line: number; readonly item: string; readonly old: Rect; readonly now: Rect }
const zone = (name: string, line: number, item: string, now: Frac): Zone => ({ name, line, item, old: toMm(fracAt(line, name)), now: toMm(now) })
/** New fractions: I-4 (seed, line 116) and I-5 (underside_tall 117, codec_path 118). */
export const ZONES: readonly Zone[] = [
  zone("seed", 116, "I-4", [0.2604, 0.5936, 0.742, 0.8156]),
  zone("underside_tall", 117, "I-5", [0.2061, 0.04, 0.497, 0.585]),
  zone("codec_path", 118, "I-5", [0.497, 0.04, 0.794, 0.585]),
]
const z0 = ZONES[0] ?? fail("no seed zone")
near(z0.old.yMin, 54.93, 0.005, "the old seed zone's y min (floorplan-intent.json:124)")
near(z0.old.yMax, 73.80, 0.005, "the old seed zone's y max (floorplan-intent.json:124)")
near(z0.now.yMin, 51.09, 0.005, "the new seed zone's y min (I-4)")
/** I-4 writes 69.98 for 0.8156; it resolves to 69.97494 (proposal.md:243 says 69.9750), which is 69.97 to two places. */
near(z0.now.yMax, 69.98, 0.0055, "the new seed zone's y max (I-4)")
/** The top-face page zones option 2 measures under (unchanged by the proposal): floorplan-intent.json:119-120. */
export const AUDIO_IN_ZONE: Rect = toMm(fracAt(119, "audio_in"))
export const AUDIO_OUT_ZONE: Rect = toMm(fracAt(120, "audio_out"))
near(AUDIO_IN_ZONE.xMin, 74.97, 0.005, "audio_in's x min (proposal.md:356)")
near(AUDIO_IN_ZONE.yMax, 55.89, 0.005, "audio_in's y max (proposal.md:356)")
near(AUDIO_OUT_ZONE.xMax, 36.59, 0.005, "audio_out's x max (proposal.md:359)")
for (const z of ZONES.slice(1)) {
  near(z.old.yMax, 54.19, 0.005, `${z.name}'s old front edge (proposal I-5)`)
  near(z.now.yMax, 50.36, 0.005, `${z.name}'s new front edge (proposal I-5)`)
}

// ---------------------------------------------------------------- the parts too tall for the 7.4 top room (proposal.md:63-82, 308-320)
export interface OnBoard { readonly fp: string; readonly x: number; readonly y: number; readonly side: string; readonly line: number }
export interface Header {
  readonly ref: string
  readonly what: string
  readonly from: string
  readonly pins: number
  readonly shunt: boolean
  readonly above: number
  readonly heightLine: number
  readonly board: OnBoard
}
export interface Cap { readonly ref: string; readonly from: string; readonly board: OnBoard }
const boardText = fs.readFileSync(path.join(REPO, BOARD_REL), "utf8")
const boardLines = boardText.split("\n")
const boardFps = parseSexpr(boardText).nodes.filter((n) => n.name === "footprint")
const heightsLines = fs.readFileSync(path.join(REPO, "circuits/h7-seed-prototype/layout/heights.ts"), "utf8").split("\n")
const lineOf = (lines: readonly string[], s: string, what: string): number => {
  const i = lines.findIndex((l) => l.includes(s))
  if (i < 0) fail(`${what}: "${s}" not found`)
  return i + 1
}
/** A part's footprint and pose on the committed board, and the line its Reference property is on. */
const onBoard = (ref: string): OnBoard => {
  const fp = boardFps.find((n) => n.nodes.some((p) => p.name === "property" && p.atoms[0] === "Reference" && p.atoms[1] === ref)) ?? fail(`${ref} is not on ${BOARD_REL}`)
  const fpid = fp.atoms[0] ?? fail(`${ref} has no footprint id`)
  const at = child(fp, "at")
  const x = Number(at?.atoms[0])
  const y = Number(at?.atoms[1])
  if (!Number.isFinite(x) || !Number.isFinite(y)) fail(`${ref}'s (at ...) on the board`)
  const side = child(fp, "layer")?.atoms[0] ?? fail(`${ref}'s layer`)
  return { fp: fpid, x, y, side, line: lineOf(boardLines, `(property "Reference" "${ref}"`, BOARD_REL) }
}
const header = (ref: string, what: string, from: string, shunt: boolean): Header => {
  const board = onBoard(ref)
  const pins = Number((/_1x0(\d)_/.exec(board.fp) ?? fail(`${ref}'s footprint ${board.fp} is not a 1-row header`))[1])
  return { ref, what, from, pins, shunt, above: heightOf(board.fp).above, heightLine: lineOf(heightsLines, `"${board.fp}"`, "heights.ts"), board }
}
export const HEADERS: readonly Header[] = [
  header("J8", "input selector, left", "audio_in", true),
  header("J9", "input selector, right", "audio_in", true),
  header("J10", "output selector, left", "audio_out", true),
  header("J11", "output selector, right", "audio_out", true),
  header("J12", "footswitch 1 lead", "panel", false),
  header("J14", "footswitch 2 lead", "panel", false),
]
for (const h of HEADERS) near(h.above, h.shunt ? 8.64 : 8.38, 1e-9, `${h.ref}'s height (proposal.md:69-70)`)

/** The eleven 5 x 11 electrolytics (proposal.md:72-76): their footprint's height is OPEN in heights.ts. */
export const CAP_FP = "Capacitor_THT:CP_Radial_D5.0mm_P2.00mm"
const cap = (ref: string, from: string): Cap => {
  const board = onBoard(ref)
  if (board.fp !== CAP_FP) fail(`${ref} is on ${board.fp}, not ${CAP_FP} (proposal.md:73)`)
  return { ref, from, board }
}
export const CAPS: readonly Cap[] = [
  ...["C1", "C4", "C6", "C8"].map((r) => cap(r, "power")),
  ...["C20", "C22"].map((r) => cap(r, "audio_in")),
  ...["C26", "C30", "C32", "C34", "C35"].map((r) => cap(r, "audio_out")),
]
/** The cap footprint's line in OPEN_HEIGHTS (heights.ts): no height on record. */
export const CAP_OPEN_LINE = lineOf(heightsLines, `"${CAP_FP}":`, "heights.ts OPEN_HEIGHTS")
let capOpen = false
try { heightOf(CAP_FP) } catch { capOpen = true }
if (!capOpen) fail(`${CAP_FP} now has a recorded height; this drawing says "not on record" and must be redrawn`)
/** The nominal case length, parts/electrolytic-10uf-35v-radial-5x11mm.json:37 ("5.0 x 11.0mm") and -22uf-...json:37 ("5x11"). */
export const CAP_NOMINAL = { length: 11.0, diameter: 5.0 }

/** Whether the committed board places a part: inside the box's inside plan (BOX.insideX, insideY), or parked outside it. */
export const placedInBox = (b: OnBoard): boolean => b.x >= 0 && b.x <= BOX.insideX.value && b.y >= 0 && b.y <= BOX.insideY.value
/** heights.ts's shunt body, 6.10 on the 2.54 insulator (SNT-100, F-226); the post 5.84 above it (TSW, F-226 p. 1). */
export const INSULATOR = 2.54
export const POST = 5.84
export const SHUNT = 6.1
export const PITCH = 2.54
for (const h of HEADERS) near(h.above, h.shunt ? INSULATOR + SHUNT : INSULATOR + POST, 1e-9, `${h.ref}'s parts do not sum to its height`)

/** R-5's new rooms net of the 1 mm tolerance (proposal.md:192): 20.0 and 17.0. */
export const NEW_ROOM_NET = { centre: r2(NEW_ROOM.centre - TOL), lip: r2(NEW_ROOM.lip - TOL) }
near(NEW_ROOM_NET.centre, 20.0, 1e-9, "R-5's net centre room")
near(NEW_ROOM_NET.lip, 17.0, 1e-9, "R-5's net lip-band room")
