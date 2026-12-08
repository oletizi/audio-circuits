/**
 * NO PART BODY INSIDE A MECHANICAL VOLUME (plan 2 Task 9): a part's body is its courtyard in plan between its face and
 * its height (`./height-rules.ts`, `bodySpan`), and it intersects a volume when the plans share area AND the z spans
 * overlap by more than a touch. A volume's `permits` names the parts it admits. Copper is not looked at: copper
 * conflicts are the keep-outs' and DRC's.
 *
 * The volumes are the board's layout data's (`./layout-data.ts`). On the h7 Seed prototype that is the footswitch
 * collars and the Seed's own volumes at the owner's pose, and NOT the Seed's USB plug (controller ruling R35: G325
 * removes the plug from the checks; circuits/h7-seed-prototype/layout/layout-data.ts leaves it out). There is no module
 * outline (R36): the Seed's volumes stand where it was.
 *
 * A part whose plan meets a volume and whose height is open is `open` (refused, R38). A part on a hung board is judged
 * in that board's frame (R42: its plan moved into the box's, its faces at the board's own z); a part on no described
 * board is `unchecked`. Neither `open` nor `unchecked` is ever a pass. Lead tails are not judged (review M7). Board hardware is skipped:
 * a drilled hole or a tab has no body.
 *
 * Under the bench profile (h7 Seed bench board plan, Task 6) every volume is judged exactly as under the box, in the
 * bench board's frame (its top face at z 0, its underside one thickness below); the heights' enclosure notions must be
 * empty there (`requireProfileHeights`, `./height-rules.ts`), so there is no hung board to judge.
 *
 * `bun tools/pcb/volume-check.ts <board-dir> [<board.kicad_pcb>]`
 */
import path from "node:path"
import type { GeometryPoint } from "./board-geometry.ts"
import { readBoardBodies } from "./board-bodies.ts"
import { loadPcbBoardConfig } from "./board-config.ts"
import { fmt } from "./height-check.ts"
import { bodySpan, frameOf, heightFor, isOpen, requireProfileHeights, toBoxPlan, type HeightRules, type MechanicalProfile } from "./height-rules.ts"
import type { LayoutVolume } from "./layout-data.ts"
import { layoutCheckInputs } from "./layout-check-inputs.ts"
import { EPS, ringsOverlap } from "./plan-geometry.ts"

export interface VolumeFinding {
  readonly ref: string
  readonly volume: string
  readonly status: "intersects" | "open" | "unchecked"
  readonly detail: string
}

export interface VolumeOptions {
  /** The main board's outline on a panel; the volumes are in its frame. Absent for a single board. */
  readonly mainBoard?: readonly GeometryPoint[]
}

const extent = (pts: readonly GeometryPoint[]): { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number } => ({
  xMin: Math.min(...pts.map((p) => p.x)), xMax: Math.max(...pts.map((p) => p.x)), yMin: Math.min(...pts.map((p) => p.y)), yMax: Math.max(...pts.map((p) => p.y)),
})

/**
 * Each hung board's own body - its outline in the box's plan, between its underside and its top face (R42) - against
 * every volume (Task 9b review I1). A hung board is not a part and no volume permits it. The plan overlap is printed as
 * the overlap of the two outlines' bounding boxes, which is exact for the rectangles h7 has.
 */
function hungBoardBodies(volumes: readonly LayoutVolume[], rules: HeightRules): readonly VolumeFinding[] {
  const out: VolumeFinding[] = []
  for (const hung of rules.hungBoards) {
    const plan = hung.outline.map((p) => ({ x: p.x - hung.dx, y: p.y - hung.dy }))
    if (isOpen(hung.zTop)) {
      for (const v of volumes) {
        if (ringsOverlap([plan], [v.polygon])) out.push({ ref: `${hung.name.toUpperCase()} hung board`, volume: v.name, status: "open", detail: `its plan meets ${v.name}, and its z is not on record: ${hung.zTop.open}` })
      }
      continue
    }
    const span = { zMin: hung.zTop - hung.thickness, zMax: hung.zTop }
    const a = extent(plan)
    for (const v of volumes) {
      const overlap = Math.min(span.zMax, v.zMax) - Math.max(span.zMin, v.zMin)
      if (overlap <= EPS || !ringsOverlap([plan], [v.polygon])) continue
      const b = extent(v.polygon)
      const w = Math.min(a.xMax, b.xMax) - Math.max(a.xMin, b.xMin)
      const h = Math.min(a.yMax, b.yMax) - Math.max(a.yMin, b.yMin)
      out.push({
        ref: `${hung.name.toUpperCase()} hung board`, volume: v.name, status: "intersects",
        detail: `the ${hung.name.toUpperCase()} hung board itself (x ${fmt(a.xMin)}..${fmt(a.xMax)}, y ${fmt(a.yMin)}..${fmt(a.yMax)} in the box's plan; z ${fmt(span.zMin)} to ${fmt(span.zMax)}, ${hung.source}) enters ${v.name} (x ${fmt(b.xMin)}..${fmt(b.xMax)}, y ${fmt(b.yMin)}..${fmt(b.yMax)}, z ${fmt(v.zMin)} to ${fmt(v.zMax)}; ${v.source}): ${w.toFixed(2)} x ${h.toFixed(2)} in plan, ${fmt(overlap)} in z`,
      })
    }
  }
  return out
}

/** Every part body that enters a volume it is not permitted in, every open height that meets one, every part unchecked. */
export function volumesClear(boardPath: string, volumes: readonly LayoutVolume[], rules: HeightRules, profile: MechanicalProfile, options: VolumeOptions): VolumeFinding[] {
  requireProfileHeights(rules, profile, "heights")
  const out: VolumeFinding[] = []
  for (const body of readBoardBodies(boardPath)) {
    if (body.boardOnly) continue
    const frame = frameOf(body, rules, profile, options.mainBoard)
    if (frame === undefined) {
      out.push({ ref: body.ref, volume: "(none: off every described board)", status: "unchecked", detail: `at (${fmt(body.x)}, ${fmt(body.y)}), on neither the main board nor a hung board the layout data describes, so it has no place in the volumes' frame; this check does not judge it` })
      continue
    }
    if (body.courtyard.length === 0) {
      out.push({ ref: body.ref, volume: "(none: no courtyard)", status: "unchecked", detail: `${body.fpid} has no courtyard on its face, so its body plan is unknown` })
      continue
    }
    const plan = body.courtyard.map((ring) => ring.map((p) => toBoxPlan(p, frame)))
    const meets = volumes.filter((v) => !v.permits.includes(body.ref) && ringsOverlap(plan, [v.polygon]))
    if (meets.length === 0) continue
    if ("open" in frame) {
      for (const v of meets) out.push({ ref: body.ref, volume: v.name, status: "open", detail: `its plan meets ${v.name}, and its board's z is not on record (the ${frame.board.toUpperCase()} hung board): ${frame.open}` })
      continue
    }
    let span: { readonly zMin: number; readonly zMax: number }
    try {
      span = bodySpan(body.side, heightFor(rules, body.fpid), frame)
    } catch (error) {
      for (const v of meets) out.push({ ref: body.ref, volume: v.name, status: "open", detail: `its plan meets ${v.name}, and ${error instanceof Error ? error.message : String(error)}` })
      continue
    }
    for (const v of meets) {
      const overlap = Math.min(span.zMax, v.zMax) - Math.max(span.zMin, v.zMin)
      if (overlap <= EPS) continue
      out.push({
        ref: body.ref, volume: v.name, status: "intersects",
        detail: `${body.ref}'s body, z ${fmt(span.zMin)} to ${fmt(span.zMax)} on the ${body.side} face (${fmt(span.zMax - span.zMin)} tall), enters ${v.name}, z ${fmt(v.zMin)} to ${fmt(v.zMax)}, by ${fmt(overlap)}; the volume permits ${v.permits.length === 0 ? "nothing" : v.permits.join(", ")} (${v.source})`,
      })
    }
  }
  out.push(...hungBoardBodies(volumes, rules))
  return out
}

/** `fail` on any intersection; `refused` while any height is open or any part unchecked; else `pass`. */
export function volumeVerdict(findings: readonly VolumeFinding[]): "pass" | "fail" | "refused" {
  if (findings.some((f) => f.status === "intersects")) return "fail"
  if (findings.length > 0) return "refused"
  return "pass"
}

if (import.meta.main) {
  const [dir, boardArg] = process.argv.slice(2)
  if (dir === undefined) {
    console.error("usage: bun tools/pcb/volume-check.ts <board-dir> [<board.kicad_pcb>]")
    process.exit(2)
  }
  const config = loadPcbBoardConfig(path.resolve(dir))
  const inputs = await layoutCheckInputs(config)
  const board = boardArg ?? path.join(config.dir, `${config.basename}.kicad_pcb`)
  const findings = volumesClear(board, inputs.data.volumes, inputs.rules, inputs.profile, inputs.mainBoard !== undefined ? { mainBoard: inputs.mainBoard } : {})
  for (const f of findings) console.log(`  ${f.status.toUpperCase()} ${f.ref} / ${f.volume}: ${f.detail}`)
  const verdict = volumeVerdict(findings)
  console.log(`volumes: ${verdict} (${inputs.data.volumes.length} volume(s): ${inputs.data.volumes.map((v) => v.name).join(", ")})`)
  process.exit(verdict === "pass" ? 0 : 1)
}
