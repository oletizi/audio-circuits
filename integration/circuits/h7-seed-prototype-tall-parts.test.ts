/**
 * THE h7 SEED PROTOTYPE'S PARTS TOO TALL FOR THE TOP FACE, PLACED BY INDUSTRY STANDARD PRACTICE (the owner's G332).
 *
 * circuits/h7-seed-prototype/layout/tall-parts.ts states, for each part the board depth of 8.4 (CR-SEED-BOARD-DEPTH)
 * pushes off the top face, which face it goes on, how it stands, and the region near its own circuit it is meant to sit
 * in. This holds that data to the model and the layout data it was decided from:
 *  - the set of parts is derived, not listed: every part that is not anchored, owner-placed, on a hung board or in an
 *    approved underside block, whose recorded height is above the top room or whose nominal case is (the 5 x 11
 *    electrolytics, an OPEN height);
 *  - each part's footprint is the model's, and the face is the one its height allows;
 *  - each part's region is the underside under its own page's approved zone (or with the part it serves);
 *  - the height check judges each against the underside room net of the tolerance, and REFUSES by name where the
 *    height is not on record rather than passing it.
 */
import { test, expect } from "bun:test"
import { pausedBoxTest } from "../../tests/support/box-paused.ts"
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS, PAGE_GROUPS } from "../../circuits/h7-seed-prototype/board.ts"
import { BOARD_GEOMETRY_SOURCE } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { BOX } from "../../circuits/h7-seed-prototype/layout/box.ts"
import { HUNG_BOARD_ANCHORS } from "../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { PART_HEIGHTS } from "../../circuits/h7-seed-prototype/layout/heights.ts"
import { MAIN_OUTLINE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Rect } from "../../circuits/h7-seed-prototype/layout/pose.ts"
import { parseSexpr } from "../../lib/kicad/sexpr.ts"
import { approvedBlocks, boardObstacles, footprintOf, fracRect, items, movedAsPlaced, placerClearance } from "../../docs/h7-seed-prototype/g332-placement/configuration.ts"
import { pack, shapeOf, type Item } from "../../docs/h7-seed-prototype/g332-placement/pack.ts"
import { PRACTICES, TALL_PARTS, UNDERSIDE_REGIONS, undersideFit } from "../../circuits/h7-seed-prototype/layout/tall-parts.ts"

const TOP_ROOM = BOX.z.panelInnerFace.value - BOX.tolerance.value
const INTENT = path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype/floorplan-intent.json")
const CODEC_PAGES = ["codec", "codec_sup", "sai_iso", "adc_drv", "supply", "diff"]

const pageOf = (ref: string): string => {
  const id = Object.entries(DESIGNATORS).find(([, r]) => r === ref)?.[0]
  if (id === undefined) throw new Error(`${ref} is not in DESIGNATORS`)
  const page = Object.keys(PAGE_GROUPS).filter((p) => id.startsWith(`${p}_`)).sort((a, b) => b.length - a.length)[0]
  if (page === undefined) throw new Error(`${ref} is on no page`)
  return page
}
function approvedUndersideRefs(): ReadonlySet<string> {
  const raw: unknown = JSON.parse(fs.readFileSync(INTENT, "utf8"))
  const blocks = typeof raw === "object" && raw !== null && "blocks" in raw && Array.isArray(raw.blocks) ? raw.blocks : undefined
  if (blocks === undefined) throw new Error("floorplan-intent.json has no blocks array")
  const out = new Set<string>()
  for (const b of blocks) {
    if (typeof b !== "object" || b === null || !("name" in b) || !("refs" in b) || !Array.isArray(b.refs)) throw new Error("a block with no name or refs")
    if (b.name === "underside_tall" || b.name === "underside_jumpers") for (const r of b.refs) out.add(String(r))
  }
  return out
}

/** The parts G332 has to place: off the top face by their height, and not already placed by an approved rule. */
function derivedTallParts(): readonly string[] {
  const g = BOARD_GEOMETRY_SOURCE.panel
  const fixed = new Set([...g.anchors.map((a) => a.ref), ...(g.ownerPlaced ?? []).map((a) => a.ref)])
  const hung = new Set([...Object.values(HUNG_BOARD_ANCHORS).flatMap((as) => as.map((a) => a.ref)), "J13", "J15"])
  const already = approvedUndersideRefs()
  const out: string[] = []
  for (const ref of Object.values(DESIGNATORS)) {
    if (fixed.has(ref) || hung.has(ref) || already.has(ref) || CODEC_PAGES.includes(pageOf(ref)) || pageOf(ref) === "seed") continue
    const fp = footprintOf(ref)
    const recorded = PART_HEIGHTS[fp]?.above
    if (recorded !== undefined && recorded > TOP_ROOM) out.push(ref)
  }
  return out.sort()
}

test("the parts placed are exactly the ones the 8.4 board depth pushes off the top face, and they are the seventeen", () => {
  const derived = derivedTallParts()
  expect(TALL_PARTS.map((p) => p.ref).sort()).toEqual([...derived])
  expect(derived).toEqual(["C1", "C20", "C22", "C26", "C30", "C32", "C34", "C35", "C4", "C6", "C8", "J10", "J11", "J12", "J14", "J8", "J9"])
})

test("each placement carries the model's footprint, the underside, and the region of its own page or of the part it serves", () => {
  const regionOfPage: Readonly<Record<string, readonly string[]>> = {
    audio_in: ["under_audio_in"], audio_out: ["under_audio_out"], power: ["under_power", "underside_tall"], panel: ["front_left", "front_right"],
  }
  for (const p of TALL_PARTS) {
    expect(`${p.ref} ${p.footprint}`).toBe(`${p.ref} ${footprintOf(p.ref)}`)
    expect(`${p.ref} ${p.face}`).toBe(`${p.ref} bottom`)
    expect(regionOfPage[pageOf(p.ref)] ?? []).toContain(p.region)
    expect(p.practice.length).toBeGreaterThan(0)
  }
})

test("every region lies on the main board and names where it comes from", () => {
  const xs = MAIN_OUTLINE.map((q) => q.x)
  const ys = MAIN_OUTLINE.map((q) => q.y)
  for (const [name, r] of Object.entries(UNDERSIDE_REGIONS)) {
    expect(`${name} ${r.rect.xMin >= Math.min(...xs) - 1e-9 && r.rect.xMax <= Math.max(...xs) + 1e-9}`).toBe(`${name} true`)
    expect(`${name} ${r.rect.yMin >= Math.min(...ys) - 1e-9 && r.rect.yMax <= Math.max(...ys) + 1e-9}`).toBe(`${name} true`)
    expect(r.source.length).toBeGreaterThan(0)
  }
})

test("every one of the seventeen fits the room under its region net of the tolerance, on a height on record", () => {
  for (const p of TALL_PARTS) {
    const f = undersideFit(p)
    expect(`${p.ref} fits ${f.height <= f.room}`).toBe(`${p.ref} fits true`)
    if (p.ref.startsWith("C")) expect(`${p.ref} ${f.height}`).toBe(`${p.ref} 12`)
  }
})

/** Revision 2's I-4 and I-5 bounds (proposal.md), which revision 4 keeps. */
const SEED_ZONE = fracRect([0.2604, 0.5936, 0.742, 0.8156])
const ZONES = {
  underside_tall: fracRect([0.2061, 0.04, 0.497, 0.585]), codec_path: fracRect([0.497, 0.04, 0.794, 0.585]),
  audio_in: fracRect([0.67, 0.0, 1.0, 0.65]), audio_out: fracRect([0.0, 0.0, 0.32, 0.65]), power: fracRect([0.67, 0.65, 1.0, 1.0]),
}
const s = placerClearance()
const obstacles = boardObstacles(SEED_ZONE, s)
const blockItems = (name: string, zone: Rect): readonly Item[] => {
  const b = approvedBlocks().find((x) => x.name === name)
  if (b === undefined) throw new Error(`floorplan-intent.json has no block ${name}`)
  return b.refs.map((ref) => ({ ref, shape: shapeOf(footprintOf(ref)), faces: [b.side === "B" ? "bottom" : "top"], allowed: zone }))
}

test("the packing places a configuration known to place: codec_path's 83 parts in their zone (positive control)", () => {
  expect(pack(blockItems("codec_path", ZONES.codec_path), obstacles, s).unplaced).toEqual([])
})

test("the packing refuses a configuration known not to place: underside_tall's ten at revision 2's I-5 bounds, between the PTV09 bodies (review C-1)", () => {
  expect(pack(blockItems("underside_tall", ZONES.underside_tall), obstacles, s).unplaced.length).toBeGreaterThan(0)
})

pausedBoxTest("THE BOARD PLACES: every part of the main board has a legal spot with the seventeen where G332 puts them (fails by name until it does)", () => {
  const r = pack(items({ zones: ZONES, moved: TALL_PARTS.map(movedAsPlaced) }), obstacles, s)
  expect(r.unplaced).toEqual([])
}, 60_000)

test("every practice a placement rests on is an entry of decisions.md, one that is sourced cites a document, and one that is not says 'not sourced'", () => {
  const text = fs.readFileSync(path.resolve(import.meta.dir, "../../docs/h7-seed-prototype/decisions.md"), "utf8")
  for (const p of TALL_PARTS) for (const k of p.practice) expect(Object.keys(PRACTICES)).toContain(k)
  for (const [k, v] of Object.entries(PRACTICES)) {
    const at = text.indexOf(`- **${v.entry}, `)
    expect(`${k} ${v.entry} ${at >= 0}`).toBe(`${k} ${v.entry} true`)
    const entry = text.slice(at, text.indexOf("\n- **", at + 1))
    if (!v.sourced) expect(`${k} ${v.entry} says not sourced: ${entry.toLowerCase().includes("not sourced")}`).toBe(`${k} ${v.entry} says not sourced: true`)
    else expect(`${k} ${v.entry} cites a document: ${/https:\/\/|sha256/.test(entry)}`).toBe(`${k} ${v.entry} cites a document: true`)
  }
})

/** placement-rules.json proximity.near_own_circuit (revision 4, N-2): each moved part's courtyard centre in its region, on its face. */
pausedBoxTest("NEAR OWN CIRCUIT, on the committed board: each of the seventeen sits in its region on its face (fails by name until the board is placed)", () => {
  const board = parseSexpr(fs.readFileSync(path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pcb"), "utf8"))
  const wrong: string[] = []
  for (const p of TALL_PARTS) {
    const fp = board.nodes.find((n) => n.name === "footprint" && n.nodes.some((q) => q.name === "property" && q.atoms[0] === "Reference" && q.atoms[1] === p.ref))
    if (fp === undefined) { wrong.push(`${p.ref}: not on the board`); continue }
    const at = fp.nodes.find((n) => n.name === "at")
    const x = Number(at?.atoms[0])
    const y = Number(at?.atoms[1])
    const face = fp.nodes.find((n) => n.name === "layer")?.atoms[0] === "B.Cu" ? "bottom" : "top"
    const r = UNDERSIDE_REGIONS[p.region].rect
    if (face !== p.face || !(x >= r.xMin && x <= r.xMax && y >= r.yMin && y <= r.yMax)) wrong.push(`${p.ref}: at (${x}, ${y}) ${face}, wants ${p.region} ${p.face}`)
  }
  expect(wrong).toEqual([])
})
