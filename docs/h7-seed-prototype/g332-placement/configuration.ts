/**
 * The main board's parts as ./pack.ts items, for a stated configuration: each approved block of floorplan-intent.json
 * (unedited) with its face and zone, the zones at a stated set of fractions, and the parts G332 places
 * (circuits/h7-seed-prototype/layout/tall-parts.ts) on their own face, region and footprint. A block with no face
 * (bypass, panel, io) may go on either face anywhere on the board, as the intent allows it.
 *
 * Anchors (`anchorsOnMain`) and the Seed sockets are not items: they are fixed, and are the obstacles (./room.ts).
 */
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS, h7SeedPrototype } from "../../../circuits/h7-seed-prototype/board.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { UNDERSIDE_REGIONS, type TallPart } from "../../../circuits/h7-seed-prototype/layout/tall-parts.ts"
import { shapeOf, type Face, type Item, type Shape } from "./pack.ts"
import { anchorPose, anchorsOnMain, obstacles, socketPoses, type Obstacles, type PlacedFootprint } from "./room.ts"

const ROOT = path.resolve(import.meta.dir, "../../..")
const DIR = path.join(ROOT, "drafted/h7-seed-prototype/h7-seed-prototype")

const X0 = Math.min(...MAIN_OUTLINE.map((p) => p.x))
const X1 = Math.max(...MAIN_OUTLINE.map((p) => p.x))
const Y0 = Math.min(...MAIN_OUTLINE.map((p) => p.y))
const Y1 = Math.max(...MAIN_OUTLINE.map((p) => p.y))
export type Frac = readonly [number, number, number, number]
export const fracRect = (f: Frac): Rect => ({ xMin: X0 + f[0] * (X1 - X0), yMin: Y0 + f[1] * (Y1 - Y0), xMax: X0 + f[2] * (X1 - X0), yMax: Y0 + f[3] * (Y1 - Y0) })
export const BOARD: Rect = { xMin: X0, xMax: X1, yMin: Y0, yMax: Y1 }

export function placerClearance(): number {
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

const model = h7SeedPrototype()
export const footprintOf = (ref: string): string => {
  const fp = model.components.find((k) => DESIGNATORS[k.id] === ref)?.part?.footprint
  if (fp === undefined) throw new Error(`${ref} has no footprint in the model; it cannot be packed`)
  return fp
}

export interface Block { readonly name: string; readonly refs: readonly string[]; readonly side: "F" | "B" | undefined }
export function approvedBlocks(): readonly Block[] {
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(DIR, "floorplan-intent.json"), "utf8"))
  const list = typeof raw === "object" && raw !== null && "blocks" in raw && Array.isArray(raw.blocks) ? raw.blocks : undefined
  if (list === undefined) throw new Error("floorplan-intent.json has no blocks array")
  return list.map((b: unknown): Block => {
    if (typeof b !== "object" || b === null || !("name" in b) || !("refs" in b) || typeof b.name !== "string" || !Array.isArray(b.refs)) throw new Error("floorplan-intent.json: a block with no name or refs")
    const side = "side" in b ? b.side : undefined
    if (side !== undefined && side !== "F" && side !== "B") throw new Error(`floorplan-intent.json block ${b.name}: side ${JSON.stringify(side)} is neither F nor B; it is not read as either face`)
    return { name: b.name, refs: b.refs.map(String), side }
  })
}

/** Where a G332 part goes in a configuration: its face, its region's rectangle and the footprint it is fitted on. */
export interface Moved { readonly part: TallPart; readonly face: Face; readonly allowed: Rect; readonly shape: Shape }
export const movedAsPlaced = (p: TallPart): Moved => ({ part: p, face: p.face, allowed: UNDERSIDE_REGIONS[p.region].rect, shape: shapeOf(p.footprint) })

export interface Configuration {
  /** Zone rectangles by block name (the approved ones, as amended). */
  readonly zones: Readonly<Record<string, Rect>>
  readonly moved: readonly Moved[]
}

export function items(cfg: Configuration): readonly Item[] {
  const movedRefs = new Set(cfg.moved.map((m) => m.part.ref))
  const out: Item[] = []
  for (const b of approvedBlocks()) {
    if (b.name === "seed" || b.name === "enclosure_anchors") continue
    const zone = cfg.zones[b.name]
    const faces: readonly Face[] = b.side === "F" ? ["top"] : b.side === "B" ? ["bottom"] : ["top", "bottom"]
    for (const ref of b.refs) if (!movedRefs.has(ref)) out.push({ ref, shape: shapeOf(footprintOf(ref)), faces, allowed: zone ?? BOARD })
  }
  for (const m of cfg.moved) out.push({ ref: m.part.ref, shape: m.shape, faces: [m.face], allowed: m.allowed })
  return out
}

/** The fixed parts' obstacles at clearance s, with the Seed zone at `seedZone` (exclusive on the underside). */
export function boardObstacles(seedZone: Rect, s: number): Obstacles {
  const fixed: PlacedFootprint[] = [...anchorsOnMain().map((a) => ({ ref: a.ref, fpid: footprintOf(a.ref), pose: anchorPose(a) })), ...socketPoses()]
  return obstacles(fixed, seedZone, s)
}
