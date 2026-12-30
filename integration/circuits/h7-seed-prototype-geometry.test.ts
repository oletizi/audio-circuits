/**
 * THE h7 SEED PROTOTYPE BOARD'S FIXED GEOMETRY (plan 2, Task 6 as amended, and Task 6d: one snap-off panel). These
 * read the COMMITTED board, written by `make -C drafted/h7-seed-prototype/h7-seed-prototype pcb-geometry` from
 * `circuits/h7-seed-prototype/layout/board-geometry.ts`:
 * - the outline is the declared panel ring, the slots between the tabs and the footswitch-axis holes are the only
 *   other cuts, no footprint carries Edge.Cuts of its own, and KiCad's DRC finds no malformed outline;
 * - every anchor is at its pose, locked - a hung board's at its box pose moved by the stated transform;
 * - the standoff holes are drilled NPTH footprints and the tabs carry their mouse bites, all board-only and locked;
 * - every keep-out is a rule area, and nothing else is; round a standoff hole the rule area allows the hole itself,
 *   and the hole's washer courtyard keeps top-side parts out instead (negative controls below);
 * - the board is handed off: every other footprint parked beside the main board, unlocked, J1 and J2 first, as a pair;
 * - the step is idempotent, and a changed anchor moves only that part.
 */
import { describe, expect, test } from "bun:test"
import { pausedBoxTest } from "../../tests/support/box-paused.ts"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { BOARD_GEOMETRY_SOURCE } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { BOARD_HOLES, FIXED_VOLUMES, seedVolumes } from "../../circuits/h7-seed-prototype/layout/clearances.ts"
import { HUNG_BOARD_ANCHORS } from "../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { FSW1_OUTLINE, FSW2_OUTLINE, MAIN_OUTLINE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import { placeLocal } from "../../circuits/h7-seed-prototype/layout/pose.ts"
import { HUNG_BOARDS, PANEL_OUTLINE, PANEL_SLOTS, toBox } from "../../circuits/h7-seed-prototype/layout/panel.ts"
import { OWNER_SOCKETS } from "../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { boardPath, loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { placedCourtyards } from "../../tools/pcb/board-outline.ts"
import { edgeCutsShapes, footprintEdgeCuts, openRing, sameRing } from "../../tools/pcb/edge-cuts.ts"
import { anchorMismatches, ownerPlacedMismatches, placeAnchors, writtenPoses } from "../../tools/pcb/place-anchors.ts"
import { RULE_AREA_PREFIX } from "../../tools/pcb/place-keepouts.ts"
import { writeBoardGeometry } from "../../tools/pcb/pcb-geometry.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype")
const config = loadPcbBoardConfig(DIR)
const BOARD = boardPath(config)
const text = (): string => fs.readFileSync(BOARD, "utf8")
const geometry = BOARD_GEOMETRY_SOURCE.panel
const BOARD_ONLY = new Set(geometry.boardOnlyFootprints.map((f) => f.ref))
const OWNER_PLACED = (() => {
  const o = geometry.ownerPlaced
  if (o === undefined) throw new Error("the h7 board geometry records no owner-placed footprints; plan 2 Task 6b records J1 and J2 there")
  return o
})()
const OWNER_REFS = new Set(OWNER_PLACED.map((p) => p.ref))

/**
 * Every rule area on a board: its name, layers, keep-out flags and polygon. KiCad writes a zone on one layer as
 * `(layer "B.Cu")` and on several as `(layers ...)`: the owner's save from the KiCad GUI (plan 2 Task 6b) wrote the
 * single-layer footprint keep-outs the first way, where the tooling's own text wrote `(layers "B.Cu")`. Both are read.
 */
function ruleAreas(boardText: string) {
  return parseSexpr(boardText).nodes.filter((n) => n.name === "zone" && child(n, "keepout") !== undefined).map((z) => {
    const keepout = child(z, "keepout")
    const flag = (k: string): string | undefined => (keepout === undefined ? undefined : child(keepout, k)?.atoms[0])
    const pts = child(child(z, "polygon") ?? z, "pts")?.nodes.filter((n) => n.name === "xy").map((n) => ({ x: Number(n.atoms[0]), y: Number(n.atoms[1]) })) ?? []
    return {
      name: child(z, "name")?.atoms[0] ?? "",
      layers: child(z, "layers")?.atoms ?? child(z, "layer")?.atoms ?? [],
      flags: { tracks: flag("tracks"), vias: flag("vias"), pads: flag("pads"), copperpour: flag("copperpour"), footprints: flag("footprints") },
      pts,
    }
  })
}

/** Runs kicad-cli DRC on `board` (beside a copy of the project) and returns the violations' types and item texts. */
function drcViolations(board: string): readonly { type: string; items: readonly string[] }[] {
  const report = path.join(path.dirname(board), "drc.json")
  const run = spawnSync(defaultKicadCli(), ["pcb", "drc", "--format", "json", "--severity-all", "-o", report, board], { encoding: "utf8" })
  expect(run.status).toBe(0)
  expect(`${run.stdout}${run.stderr}`).not.toMatch(/malformed/i)
  const parsed: unknown = JSON.parse(fs.readFileSync(report, "utf8"))
  const violations = typeof parsed === "object" && parsed !== null && "violations" in parsed && Array.isArray(parsed.violations) ? parsed.violations : undefined
  if (violations === undefined) throw new Error("the DRC report carries no violations list")
  return violations.map((v: unknown) => {
    const r = typeof v === "object" && v !== null ? v : {}
    const items = "items" in r && Array.isArray(r.items) ? r.items.map((i: unknown) => (typeof i === "object" && i !== null && "description" in i ? String(i.description) : "")) : []
    return { type: "type" in r ? String(r.type) : "?", items }
  })
}

/** A scratch copy of the board, beside the project files DRC reads, removed afterwards. */
function onCopy<T>(body: (board: string) => T): T {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h7-geometry-"))
  try {
    for (const f of fs.readdirSync(DIR)) if (/\.(kicad_pro|kicad_pcb|kicad_dru)$|lib-table$/.test(f)) fs.copyFileSync(path.join(DIR, f), path.join(dir, f))
    return body(path.join(dir, path.basename(BOARD)))
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

describe("the outline", () => {
  test("one outer ring, the panel's; the tab slots and the axis holes are the only other cuts; no footprint draws an edge", () => {
    const shapes = edgeCutsShapes(text(), BOARD)
    const polys = shapes.flatMap((s) => (s.kind === "poly" ? [s.points] : []))
    expect(polys.length).toBe(1 + PANEL_SLOTS.length)
    expect(polys.filter((p) => sameRing(p, openRing(PANEL_OUTLINE, "panel"), 1e-4)).length).toBe(1)
    for (const slot of PANEL_SLOTS) expect(polys.filter((p) => sameRing(p, openRing(slot.polygon, slot.name), 1e-4)).length).toBe(1)
    const circles = shapes.flatMap((s) => (s.kind === "circle" ? [{ x: s.center.x, y: s.center.y, d: Math.round(2 * s.radius * 1e4) / 1e4 }] : []))
    expect(circles.sort((a, b) => a.x - b.x)).toEqual(BOARD_HOLES.filter((h) => h.name.includes("axis")).map((h) => ({ x: h.x, y: h.y, d: h.diameter })).sort((a, b) => a.x - b.x))
    expect(shapes.filter((s) => s.kind !== "poly" && s.kind !== "circle")).toEqual([])
    // The SJ1-3523N (J17, J18) draws Edge.Cuts of its own; the strip removes it from the board instances. Update PCB
    // from Schematic with footprint replacement, or Update Footprints from Library, would bring it back: this fails then.
    expect(footprintEdgeCuts(text())).toEqual([])
  })
})

describe("anchors and board-only footprints", () => {
  pausedBoxTest("every anchor is at its pose, on its side, locked", () => {
    // 25 main-board anchors, SW7 and SW8, and since ruling R26 the hung boards' lead pads J13 and J15
    expect(geometry.anchors.length).toBe(29)
    expect(anchorMismatches(text(), BOARD, geometry.anchors)).toEqual([])
  })
  pausedBoxTest("the owner-placed J1 and J2 are at the poses recorded from their hand placement (plan 2 Task 6b), and a move is caught", () => {
    expect(OWNER_PLACED).toEqual((["J1", "J2"] as const).map((ref) => {
      const s = OWNER_SOCKETS[ref]
      return { ref, x: s.x, y: s.y, rotation: s.rotation, side: s.side }
    }))
    expect(geometry.anchors.filter((a) => OWNER_REFS.has(a.ref))).toEqual([])
    expect(ownerPlacedMismatches(text(), BOARD, OWNER_PLACED)).toEqual([])
    // negative control: the same check on the board with J1 nudged 0.01
    onCopy((board) => {
      const j1 = OWNER_PLACED.find((p) => p.ref === "J1")
      if (j1 === undefined) throw new Error("no owner-placed J1")
      placeAnchors(board, [{ ...j1, x: j1.x + 0.01 }])
      expect(ownerPlacedMismatches(fs.readFileSync(board, "utf8"), board, OWNER_PLACED).map((m) => m.split(":")[0])).toEqual(["J1"])
    })
  }, 60000)
  test("each hung board's switch, read back from the panel and mapped to the box, is at its box anchor", () => {
    const poses = writtenPoses(text(), BOARD)
    for (const b of HUNG_BOARDS) for (const a of HUNG_BOARD_ANCHORS[b]) {
      const p = poses.find((q) => q.ref === a.ref)
      if (p === undefined) throw new Error(`${a.ref} is not on the board`)
      expect({ ...toBox(b, p), rotation: p.rotation, side: p.side }).toEqual({ x: a.x, y: a.y, rotation: a.rotation, side: a.side })
    }
  })
  test("each hung switch's body is centred on its footswitch axis, pads across the board, inside the hung outline", () => {
    for (const [b, axis] of [["fsw1", { x: 25.5, y: 77 }], ["fsw2", { x: 87.16, y: 77 }]] as const) {
      const sw = HUNG_BOARD_ANCHORS[b][0]
      if (sw === undefined) throw new Error(`${b} has no switch anchor`)
      // The B3F footprint's F.Fab body centre is (3.25, 2.25) in its own frame (CR-SEED-HUNG-SWITCH).
      const centre = placeLocal(sw, { x: 3.25, y: 2.25 })
      expect([Math.abs(centre.x - axis.x) < 1e-9, Math.abs(centre.y - axis.y) < 1e-9]).toEqual([true, true])
      expect(Math.abs(placeLocal(sw, { x: 0, y: 0 }).x - placeLocal(sw, { x: 6.5, y: 0 }).x)).toBeLessThan(1e-9)
      const outline = b === "fsw1" ? FSW1_OUTLINE : FSW2_OUTLINE
      for (const local of [{ x: 0, y: 0 }, { x: 6.5, y: 0 }, { x: 0, y: 4.5 }, { x: 6.5, y: 4.5 }]) {
        const pad = placeLocal(sw, local)
        const inside = pad.x - 0.85 > Math.min(...outline.map((q) => q.x)) && pad.x + 0.85 < Math.max(...outline.map((q) => q.x)) &&
          pad.y - 0.85 > Math.min(...outline.map((q) => q.y)) && pad.y + 0.85 < Math.max(...outline.map((q) => q.y))
        expect({ b, local, inside }).toEqual({ b, local, inside: true })
      }
    }
  })
  test("MH1-MH8 and MB1-MB4: their footprints, at their places, board-only and locked", () => {
    const fps = children(parseSexpr(text()), "footprint")
    for (const spec of geometry.boardOnlyFootprints) {
      const fp = fps.find((f) => children(f, "property").some((p) => p.atoms[0] === "Reference" && p.atoms[1] === spec.ref))
      if (fp === undefined) throw new Error(`${spec.ref} is not on the board`)
      const at = child(fp, "at")
      expect({ ref: spec.ref, fpid: fp.atoms[0], x: Number(at?.atoms[0]), y: Number(at?.atoms[1]), boardOnly: child(fp, "attr")?.atoms.includes("board_only"), locked: child(fp, "locked")?.atoms[0] })
        .toEqual({ ref: spec.ref, fpid: spec.footprint, x: spec.x, y: spec.y, boardOnly: true, locked: "yes" })
    }
    expect([...BOARD_ONLY].sort()).toEqual(["MB1", "MB2", "MB3", "MB4", "MH1", "MH2", "MH3", "MH4", "MH5", "MH6", "MH7", "MH8"])
  })
})

describe("keep-outs", () => {
  test("only the keep-outs become rule areas; round a standoff hole pads are allowed and footprints are kept out on the underside only", () => {
    const areas = ruleAreas(text())
    const standoff = (name: string) => name.includes("standoff hole")
    const expected = geometry.keepouts.flatMap((k) => (standoff(k.name) ? [`${k.name} (copper)`, `${k.name} (footprints)`] : [k.name])).map((n) => `${RULE_AREA_PREFIX}${n}`)
    expect(areas.map((a) => a.name).sort()).toEqual(expected.sort())
    for (const a of areas) {
      if (!standoff(a.name)) {
        expect([a.layers, a.flags]).toEqual([["F.Cu", "B.Cu"], { tracks: "not_allowed", vias: "not_allowed", pads: "not_allowed", copperpour: "not_allowed", footprints: "not_allowed" }])
      } else if (a.name.endsWith("(copper)")) {
        expect([a.layers, a.flags]).toEqual([["F.Cu", "B.Cu"], { tracks: "not_allowed", vias: "not_allowed", pads: "allowed", copperpour: "not_allowed", footprints: "allowed" }])
      } else {
        expect([a.layers, a.flags]).toEqual([["B.Cu"], { tracks: "allowed", vias: "allowed", pads: "allowed", copperpour: "allowed", footprints: "not_allowed" }])
      }
    }
    const volumeNames = [...FIXED_VOLUMES, ...seedVolumes({ x: 50, y: 30, rotation: 0, side: "bottom" })].map((v) => v.name)
    expect(areas.filter((a) => volumeNames.some((v) => a.name.includes(v)))).toEqual([])
  })
  test("each standoff hole's washer courtyard (r 3.5) encloses its keep-out, so the courtyard keeps top-side parts out at least as far", () => {
    for (const spec of geometry.boardOnlyFootprints.filter((f) => f.ref.startsWith("MH"))) {
      const k = geometry.keepouts.find((q) => q.polygon.every((p) => Math.hypot(p.x - spec.x, p.y - spec.y) < 4))
      if (k === undefined) throw new Error(`no keep-out round ${spec.ref}`)
      expect(Math.max(...k.polygon.map((p) => Math.hypot(p.x - spec.x, p.y - spec.y)))).toBeLessThan(3.5)
    }
  })
  test("negative controls: a part under a standoff hole is caught on either side", () => {
    onCopy((board) => {
      placeAnchors(board, [{ ref: "R1", x: 17.5, y: 78, rotation: 0, side: "bottom" }, { ref: "R2", x: 34.5, y: 78, rotation: 0, side: "top" }])
      const v = drcViolations(board)
      expect(v.some((x) => x.type === "items_not_allowed" && x.items.some((i) => i.includes("R1")))).toBe(true)
      expect(v.some((x) => x.type === "courtyards_overlap" && x.items.some((i) => i.includes("R2")) && x.items.some((i) => i.includes("MH2")))).toBe(true)
    })
  }, 120000)
})

describe("the hand-off", () => {
  test("every other footprint is parked right of the panel, unlocked, without overlap; J1 and J2 are on the main board, as the owner placed them", () => {
    const t = text()
    const anchored = new Set(geometry.anchors.map((a) => a.ref))
    const right = Math.max(...PANEL_OUTLINE.map((p) => p.x))
    const unplaced = (ref: string): boolean => !anchored.has(ref) && !BOARD_ONLY.has(ref) && !OWNER_REFS.has(ref)
    const parked = placedCourtyards(t, BOARD).filter((c) => unplaced(c.ref))
    expect(parked.length).toBe(299 - 29 - 2)
    for (const c of parked) expect({ ref: c.ref, off: c.box.x0 > right }).toEqual({ ref: c.ref, off: true })
    for (const p of writtenPoses(t, BOARD).filter((q) => unplaced(q.ref))) expect({ ref: p.ref, locked: p.locked }).toEqual({ ref: p.ref, locked: false })
    const overlaps: string[] = []
    parked.forEach((a, i) => parked.slice(i + 1).forEach((b) => {
      if (a.box.x0 < b.box.x1 && b.box.x0 < a.box.x1 && a.box.y0 < b.box.y1 && b.box.y0 < a.box.y1) overlaps.push(`${a.ref}/${b.ref}`)
    }))
    expect(overlaps).toEqual([])
    // Beside the main board: the block starts level with its top.
    expect(Math.abs(Math.min(...parked.map((c) => c.box.y0)) - Math.min(...MAIN_OUTLINE.map((p) => p.y)))).toBeLessThan(1)
    // J1 and J2 are inside the main board's outline, not parked: every corner of each courtyard box inside the polygon
    const inside = (x: number, y: number): boolean => {
      let hit = false
      MAIN_OUTLINE.forEach((a, i) => {
        const b = MAIN_OUTLINE[(i + 1) % MAIN_OUTLINE.length]
        if (b !== undefined && (a.y > y) !== (b.y > y) && x < a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)) hit = !hit
      })
      return hit
    }
    const owned = placedCourtyards(t, BOARD).filter((q) => OWNER_REFS.has(q.ref))
    expect(owned.map((c) => c.ref).sort()).toEqual(["J1", "J2"])
    for (const c of owned) {
      const corners = [[c.box.x0, c.box.y0], [c.box.x1, c.box.y0], [c.box.x1, c.box.y1], [c.box.x0, c.box.y1]] as const
      expect({ ref: c.ref, onMain: corners.every(([x, y]) => inside(x, y)) }).toEqual({ ref: c.ref, onMain: true })
    }
    // negative control: a box past the main board's right edge is not inside
    expect(inside(Math.max(...MAIN_OUTLINE.map((p) => p.x)) + 1, 60)).toBe(false)
  })

  test("KiCad's DRC finds no malformed outline and nothing in a keep-out", () => {
    onCopy((board) => {
      const v = drcViolations(board)
      expect(v.length).toBeGreaterThan(0) // not vacuous: this unrouted board does have violations
      expect(v.filter((x) => x.type === "invalid_outline" || x.type === "items_not_allowed")).toEqual([])
    })
  }, 60000)

  /**
   * The committed board is the owner's save from the KiCad GUI (plan 2 Task 6b), not this step's output: the GUI wrote
   * the rule areas in its own spelling, and the parked block still has the gap J1 and J2 left. So the step's
   * idempotence is held on its own output - written once, written again, the same bytes - and what writing it on the
   * owner's board may change is held separately: no anchored and no owner-placed footprint moves.
   */
  pausedBoxTest("writing the geometry again changes nothing; it moves no anchored or owner-placed part; a changed anchor moves only that part", () => {
    onCopy((board) => {
      const committed = text()
      writeBoardGeometry(board, config.basename, geometry, config.projectLibraries)
      const once = fs.readFileSync(board, "utf8")
      const fixed = (t: string, where: string) => writtenPoses(t, where).filter((p) => geometry.anchors.some((a) => a.ref === p.ref) || OWNER_REFS.has(p.ref))
      expect(fixed(once, board)).toEqual(fixed(committed, "committed"))
      writeBoardGeometry(board, config.basename, geometry, config.projectLibraries)
      expect(fs.readFileSync(board, "utf8")).toBe(once)
      const moved = { ...geometry, anchors: geometry.anchors.map((a) => (a.ref === "K1" ? { ...a, x: a.x + 0.01 } : a)) }
      writeBoardGeometry(board, config.basename, moved, config.projectLibraries)
      const after = writtenPoses(fs.readFileSync(board, "utf8"), board)
      const before = writtenPoses(once, "written once")
      expect(after.filter((p) => JSON.stringify(p) !== JSON.stringify(before.find((q) => q.ref === p.ref))).map((p) => p.ref)).toEqual(["K1"])
    })
  }, 240000)

  pausedBoxTest("a board where an owner-placed part has moved is refused, and nothing is written", () => {
    onCopy((board) => {
      const j2 = OWNER_PLACED.find((p) => p.ref === "J2")
      if (j2 === undefined) throw new Error("no owner-placed J2")
      placeAnchors(board, [{ ...j2, y: j2.y - 0.1 }])
      const before = fs.readFileSync(board, "utf8")
      expect(() => writeBoardGeometry(board, config.basename, geometry, config.projectLibraries)).toThrow(/J2: .*placed by hand/)
      expect(fs.readFileSync(board, "utf8")).toBe(before)
    })
  }, 120000)
})
