/**
 * THE HEIGHT CHECK'S JUDGEMENTS BETWEEN PARTS (plan 2 Task 9, Task 9b), for `./height-check.ts`: what lies under a
 * pot body's plan (a body that sits on the board leaves no room: any part or lead tail inside its plan is a collision),
 * a lead over another part's body on the other face, the seated Seed, and a main-board underside part over a hung
 * board. Every room is net of the profile's tolerance (R39), and both figures are printed.
 *
 * Under the bench profile (h7 Seed bench board plan, Task 6) the pots and the leads are judged as under the box, in the
 * bench board's own frame; the Seed is judged against the parts on the face it is plugged into, either face, and never
 * against a back plate, which a bench board does not have (G333).
 *
 * NOT JUDGED (review M7): a top-face part's trimmed lead tails below the underside against anything but a body directly
 * under them - not against the Seed's bottom-side parts, an underside volume or the floor. The tails end 1.4 below the
 * underside (z -3.0 on the main board) and the nearest such thing is the Seed's bottom-side parts at z -8.151.
 */
import type { GeometryPoint } from "./board-geometry.ts"
import type { BoardBody } from "./board-bodies.ts"
import {
  bodySpan, isOpen, type BodyBlock, type EnclosureRules, type FrameRules, type HeightRules, type MechanicalProfile, type PartFrame, type PartHeight, type PotBody,
} from "./height-rules.ts"
import type { LayoutVolume } from "./layout-data.ts"
import { insetFrom, placeLocalPoint, ringsOverlap, strictlyInside } from "./plan-geometry.ts"

export type HeightStatus = "fits" | "exceeds" | "open" | "exempt" | "hardware" | "through-panel" | "reference-fit" | "unchecked"

export interface HeightFinding {
  readonly ref: string
  readonly region: string
  readonly status: HeightStatus
  readonly detail: string
}

export interface Checked {
  readonly body: BoardBody
  readonly height: PartHeight
  readonly frame: PartFrame
  /** The courtyard in the box's plan. */
  readonly plan: readonly (readonly GeometryPoint[])[]
}

export const fmt = (v: number): string => String(Math.round(v * 1000) / 1000)

/** `room` above `used` (or below it, for a floor), nominal and net of the tolerance. */
export const clearance = (gap: number, frame: FrameRules): string =>
  `clears by ${fmt(gap)} nominal, ${fmt(gap - frame.tolerance)} net of the ${fmt(frame.tolerance)} tolerance`

/** The face below a box-plan outline: the lip within the lip band of a wall, the back plate's centre face elsewhere. */
export function floorUnder(points: readonly GeometryPoint[], box: EnclosureRules): { readonly z: number; readonly name: string } {
  const inset = Math.min(...points.map((p) => insetFrom(p, box.inside)))
  if (inset < box.lipBandWidth) {
    const past = inset < 0 ? `, and past the wall's inner face by ${fmt(-inset)} (the rim at z ${fmt(box.rimZ)} lies lower still)` : ""
    return { z: box.lipTopZ, name: `the back plate's lip (within ${fmt(box.lipBandWidth)} of a wall${past})` }
  }
  return { z: box.backPlateZ, name: "the back plate's centre face" }
}

/** Never fitted together: in different options of one alternative (review M1: parts of one option are fitted together). */
export function otherOption(related: readonly (readonly (readonly string[])[])[], a: string, b: string): boolean {
  return related.some((alt) => {
    const ia = alt.findIndex((option) => option.includes(a))
    const ib = alt.findIndex((option) => option.includes(b))
    return ia !== -1 && ib !== -1 && ia !== ib
  })
}

const throughPadsInside = (lead: BoardBody, rings: readonly (readonly GeometryPoint[])[]): readonly BoardBody["pads"][number][] =>
  lead.pads.filter((p) => p.through && rings.some((r) => strictlyInside(p, r)))

/** A pot body's plan on the board: its footprint rectangle, placed with the footprint's pose. */
function planRing(pot: BoardBody, plan: PotBody["plan"]): readonly GeometryPoint[] {
  const corners = [{ x: plan.xMin, y: plan.yMin }, { x: plan.xMax, y: plan.yMin }, { x: plan.xMax, y: plan.yMax }, { x: plan.xMin, y: plan.yMax }]
  const ring = corners.map((p) => placeLocalPoint(pot, pot.rotation, p, pot.side === "bottom"))
  const [first] = ring
  if (first === undefined) throw new Error("planRing: a rectangle placed to no points")
  return [...ring, first]
}

/**
 * What lies under a pot body's plan, on the pot's own board: a part on the same face whose courtyard meets the plan,
 * and a part on the other face whose through-hole pads emerge inside it. A body that starts above the face leaves that
 * much room, net of the tolerance; a body that sits on the board (zBottom 0) leaves none, so every such part and every
 * such lead tail is a collision.
 */
export function potFindings(pot: Checked, others: readonly Checked[], rules: HeightRules, profile: { readonly frame: FrameRules }, related: readonly (readonly (readonly string[])[])[]): readonly HeightFinding[] {
  const frame = profile.frame
  const spec = rules.potBodies.find((p) => p.footprint === pot.body.fpid)
  if (spec === undefined) return []
  const plan = [planRing(pot.body, spec.plan)]
  const seated = spec.zBottom === 0
  const net = spec.zBottom - frame.tolerance
  const room = seated
    ? `the body sits on the board face, so nothing fits under it: a collision (${spec.source})`
    : `room ${fmt(spec.zBottom)} nominal, ${fmt(net)} net of the ${fmt(frame.tolerance)} tolerance (${spec.source})`
  const region = `under ${pot.body.ref}'s body`
  const out: HeightFinding[] = []
  for (const c of others) {
    if (c.body.ref === pot.body.ref || c.frame.board !== pot.frame.board || otherOption(related, c.body.ref, pot.body.ref)) continue
    if (c.body.side === pot.body.side && ringsOverlap(c.body.courtyard, plan)) {
      out.push({ ref: c.body.ref, region, status: !seated && c.height.above <= net ? "fits" : "exceeds", detail: `${fmt(c.height.above)} above the face, inside ${pot.body.ref}'s body plan, which starts ${fmt(spec.zBottom)} above it; ${room}` })
    } else if (c.body.side !== pot.body.side) {
      const pads = throughPadsInside(c.body, plan).map((p) => p.number)
      if (pads.length === 0) continue
      const tail = c.height.below
      out.push({ ref: c.body.ref, region: `lead tails ${region}`, status: !seated && tail <= net ? "fits" : "exceeds", detail: `pads ${pads.join(", ")} emerge inside ${pot.body.ref}'s body plan, their tails ${fmt(tail)} past the face (${c.height.source}); ${room}` })
    }
  }
  return out
}

/** A board point in the footprint's own coordinates: the inverse of `placeLocalPoint`. */
function toLocal(body: BoardBody, p: GeometryPoint): GeometryPoint {
  const rad = (body.rotation * Math.PI) / 180
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  const dx = p.x - body.x
  const dy = p.y - body.y
  const v = dx * s + dy * c
  return { x: dx * c - dy * s, y: body.side === "bottom" ? -v : v }
}

const inBlock = (q: GeometryPoint, b: BodyBlock): boolean => q.x > b.xMin && q.x < b.xMax && q.y > b.yMin && q.y < b.yMax

/** A lead of `lead` inside the courtyard of `body` on the other face of the same board. */
export function leadOverBody(lead: Checked, body: Checked, rules: HeightRules, profile: { readonly frame: FrameRules }): HeightFinding | undefined {
  const frame = profile.frame
  const spec = rules.potBodies.find((p) => p.footprint === body.body.fpid)
  const inCourtyard = throughPadsInside(lead.body, body.body.courtyard)
  if (spec !== undefined) {
    // A pot body's plan is judged by `potFindings`; outside the plan the courtyard holds the pot's own pads and lugs,
    // which are copper on the board, not a body in z, and the copper checks judge them.
    const plan = [planRing(body.body, spec.plan)]
    const outside = inCourtyard.filter((pad) => !plan.some((r) => strictlyInside(pad, r)))
    if (outside.length === 0) return undefined
    return { ref: lead.body.ref, region: `leads of ${lead.body.ref} over ${body.body.ref} on the other face`, status: "fits", detail: `pads ${outside.map((p) => p.number).join(", ")} lie inside ${body.body.ref}'s courtyard but outside its body plan (${spec.source}): no body of ${body.body.fpid} is over them` }
  }
  const pads = inCourtyard
  if (pads.length === 0) return undefined
  const region = `leads of ${lead.body.ref} over ${body.body.ref} on the other face`
  const names = pads.map((p) => p.number).join(", ")
  const tail = lead.height.below
  const exemption = rules.leadOverBodyExemptions.find((e) => e.leadFootprint === lead.body.fpid && e.bodyFootprint === body.body.fpid)
  const cite = exemption === undefined ? "" : `owner decision ${exemption.decision} (${exemption.source}): "${exemption.words}"`
  const blocks = rules.bodyBlocks.find((b) => b.footprint === body.body.fpid)?.blocks
  if (blocks === undefined) {
    const where = `pads ${names} lie inside ${body.body.ref}'s courtyard, taken as its body (no body blocks on record for ${body.body.fpid}), and their trimmed tails (${fmt(tail)}) reach past the face it sits on`
    return exemption === undefined
      ? { ref: lead.body.ref, region, status: "exceeds", detail: `${where}; no owner decision names ${lead.body.fpid} over ${body.body.fpid}` }
      : { ref: lead.body.ref, region, status: "exempt", detail: `${where}; not a collision by ${cite}` }
  }
  const hits = pads.flatMap((pad) => blocks.filter((b) => inBlock(toLocal(body.body, pad), b)).map((b) => ({ pad, block: b })))
  if (hits.length === 0) {
    return { ref: lead.body.ref, region, status: "fits", detail: `pads ${names} lie inside ${body.body.ref}'s courtyard only: no body block of ${body.body.fpid} is under the lead (its blocks: ${blocks.map((b) => b.source).join("; ")})` }
  }
  const [first] = hits
  if (first === undefined) throw new Error("leadOverBody: hits emptied after its length was checked")
  const shallowest = Math.min(...hits.map((h) => h.block.offFace))
  const down = body.body.side === "bottom"
  const face = down ? body.frame.zUnderside : body.frame.zTop
  const end = down ? face - tail : face + tail
  const start = down ? face - shallowest : face + shallowest
  const where = `pads ${hits.map((h) => h.pad.number).join(", ")} lie over ${body.body.ref}'s body block (${first.block.source}), which starts ${fmt(shallowest)} off the face, at z ${fmt(start)}; the trimmed lead ends at z ${fmt(end)}: ${clearance(shallowest - tail, frame)}`
  if (exemption !== undefined) {
    return tail <= shallowest - frame.tolerance
      ? { ref: lead.body.ref, region, status: "exempt", detail: `${where}; not a collision by ${cite}, its condition met (the trimmed end clear of the body in z, net of the tolerance: R46)` }
      : { ref: lead.body.ref, region, status: "exceeds", detail: `${where}; ${exemption.decision}'s condition (the trimmed end clear of the body in z, net of the tolerance: R46) is NOT met` }
  }
  return { ref: lead.body.ref, region, status: tail <= shallowest - frame.tolerance ? "fits" : "exceeds", detail: where }
}

/**
 * The seated Seed. On the underside (the box's case, and the bench's when its Seed record says "bottom"): an underside
 * part over its plan against its bottom-side parts, which reach up toward the board from its PCB at the body volume's
 * top; and, under the box only, its tallest part against the face below it. On the top face (the bench's): a top-face
 * part under its plan against its bottom-side parts, which reach down toward the board from its PCB at the body
 * volume's bottom. A bench board has no back plate, so nothing is said of one.
 */
export function seedFindings(checked: readonly Checked[], rules: HeightRules, profile: MechanicalProfile, volumes: readonly LayoutVolume[]): readonly HeightFinding[] {
  const seed = rules.seed
  if (seed === null) return []
  const volume = volumes.find((v) => v.name === seed.bodyVolume)
  if (volume === undefined) throw new Error(`the heights name the Seed's body volume "${seed.bodyVolume}", which the layout data's volumes do not carry (${volumes.map((v) => v.name).join(", ")}); the Seed cannot be judged without it`)
  const side = profile.kind === "box" ? "bottom" : seed.side
  if (side === undefined) throw new Error("seedFindings: a bench Seed record without its side reached the check; requireProfileHeights refuses it first")
  const frame = profile.frame
  if (side === "top") {
    const bottomParts = volume.zMin - seed.bottomSideDepth
    return checked.filter((c) => c.frame.board === "main" && c.body.side === "top" && ringsOverlap(c.plan, [volume.polygon])).map((c): HeightFinding => {
      const zMax = bodySpan("top", c.height, c.frame).zMax
      return { ref: c.body.ref, region: "under the Seed's bottom-side parts", status: bottomParts - zMax >= frame.tolerance ? "fits" : "exceeds", detail: `to z ${fmt(zMax)}; the Seed's PCB is at z ${fmt(volume.zMin)} and its bottom-side parts reach ${fmt(seed.bottomSideDepth)} toward this board, to z ${fmt(bottomParts)} (${seed.source}): ${bottomParts >= zMax ? clearance(bottomParts - zMax, frame) : `${fmt(zMax - bottomParts)} into them`}` }
    })
  }
  const bottomParts = volume.zMax + seed.bottomSideDepth
  const out: HeightFinding[] = []
  for (const c of checked) {
    if (c.frame.board !== "main" || c.body.side !== "bottom" || !ringsOverlap(c.plan, [volume.polygon])) continue
    const zMin = bodySpan("bottom", c.height, c.frame).zMin
    out.push({ ref: c.body.ref, region: "over the Seed's bottom-side parts", status: zMin - bottomParts >= frame.tolerance ? "fits" : "exceeds", detail: `to z ${fmt(zMin)}; the Seed's PCB is at z ${fmt(volume.zMax)} and its bottom-side parts reach ${fmt(seed.bottomSideDepth)} toward this board, to z ${fmt(bottomParts)} (${seed.source}): ${zMin >= bottomParts ? clearance(zMin - bottomParts, frame) : `${fmt(bottomParts - zMin)} into them`}` })
  }
  if (profile.kind === "bench") return out
  const enclosure = profile.enclosure
  const floor = floorUnder(volume.polygon, enclosure)
  const gap = volume.zMin - floor.z
  const face = floor.z === enclosure.backPlateZ ? "the back plate" : "the back plate's lip"
  out.push({
    ref: "Seed", region: `the Seed's tallest part, against ${floor.name}`, status: gap >= frame.tolerance ? "fits" : "exceeds",
    detail: gap >= 0
      ? `its tallest point at z ${fmt(volume.zMin)} clears ${face} by ${fmt(gap)} (${fmt(gap - frame.tolerance)} net of the ${fmt(frame.tolerance)} tolerance); ${floor.name} at z ${fmt(floor.z)} (${volume.source})`
      : `it does NOT clear ${face}: its tallest point at z ${fmt(volume.zMin)} is ${fmt(-gap)} past ${floor.name} at z ${fmt(floor.z)} (${volume.source})`,
  })
  return out
}

/** A main-board underside part over a hung board: clear of the hung board's top face and of the parts on it. */
export function overHungBoards(checked: readonly Checked[], rules: HeightRules, profile: { readonly frame: FrameRules }): readonly HeightFinding[] {
  const frame = profile.frame
  const out: HeightFinding[] = []
  for (const c of checked) {
    if (c.frame.board !== "main" || c.body.side !== "bottom") continue
    const zMin = bodySpan("bottom", c.height, c.frame).zMin
    for (const hung of rules.hungBoards) {
      const outline = hung.outline.map((p) => ({ x: p.x - hung.dx, y: p.y - hung.dy }))
      if (!ringsOverlap(c.plan, [outline])) continue
      if (isOpen(hung.zTop)) {
        out.push({ ref: c.body.ref, region: `underside, over the ${hung.name.toUpperCase()} hung board`, status: "open", detail: `the hung board's z is not on record: ${hung.zTop.open}` })
        continue
      }
      const zTop = hung.zTop
      const tops = checked.filter((h) => h.frame.board === hung.name && h.body.side === "top" && ringsOverlap(c.plan, h.plan))
      const highest = Math.max(zTop, ...tops.map((h) => bodySpan("top", h.height, h.frame).zMax))
      const what = tops.length === 0 ? `its top face at z ${fmt(zTop)}` : `${tops.map((h) => h.body.ref).join(", ")} on it, to z ${fmt(highest)}`
      out.push({ ref: c.body.ref, region: `underside, over the ${hung.name.toUpperCase()} hung board`, status: zMin - highest >= frame.tolerance ? "fits" : "exceeds", detail: `to z ${fmt(zMin)}, over ${what} (${hung.source}): ${zMin >= highest ? clearance(zMin - highest, frame) : `${fmt(highest - zMin)} into it`}` })
    }
  }
  return out
}
