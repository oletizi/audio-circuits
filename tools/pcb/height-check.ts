/**
 * HEIGHTS FIT THEIR ROOMS (plan 2 Task 9, Review Focus 5; Task 9b), in the box's z frame: z 0 at the main board's top
 * face, up positive (circuits/h7-seed-prototype/layout/box.ts). Every figure comes from the board's layout data
 * (`./height-rules.ts`); this file holds none.
 *
 * EVERY ROOM IS NET OF THE BOX'S 1 mm TOLERANCE (controller ruling R39): a part fits only if it is within the room less
 * the tolerance, and each finding prints the clearance both nominal and net. The exceptions are controller ruling R43's,
 * each on a cited source: a footprint the layout data lists as `throughPanel` is `through-panel` (or `open`, where the
 * entry says its fit is not settled), and a part listed by reference in `referenceFit` is judged nominally
 * (`reference-fit`) over the lip band only - net anywhere else.
 *
 * WHAT IS JUDGED, part by part, and each judgement is a finding (never a silent pass):
 * - each face's room: a main-board top-face body against the panel's inner face; a hung board's top-face body against
 *   the main board's underside; an underside body against the face below it - the back plate's lip within the lip
 *   band of a wall (which also covers a body reaching past the wall, over the rim), its centre face elsewhere;
 * - what lies under a pot body's plan, parts and lead tails both (a body on the board leaves no room: a collision);
 * - leads over another part's body on the other face of the same board, in z where the body's blocks are on record
 *   (G322 with its condition, review M4), with the owner's decisions applied by name (G322 - R38);
 * - the seated Seed: an underside part over its plan against its bottom-side parts, and its tallest part against the
 *   face below it, said plainly either way;
 * - a main-board underside part over a hung board, against that board and its parts (R42).
 *
 * THE HUNG BOARDS (R42): a part on a hung board's outline (panel frame) is judged in that board's frame - its plan moved
 * into the box's by the layout data's translation, its faces at the board's own z; where that z is open, the part is
 * `open` with the reason. A part on no described board (a parked part) is `unchecked`; a part whose height is open or absent is `open` ("height not on record", R38). Either
 * keeps the verdict from passing. Two parts in DIFFERENT options of one alternative are never fitted together and are
 * not judged against each other; two parts of one option are (review M1). Board hardware is `hardware`.
 *
 * UNDER THE BENCH PROFILE (h7 Seed bench board plan, Task 6; G333: a bench board, fitted to no enclosure) there is no
 * panel, lip or back plate, so NO FACE ROOM IS JUDGED and none is reported; `notJudged` names what was not, and the
 * run's check detail carries it, so the absence is never read as a pass. Pot bodies, leads over bodies and the Seed's
 * bottom-side parts are judged as under the box, in the bench board's frame (`./height-pairs.ts`). The enclosure
 * notions of the heights (`throughPanel`, `openFits`, `referenceFit`, `hungBoards`) must be empty, and the Seed record
 * must say which face it is on, or the check refuses (`requireProfileHeights`, `./height-rules.ts`). A STACKED board's
 * bench frame carries `faceLimits` (h7 Seed stack plan 4): then the room in front of each face IS judged, by
 * `./face-limits.ts`, and only the back plate and the rule's own excepted leads are named as not judged.
 *
 * `bun tools/pcb/height-check.ts <board-dir> [<board.kicad_pcb>] [--json]`
 */
import path from "node:path"
import type { GeometryPoint } from "./board-geometry.ts"
import { readBoardBodies } from "./board-bodies.ts"
import { loadPcbBoardConfig } from "./board-config.ts"
import { bodySpan, frameOf, heightFor, requireProfileHeights, toBoxPlan, type BoxProfile, type HeightRules, type MechanicalProfile, type PartHeight } from "./height-rules.ts"
import {
  clearance, floorUnder, fmt, leadOverBody, otherOption, overHungBoards, potFindings, seedFindings, type Checked, type HeightFinding,
} from "./height-pairs.ts"
import { faceLimitFindings, faceLimitsNotJudged } from "./face-limits.ts"
import type { LayoutVolume } from "./layout-data.ts"
import { layoutCheckInputs } from "./layout-check-inputs.ts"

export { fmt, floorUnder, type HeightFinding, type HeightStatus } from "./height-pairs.ts"

export interface HeightOptions {
  /** Each alternative as its options, each option its refs: parts in different options are never fitted together. */
  readonly related: readonly (readonly (readonly string[])[])[]
  /** The main board's outline on a panel. Absent for a single board. */
  readonly mainBoard?: readonly GeometryPoint[]
}

/**
 * The judgements the height check does not make under a profile, as its detail names them; the Seed's back plate only
 * on a board that carries a Seed (`board.seed`: its heights' `seed` record is not null), so the detail says only what is
 * true of the board.
 */
export function notJudged(profile: MechanicalProfile, board: { readonly seed: boolean }): readonly string[] {
  if (profile.kind === "box") return []
  const plate = board.seed ? ["the Seed against the back plate (no enclosure, G333)"] : []
  return profile.faceLimits === undefined ? ["face rooms (no enclosure, G333)", ...plate] : [...plate, ...faceLimitsNotJudged(profile.faceLimits)]
}

function faceRoom(c: Checked, rules: HeightRules, profile: BoxProfile): HeightFinding {
  const box = { ...profile.enclosure, ...profile.frame }
  const { body, height, frame } = c
  const span = bodySpan(body.side, height, frame)
  const onHung = frame.board !== "main"
  const board = onHung ? `the ${frame.board.toUpperCase()} hung board` : "the main board"
  if (body.side === "top") {
    const ceiling = onHung ? { z: box.undersideZ, name: "the main board's underside" } : { z: box.panelZ, name: "the panel's inner face" }
    const region = onHung ? `top face of ${board}, to the main board's underside` : "top face, to the panel's inner face"
    const through = onHung ? undefined : rules.throughPanel.find((t) => t.footprint === body.fpid)
    const what = `${fmt(height.above)} above its face (${board}'s top face at z ${fmt(frame.zTop)}), to z ${fmt(span.zMax)} (${height.source})`
    if (through?.open !== undefined) return { ref: body.ref, region, status: "open", detail: `${what}; it passes the panel by design (${through.source}), but its fit is not settled: ${through.open}` }
    if (through !== undefined) return { ref: body.ref, region, status: "through-panel", detail: `${what}; it passes or seats on the panel by design (${through.source})` }
    const gap = ceiling.z - span.zMax
    const status = gap >= box.tolerance ? "fits" : "exceeds"
    const question = status === "exceeds" ? rules.openFits.find((o) => o.footprint === body.fpid) : undefined
    return {
      ref: body.ref, region, status,
      detail: `${what}; ${ceiling.name} is at z ${fmt(ceiling.z)}, ${fmt(ceiling.z - box.tolerance)} net of the ${fmt(box.tolerance)} tolerance: ${gap >= 0 ? clearance(gap, box) : `${fmt(-gap)} past it nominal`}${question === undefined ? "" : `. Its fit is the owner's to settle, not this check's: ${question.open}`}`,
    }
  }
  const floor = floorUnder(c.plan.flat(), box)
  const gap = span.zMin - floor.z
  const what = `${fmt(height.above)} below ${board}'s underside at z ${fmt(frame.zUnderside)}, to z ${fmt(span.zMin)} (${height.source}); ${floor.name} is at z ${fmt(floor.z)}`
  const region = `underside${onHung ? ` of ${board}` : ""}, over ${floor.name}`
  const reference = floor.z === box.lipTopZ ? rules.referenceFit.find((r) => r.footprint === body.fpid && r.refs.includes(body.ref)) : undefined
  if (reference !== undefined) {
    return { ref: body.ref, region, status: gap >= 0 ? "reference-fit" : "exceeds", detail: `${what}: ${gap >= 0 ? clearance(gap, box) : `${fmt(-gap)} into it`}; judged nominally, on the reference fit (${reference.source})` }
  }
  return { ref: body.ref, region, status: gap >= box.tolerance ? "fits" : "exceeds", detail: `${what}: ${gap >= 0 ? clearance(gap, box) : `${fmt(-gap)} into it nominal`}` }
}

function bbox(rings: readonly (readonly GeometryPoint[])[]): { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number } {
  const pts = rings.flat()
  return { xMin: Math.min(...pts.map((p) => p.x)), xMax: Math.max(...pts.map((p) => p.x)), yMin: Math.min(...pts.map((p) => p.y)), yMax: Math.max(...pts.map((p) => p.y)) }
}

const near = (a: Checked, b: Checked): boolean => {
  const p = bbox(a.body.courtyard)
  const q = bbox(b.body.courtyard)
  return a.frame.board === b.frame.board && p.xMin <= q.xMax && q.xMin <= p.xMax && p.yMin <= q.yMax && q.yMin <= p.yMax
}

/** Every height finding on the board; see the module comment for what each is. */
export function heightsFit(boardPath: string, rules: HeightRules, profile: MechanicalProfile, volumes: readonly LayoutVolume[], options: HeightOptions): HeightFinding[] {
  requireProfileHeights(rules, profile, "heights")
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
    const frame = frameOf(body, rules, profile, options.mainBoard)
    if (frame === undefined) {
      out.push({ ref: body.ref, region: "off every described board", status: "unchecked", detail: `at (${fmt(body.x)}, ${fmt(body.y)}), on neither the main board nor a hung board the layout data describes: no z frame to judge it in` })
      continue
    }
    if ("open" in frame) {
      out.push({ ref: body.ref, region: `on the ${frame.board.toUpperCase()} hung board`, status: "open", detail: `its board's z is not on record: ${frame.open}` })
      continue
    }
    if (body.courtyard.length === 0) {
      out.push({ ref: body.ref, region: "its own plan", status: "unchecked", detail: `${body.fpid} has no courtyard on its face, so its body plan is unknown` })
      continue
    }
    const c: Checked = { body, height, frame, plan: body.courtyard.map((ring) => ring.map((p) => toBoxPlan(p, frame))) }
    checked.push(c)
    if (profile.kind === "box") out.push(faceRoom(c, rules, profile))
  }
  for (const pot of checked) out.push(...potFindings(pot, checked.filter((c) => near(c, pot)), rules, profile, options.related))
  for (const lead of checked) {
    for (const body of checked) {
      if (lead.body.side === body.body.side || otherOption(options.related, lead.body.ref, body.body.ref) || !near(lead, body)) continue
      const finding = leadOverBody(lead, body, rules, profile)
      if (finding !== undefined) out.push(finding)
    }
  }
  if (profile.kind === "bench" && profile.faceLimits !== undefined) out.push(...faceLimitFindings(checked, profile.faceLimits, profile.fittedFace))
  out.push(...seedFindings(checked, rules, profile, volumes))
  out.push(...overHungBoards(checked, rules, profile))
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
  const findings = heightsFit(board, inputs.rules, inputs.profile, inputs.data.volumes, { related: inputs.related, ...(inputs.mainBoard !== undefined ? { mainBoard: inputs.mainBoard } : {}) })
  if (rest.includes("--json")) console.log(JSON.stringify(findings, null, 2))
  else for (const f of findings.filter((x) => x.status !== "fits")) console.log(`  ${f.status.toUpperCase()} ${f.ref} (${f.region}): ${f.detail}`)
  const verdict = heightVerdict(findings)
  const skipped = notJudged(inputs.profile, { seed: inputs.rules.seed !== null })
  console.log(`heights: ${verdict} (${findings.length} finding(s); ${findings.filter((f) => f.status === "fits").length} fit)${skipped.length > 0 ? `; not judged: ${skipped.join("; ")}` : ""}`)
  process.exit(verdict === "pass" ? 0 : 1)
}
