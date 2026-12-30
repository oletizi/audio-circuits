/**
 * The stack panel's part fronts (plan 3 Task 3): one per inventory part and no other, every figure cited, every drill by
 * decision 2, every footprint axis re-derived from the file on disk, and the pose transform checked at an asymmetric hole
 * and a quarter turn each way, with controls that move an axis, shrink a drill and turn about the wrong point.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-stack/footprint-library.ts"
import { PANEL_CASE } from "../../circuits/h7-seed-stack/panel/case.ts"
import { axisToFootprintPose, footprintPoseToAxis, placeShape, rotate } from "../../circuits/h7-seed-stack/panel/geometry.ts"
import type { Point } from "../../circuits/h7-seed-stack/panel/geometry.ts"
import { PANEL_INVENTORY } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import {
  PANEL_PART_FRONTS,
  axisErrors,
  checkDrill,
  drillFor,
  footprintFilePads,
  requireComplete,
  threadSpare,
} from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import type { FootprintAxis, Opening } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import { footprintFilePath } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const SOURCES = fs.readFileSync(path.join(ROOT, "docs/h7-seed-stack/panel/sources/README.md"), "utf8")
const SOURCE_IDS = new Set([...SOURCES.matchAll(/^## ([a-z0-9-]+)$/gm)].map((m) => m[1]))
const FOOTPRINT_DIR = defaultFootprintDir(defaultKicadCli())

const inventoryItems = PANEL_INVENTORY.flatMap((p) => (p.kind === "fixed" ? [p.item] : Object.values(p.fits)))
const fronts = Object.values(PANEL_PART_FRONTS)

function fileText(fpid: string): string {
  return fs.readFileSync(footprintFilePath(fpid, FOOTPRINT_DIR, PROJECT_FOOTPRINT_LIBRARIES), "utf8")
}

function allSources(): string[] {
  return fronts.flatMap((f) => [
    ...f.openings.map((o) => (o.kind === "thread" ? o.major.source : o.d.source)),
    ...f.front.map((x) => x.source),
    ...f.back.map((x) => x.source),
    ...[f.thread, f.nutThickness, f.washerThickness, f.depthBehind].flatMap((v) => (v === undefined ? [] : [v.source])),
  ])
}

const near = (a: Point, b: Point): boolean => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6

describe("the stack panel's part fronts", () => {
  test("every inventory part has a part front, no other part does, and each direct part names its own footprint", () => {
    expect(new Set(Object.keys(PANEL_PART_FRONTS))).toEqual(new Set(inventoryItems.map((i) => i.mpn)))
    for (const item of inventoryItems) {
      const front = PANEL_PART_FRONTS[item.mpn]
      if (item.kind === "direct") expect(front?.axis?.footprint).toBe(item.footprint)
      else expect(front?.axis).toBeUndefined()
    }
  })

  test("every figure cites a source in the sources record or says it is a controller ruling", () => {
    const sources = allSources()
    expect(sources.length).toBeGreaterThan(30)
    const ids = sources.map((s) => /^([a-z0-9]+(?:-[a-z0-9]+)*)[ :]/.exec(s)?.[1])
    expect(sources.filter((_, i) => ids[i] === undefined || !SOURCE_IDS.has(ids[i] ?? ""))).toEqual([])
  })

  test("each drill follows decision 2 from its own opening", () => {
    const drills = Object.fromEntries(fronts.map((f) => [f.mpn, f.openings.map(drillFor)]))
    expect(drills).toEqual({
      "PJ-011A": [13.5],
      "ACJS-MV-5": [9.5],
      "ACJS-MV35-3": [6.5],
      "PTV09A-6 B10K": [9.5],
      MB2011SS1G03: [6.5],
      WP7113ID: [5.5],
      "NAUSBC-5G-FL10": [24, 3.5, 3.5],
    })
    for (const f of fronts) for (const o of f.openings) expect(() => checkDrill(o, drillFor(o))).not.toThrow()
  })

  test("control: a drill below its opening, at a 'more than' bound, or off the rule is refused", () => {
    const jack = PANEL_PART_FRONTS["ACJS-MV-5"]?.openings[0]
    const midi = PANEL_PART_FRONTS["ACJS-MV35-3"]?.openings[0]
    if (jack === undefined || midi === undefined) throw new Error("test: jack openings missing")
    expect(() => checkDrill(jack, 9.0)).toThrow(/smaller than its 9.5 opening/)
    expect(() => checkDrill(midi, 6.0)).toThrow(/smaller than its 6 opening/)
    expect(() => checkDrill(jack, 10)).toThrow(/decision 2 gives 9.5/)
    const thread: Opening = { kind: "thread", name: "thread", at: { x: 0, y: 0 }, major: { value: 9.1, source: "test" } }
    expect(drillFor(thread)).toBe(10)
  })

  test("each footprint's axis is as stated, re-derived from the file on disk", () => {
    for (const f of fronts) {
      if (f.axis === undefined) continue
      expect({ mpn: f.mpn, errors: axisErrors(fileText(f.axis.footprint), f.axis) }).toEqual({ mpn: f.mpn, errors: [] })
    }
  })

  test("control: an axis 0.1 off, in either direction, is found by the file", () => {
    for (const f of fronts) {
      if (f.axis === undefined) continue
      for (const shift of [{ x: 0.1, y: 0 }, { x: 0, y: -0.1 }]) {
        const moved: FootprintAxis = { ...f.axis, at: { x: f.axis.at.x + shift.x, y: f.axis.at.y + shift.y } }
        expect(axisErrors(fileText(f.axis.footprint), moved).length).toBeGreaterThan(0)
      }
    }
  })

  test("a footprint posed for an asymmetric hole at 90 and 270 puts its pads where the layout says, about the hole", () => {
    const hole = { x: 37.3, y: 81.9 }
    for (const f of fronts) {
      if (f.axis === undefined) continue
      const pads = footprintFilePads(fileText(f.axis.footprint))
      for (const rotation of [0, 90, 270]) {
        const pose = axisToFootprintPose(f.axis.at, hole, rotation)
        expect(near(footprintPoseToAxis(f.axis.at, pose), hole)).toBe(true)
        for (const [number, off] of Object.entries(f.axis.padsFromAxis)) {
          const pad = pads.find((p) => p.number === number)
          if (pad === undefined) throw new Error(`test: ${f.axis.footprint} has no pad ${number}`)
          const onBoard = { x: pose.at.x + rotate(pad.at, rotation).x, y: pose.at.y + rotate(pad.at, rotation).y }
          const expected = { x: hole.x + rotate(off, rotation).x, y: hole.y + rotate(off, rotation).y }
          expect({ mpn: f.mpn, rotation, number, ok: near(onBoard, expected) }).toEqual({ mpn: f.mpn, rotation, number, ok: true })
        }
      }
    }
  })

  test("control: turning the pot about its footprint origin instead of its axis misses the hole", () => {
    const axis = PANEL_PART_FRONTS["PTV09A-6 B10K"]?.axis
    if (axis === undefined) throw new Error("test: pot axis missing")
    const hole = { x: 37.3, y: 81.9 }
    for (const rotation of [90, 270]) {
      const wrong = { at: { x: hole.x - axis.at.x, y: hole.y - axis.at.y }, rotation }
      const missedBy = Math.hypot(footprintPoseToAxis(axis.at, wrong).x - hole.x, footprintPoseToAxis(axis.at, wrong).y - hole.y)
      expect(missedBy).toBeGreaterThan(5)
    }
  })

  test("the PJ-011A's plug opening turns about the drilled axis, not about its own centre", () => {
    const opening = PANEL_PART_FRONTS["PJ-011A"]?.front.find((x) => x.name.startsWith("plug opening"))
    if (opening === undefined) throw new Error("test: plug opening missing")
    const hole = { x: 37.3, y: 81.9 }
    const placed = placeShape(opening.shape, hole, 90)
    if (placed.kind !== "circle") throw new Error("test: the opening is a circle")
    expect(near(placed.at, { x: hole.x - 2, y: hole.y })).toBe(true)
    expect(near(placed.at, { x: hole.x, y: hole.y - 2 })).toBe(false)
    expect(placed.d).toBe(6)
  })

  test("no part has a missing figure; the nuts the owner said not to wait on are named, under G354", () => {
    for (const f of fronts) expect(requireComplete(f.mpn).mpn).toBe(f.mpn)
    expect(Object.fromEntries(fronts.filter((f) => f.notModelled.length > 0).map((f) => [f.mpn, f.notModelled.every((m) => m.why.includes("G354"))])))
      .toEqual({ "ACJS-MV-5": true, MB2011SS1G03: true })
    expect(() => requireComplete("NOT-A-PART")).toThrow(/no part front for NOT-A-PART/)
  })

  test("control: a part with a missing figure is refused by name", () => {
    const jack = PANEL_PART_FRONTS["ACJS-MV-5"]
    if (jack === undefined) throw new Error("test: jack missing")
    const gap = { what: "the panel nut's size", why: "test" }
    expect(() => requireComplete("ACJS-MV-5", { ...PANEL_PART_FRONTS, "ACJS-MV-5": { ...jack, missing: [gap] } })).toThrow(/ACJS-MV-5 cannot be placed.*panel nut/)
  })

  test("the thread left in front of each nut on the owner's 2 mm panel", () => {
    const panel = PANEL_CASE.thickness.value
    const spare = Object.fromEntries(fronts.map((f) => [f.mpn, threadSpare(f, panel)]))
    expect(spare).toEqual({
      "PJ-011A": 4.5,
      "ACJS-MV-5": undefined,
      // The MIDI jack's 4 of thread does not take its 2.5 nut over a 2 panel and a 0.35 washer: decisions.md, Panel.
      "ACJS-MV35-3": -0.85,
      "PTV09A-6 B10K": 0.6,
      MB2011SS1G03: undefined,
      WP7113ID: undefined,
      "NAUSBC-5G-FL10": undefined,
    })
  })
})
