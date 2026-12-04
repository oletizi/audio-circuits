/**
 * THE h7 SEED PROTOTYPE'S DRAFT PLACEMENT INTENT AGAINST THE MODEL IT WAS DRAWN FROM (plan 2 Task 7).
 *
 * drafted/h7-seed-prototype/h7-seed-prototype/floorplan-intent.json lists its blocks' parts by designator and its
 * zones as fractions, which are transcriptions; this re-derives each from the circuit model and the layout data and
 * fails when the file and the model drift apart:
 *  - the blocks: each page of the model (board.ts PAGE_GROUPS), less the anchored and owner-placed parts
 *    (enclosure_anchors, seed), the parts too tall for the top face (underside_tall), the six codec pages folded
 *    into codec_path, and the hung-board parts left out;
 *  - the seed zone: the Seed's own volumes at the owner's pose and the USB plug's heads, which it must contain
 *    (R23) and exceed by no more than the engine's 0.5 zone tolerance;
 *  - no two zones on one face overlap, which the engine would report as an intent that cannot be satisfied.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS, PAGE_GROUPS } from "../../circuits/h7-seed-prototype/board.ts"
import { BOARD_GEOMETRY_SOURCE } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { BOX } from "../../circuits/h7-seed-prototype/layout/box.ts"
import { PART_HEIGHTS } from "../../circuits/h7-seed-prototype/layout/heights.ts"
import { MAIN_OUTLINE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import { OWNER_SEED_VOLUMES, OWNER_USB_PLUG_OPTIONS } from "../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { HUNG_BOARD_ANCHORS } from "../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { RIGHT_ANGLE_PLUG } from "../../circuits/h7-seed-prototype/layout/usb-plug.ts"
import { parseSexpr } from "../../lib/kicad/sexpr.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype")
const BOARD_TEXT = fs.readFileSync(path.join(DIR, "h7-seed-prototype.kicad_pcb"), "utf8")

interface Block { readonly name: string; readonly refs: readonly string[]; readonly side: string | undefined }
interface Intent { readonly blocks: readonly Block[]; readonly zones: Readonly<Record<string, readonly number[]>> }

function readIntent(): Intent {
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(DIR, "floorplan-intent.json"), "utf8"))
  if (typeof raw !== "object" || raw === null || !("blocks" in raw) || !Array.isArray(raw.blocks) || !("context" in raw)) throw new Error("floorplan-intent.json: no blocks or context")
  const blocks = raw.blocks.map((b: unknown): Block => {
    if (typeof b !== "object" || b === null || !("name" in b) || !("refs" in b) || typeof b.name !== "string" || !Array.isArray(b.refs)) throw new Error("a block with no name or refs")
    const side = "side" in b && typeof b.side === "string" ? b.side : undefined
    return { name: b.name, refs: b.refs.map(String), side }
  })
  const context = raw.context
  const derivation = typeof context === "object" && context !== null && "outline_derivation" in context ? context.outline_derivation : undefined
  const zones = typeof derivation === "object" && derivation !== null && "zones" in derivation ? derivation.zones : undefined
  if (typeof zones !== "object" || zones === null) throw new Error("floorplan-intent.json: no context.outline_derivation.zones")
  const out: Record<string, readonly number[]> = {}
  for (const [k, v] of Object.entries(zones)) {
    if (!Array.isArray(v) || v.length !== 4 || !v.every((n) => typeof n === "number")) throw new Error(`zone ${k} is not four numbers`)
    out[k] = v.map(Number)
  }
  return { blocks, zones: out }
}

const footprintOf = (() => {
  const map = new Map<string, string>()
  for (const fp of parseSexpr(BOARD_TEXT).nodes.filter((n) => n.name === "footprint")) {
    const ref = fp.nodes.find((n) => n.name === "property" && n.atoms[0] === "Reference")?.atoms[1]
    if (ref !== undefined) map.set(ref, fp.atoms[0] ?? "")
  }
  return map
})()

/** The top face's room for a part body: the panel's inner face less the 1 mm tolerance (placement-rules.json faces). */
const TOP_ROOM = BOX.z.panelInnerFace.value - BOX.tolerance.value
const CODEC_PAGES = ["codec", "codec_sup", "sai_iso", "adc_drv", "supply", "diff"]

function derivedBlocks(): ReadonlyMap<string, readonly string[]> {
  const g = BOARD_GEOMETRY_SOURCE.panel
  const fixed = new Set([...g.anchors.map((a) => a.ref), ...(g.ownerPlaced ?? []).map((a) => a.ref)])
  const hung = new Set([...Object.values(HUNG_BOARD_ANCHORS).flatMap((as) => as.map((a) => a.ref)), "J13", "J15"])
  const out = new Map<string, string[]>()
  const add = (b: string, r: string) => out.set(b, [...(out.get(b) ?? []), r])
  for (const [id, ref] of Object.entries(DESIGNATORS)) {
    const page = Object.keys(PAGE_GROUPS).filter((p) => id.startsWith(`${p}_`)).sort((a, b) => b.length - a.length)[0]
    if (page === undefined) throw new Error(`${id} is on no page`)
    if (hung.has(ref)) continue
    if (page === "seed") add("seed", ref)
    else if (fixed.has(ref)) add("enclosure_anchors", ref)
    else if ((PART_HEIGHTS[footprintOf.get(ref) ?? ""]?.above ?? 0) > TOP_ROOM) add("underside_tall", ref)
    else if (CODEC_PAGES.includes(page)) add("codec_path", ref)
    else add(page, ref)
  }
  return out
}

test("every block of the intent is the model's page less the stated cuts, part for part", () => {
  const intent = readIntent()
  const derived = derivedBlocks()
  expect(new Set(intent.blocks.map((b) => b.name))).toEqual(new Set(derived.keys()))
  for (const b of intent.blocks) expect([...b.refs].sort()).toEqual([...(derived.get(b.name) ?? [])].sort())
  const all = intent.blocks.flatMap((b) => b.refs)
  expect(new Set(all).size).toBe(all.length)
})

test("J13 and J15 are on the hung boards and in no main-board block", () => {
  const all = readIntent().blocks.flatMap((b) => b.refs)
  for (const ref of ["J13", "J15", "SW7", "SW8"]) expect(all).not.toContain(ref)
})

test("every part too tall for the top face is in an underside block", () => {
  const intent = readIntent()
  for (const b of intent.blocks) {
    for (const ref of b.refs) {
      const h = PART_HEIGHTS[footprintOf.get(ref) ?? ""]
      if (h !== undefined && h.above > TOP_ROOM && b.name !== "enclosure_anchors") expect(`${ref} ${b.side}`).toBe(`${ref} B`)
    }
  }
})

const X0 = Math.min(...MAIN_OUTLINE.map((p) => p.x))
const X1 = Math.max(...MAIN_OUTLINE.map((p) => p.x))
const Y0 = Math.min(...MAIN_OUTLINE.map((p) => p.y))
const Y1 = Math.max(...MAIN_OUTLINE.map((p) => p.y))
const resolve = (f: readonly number[]): readonly [number, number, number, number] => [
  X0 + (f[0] ?? NaN) * (X1 - X0), Y0 + (f[1] ?? NaN) * (Y1 - Y0), X0 + (f[2] ?? NaN) * (X1 - X0), Y0 + (f[3] ?? NaN) * (Y1 - Y0),
]

test("the seed zone holds the Seed's volumes and the USB plug's heads, and exceeds them by less than the zone tolerance", () => {
  const seedPts = OWNER_SEED_VOLUMES.flatMap((v) => v.polygon)
  const plug = Object.values(OWNER_USB_PLUG_OPTIONS).flatMap((vs) => vs ?? [])
  expect(plug.length).toBeGreaterThan(0)
  const minus = plug.find((v) => v.name.includes("-z: head"))
  if (minus === undefined) throw new Error("no -z head volume in OWNER_USB_PLUG_OPTIONS")
  const minusY = minus.polygon.map((p) => p.y)
  const axisY = (Math.min(...minusY) + Math.max(...minusY)) / 2
  const back = RIGHT_ANGLE_PLUG.leftRight.backFromAxis
  const headsY = [...minusY, axisY - back, axisY + back]
  const want = [
    Math.min(...seedPts.map((p) => p.x)),
    Math.min(...seedPts.map((p) => p.y), ...headsY),
    Math.max(...seedPts.map((p) => p.x), ...plug.flatMap((v) => v.polygon.map((p) => p.x))),
    Math.max(...seedPts.map((p) => p.y), ...headsY),
  ]
  const zone = readIntent().zones["seed"]
  if (zone === undefined) throw new Error("no seed zone")
  const got = resolve(zone)
  expect(got[0]).toBeLessThanOrEqual(want[0] ?? NaN)
  expect(got[1]).toBeLessThanOrEqual(want[1] ?? NaN)
  expect(got[2]).toBeGreaterThanOrEqual(want[2] ?? NaN)
  expect(got[3]).toBeGreaterThanOrEqual(want[3] ?? NaN)
  for (let i = 0; i < 4; i++) expect(Math.abs((got[i] ?? NaN) - (want[i] ?? NaN))).toBeLessThan(0.5)
})

test("no two zones on one face overlap", () => {
  const intent = readIntent()
  const zoned = intent.blocks.flatMap((b) => {
    const z = intent.zones[b.name]
    return z === undefined ? [] : [{ name: b.name, side: b.side, rect: resolve(z) }]
  })
  for (const [i, a] of zoned.entries()) {
    for (const b of zoned.slice(i + 1)) {
      if (a.side !== undefined && b.side !== undefined && a.side !== b.side) continue
      const w = Math.min(a.rect[2], b.rect[2]) - Math.max(a.rect[0], b.rect[0])
      const h = Math.min(a.rect[3], b.rect[3]) - Math.max(a.rect[1], b.rect[1])
      expect(`${a.name}/${b.name} ${w > 1e-6 && h > 1e-6 ? "overlap" : "apart"}`).toBe(`${a.name}/${b.name} apart`)
    }
  }
})
