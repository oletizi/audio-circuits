/**
 * THE SNAP-OFF PANEL'S LAYOUT DATA (plan 2 Task 6d, CR-SEED-PANEL): the box-to-panel transform of each hung board,
 * the tabs against PCBWay's published rules, and the merged outline.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { FSW1_OUTLINE, MAIN_OUTLINE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import {
  HUNG_BOARD_TRANSFORM, HUNG_PANEL_OUTLINE, MOUSE_BITE_FOOTPRINT, MOUSE_BITES, PANEL_GAP, PANEL_OUTLINE, PANEL_SLOTS, PANEL_TABS,
  poseToPanel, toBox, toPanel,
} from "../../circuits/h7-seed-prototype/layout/panel.ts"
import { H7_SEED_PROTOTYPE_LIBRARY } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import { RULE_MINIMUMS } from "../../tools/pcb/fab-standard.ts"

describe("the box-to-panel transform", () => {
  test("a known point: FSW1's axis, box (25.5, 77), lies at panel (25.5, 93.76), and maps back", () => {
    // Main front edge y 85.66 + gap 1.6 = 87.26 is where the hung board's rear edge (box y 70.5) lands: dy 16.76.
    expect(HUNG_BOARD_TRANSFORM.fsw1).toMatchObject({ rotation: 0, dx: 0, dy: 16.76 })
    expect(toPanel("fsw1", { x: 25.5, y: 77 })).toEqual({ x: 25.5, y: 93.76 })
    expect(toBox("fsw1", { x: 25.5, y: 93.76 })).toEqual({ x: 25.5, y: 77 })
    expect(toBox("fsw2", toPanel("fsw2", { x: 87.16, y: 77 }))).toEqual({ x: 87.16, y: 77 })
  })
  test("a pose is moved and neither turned nor flipped", () => {
    const pose = { ref: "SW7", x: 23.25, y: 80.25, rotation: 90 as const, side: "top" as const }
    expect(poseToPanel("fsw1", pose)).toEqual({ ...pose, y: 97.01 })
  })
  test("each hung board's outline is its box outline moved, not resized", () => {
    expect(HUNG_PANEL_OUTLINE.fsw1).toEqual(FSW1_OUTLINE.map((p) => ({ x: p.x, y: Math.round((p.y + 16.76) * 1e4) / 1e4 })))
  })
})

describe("the tabs, against PCBWay's published panel rules", () => {
  test("two tabs per hung board, each at least 2 wide, spanning exactly the 1.6 gap", () => {
    expect(PANEL_TABS.map((t) => t.ref)).toEqual(["MB1", "MB2", "MB3", "MB4"])
    for (const t of PANEL_TABS) {
      expect(t.xMax - t.xMin).toBeGreaterThanOrEqual(2)
      expect(Math.round((t.yHung - t.yMain) * 1e4) / 1e4).toBe(PANEL_GAP.value)
      const hung = HUNG_PANEL_OUTLINE[t.board].map((p) => p.x)
      expect(t.xMin > Math.min(...hung) && t.xMax < Math.max(...hung)).toBe(true)
    }
  })
  test("the mouse-bite footprint: five holes Ø0.55..0.6 on each break line, >= 0.35 apart (PCBWay) and >= the fab standard's hole-to-hole, inside the tab", () => {
    const text = fs.readFileSync(path.join(H7_SEED_PROTOTYPE_LIBRARY, `${MOUSE_BITE_FOOTPRINT}.kicad_mod`), "utf8")
    const root = parseSexpr(text)
    expect(root.atoms[0]).toBe(MOUSE_BITE_FOOTPRINT)
    expect([...(child(root, "attr")?.atoms ?? [])].sort()).toEqual(["board_only", "exclude_from_bom", "exclude_from_pos_files"])
    const pads = children(root, "pad").map((p) => ({
      kind: p.atoms[1], x: Number(child(p, "at")?.atoms[0]), y: Number(child(p, "at")?.atoms[1]), drill: Number(child(p, "drill")?.atoms[0]),
    }))
    expect(new Set(pads.map((p) => p.kind))).toEqual(new Set(["np_thru_hole"]))
    const rows = [...new Set(pads.map((p) => p.y))].sort((a, b) => a - b)
    expect(rows).toEqual([-PANEL_GAP.value / 2, PANEL_GAP.value / 2])
    const tab = PANEL_TABS[0]
    if (tab === undefined) throw new Error("no tab")
    for (const y of rows) {
      const row = pads.filter((p) => p.y === y).sort((a, b) => a.x - b.x)
      expect(row.length).toBe(5)
      for (const p of row) {
        expect(p.drill).toBeGreaterThanOrEqual(0.55)
        expect(p.drill).toBeLessThanOrEqual(0.6)
        expect(Math.abs(p.x) + p.drill / 2).toBeLessThan((tab.xMax - tab.xMin) / 2)
      }
      row.slice(1).forEach((p, i) => expect(p.x - (row[i]?.x ?? 0) - p.drill).toBeGreaterThan(Math.max(0.35, RULE_MINIMUMS.min_hole_to_hole)))
    }
  })
  test("each mouse bite sits at its tab's centre, its rows on the two break lines", () => {
    for (const [i, t] of PANEL_TABS.entries()) {
      expect(MOUSE_BITES[i]).toEqual({ ref: t.ref, x: (t.xMin + t.xMax) / 2, y: Math.round(((t.yMain + t.yHung) / 2) * 1e4) / 1e4 })
    }
  })
})

test("the standoff hole footprint is pt2399-core's washer-courtyard hole, byte for byte (pcbway-fab-rules.md:36)", () => {
  // tests/pcb/mounting-hardware.test.ts derives pt2399-core's copy from KiCad's stock MountingHole_3.2mm_M3 and the
  // washer part; holding this copy equal to it carries that derivation over rather than writing a second one.
  const name = "MountingHole_3.2mm_M3_Washer7.0mm.kicad_mod"
  const repo = path.resolve(import.meta.dir, "../..")
  expect(fs.readFileSync(path.join(H7_SEED_PROTOTYPE_LIBRARY, name), "utf8"))
    .toBe(fs.readFileSync(path.join(repo, "circuits/pt2399-core/pt2399-core.pretty", name), "utf8"))
})

describe("the merged outline", () => {
  test("one closed ring holding the main outline's every vertex off the front edge, and each hung board's four corners", () => {
    const first = PANEL_OUTLINE[0]
    expect(first).toEqual(PANEL_OUTLINE[PANEL_OUTLINE.length - 1])
    const key = (p: { x: number; y: number }): string => `${p.x},${p.y}`
    const ring = new Set(PANEL_OUTLINE.map(key))
    for (const p of MAIN_OUTLINE) expect(ring.has(key(p))).toBe(true)
    for (const b of ["fsw1", "fsw2"] as const) for (const p of HUNG_PANEL_OUTLINE[b]) expect(ring.has(key(p))).toBe(true)
    // 32 main vertices, 8 per hung-board detour
    expect(PANEL_OUTLINE.length - 1).toBe(MAIN_OUTLINE.length - 1 + 16)
  })
  test("the ring does not cross itself, and each slot is the gap between one hung board's two tabs", () => {
    const pts = PANEL_OUTLINE
    const segs = pts.slice(0, -1).map((p, i) => [p, pts[i + 1] ?? p] as const)
    const cross = (a: readonly [{ x: number; y: number }, { x: number; y: number }], b: typeof a): boolean => {
      const d = (p: { x: number; y: number }, q: { x: number; y: number }, r: { x: number; y: number }) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
      return d(a[0], a[1], b[0]) * d(a[0], a[1], b[1]) < 0 && d(b[0], b[1], a[0]) * d(b[0], b[1], a[1]) < 0
    }
    const hits: number[][] = []
    segs.forEach((a, i) => segs.forEach((b, j) => { if (j > i + 1 && cross(a, b)) hits.push([i, j]) }))
    expect(hits).toEqual([])
    expect(PANEL_SLOTS.map((s) => s.name)).toEqual(["FSW1 tab slot", "FSW2 tab slot"])
    const [mb1, mb2] = PANEL_TABS
    expect(PANEL_SLOTS[0]?.polygon).toEqual([
      { x: mb1?.xMax, y: 85.66 }, { x: mb2?.xMin, y: 85.66 }, { x: mb2?.xMin, y: 87.26 }, { x: mb1?.xMax, y: 87.26 }, { x: mb1?.xMax, y: 85.66 },
    ])
  })
})
