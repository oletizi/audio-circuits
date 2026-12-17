/**
 * THE ANCHORS ON THE SIX COMMITTED MODULE BOARDS (plan 4 Task 4): what `make pcb-geometry` wrote, read back off each
 * `.kicad_pcb`. Every header pad, turned into the stack frame, is on the frame's point for its pin (to 0.01); both header
 * parts are locked; the four holes are where the frame puts them; the outline is 108 wide and the board's own depth (G358). The unit tier
 * (`tests/circuits/h7-seed-stack-anchors.test.ts`) holds the poses themselves; this holds the boards to them.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { BUS_HEADER_PARTS } from "../../circuits/h7-seed-stack/bus.ts"
import { MODULE_FACING, partPinStackPoint, stackOutline, standoffHoles } from "../../circuits/h7-seed-stack/layout/anchors.ts"
import { toStackFrame } from "../../circuits/h7-seed-stack/layout/frame.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { MODULE_DEPTHS } from "../../circuits/h7-seed-stack/layout/board-geometry.ts"
import { placedPads } from "../../tools/pcb/board-outline.ts"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"

const boardFile = (board: LaidOutBoard): string => {
  const name = `h7-seed-stack-${board.replace("_", "-")}`
  return path.resolve(import.meta.dir, `../../drafted/h7-seed-stack/${name}/${name}.kicad_pcb`)
}

const FRAME = stackOutline()

for (const board of LAID_OUT_BOARDS) {
  describe(`the ${board} board's anchors`, () => {
    const text = fs.readFileSync(boardFile(board), "utf8")
    const root = parseSexpr(text)
    const footprint = (ref: string) => children(root, "footprint").find((f) => f.nodes.some((n) => n.name === "property" && n.atoms[0] === "Reference" && n.atoms[1] === ref))

    test("every header pad is on the frame's point for its pin, to 0.01, and both parts are locked", () => {
      const pads = placedPads(text, boardFile(board))
      for (const [i, ref] of (["J38", "J39"] as const).entries()) {
        const fp = footprint(ref)
        expect(fp === undefined ? undefined : fp.atoms.includes("locked") || child(fp, "locked")?.atoms[0] === "yes").toBe(true)
        const own = pads.filter((p) => p.ref === ref)
        expect(own.length).toBe(2 * BUS_HEADER_PARTS[i].columns)
        for (const p of own) {
          const at = toStackFrame({ x: (p.box.x0 + p.box.x1) / 2, y: (p.box.y0 + p.box.y1) / 2 }, FRAME, MODULE_FACING)
          const want = partPinStackPoint(i + 1, Number(p.pad))
          expect({ pin: `${ref}.${p.pad}`, off: Math.hypot(at.x - want.x, at.y - want.y) < 0.01 }).toEqual({ pin: `${ref}.${p.pad}`, off: true })
        }
      }
    })

    test("the four standoff holes are where the frame puts them", () => {
      for (const h of standoffHoles()) {
        const at = child(footprint(h.ref) ?? { name: "", atoms: [], nodes: [] }, "at")?.atoms.map(Number) ?? []
        const p = toStackFrame({ x: at[0] ?? NaN, y: at[1] ?? NaN }, FRAME, MODULE_FACING)
        expect([h.ref, Math.abs(p.x - h.at.x) < 0.01 && Math.abs(p.y - h.at.y) < 0.01]).toEqual([h.ref, true])
      }
    })

    test("the outline is 108 wide and the board's own depth (G358)", () => {
      const polys = children(root, "gr_poly").filter((g) => child(g, "layer")?.atoms[0] === "Edge.Cuts")
      expect(polys.length).toBe(1)
      const pts = children(child(polys[0] ?? { name: "", atoms: [], nodes: [] }, "pts") ?? { name: "", atoms: [], nodes: [] }, "xy").map((n) => n.atoms.map(Number))
      const xs = pts.map((p) => p[0] ?? NaN)
      const ys = pts.map((p) => p[1] ?? NaN)
      expect([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]).toEqual([0, FRAME.width, 0, MODULE_DEPTHS[board]])
    })
  })
}
