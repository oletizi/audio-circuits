/**
 * G332's FIT, measured: area need against free room per face and per region, with the seventeen too-tall parts on
 * the underside in the regions circuits/h7-seed-prototype/layout/tall-parts.ts gives them.
 *
 *     bun docs/h7-seed-prototype/g332-placement/measure.ts
 *
 * The method is ./room.ts's (the layout data, a 0.1 mm grid, bounding rectangles, at the placer's clearance from
 * placement-policy.json). The blocks are the approved floorplan-intent.json's with the seventeen moved to the
 * underside, and the zones underside_tall, codec_path and seed at revision 2's I-4/I-5 bounds, as the revision 3
 * proposal keeps them. Prints JSON; the test tests/circuits/h7-seed-prototype-tall-parts.test.ts runs it.
 */
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS, h7SeedPrototype } from "../../../circuits/h7-seed-prototype/board.ts"
import { CONTROL_POT } from "../../../circuits/h7-seed-prototype/parts.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { TALL_PARTS, UNDERSIDE_REGIONS } from "../../../circuits/h7-seed-prototype/layout/tall-parts.ts"
import { anchorPose, anchorsOnMain, freeIn, need, obstacles, socketPoses, type PlacedFootprint } from "./room.ts"

const ROOT = path.resolve(import.meta.dir, "../../..")
const DIR = path.join(ROOT, "drafted/h7-seed-prototype/h7-seed-prototype")

function placerClearance(): number {
  const policy: unknown = JSON.parse(fs.readFileSync(path.join(DIR, "placement-policy.json"), "utf8"))
  const ops = typeof policy === "object" && policy !== null && "operations" in policy ? policy.operations : undefined
  const place = typeof ops === "object" && ops !== null && "place" in ops ? ops.place : undefined
  const req = typeof place === "object" && place !== null && "required" in place ? place.required : undefined
  if (!Array.isArray(req)) throw new Error("placement-policy.json operations.place.required is not a list; the clearance is not defaulted")
  const v = req.flatMap((r: unknown) => (typeof r === "object" && r !== null && "flag" in r && r.flag === "--clearance" && "value" in r ? [r.value] : []))
  const first = v[0]
  if (v.length !== 1 || typeof first !== "string") throw new Error(`placement-policy.json must carry exactly one --clearance; found ${JSON.stringify(v)}`)
  return Number(first)
}
const s = placerClearance()

const model = h7SeedPrototype()
const fpOf = (ref: string): string => {
  const fp = model.components.find((k) => DESIGNATORS[k.id] === ref)?.part?.footprint
  if (fp === undefined) throw new Error(`${ref} has no footprint in the model; its area cannot be counted`)
  return fp
}

interface Block { readonly name: string; readonly refs: readonly string[]; readonly side: "F" | "B" | "E" }
function blocks(): readonly Block[] {
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(DIR, "floorplan-intent.json"), "utf8"))
  const list = typeof raw === "object" && raw !== null && "blocks" in raw && Array.isArray(raw.blocks) ? raw.blocks : undefined
  if (list === undefined) throw new Error("floorplan-intent.json has no blocks")
  return list.map((b: unknown): Block => {
    if (typeof b !== "object" || b === null || !("name" in b) || !("refs" in b) || typeof b.name !== "string" || !Array.isArray(b.refs)) throw new Error("a block with no name or refs")
    const side = "side" in b && (b.side === "F" || b.side === "B") ? b.side : "E"
    return { name: b.name, refs: b.refs.map(String), side }
  })
}

const X0 = Math.min(...MAIN_OUTLINE.map((p) => p.x))
const X1 = Math.max(...MAIN_OUTLINE.map((p) => p.x))
const Y0 = Math.min(...MAIN_OUTLINE.map((p) => p.y))
const Y1 = Math.max(...MAIN_OUTLINE.map((p) => p.y))
const frac = (f: readonly [number, number, number, number]): Rect => ({ xMin: X0 + f[0] * (X1 - X0), yMin: Y0 + f[1] * (Y1 - Y0), xMax: X0 + f[2] * (X1 - X0), yMax: Y0 + f[3] * (Y1 - Y0) })
/** Revision 2's I-4 and I-5 (proposal.md), kept by revision 3. */
const SEED_ZONE = frac([0.2604, 0.5936, 0.742, 0.8156])
const UNDER_ZONES: Readonly<Record<string, Rect>> = { underside_tall: frac([0.2061, 0.04, 0.497, 0.585]), codec_path: frac([0.497, 0.04, 0.794, 0.585]) }

const tall = new Set(TALL_PARTS.map((p) => p.ref))
const placed = blocks().filter((b) => b.name !== "seed" && b.name !== "enclosure_anchors")
const sideOf = (b: Block, ref: string): "F" | "B" | "E" => (tall.has(ref) ? "B" : b.side)
const needBy = { F: 0, B: 0, E: 0 }
for (const b of placed) for (const r of b.refs) needBy[sideOf(b, r)] += need(fpOf(r), s)
const zoneNeed = Object.fromEntries(Object.keys(UNDER_ZONES).map((z) => [z, placed.filter((b) => b.name === z).flatMap((b) => b.refs).reduce((a, r) => a + need(fpOf(r), s), 0)]))

const fixed: PlacedFootprint[] = [...anchorsOnMain().map((a) => ({ ref: a.ref, fpid: fpOf(a.ref), pose: anchorPose(a) })), ...socketPoses()]
const POT_FP = CONTROL_POT.footprint
if (POT_FP === undefined) throw new Error("CONTROL_POT (parts.ts) has no footprint; the pot bodies' plans cannot be read")
const ob = obstacles(fixed, SEED_ZONE, POT_FP, s)
const whole: Rect = { xMin: X0, xMax: X1, yMin: Y0, yMax: Y1 }
const sum = (r: Readonly<Record<string, number>>): number => Object.values(r).reduce((a, v) => a + v, 0)
const freeTop = sum(freeIn(ob.top, whole, {}))
const freeBottomSplit = freeIn(ob.bottom, whole, UNDER_ZONES)
const freeBottom = sum(freeBottomSplit)

const r1 = (v: number): number => Math.round(v * 10) / 10
const regions = Object.entries(UNDERSIDE_REGIONS).map(([name, reg]) => {
  const parts = TALL_PARTS.filter((p) => p.region === name)
  const split = freeIn(ob.bottom, reg.rect, UNDER_ZONES)
  const partsNeed = parts.reduce((a, p) => a + need(p.footprint, s), 0)
  const outside = split[""] ?? 0
  const inZones = Object.fromEntries(Object.entries(split).filter(([k]) => k !== "" && name !== k))
  const zoneFree = sum(inZones)
  // A region that is not itself a zone and needs more than the room outside the zones overflows into the zones it
  // overlaps, shared by their free room there: those parts then sit beside the zone's own parts.
  const overflow = name in UNDER_ZONES ? 0 : r1(Math.max(0, partsNeed - outside))
  const overflowInto = Object.fromEntries(Object.entries(inZones).filter(([, v]) => v > 0).map(([k, v]) => [k, r1((overflow * v) / zoneFree)]))
  return { region: name, parts: parts.map((p) => p.ref), need: r1(partsNeed), free: r1(sum(split)), free_outside_underside_zones: outside, free_in_zones: inZones, overflow, overflow_into: overflow > 0 ? overflowInto : {} }
})
const zones = Object.entries(UNDER_ZONES).map(([z]) => {
  const free = freeBottomSplit[z] ?? 0
  const own = zoneNeed[z] ?? 0
  const added = regions.filter((g) => g.region === z).reduce((a, g) => a + g.need, 0)
  const overflow = regions.reduce((a, g) => a + (Object.entries(g.overflow_into).find(([k]) => k === z)?.[1] ?? 0), 0)
  return { zone: z, free: r1(free), own_need: r1(own), added_need: r1(added), overflow_need: r1(overflow), fill_percent: Math.round((100 * (own + added + overflow)) / free) }
})
const total = needBy.F + needBy.B + needBy.E
process.stdout.write(`${JSON.stringify({
  placer_clearance: s, grid_mm: 0.1,
  faces: { need: { F: r1(needBy.F), B: r1(needBy.B), either: r1(needBy.E) }, free: { top: r1(freeTop), underside: r1(freeBottom) }, fill_percent: Math.round((100 * total) / (freeTop + freeBottom)), top_only_fill_percent: Math.round((100 * needBy.F) / freeTop), underside_only_fill_percent: Math.round((100 * needBy.B) / freeBottom) },
  regions, zones,
}, null, 1)}\n`)
