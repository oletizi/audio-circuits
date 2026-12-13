/**
 * The compact proposal's figures, measured with the repository's own zone-fit tool (h7 Seed bench plan Task 10, G344).
 *
 *     bun drafted/h7-seed-bench/h7-seed-bench/proposed-compact/measure-first-fit.ts
 *
 * Reads the PROPOSED floorplan-intent.json and placement-rules.json beside this file and the committed board one level
 * up (read only, through pcbnew), and prints, for the approved intent and the proposal:
 * - circuits/h7-seed-bench/layout/zone-fit.ts firstFitDepth and its binding condition, and zoneFindings at the first 5 mm
 *   step at or above it and at 175 and 180;
 * - each zone's resolved rectangle, its area, its block's courtyard area (0 mm gap, G341) and the ratio of the two, at
 *   the depths named on the command line (default 165 175 180). The ratio is a description of the zone, not a criterion.
 * - the west junctions' courtyard extents across and along the west edge at rotation 270 and at the proposed rotation
 *   (0), from the footprint's courtyard. zone-fit.ts measures each junction's run at the rotation the rules it is given
 *   require (withRequiredRotations, G345; it held every junction at a fixed 270, JUNCTION_ROTATION, until e121d403
 *   removed that constant; the text-angle tool change, 6a2454b6, did not touch zone-fit.ts), so the first
 *   fit above already models the proposed rotation; this listing shows both rotations side by side.
 *
 * SINCE THE PROMOTION (G345, h7 Seed bench plan Task 10): the files one level up are byte copies of the proposal's
 * floorplan-intent.json and placement-rules.json, so the "APPROVED intent" section reads the promoted criteria and
 * prints what the "PROPOSED intent" section prints, and the R18 comparison starts from the promoted intent. The
 * criteria approved before the promotion are at git commit 1b50009c.
 */
import fs from "node:fs"
import path from "node:path"
import { readBoardBodies, type BoardBody } from "../../../../tools/pcb/board-bodies.ts"
import { resolveIntentZones } from "../../../../tools/pcb/resolve-intent-zones.ts"
import { courtyardArea } from "../../../../circuits/h7-seed-bench/layout/outline-size.ts"
import { firstFitDepth, zoneFindings, edgeAvailable, withRequiredRotations } from "../../../../circuits/h7-seed-bench/layout/zone-fit.ts"
import { partGapMm } from "../../../../circuits/h7-seed-bench/layout/part-gap.ts"
import { DEPTH_STEP_MM } from "../../../../circuits/h7-seed-bench/layout/outline-size.ts"

const HERE = import.meta.dir
const APPROVED_DIR = path.resolve(HERE, "..")
const read = (p: string): unknown => JSON.parse(fs.readFileSync(p, "utf8"))
const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)
const H = 108

const bodies = readBoardBodies(path.join(APPROVED_DIR, "h7-seed-bench.kicad_pcb"))
const byRef = new Map<string, BoardBody>(bodies.map((b) => [b.ref, b]))
const depths = process.argv.slice(2).map(Number)
const at = depths.length > 0 ? depths : [165, 175, 180]

function extent(b: BoardBody): { readonly dx: number; readonly dy: number } {
  const ring = b.courtyard[0]
  if (ring === undefined) throw new Error(`${b.ref} has no courtyard`)
  const xs = ring.map((p) => p.x)
  const ys = ring.map((p) => p.y)
  return { dx: Math.max(...xs) - Math.min(...xs), dy: Math.max(...ys) - Math.min(...ys) }
}

function report(label: string, intent: unknown, rules: unknown, rulesPath: string): void {
  const gap = partGapMm(rules, rulesPath)
  // each junction's run at the rotation these rules require of it (G345); zone-fit refuses a junction without one
  const fitBodies = withRequiredRotations(bodies, rules, rulesPath)
  const fit = firstFitDepth(intent, fitBodies, gap)
  const step = Math.ceil(fit.depth / DEPTH_STEP_MM) * DEPTH_STEP_MM
  console.log(`== ${label}: part gap ${gap} mm`)
  console.log(`first fit ${fit.depth.toFixed(1)} mm (binding just below it: ${fit.binding}); first 5 mm step ${step}`)
  for (const w of [step, 175, 180]) {
    const f = zoneFindings(intent, fitBodies, w, gap)
    console.log(`  zoneFindings at ${w}: ${f.length === 0 ? "none" : f.join("; ")}`)
  }
  const refsOf = new Map<string, readonly string[]>()
  for (const b of isRecord(intent) && Array.isArray(intent["blocks"]) ? intent["blocks"] : []) {
    if (isRecord(b) && typeof b["name"] === "string" && Array.isArray(b["refs"])) refsOf.set(b["name"], b["refs"].map(String))
  }
  for (const w of at) {
    console.log(`  zones at ${w} x ${H}:`)
    const resolved = resolveIntentZones(intent, { x0: 0, y0: 0, x1: w, y1: H }, label)
    let covered = 0
    for (const b of Array.isArray(resolved["blocks"]) ? resolved["blocks"] : []) {
      if (!isRecord(b) || typeof b["name"] !== "string" || !Array.isArray(b["zone"])) continue
      const z = b["zone"].map(Number)
      const [x0, y0, x1, y1] = [z[0], z[1], z[2], z[3]]
      if (x0 === undefined || y0 === undefined || x1 === undefined || y1 === undefined) throw new Error(`zone ${b["name"]} is not four numbers`)
      const za = (x1 - x0) * (y1 - y0)
      covered += za
      const parts = (refsOf.get(b["name"]) ?? []).reduce((s, r) => {
        const body = byRef.get(r)
        if (body === undefined) throw new Error(`${r} is not on the board`)
        return s + courtyardArea(body.courtyard)
      }, 0)
      console.log(`    ${b["name"].padEnd(15)} x ${x0.toFixed(2)}..${x1.toFixed(2)} (${(x1 - x0).toFixed(2)} wide) y ${y0.toFixed(2)}..${y1.toFixed(2)}  zone ${za.toFixed(0)} mm2, courtyards ${parts.toFixed(0)} mm2, ratio ${(parts / za).toFixed(3)}`)
    }
    console.log(`    zones cover ${covered.toFixed(1)} of the board's ${(w * H).toFixed(1)} mm2 (no two top-face zones overlap at the first fit and above: zoneFindings)`)
  }
}

report("APPROVED intent", read(path.join(APPROVED_DIR, "floorplan-intent.json")), read(path.join(APPROVED_DIR, "placement-rules.json")), path.join(APPROVED_DIR, "placement-rules.json"))
const PROPOSED: unknown = read(path.join(HERE, "floorplan-intent.json"))
report("PROPOSED intent", PROPOSED, read(path.join(HERE, "placement-rules.json")), path.join(HERE, "placement-rules.json"))

/**
 * R18's own method at G341's 0 mm, for comparison only (CHANGES.md "Two derivations"): the approved intent's text gives
 * the fractions it yields, 0.341 / 0.418 / 0.241 (column bounds 0.341 and 0.759), "for the owner, not applied". Here the
 * approved intent is copied with those bounds put on the column zones, centre_west kept in the west column; nothing
 * else changes, and nothing is written.
 */
const R18_WEST = 0.341
const R18_EAST = 0.759
function withColumns(intent: unknown, west: number, east: number): unknown {
  const copy: unknown = JSON.parse(JSON.stringify(intent))
  const zones = isRecord(copy) && isRecord(copy["context"]) && isRecord(copy["context"]["outline_derivation"]) ? copy["context"]["outline_derivation"]["zones"] : undefined
  if (!isRecord(zones)) throw new Error("the approved intent has no context.outline_derivation.zones")
  const set = (name: string, key: string, value: number): void => {
    const z = zones[name]
    if (!isRecord(z)) throw new Error(`zone ${name} is missing`)
    Object.assign(z, { [key]: value })
  }
  for (const n of ["input_path", "centre_west", "output_path"]) set(n, "x1", west)
  for (const n of ["controls_north", "controls_south"]) { set(n, "x0", west); set(n, "x1", east) }
  for (const n of ["power", "rear_io"]) set(n, "x0", east)
  return copy
}
report(`R18 at 0 mm (columns ${R18_WEST} / ${R18_EAST}, centre_west in the west column)`, withColumns(read(path.join(APPROVED_DIR, "floorplan-intent.json")), R18_WEST, R18_EAST), read(path.join(APPROVED_DIR, "placement-rules.json")), path.join(APPROVED_DIR, "placement-rules.json"))

console.log("== west junctions: courtyard depth (across the west edge) and length (along it)")
const groups: readonly (readonly [string, readonly string[], number, number])[] = [
  ["input_path", ["J23", "J24"], 0, 44.5],
  ["centre_west", ["J35"], 44.5, 63.5],
  ["output_path", ["J25", "J26"], 63.5, 108],
]
for (const [zone, refs, y0, y1] of groups) {
  let along270 = 0
  let along0 = 0
  for (const r of refs) {
    const b = byRef.get(r)
    if (b === undefined) throw new Error(`${r} is not on the board`)
    if (b.rotation % 90 !== 0) throw new Error(`${r} is at rotation ${b.rotation} on the committed board, not a quarter turn`)
    const e = extent(b)
    // the footprint's own extents: local x (across its pad row) and local y (along it), whatever the board holds it at
    const [localX, localY] = b.rotation % 180 === 0 ? [e.dx, e.dy] : [e.dy, e.dx]
    // at 270 the pad row runs along board x (into the board): localY deep, localX along the west edge; at 0 the reverse
    console.log(`  ${r} ${b.fpid} (board rotation ${b.rotation}): at 270 ${localY.toFixed(2)} deep x ${localX.toFixed(2)} along; at 0 ${localX.toFixed(2)} deep x ${localY.toFixed(2)} along`)
    along270 += localX
    along0 += localY
  }
  const room = edgeAvailable(y0, y1, H, 0)
  console.log(`  ${zone}: run along the west edge ${along270.toFixed(2)} at 270, ${along0.toFixed(2)} at 0; the zone's room there ${room.toFixed(2)} (edgeAvailable, gap 0)`)
}
