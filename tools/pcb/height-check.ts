/**
 * HEIGHTS FIT THEIR ROOMS (plan 2 Task 9, Review Focus 5), in the box's z frame: z 0 at the main board's top face, up
 * positive, the underside at the board's thickness below (circuits/h7-seed-prototype/layout/box.ts). Every figure comes
 * from the board's layout data (`./height-rules.ts`); this file holds none.
 *
 * WHAT IS JUDGED, part by part, and each judgement is a finding (never a silent pass):
 * - each face's room: a top-face body against the panel's inner face, an underside body against the face below it -
 *   the back plate's lip within the lip band of a wall (which also covers a body reaching past the wall, over the
 *   rim), the back plate's centre face elsewhere. Rooms are nominal; the box's 1 mm tolerance is reported beside each
 *   clearance, not taken off it (the owner's reference build accepts the jacks over the lip at 0.03 nominal,
 *   FIG-JACKS-OVER-LIP);
 * - the room under a suspended pot body: a top-face part under its plan circle against the body's start less the
 *   stated margin (R27), and an underside part's trimmed lead tails emerging inside that circle against the same;
 * - leads over another part's body on the other face: a through-hole pad strictly inside the courtyard of a part on
 *   the other face puts its lead tail into that part's body, unless an owner decision names the pair (G319, G322 -
 *   R38: applied by name, never by widening a room);
 * - the Seed, seated: an underside part over its plan against its bottom-side parts, and its tallest part against
 *   the face below it, said plainly either way.
 *
 * WHAT REFUSES (R38): a part whose height is open or absent is a finding `open` naming it ("height not on record"),
 * and a part not on the main board of a panel is `unchecked` (its z frame is not the box's). Either keeps the verdict
 * from passing. Parts of one alternative (a pot and the button on its axis) are never fitted together, so the button
 * under its own pot is not judged against that pot. Board hardware (KiCad's board-only holes and tabs) is `hardware`.
 *
 * `bun tools/pcb/height-check.ts <board-dir> [<board.kicad_pcb>] [--json]`
 */
import path from "node:path"
import type { GeometryPoint } from "./board-geometry.ts"
import { readBoardBodies, type BoardBody } from "./board-bodies.ts"
import { loadPcbBoardConfig } from "./board-config.ts"
import { layoutCheckInputs } from "./layout-check-inputs.ts"
import { bodySpan, heightFor, type BoxRules, type HeightRules, type PartHeight } from "./height-rules.ts"
import type { LayoutVolume } from "./layout-data.ts"
import { circleRing, insetFrom, onBoundary, placeLocalPoint, ringsOverlap, strictlyInside } from "./plan-geometry.ts"

export type HeightStatus = "fits" | "exceeds" | "open" | "exempt" | "hardware" | "through-panel" | "unchecked"

export interface HeightFinding {
  readonly ref: string
  readonly region: string
  readonly status: HeightStatus
  readonly detail: string
}

export interface HeightOptions {
  /** Groups of refs never fitted together (each alternative's options); a part is not judged against its own group. */
  readonly related: readonly (readonly string[])[]
  /** The main board's outline on a panel; a part outside it is `unchecked`. Absent for a single board. */
  readonly mainBoard?: readonly GeometryPoint[]
}

export const fmt = (v: number): string => String(Math.round(v * 1000) / 1000)

interface Checked {
  readonly body: BoardBody
  readonly height: PartHeight
}

/** The face below a plan outline: the lip within the lip band of a wall, the back plate's centre face elsewhere. */
export function floorUnder(points: readonly GeometryPoint[], box: BoxRules): { readonly z: number; readonly name: string } {
  const inset = Math.min(...points.map((p) => insetFrom(p, box.inside)))
  if (inset < box.lipBandWidth) {
    const past = inset < 0 ? `, and past the wall's inner face by ${fmt(-inset)} (the rim at z ${fmt(box.rimZ)} lies lower still)` : ""
    return { z: box.lipTopZ, name: `the back plate's lip (within ${fmt(box.lipBandWidth)} of a wall${past})` }
  }
  return { z: box.backPlateZ, name: "the back plate's centre face" }
}

const clearance = (room: number, used: number, box: BoxRules): string => `clears by ${fmt(room - used)} (${fmt(room - used - box.tolerance)} after the ${fmt(box.tolerance)} tolerance)`

function faceRoom(c: Checked, rules: HeightRules, box: BoxRules): HeightFinding {
  const { body, height } = c
  if (body.side === "top") {
    const region = "top face, to the panel's inner face"
    const through = rules.throughPanel.find((t) => t.footprint === body.fpid)
    if (through !== undefined) return { ref: body.ref, region, status: "through-panel", detail: `${fmt(height.above)} above the top face; it passes the panel by design (${through.source})` }
    const status = height.above <= box.panelZ ? "fits" : "exceeds"
    const verdict = status === "fits" ? clearance(box.panelZ, height.above, box) : `${fmt(height.above - box.panelZ)} past it`
    return { ref: body.ref, region, status, detail: `${fmt(height.above)} above the top face (${height.source}); the panel's inner face is at z ${fmt(box.panelZ)}: ${verdict}` }
  }
  const floor = floorUnder(body.courtyard.flat(), box)
  const zMin = bodySpan("bottom", height, box).zMin
  const status = zMin >= floor.z ? "fits" : "exceeds"
  const verdict = status === "fits" ? clearance(zMin - floor.z, 0, box) : `${fmt(floor.z - zMin)} into it`
  return { ref: body.ref, region: `underside, over ${floor.name}`, status, detail: `${fmt(height.above)} below the underside, to z ${fmt(zMin)} (${height.source}); ${floor.name} is at z ${fmt(floor.z)}: ${verdict}` }
}

/** Every pad of `lead` strictly inside any of `ring`'s rings, through-hole only. */
const throughPadsInside = (lead: BoardBody, rings: readonly (readonly GeometryPoint[])[]): readonly string[] =>
  lead.pads.filter((p) => p.through && rings.some((r) => strictlyInside(p, r))).map((p) => p.number)

function bbox(rings: readonly (readonly GeometryPoint[])[]): { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number } {
  const pts = rings.flat()
  return { xMin: Math.min(...pts.map((p) => p.x)), xMax: Math.max(...pts.map((p) => p.x)), yMin: Math.min(...pts.map((p) => p.y)), yMax: Math.max(...pts.map((p) => p.y)) }
}

const near = (a: BoardBody, b: BoardBody): boolean => {
  const p = bbox(a.courtyard)
  const q = bbox(b.courtyard)
  return p.xMin <= q.xMax && q.xMin <= p.xMax && p.yMin <= q.yMax && q.yMin <= p.yMax
}

function potFindings(pot: Checked, others: readonly Checked[], rules: HeightRules, related: (a: string, b: string) => boolean): readonly HeightFinding[] {
  const spec = rules.potBodies.find((p) => p.footprint === pot.body.fpid)
  if (spec === undefined) return []
  const centre = placeLocalPoint(pot.body, pot.body.rotation, spec.centre, pot.body.side === "bottom")
  const circle = [circleRing(centre, spec.diameter / 2)]
  const room = spec.zBottom - spec.margin
  const region = `under ${pot.body.ref}'s body`
  const out: HeightFinding[] = []
  for (const c of others) {
    if (c.body.ref === pot.body.ref || related(c.body.ref, pot.body.ref)) continue
    if (c.body.side === pot.body.side && ringsOverlap(c.body.courtyard, circle)) {
      const status = c.height.above <= room ? "fits" : "exceeds"
      out.push({ ref: c.body.ref, region, status, detail: `${fmt(c.height.above)} above the face, under ${pot.body.ref}'s body, which starts ${fmt(spec.zBottom)} above it; room ${fmt(room)} (${spec.source})` })
    } else if (c.body.side !== pot.body.side) {
      const pads = throughPadsInside(c.body, circle)
      if (pads.length === 0) continue
      const tail = Math.min(c.height.below, rules.leadTrim.underPotBody.value)
      const status = tail <= room ? "fits" : "exceeds"
      out.push({ ref: c.body.ref, region: `lead tails ${region}`, status, detail: `pads ${pads.join(", ")} emerge inside ${pot.body.ref}'s body plan, trimmed to ${fmt(tail)} (${rules.leadTrim.underPotBody.source}); room ${fmt(room)} (${spec.source})` })
    }
  }
  return out
}

function leadOverBody(lead: Checked, body: Checked, rules: HeightRules): HeightFinding | undefined {
  const spec = rules.potBodies.find((p) => p.footprint === body.body.fpid)
  const inside = throughPadsInside(lead.body, body.body.courtyard)
  const pads = spec === undefined ? inside : inside.filter((n) => {
    const centre = placeLocalPoint(body.body, body.body.rotation, spec.centre, body.body.side === "bottom")
    const pad = lead.body.pads.find((p) => p.number === n)
    return pad === undefined || Math.hypot(pad.x - centre.x, pad.y - centre.y) >= spec.diameter / 2
  })
  if (pads.length === 0) return undefined
  const region = `leads of ${lead.body.ref} over ${body.body.ref}'s body on the other face`
  const exemption = rules.leadOverBodyExemptions.find((e) => e.leadFootprint === lead.body.fpid && e.bodyFootprint === body.body.fpid)
  const where = `pads ${pads.join(", ")} lie inside ${body.body.ref}'s courtyard, and their trimmed tails (${fmt(lead.height.below)}) reach into the body plan on its face`
  if (exemption !== undefined) {
    return { ref: lead.body.ref, region, status: "exempt", detail: `${where}; not a collision by owner decision ${exemption.decision} (${exemption.source}): "${exemption.words}"` }
  }
  return { ref: lead.body.ref, region, status: "exceeds", detail: `${where}; no owner decision names ${lead.body.fpid} over ${body.body.fpid}` }
}

function seedFindings(checked: readonly Checked[], rules: HeightRules, box: BoxRules, volumes: readonly LayoutVolume[]): readonly HeightFinding[] {
  const seed = rules.seed
  if (seed === null) return []
  const volume = volumes.find((v) => v.name === seed.bodyVolume)
  if (volume === undefined) throw new Error(`the heights name the Seed's body volume "${seed.bodyVolume}", which the layout data's volumes do not carry (${volumes.map((v) => v.name).join(", ")}); the Seed cannot be judged without it`)
  const bottomParts = volume.zMax + seed.bottomSideDepth
  const out: HeightFinding[] = []
  for (const c of checked) {
    if (c.body.side !== "bottom" || !ringsOverlap(c.body.courtyard, [volume.polygon])) continue
    const zMin = bodySpan("bottom", c.height, box).zMin
    const status = zMin >= bottomParts ? "fits" : "exceeds"
    out.push({ ref: c.body.ref, region: "over the Seed's bottom-side parts", status, detail: `to z ${fmt(zMin)}; the Seed's PCB is at z ${fmt(volume.zMax)} and its bottom-side parts reach ${fmt(seed.bottomSideDepth)} toward this board, to z ${fmt(bottomParts)} (${seed.source})` })
  }
  const floor = floorUnder(volume.polygon, box)
  const gap = volume.zMin - floor.z
  const face = floor.z === box.backPlateZ ? "the back plate" : "the back plate's lip"
  out.push({
    ref: "Seed", region: `the Seed's tallest part, against ${floor.name}`, status: gap >= 0 ? "fits" : "exceeds",
    detail: gap >= 0
      ? `its tallest point at z ${fmt(volume.zMin)} clears ${face} by ${fmt(gap)} (${fmt(gap - box.tolerance)} after the ${fmt(box.tolerance)} tolerance); ${floor.name} at z ${fmt(floor.z)} (${volume.source})`
      : `it does NOT clear ${face}: its tallest point at z ${fmt(volume.zMin)} is ${fmt(-gap)} past ${floor.name} at z ${fmt(floor.z)} (${volume.source})`,
  })
  return out
}

/** Every height finding on the board; see the module comment for what each is. */
export function heightsFit(boardPath: string, rules: HeightRules, box: BoxRules, volumes: readonly LayoutVolume[], options: HeightOptions): HeightFinding[] {
  const groups = new Map<string, Set<string>>()
  for (const group of options.related) for (const ref of group) groups.set(ref, new Set([...(groups.get(ref) ?? []), ...group]))
  const related = (a: string, b: string): boolean => groups.get(a)?.has(b) ?? false
  const out: HeightFinding[] = []
  const checked: Checked[] = []
  for (const body of readBoardBodies(boardPath)) {
    if (body.boardOnly) {
      out.push({ ref: body.ref, region: "board hardware", status: "hardware", detail: `${body.fpid} is KiCad board-only hardware (a hole or a tab), not a part with a body` })
      continue
    }
    let height: PartHeight
    try {
      height = heightFor(rules, body.fpid)
    } catch (error) {
      out.push({ ref: body.ref, region: "its own height", status: "open", detail: error instanceof Error ? error.message : String(error) })
      continue
    }
    const main = options.mainBoard
    if (main !== undefined && !strictlyInside(body, main) && !onBoundary(body, main)) {
      out.push({ ref: body.ref, region: "off the main board", status: "unchecked", detail: `at (${fmt(body.x)}, ${fmt(body.y)}), not on the panel's main board: its z frame is not the box's, and this check does not judge it` })
      continue
    }
    if (body.courtyard.length === 0) {
      out.push({ ref: body.ref, region: "its own plan", status: "unchecked", detail: `${body.fpid} has no courtyard on its face, so its body plan is unknown` })
      continue
    }
    checked.push({ body, height })
    out.push(faceRoom({ body, height }, rules, box))
  }
  for (const pot of checked) out.push(...potFindings(pot, checked.filter((c) => near(c.body, pot.body)), rules, related))
  for (const lead of checked) {
    for (const body of checked) {
      if (lead.body.side === body.body.side || related(lead.body.ref, body.body.ref) || !near(lead.body, body.body)) continue
      const finding = leadOverBody(lead, body, rules)
      if (finding !== undefined) out.push(finding)
    }
  }
  out.push(...seedFindings(checked, rules, box, volumes))
  return out
}

/** `fail` on any part that exceeds its room; `refused` while any height is open or any part unchecked; else `pass`. */
export function heightVerdict(findings: readonly HeightFinding[]): "pass" | "fail" | "refused" {
  if (findings.some((f) => f.status === "exceeds")) return "fail"
  if (findings.some((f) => f.status === "open" || f.status === "unchecked")) return "refused"
  return "pass"
}

if (import.meta.main) {
  const [dir, ...rest] = process.argv.slice(2)
  if (dir === undefined) {
    console.error("usage: bun tools/pcb/height-check.ts <board-dir> [<board.kicad_pcb>] [--json]")
    process.exit(2)
  }
  const config = loadPcbBoardConfig(path.resolve(dir))
  const inputs = await layoutCheckInputs(config)
  const board = rest.find((a) => a !== "--json") ?? path.join(config.dir, `${config.basename}.kicad_pcb`)
  const findings = heightsFit(board, inputs.rules, inputs.box, inputs.data.volumes, { related: inputs.related, ...(inputs.mainBoard !== undefined ? { mainBoard: inputs.mainBoard } : {}) })
  if (rest.includes("--json")) console.log(JSON.stringify(findings, null, 2))
  else for (const f of findings.filter((x) => x.status !== "fits")) console.log(`  ${f.status.toUpperCase()} ${f.ref} (${f.region}): ${f.detail}`)
  const verdict = heightVerdict(findings)
  console.log(`heights: ${verdict} (${findings.length} finding(s); ${findings.filter((f) => f.status === "fits").length} fit)`)
  process.exit(verdict === "pass" ? 0 : 1)
}
