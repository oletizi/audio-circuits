/**
 * THE h7 SEED PROTOTYPE'S BOARDS WITH THEIR FIXED GEOMETRY WRITTEN (plan 2, Task 6, as amended: the owner places the
 * Seed). These read the COMMITTED boards, written by `make -C circuits/h7-seed-prototype/pcb/<board> pcb-geometry`
 * from `circuits/h7-seed-prototype/layout/board-geometry.ts`:
 * - the outline is the declared polygon and the board's only outline: no footprint carries Edge.Cuts of its own, and
 *   KiCad's DRC finds no malformed outline;
 * - every anchor is at its pose, locked; every keep-out is a rule area, and nothing else is;
 * - the main board is handed off: every other footprint parked off the board, unlocked, J1 and J2 first, as a pair;
 * - the step is idempotent, and a changed anchor moves only that part.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { child, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { BOARD_GEOMETRY_SOURCE } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { BOARD_HOLES, BOARD_KEEPOUTS, FIXED_VOLUMES, seedVolumes } from "../../circuits/h7-seed-prototype/layout/clearances.ts"
import { HUNG_BOARD_ANCHORS } from "../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { FSW1_OUTLINE, FSW2_OUTLINE, MAIN_OUTLINE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import { placeLocal } from "../../circuits/h7-seed-prototype/layout/pose.ts"
import { socketPoses } from "../../circuits/h7-seed-prototype/layout/seed.ts"
import { boardPath, loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { placedCourtyards } from "../../tools/pcb/board-outline.ts"
import { edgeCutsShapes, footprintEdgeCuts, openRing, sameRing } from "../../tools/pcb/edge-cuts.ts"
import { anchorMismatches, writtenPoses } from "../../tools/pcb/place-anchors.ts"
import { RULE_AREA_PREFIX } from "../../tools/pcb/place-keepouts.ts"
import { writeBoardGeometry } from "../../tools/pcb/pcb-geometry.ts"

const PCB = path.resolve(import.meta.dir, "../../circuits/h7-seed-prototype/pcb")
const BOARDS = { main: MAIN_OUTLINE, fsw1: FSW1_OUTLINE, fsw2: FSW2_OUTLINE } as const
const boardOf = (name: keyof typeof BOARDS): string => boardPath(loadPcbBoardConfig(path.join(PCB, name)))
const textOf = (name: keyof typeof BOARDS): string => fs.readFileSync(boardOf(name), "utf8")

/** Every rule area on a board: its name, layers, keep-out flags and polygon. */
function ruleAreas(text: string) {
  return parseSexpr(text).nodes.filter((n) => n.name === "zone" && child(n, "keepout") !== undefined).map((z) => {
    const keepout = child(z, "keepout")
    const flag = (k: string): string | undefined => (keepout === undefined ? undefined : child(keepout, k)?.atoms[0])
    const pts = child(child(z, "polygon") ?? z, "pts")?.nodes.filter((n) => n.name === "xy").map((n) => ({ x: Number(n.atoms[0]), y: Number(n.atoms[1]) })) ?? []
    return {
      name: child(z, "name")?.atoms[0] ?? "",
      layers: child(z, "layers")?.atoms ?? [],
      flags: { tracks: flag("tracks"), vias: flag("vias"), pads: flag("pads"), copperpour: flag("copperpour"), footprints: flag("footprints") },
      pts,
    }
  })
}

for (const name of ["main", "fsw1", "fsw2"] as const) describe(`the ${name} board's fixed geometry`, () => {
  const geometry = BOARD_GEOMETRY_SOURCE[name]

  test("exactly one closed Edge.Cuts outline, equal to the declared polygon; the only other cuts are the declared holes", () => {
    const text = textOf(name)
    const shapes = edgeCutsShapes(text, name)
    const polys = shapes.filter((s) => s.kind === "poly")
    expect(polys.length).toBe(1)
    const poly = polys[0]
    if (poly === undefined || poly.kind !== "poly") throw new Error("no outline polygon")
    expect(sameRing(poly.points, openRing(BOARDS[name], name), 1e-4)).toBe(true)
    const circles = shapes.flatMap((s) => (s.kind === "circle" ? [{ x: s.center.x, y: s.center.y, d: Math.round(2 * s.radius * 1e4) / 1e4 }] : []))
    expect(circles.sort((a, b) => a.x - b.x || a.y - b.y)).toEqual(geometry.holes.map((h) => ({ x: h.x, y: h.y, d: h.diameter })).sort((a, b) => a.x - b.x || a.y - b.y))
    expect(shapes.filter((s) => s.kind !== "poly" && s.kind !== "circle")).toEqual([])
    expect(footprintEdgeCuts(text)).toEqual([])
  })

  test("every anchor is at its pose, on its side, locked", () => {
    expect(geometry.anchors.length).toBeGreaterThan(0)
    expect(anchorMismatches(textOf(name), name, geometry.anchors)).toEqual([])
  })

  test("only BOARD_KEEPOUTS become rule areas, each forbidding exactly what it names on its layers; no volume is one", () => {
    const areas = ruleAreas(textOf(name))
    expect(areas.map((a) => a.name).sort()).toEqual(geometry.keepouts.map((k) => `${RULE_AREA_PREFIX}${k.name}`).sort())
    for (const k of geometry.keepouts) {
      const area = areas.find((a) => a.name === `${RULE_AREA_PREFIX}${k.name}`)
      expect(area?.layers).toEqual(["F.Cu", "B.Cu"])
      expect(area?.flags).toEqual({ tracks: "not_allowed", vias: "not_allowed", pads: "not_allowed", copperpour: "not_allowed", footprints: "not_allowed" })
      expect(sameRing(area?.pts ?? [], openRing(k.polygon, k.name), 1e-4)).toBe(true)
    }
    const volumeNames = [...FIXED_VOLUMES, ...seedVolumes({ x: 50, y: 30, rotation: 0, side: "bottom" })].map((v) => v.name)
    expect(areas.filter((a) => volumeNames.some((v) => a.name.includes(v)))).toEqual([])
  })

  test("every footprint that is not anchored is parked off the board, unlocked, and the parked bodies do not overlap", () => {
    const text = textOf(name)
    const anchored = new Set(geometry.anchors.map((a) => a.ref))
    const right = Math.max(...BOARDS[name].map((p) => p.x))
    const parked = placedCourtyards(text, name).filter((c) => !anchored.has(c.ref))
    for (const c of parked) expect({ ref: c.ref, off: c.box.x0 > right }).toEqual({ ref: c.ref, off: true })
    for (const p of writtenPoses(text, name).filter((p) => !anchored.has(p.ref))) expect({ ref: p.ref, locked: p.locked }).toEqual({ ref: p.ref, locked: false })
    const overlaps: string[] = []
    parked.forEach((a, i) => parked.slice(i + 1).forEach((b) => {
      if (a.box.x0 < b.box.x1 && b.box.x0 < a.box.x1 && a.box.y0 < b.box.y1 && b.box.y0 < a.box.y1) overlaps.push(`${a.ref}/${b.ref}`)
    }))
    expect(overlaps).toEqual([])
  })
})

describe("the main board's hand-off", () => {
  test("J1 and J2 are at the front of the parked block, on the underside, as a valid pair", () => {
    const text = textOf("main")
    const poses = writtenPoses(text, "main")
    const j1 = poses.find((p) => p.ref === "J1")
    const j2 = poses.find((p) => p.ref === "J2")
    if (j1 === undefined || j2 === undefined) throw new Error("J1 or J2 is not on the main board")
    expect([j1.side, j2.side, j1.locked, j2.locked]).toEqual(["bottom", "bottom", false, false])
    if (j1.rotation !== 270) throw new Error(`J1 parked at ${j1.rotation}, not 270`)
    const pair = socketPoses({ x: j1.x, y: j1.y, rotation: j1.rotation, side: j1.side })
    expect({ x: j2.x, y: j2.y, rotation: j2.rotation }).toEqual({ x: pair.J2.x, y: pair.J2.y, rotation: pair.J2.rotation })
    // first in the block: no parked part starts above or left of the pair's row
    const courts = placedCourtyards(text, "main")
    const pairBox = courts.filter((c) => c.ref === "J1" || c.ref === "J2")
    const top = Math.min(...pairBox.map((c) => c.box.y0))
    const left = Math.min(...pairBox.map((c) => c.box.x0))
    const right = Math.max(...MAIN_OUTLINE.map((p) => p.x))
    expect(courts.filter((c) => c.box.x0 > right && c.box.x0 < left - 1e-6 && c.box.y0 < top + 1e-6).map((c) => c.ref)).toEqual([])
  })

  test("KiCad's DRC finds no malformed board outline", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h7-geometry-drc-"))
    try {
      const report = path.join(dir, "drc.json")
      const run = spawnSync(defaultKicadCli(), ["pcb", "drc", "--format", "json", "--severity-all", "-o", report, boardOf("main")], { encoding: "utf8" })
      expect(run.status).toBe(0)
      const parsed: unknown = JSON.parse(fs.readFileSync(report, "utf8"))
      const violations = typeof parsed === "object" && parsed !== null && "violations" in parsed && Array.isArray(parsed.violations) ? parsed.violations : undefined
      if (violations === undefined) throw new Error("the DRC report carries no violations list, so it says nothing about the outline")
      const types = violations.map((v: unknown) => (typeof v === "object" && v !== null && "type" in v ? String(v.type) : "?"))
      expect(types.length).toBeGreaterThan(0) // not vacuous: this unrouted board does have violations
      expect(types.filter((t) => t === "invalid_outline")).toEqual([])
      expect(`${run.stdout}${run.stderr}`).not.toMatch(/malformed/i)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }, 60000)

  test("writing the geometry again changes nothing; a changed anchor moves only that part", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h7-geometry-rerun-"))
    try {
      const board = path.join(dir, "main.kicad_pcb")
      const committed = textOf("main")
      fs.writeFileSync(board, committed)
      writeBoardGeometry(board, "h7-seed-prototype-main", BOARD_GEOMETRY_SOURCE.main)
      expect(fs.readFileSync(board, "utf8")).toBe(committed)
      const geometry = BOARD_GEOMETRY_SOURCE.main
      const moved = { ...geometry, anchors: geometry.anchors.map((a) => (a.ref === "K1" ? { ...a, x: a.x + 0.01 } : a)) }
      writeBoardGeometry(board, "h7-seed-prototype-main", moved)
      const after = writtenPoses(fs.readFileSync(board, "utf8"), board)
      const before = writtenPoses(committed, "committed")
      const changed = after.filter((p) => JSON.stringify(p) !== JSON.stringify(before.find((q) => q.ref === p.ref))).map((p) => p.ref)
      expect(changed).toEqual(["K1"])
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }, 120000)
})

describe("the hung boards", () => {
  test("each switch's body is centred on its footswitch axis, pads across the board, inside the outline", () => {
    for (const [name, axis] of [["fsw1", { x: 25.5, y: 77 }], ["fsw2", { x: 87.16, y: 77 }]] as const) {
      const sw = HUNG_BOARD_ANCHORS[name][0]
      if (sw === undefined) throw new Error(`${name} has no switch anchor`)
      const centre = placeLocal(sw, { x: 3.25, y: 2.25 })
      expect([Math.abs(centre.x - axis.x) < 1e-9, Math.abs(centre.y - axis.y) < 1e-9]).toEqual([true, true])
      const p1 = placeLocal(sw, { x: 0, y: 0 })
      const p2 = placeLocal(sw, { x: 6.5, y: 0 })
      expect(Math.abs(p1.x - p2.x)).toBeLessThan(1e-9) // the 6.5 pad span runs along y, across the board
      expect(BOARD_HOLES.filter((h) => h.name.startsWith(`${name.toUpperCase()} standoff`)).length).toBe(2)
      const outline = BOARDS[name]
      for (const local of [{ x: 0, y: 0 }, { x: 6.5, y: 0 }, { x: 0, y: 4.5 }, { x: 6.5, y: 4.5 }]) {
        const pad = placeLocal(sw, local)
        const inside = pad.x - 0.85 > Math.min(...outline.map((q) => q.x)) && pad.x + 0.85 < Math.max(...outline.map((q) => q.x)) &&
          pad.y - 0.85 > Math.min(...outline.map((q) => q.y)) && pad.y + 0.85 < Math.max(...outline.map((q) => q.y))
        expect({ name, pad: local, inside }).toEqual({ name, pad: local, inside: true })
      }
    }
    expect(BOARD_KEEPOUTS.length).toBe(6)
  })
})
