/**
 * THE ROOM FOR G332'S PLACEMENT, MEASURED FROM THE LAYOUT DATA (not from the committed board, which still carries the
 * RV16AF-41 and the Seed before G331; decisions.md "What the pot swap leaves disagreeing").
 *
 * Free room per face is the main outline (MAIN_OUTLINE) on a 0.1 mm grid, less, each grown by half the placer's
 * clearance (the spacing measure.ts reads from placement-policy.json):
 *  - BOTH FACES: every anchor's and Seed socket's pads (a through-hole lead occupies both faces), as their pad
 *    rectangles; the board keep-outs (BOARD_KEEPOUTS), as bounding boxes;
 *  - TOP: every top anchor's courtyard (F.CrtYd bounds from its footprint file on disk), and the footswitch collars
 *    (FIXED_VOLUMES: 0.31 under build B's collar, which no through-hole body meets);
 *  - UNDERSIDE: every underside anchor's courtyard; the Seed zone (exclusive on the underside; revision 2's I-4
 *    bounds); the hung boards' plans (FSW1_OUTLINE, FSW2_OUTLINE: their z is an open owner question,
 *    CR-SEED-BOARD-DEPTH, so no underside part is put over them); and each pot body's plan (the PTV09A-6's F.Fab
 *    rectangle: no lead tail may come up inside it, CR-SEED-POT-PTV09).
 * A placed part needs its courtyard's bounding box grown by the clearance, (w + s)(h + s), as measure.py counts it.
 *
 * Courtyards are BOUNDING RECTANGLES, so a round or stepped courtyard is counted larger than it is: free room reads
 * low and need reads high. Aggregate free against aggregate need is a necessary condition for a fit, not a packing.
 */
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../../circuits/h7-seed-prototype/footprint-library.ts"
import { ANCHORS, type Anchor } from "../../../circuits/h7-seed-prototype/layout/anchors.ts"
import { BOARD_KEEPOUTS, FIXED_VOLUMES } from "../../../circuits/h7-seed-prototype/layout/clearances.ts"
import { readFootprintGeometry } from "../../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { FSW1_OUTLINE, FSW2_OUTLINE, MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import { SEED_SOCKETS } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { placeRect, type Point, type Pose, type Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { footprintFilePath } from "../../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../../lib/kicad/install.ts"
import fs from "node:fs"
import { children, child, parseSexpr } from "../../../lib/kicad/sexpr.ts"

const fpDir = defaultFootprintDir(defaultKicadCli())
export const fileOf = (fpid: string): string => footprintFilePath(fpid, fpDir, PROJECT_FOOTPRINT_LIBRARIES)

/** The bounds of a footprint's F.CrtYd shapes, in its own frame; a footprint with none is refused. */
export function courtyardBounds(fpid: string): Rect {
  const file = fileOf(fpid)
  const root = parseSexpr(fs.readFileSync(file, "utf8"))
  const pts: Point[] = []
  const xy = (n: ReturnType<typeof child>): void => {
    const x = Number(n?.atoms[0])
    const y = Number(n?.atoms[1])
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`${file}: a courtyard point is not two numbers`)
    pts.push({ x, y })
  }
  for (const n of root.nodes) {
    if (child(n, "layer")?.atoms[0] !== "F.CrtYd") continue
    if (n.name === "fp_line" || n.name === "fp_rect") { xy(child(n, "start")); xy(child(n, "end")) }
    else if (n.name === "fp_arc") { xy(child(n, "start")); xy(child(n, "mid")); xy(child(n, "end")) }
    else if (n.name === "fp_circle") {
      const c = child(n, "center")
      const e = child(n, "end")
      const r = Math.hypot(Number(e?.atoms[0]) - Number(c?.atoms[0]), Number(e?.atoms[1]) - Number(c?.atoms[1]))
      if (!Number.isFinite(r)) throw new Error(`${file}: a courtyard circle has no radius`)
      pts.push({ x: Number(c?.atoms[0]) - r, y: Number(c?.atoms[1]) - r }, { x: Number(c?.atoms[0]) + r, y: Number(c?.atoms[1]) + r })
    } else if (n.name === "fp_poly") for (const p of children(child(n, "pts") ?? n, "xy")) xy(p)
    else throw new Error(`${file}: a ${n.name} on F.CrtYd is not a shape this reader classifies; it is not read in part`)
  }
  if (pts.length === 0) throw new Error(`${file} has no F.CrtYd; its area cannot be counted`)
  return { xMin: Math.min(...pts.map((p) => p.x)), xMax: Math.max(...pts.map((p) => p.x)), yMin: Math.min(...pts.map((p) => p.y)), yMax: Math.max(...pts.map((p) => p.y)) }
}

const grow = (r: Rect, g: number): Rect => ({ xMin: r.xMin - g, xMax: r.xMax + g, yMin: r.yMin - g, yMax: r.yMax + g })
const boundsOf = (pts: readonly Point[]): Rect => ({ xMin: Math.min(...pts.map((p) => p.x)), xMax: Math.max(...pts.map((p) => p.x)), yMin: Math.min(...pts.map((p) => p.y)), yMax: Math.max(...pts.map((p) => p.y)) })

/** Each anchor's footprint, read from the model through its designator (the pots are the PTV09A-6 since G329). */
export interface PlacedFootprint { readonly ref: string; readonly fpid: string; readonly pose: Pose }

export interface Obstacles { readonly top: readonly Rect[]; readonly bottom: readonly Rect[] }

/** The obstacles on each face, from the anchors, the Seed sockets and the layout data (see the module comment). */
export function obstacles(fixed: readonly PlacedFootprint[], seedZone: Rect, potFpid: string, s: number): Obstacles {
  const g = s / 2
  const top: Rect[] = []
  const bottom: Rect[] = []
  for (const f of fixed) {
    const geo = readFootprintGeometry(fileOf(f.fpid))
    for (const p of geo.pads) {
      const r = grow(placeRect(f.pose, { xMin: p.x - p.width / 2, xMax: p.x + p.width / 2, yMin: p.y - p.height / 2, yMax: p.y + p.height / 2 }), g)
      top.push(r)
      bottom.push(r)
    }
    const c = grow(placeRect(f.pose, courtyardBounds(f.fpid)), g)
    ;(f.pose.side === "top" ? top : bottom).push(c)
    if (f.fpid === potFpid) bottom.push(grow(placeRect(f.pose, geo.fabBounds), g))
  }
  for (const k of BOARD_KEEPOUTS) { top.push(boundsOf(k.polygon)); bottom.push(boundsOf(k.polygon)) }
  for (const v of FIXED_VOLUMES) top.push(boundsOf(v.polygon))
  bottom.push(seedZone, boundsOf(FSW1_OUTLINE), boundsOf(FSW2_OUTLINE))
  return { top, bottom }
}

function inside(poly: readonly Point[], x: number, y: number): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a === undefined || b === undefined) continue
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}
const within = (r: Rect, x: number, y: number): boolean => x >= r.xMin && x <= r.xMax && y >= r.yMin && y <= r.yMax

export const STEP = 0.1

/** Free area (mm2) on one face inside `region`, split by which of `zones` a free point falls in ("" for none). */
export function freeIn(blocked: readonly Rect[], region: Rect, zones: Readonly<Record<string, Rect>>): Readonly<Record<string, number>> {
  const out: Record<string, number> = { "": 0 }
  for (const z of Object.keys(zones)) out[z] = 0
  const cell = STEP * STEP
  for (let y = region.yMin + STEP / 2; y < region.yMax; y += STEP) {
    for (let x = region.xMin + STEP / 2; x < region.xMax; x += STEP) {
      if (!inside(MAIN_OUTLINE, x, y) || blocked.some((r) => within(r, x, y))) continue
      const z = Object.entries(zones).find(([, r]) => within(r, x, y))?.[0] ?? ""
      out[z] = (out[z] ?? 0) + cell
    }
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Math.round(v * 10) / 10]))
}

/** A part's need at spacing s: its courtyard's bounding box grown by s, (w + s)(h + s). */
export function need(fpid: string, s: number): number {
  const c = courtyardBounds(fpid)
  return (c.xMax - c.xMin + s) * (c.yMax - c.yMin + s)
}

export const anchorPose = (a: Anchor): Pose => ({ x: a.x, y: a.y, rotation: a.rotation, side: a.side })
export const socketPoses = (): readonly PlacedFootprint[] =>
  (["J1", "J2"] as const).map((ref) => {
    const p = SEED_SOCKETS[ref]
    return { ref, fpid: "Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical", pose: { x: p.x, y: p.y, rotation: p.rotation, side: p.side } }
  })
export const anchorsOnMain = (): readonly Anchor[] => ANCHORS.filter((a) => !a.ref.endsWith("_AXIS"))
