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
 * A part whose plan meets a volume and whose height is open is `open` (refused, R38); a part off a panel's main board
 * is `unchecked`, since the volumes are in the main board's frame. Neither is ever a pass. Board hardware is skipped:
 * a drilled hole or a tab has no body.
 *
 * `bun tools/pcb/volume-check.ts <board-dir> [<board.kicad_pcb>]`
 */
import path from "node:path"
import type { GeometryPoint } from "./board-geometry.ts"
import { readBoardBodies } from "./board-bodies.ts"
import { loadPcbBoardConfig } from "./board-config.ts"
import { fmt } from "./height-check.ts"
import { bodySpan, heightFor, type BoxRules, type HeightRules } from "./height-rules.ts"
import type { LayoutVolume } from "./layout-data.ts"
import { layoutCheckInputs } from "./layout-check-inputs.ts"
import { EPS, onBoundary, ringsOverlap, strictlyInside } from "./plan-geometry.ts"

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

/** Every part body that enters a volume it is not permitted in, every open height that meets one, every part unchecked. */
export function volumesClear(boardPath: string, volumes: readonly LayoutVolume[], rules: HeightRules, box: BoxRules, options: VolumeOptions): VolumeFinding[] {
  const out: VolumeFinding[] = []
  for (const body of readBoardBodies(boardPath)) {
    if (body.boardOnly) continue
    const meets = volumes.filter((v) => !v.permits.includes(body.ref) && ringsOverlap(body.courtyard, [v.polygon]))
    const main = options.mainBoard
    if (main !== undefined && !strictlyInside(body, main) && !onBoundary(body, main)) {
      out.push({ ref: body.ref, volume: "(none: off the main board)", status: "unchecked", detail: `at (${fmt(body.x)}, ${fmt(body.y)}), not on the panel's main board, whose frame the volumes are in; this check does not judge it` })
      continue
    }
    if (body.courtyard.length === 0) {
      out.push({ ref: body.ref, volume: "(none: no courtyard)", status: "unchecked", detail: `${body.fpid} has no courtyard on its face, so its body plan is unknown` })
      continue
    }
    if (meets.length === 0) continue
    let span: { readonly zMin: number; readonly zMax: number }
    try {
      span = bodySpan(body.side, heightFor(rules, body.fpid), box)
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
  const findings = volumesClear(board, inputs.data.volumes, inputs.rules, inputs.box, inputs.mainBoard !== undefined ? { mainBoard: inputs.mainBoard } : {})
  for (const f of findings) console.log(`  ${f.status.toUpperCase()} ${f.ref} / ${f.volume}: ${f.detail}`)
  const verdict = volumeVerdict(findings)
  console.log(`volumes: ${verdict} (${inputs.data.volumes.length} volume(s): ${inputs.data.volumes.map((v) => v.name).join(", ")})`)
  process.exit(verdict === "pass" ? 0 : 1)
}
