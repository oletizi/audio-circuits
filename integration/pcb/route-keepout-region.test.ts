/**
 * THE KEEP-OUT REGION (G370, tools/pcb/route-keepout.py `region`), with KiCad's pcbnew, on a synthetic board: KiCad's
 * own TO-220-3_Horizontal_TabDown (the footprint the power board's laid-down U2 takes, read from the library on disk)
 * placed as U2 at several poses and rotations, the region read back into the footprint's own frame and held to:
 *
 * - the pad row left open: the region reaches no nearer the pad row than the pads' reach toward the body (1.0, half
 *   the 2.0 pad height in the library) plus the clearance given (0.25, route-fab-floor.txt), so its edge is at -1.25;
 * - the rest of the courtyard kept: the region is the same shape at every pose, its far edges are the courtyard's, the
 *   tab hole is inside it and no pad centre is;
 * - without the band, the region is the whole courtyard;
 * - a part whose plated pads are not in one row is refused by name.
 *
 * pcbnew loads in about half a second per call, so this is integration-tier (TESTING.md).
 */
import { afterAll, describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { defaultFootprintDir, defaultKicadCli, defaultKicadPython } from "../../lib/kicad/install.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { appliedFrom, ROUTE_KEEPOUT_SCRIPT, surveyRouteKeepouts } from "../../tools/pcb/route-keepouts.ts"

afterAll(cleanUpTempScratch)

const LIBRARY = path.join(defaultFootprintDir(defaultKicadCli()), "Package_TO_SOT_THT.pretty")
const PYTHON = defaultKicadPython()

/** Writes a board holding one library footprint as U2 at (x, y, rotation), with KiCad's own pcbnew. */
const WRITE_BOARD = `
import sys, pcbnew
lib, name, x, y, rot, out = sys.argv[1:]
fp = pcbnew.FootprintLoad(lib, name)
if fp is None:
    raise SystemExit(f"no footprint {name} in {lib}")
fp.SetReference("U2")
fp.SetPosition(pcbnew.VECTOR2I(pcbnew.FromMM(float(x)), pcbnew.FromMM(float(y))))
fp.SetOrientationDegrees(float(rot))
board = pcbnew.BOARD()
board.Add(fp)
board.Save(out)
`

function boardWith(name: string, x: number, y: number, rot: number): string {
  const out = path.join(freshTempScratch("route-keepout-region-"), "synthetic.kicad_pcb")
  const run = spawnSync(PYTHON, ["-c", WRITE_BOARD, LIBRARY, name, String(x), String(y), String(rot), out], { encoding: "utf8" })
  if (run.status !== 0) throw new Error(`writing the synthetic board failed: ${run.stderr}`)
  return out
}

interface Region { readonly polygon: readonly (readonly [number, number])[]; readonly areaMm2: number; readonly courtyardAreaMm2: number; readonly padRow?: { readonly bandMm: number; readonly padReachMm: number } }

function region(board: string, clearance: number | null): { readonly status: number | null; readonly region?: Region; readonly stderr: string } {
  const band = clearance === null ? [] : ["--pad-row-clearance", String(clearance)]
  const run = spawnSync(PYTHON, [ROUTE_KEEPOUT_SCRIPT, "region", board, "--reference", "U2", "--layer", "F.Cu", ...band], { encoding: "utf8" })
  if (run.status !== 0) return { status: run.status, stderr: run.stderr }
  const parsed: Region = JSON.parse(run.stdout)
  return { status: 0, region: parsed, stderr: run.stderr }
}

/** A board point in the footprint's frame (KiCad: board = pose + R(rot) local, y down, rotation counter-clockwise). */
function local(p: readonly [number, number], x: number, y: number, rot: number): readonly [number, number] {
  const t = (rot * Math.PI) / 180
  const dx = p[0] - x
  const dy = p[1] - y
  return [dx * Math.cos(t) - dy * Math.sin(t), dx * Math.sin(t) + dy * Math.cos(t)]
}

function inside(p: readonly [number, number], poly: readonly (readonly [number, number])[]): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a === undefined || b === undefined) continue
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit
  }
  return hit
}

const round = (v: number): number => Math.round(v * 1000) / 1000
const key = (p: readonly [number, number]): string => `${round(p[0])},${round(p[1])}`
const TAB = "TO-220-3_Horizontal_TabDown"
/** The library footprint's pad centres and tab hole, in its own frame (TO-220-3_Horizontal_TabDown.kicad_mod). */
const PADS: readonly (readonly [number, number])[] = [[0, 0], [2.54, 0], [5.08, 0]]
const TAB_HOLE: readonly [number, number] = [2.54, -16.66]
const POSES: readonly (readonly [number, number, number])[] = [[50, 60, 0], [50, 60, 90], [120.5, 33.25, 180], [10, 80, 270], [70, 70, 37]]

describe("the keep-out region over a laid-down TO-220 (G370)", () => {
  const shapes = POSES.map(([x, y, rot]) => {
    const r = region(boardWith(TAB, x, y, rot), 0.25)
    if (r.region === undefined) throw new Error(`region refused at ${x} ${y} ${rot}: ${r.stderr}`)
    return { pose: [x, y, rot], region: r.region, local: r.region.polygon.map((p) => local(p, x, y, rot)) }
  })

  test("the pad row is left open: the band is the pads' reach toward the body plus the clearance, at every pose", () => {
    for (const s of shapes) {
      expect(s.region.padRow?.padReachMm).toBeCloseTo(1.0, 3)
      expect(s.region.padRow?.bandMm).toBeCloseTo(1.25, 3)
      const nearest = Math.max(...s.local.map((p) => p[1]))
      expect({ pose: s.pose, nearest: round(nearest) }).toEqual({ pose: s.pose, nearest: -1.25 })
      for (const pad of PADS) expect({ pose: s.pose, pad, inside: inside(pad, s.local) }).toEqual({ pose: s.pose, pad, inside: false })
    }
  })

  test("the rest of the courtyard is kept, the same shape at every pose, the tab hole inside it", () => {
    const first = shapes[0]
    if (first === undefined) throw new Error("no pose")
    const reference = first.local.map(key).sort()
    for (const s of shapes) {
      expect({ pose: s.pose, points: s.local.map(key).sort() }).toEqual({ pose: s.pose, points: reference })
      expect(s.region.areaMm2).toBeCloseTo(first.region.areaMm2, 2)
      expect(s.region.areaMm2).toBeLessThan(s.region.courtyardAreaMm2)
      expect(inside(TAB_HOLE, s.local)).toBe(true)
      // The far edges are the courtyard's (the library's F.CrtYd at x -2.71..7.79, y -19.71, as pcbnew builds it).
      expect(round(Math.min(...s.local.map((p) => p[1])))).toBeCloseTo(-19.705, 2)
      expect(round(Math.min(...s.local.map((p) => p[0])))).toBeCloseTo(-2.705, 2)
      expect(round(Math.max(...s.local.map((p) => p[0])))).toBeCloseTo(7.785, 2)
    }
  })

  test("without the band the region is the whole courtyard", () => {
    const r = region(boardWith(TAB, 50, 60, 90), null)
    expect(r.region?.padRow).toBeUndefined()
    expect(r.region?.areaMm2).toBeCloseTo(r.region?.courtyardAreaMm2 ?? Number.NaN, 3)
  })

  test("a layer that is not the part's side, a board that does not load, and an empty region are refused by name", () => {
    const front = boardWith(TAB, 50, 60, 0)
    const wrongSide = spawnSync(PYTHON, [ROUTE_KEEPOUT_SCRIPT, "region", front, "--reference", "U2", "--layer", "B.Cu"], { encoding: "utf8" })
    expect({ status: wrongSide.status, stderr: wrongSide.stderr.trim() }).toEqual({ status: 2, stderr: "route-keepout.py: U2 is on the F side, and the keep-out is declared on B.Cu; its courtyard is on F.Cu's side, so the area would keep nothing out from under it" })
    const garbage = path.join(freshTempScratch("route-keepout-region-"), "not-a-board.kicad_pcb")
    fs.writeFileSync(garbage, "this is not a board\n")
    const unread = spawnSync(PYTHON, [ROUTE_KEEPOUT_SCRIPT, "region", garbage, "--reference", "U2", "--layer", "F.Cu"], { encoding: "utf8" })
    expect(unread.status).toBe(2)
    expect(unread.stderr).toContain(`KiCad could not load ${garbage}`)
    const empty = region(front, 100)
    expect(empty.status).toBe(2)
    expect(empty.stderr).toContain("leaves nothing to keep out")
  })

  test("the survey makes its log directory", () => {
    const logs = path.join(freshTempScratch("route-keepout-region-"), "not", "yet")
    const a = appliedFrom({ reference: "U2", layer: "F.Cu", keepPadRowOpen: true, source: "G370" }, JSON.stringify({ courtyardAreaMm2: 6, areaMm2: 4, padRow: {}, polygon: [[0, 0], [2, 0], [2, 2]] }), "t")
    expect(surveyRouteKeepouts(boardWith(TAB, 50, 60, 0), [a], logs)).toEqual([{ name: a.name, problems: ["0 zone(s) named 'route keepout: U2 F.Cu (G370)', not one"], intruders: [] }])
  })

  test("a part whose plated pads are not in one row, and a part that is not on the board, are refused by name", () => {
    const staggered = region(boardWith("TO-220-5_P3.4x3.7mm_StaggerOdd_Lead3.8mm_Vertical", 50, 60, 0), 0.25)
    expect(staggered.status).toBe(2)
    expect(staggered.stderr).toContain("plated pads are not in one row")
    const absent = spawnSync(PYTHON, [ROUTE_KEEPOUT_SCRIPT, "region", boardWith(TAB, 50, 60, 0), "--reference", "U9", "--layer", "F.Cu"], { encoding: "utf8" })
    expect(absent.status).toBe(2)
    expect(absent.stderr).toContain("has no footprint U9")
  })
})
