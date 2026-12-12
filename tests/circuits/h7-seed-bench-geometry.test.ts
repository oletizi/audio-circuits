/**
 * THE h7 SEED BENCH BOARD'S OUTLINE, MOUNTING HOLES AND LOCKED SEED POSE (h7 Seed bench board plan, Task 8).
 *
 * - CR-BENCH-SEED-POSE: the socket pair's long axis perpendicular to the right edge, the Seed's USB end toward it, the
 *   Seed's board end flush with Edge.Cuts; a function of the outline, locked as an anchor before the engine runs. The
 *   panel faces the LEFT edge (controller ruling R2), so the USB end is at the rear.
 * - CR-BENCH-MOUNTING: four `MountingHole_3.2mm_M3` (NPTH), centres 5.0 in from each edge.
 * - CR-BENCH-OUTLINE-SEARCH: the outline is the size search's answer. size-search.json is committed (the search on the
 *   criteria the owner approved under G345 has run; CR-BENCH-COMPACT, RESULT), so it must be one whole bracketed search
 *   and `OUTLINE_SIZE` its answer, not provisional. Only while no size-search.json exists may the outline be provisional,
 *   the first 5 mm step at or above the approved intent's first fit (R37h); that branch is kept for the next re-run of
 *   the search, which starts from no file because a search replaces only the sizes it probes. Either way the outline is
 *   at or above the courtyard-area lower bound re-measured from the committed board.
 *
 * The Seed's position is checked here through `benchSeedToBoard` (Task 7's placement) and the model's own figures,
 * not through `seedPose`'s arithmetic, so a pose that put the Seed anywhere else fails.
 */
import { usbPlugVolume } from "../../circuits/h7-seed-bench/layout/usb-receptacle.ts"
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import {
  BOARD_GEOMETRY_SOURCE, benchGeometry, CANDIDATE_INPUTS_FOR_SIZE, candidateInputs, MOUNTING_HOLE_FOOTPRINT, MOUNTING_HOLE_INSET, OUTLINE_SEARCH, WASHER_KEEPOUT_DIAMETER,
} from "../../circuits/h7-seed-bench/layout/board-geometry.ts"
import { LAYOUT_DATA_SOURCE } from "../../circuits/h7-seed-bench/layout/layout-data.ts"
import { courtyardArea, DEPTH_STEP_MM, EURORACK_PANEL_SIDE_MM, lowerBoundAreas, OUTLINE_SIZE, outlineLowerBound } from "../../circuits/h7-seed-bench/layout/outline-size.ts"
import { readSizeRecords, SIZE_SEARCH_FILE, type SizeRecord } from "../../tools/pcb/size-search.ts"
import { seedPose } from "../../circuits/h7-seed-bench/layout/seed-pose.ts"
import { benchSeedToBoard, benchSocketPoses, checkBenchSocketPair, SEED, socketPad } from "../../circuits/h7-seed-bench/layout/seed.ts"
import { benchSeedOutline, benchSeedVolumes } from "../../circuits/h7-seed-bench/layout/volumes.ts"
import { H7_SEED_BENCH_LIBRARY } from "../../circuits/h7-seed-bench/footprint-library.ts"
import { boardGeometry, type AnchorPose, type BoardGeometry } from "../../tools/pcb/board-geometry.ts"
import { readBoardBodies } from "../../tools/pcb/board-bodies.ts"
import { boardPath, loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { layoutData } from "../../tools/pcb/layout-data.ts"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { defaultFootprintDir } from "../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../lib/kicad/netlist.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")
/** Three sizes: OUTLINE_SIZE, another 5 mm step, and the envelope's full depth. */
const SIZES: readonly (readonly [number, number])[] = [[OUTLINE_SIZE.width, OUTLINE_SIZE.height], [155, 108], [406.4, 108]]
const TOL = 1e-6
/**
 * KiCad's installed footprint libraries, resolved as tests/kicad/footprint-library.ts resolves them; not imported from
 * there, because that module's registry imports the box version's library module (the isolation test refuses it).
 */
const FOOTPRINT_LIBRARY_ROOT = process.env["KICAD_FOOTPRINTS"] ?? defaultFootprintDir(KICAD_CLI)

function anchor(g: BoardGeometry, ref: "J1" | "J2"): AnchorPose {
  const a = g.anchors.find((x) => x.ref === ref)
  if (a === undefined) throw new Error(`the geometry anchors no ${ref}`)
  return a
}
const pose = (a: AnchorPose) => ({ x: a.x, y: a.y, rotation: a.rotation, side: a.side })
const xs = (pts: readonly { readonly x: number }[]): readonly number[] => pts.map((p) => p.x)
const ys = (pts: readonly { readonly y: number }[]): readonly number[] => pts.map((p) => p.y)

describe("CR-BENCH-SEED-POSE", () => {
  test("the Seed's board end is flush with the right edge and its USB end faces it, at three sizes", () => {
    for (const [w, h] of SIZES) {
      const g = benchGeometry(w, h)
      const j1 = pose(anchor(g, "J1"))
      // The USB end's edge (model y 0) lies on the right edge, x = w, across the whole Seed width.
      for (const x of [0, SEED.board.width / 2, SEED.board.width]) {
        expect(benchSeedToBoard(j1, { x, y: 0, z: 0 }).x).toBeCloseTo(w, 6)
      }
      // The far end (model y 51.15) is inboard, so the USB end, not the other, faces the right edge.
      expect(benchSeedToBoard(j1, { x: 0, y: SEED.board.length, z: 0 }).x).toBeCloseTo(w - SEED.board.length, 6)
      // The receptacle's mouth is 1.301 past the board end: out over the edge, toward the plug.
      expect(benchSeedToBoard(j1, { x: 9, y: SEED.usbC.yMin, z: 0 }).x).toBeCloseTo(w - SEED.usbC.yMin, 6)
      // The pair's long axis is perpendicular to the right edge: each row runs along x.
      const pair = benchSocketPoses(j1)
      expect(socketPad(pair.J1, 1).y).toBeCloseTo(socketPad(pair.J1, 20).y, 6)
      expect(socketPad(pair.J2, 1).y).toBeCloseTo(socketPad(pair.J2, 20).y, 6)
      // Centred on the board's height (the pose's one free coordinate: controller ruling R12, recorded under CR-BENCH-SEED-POSE).
      const outline = benchSeedOutline(j1).polygon
      expect((Math.min(...ys(outline)) + Math.max(...ys(outline))) / 2).toBeCloseTo(h / 2, 4)
      expect(Math.max(...xs(outline))).toBeCloseTo(w, 4)
      expect(j1).toEqual(seedPose(w, h))
    }
  })

  test("at each size, the Seed volumes' plan is the Seed at that size's pose", () => {
    for (const [w, h] of SIZES) {
      const { geometry, layoutData: data } = candidateInputs(w, h)
      const j1 = pose(anchor(geometry, "J1"))
      expect(j1).toEqual(seedPose(w, h))
      // the Seed's three, then J19's plug in front of its mouth (CR-BENCH-USB-RECEPTACLE, Task 9 fix round 1)
      expect(data.volumes).toEqual([...benchSeedVolumes(j1), usbPlugVolume(j1)])
      expect(data.outlines).toEqual([benchSeedOutline(j1)])
      const body = data.volumes.find((v) => v.name === "Seed body")
      if (body === undefined) throw new Error("no Seed body volume")
      // The body's plan: the Seed from w - 51.15 to w, plus the receptacle's 1.301 overhang past the right edge.
      expect(Math.min(...xs(body.polygon))).toBeCloseTo(w - SEED.board.length, 4)
      expect(Math.max(...xs(body.polygon))).toBeCloseTo(w - SEED.usbC.yMin, 4)
      expect(Math.min(...ys(body.polygon))).toBeCloseTo(h / 2 - SEED.board.width / 2, 4)
      expect(Math.max(...ys(body.polygon))).toBeCloseTo(h / 2 + SEED.board.width / 2, 4)
      // The plug's volume is out past the right edge, in front of the mouth.
      const plug = data.volumes.find((v) => v.name === "USB-C plug (straight)")
      if (plug === undefined) throw new Error("no USB-C plug volume")
      expect(Math.min(...xs(plug.polygon))).toBeCloseTo(w - SEED.usbC.yMin, 4)
      expect(() => layoutData(data, `candidateInputs(${w}, ${h}).layoutData`)).not.toThrow()
      expect(() => boardGeometry(geometry, `candidateInputs(${w}, ${h}).geometry`)).not.toThrow()
    }
  })

  test("the pair passes checkBenchSocketPair at every size", () => {
    for (const [w, h] of SIZES) {
      const g = benchGeometry(w, h)
      const pair = { J1: pose(anchor(g, "J1")), J2: pose(anchor(g, "J2")) }
      expect(() => checkBenchSocketPair(pair, `benchGeometry(${w}, ${h})`)).not.toThrow()
      expect(pair.J2).toEqual(benchSocketPoses(pair.J1).J2)
      // and J19, the USB-C receptacle, anchored beside them (CR-BENCH-USB-RECEPTACLE, Task 9 fix round 1)
      expect(g.anchors.map((a) => a.ref)).toEqual(["J1", "J2", "J19"])
    }
  })

  test("a size the Seed does not fit on is refused by name", () => {
    expect(() => benchGeometry(40, 108)).toThrow(/Seed/)
    expect(() => benchGeometry(Number.NaN, 108)).toThrow(/width/)
    expect(() => benchGeometry(90, -1)).toThrow(/height/)
  })
})

describe("CR-BENCH-MOUNTING", () => {
  test("the holes sit 5.0 from each edge", () => {
    expect(MOUNTING_HOLE_INSET).toBe(5.0)
    for (const [w, h] of SIZES) {
      const g = benchGeometry(w, h)
      expect(g.boardOnlyFootprints.map((m) => [m.ref, m.footprint, m.x, m.y])).toEqual([
        ["MH1", MOUNTING_HOLE_FOOTPRINT, 5, 5],
        ["MH2", MOUNTING_HOLE_FOOTPRINT, w - 5, 5],
        ["MH3", MOUNTING_HOLE_FOOTPRINT, w - 5, h - 5],
        ["MH4", MOUNTING_HOLE_FOOTPRINT, 5, h - 5],
      ])
      for (const m of g.boardOnlyFootprints) expect(m.reason).toContain("CR-BENCH-MOUNTING")
      expect(g.holes).toEqual([])
      expect(g.cutouts).toEqual([])
    }
  })

  test("the hole footprint is KiCad's MountingHole_3.2mm_M3, byte for byte: one NPTH, 3.2 drill", () => {
    expect(MOUNTING_HOLE_FOOTPRINT).toBe("h7_seed_bench:MountingHole_3.2mm_M3")
    const ours = fs.readFileSync(path.join(H7_SEED_BENCH_LIBRARY, "MountingHole_3.2mm_M3.kicad_mod"), "utf8")
    const stock = fs.readFileSync(path.join(FOOTPRINT_LIBRARY_ROOT, "MountingHole.pretty", "MountingHole_3.2mm_M3.kicad_mod"), "utf8")
    expect(ours).toBe(stock)
    expect(ours.match(/\(pad "" np_thru_hole circle/g)?.length).toBe(1)
    expect(ours).toMatch(/\(drill 3\.2\)/)
  })
})

describe("G312: the washer keep-out round each hole", () => {
  test("each hole has a 7.0 mm no-copper, no-via, no-footprint keep-out centred on it, and nothing else is kept out, at three sizes", () => {
    expect(WASHER_KEEPOUT_DIAMETER).toBe(7.0)
    for (const [w, h] of SIZES) {
      const g = benchGeometry(w, h)
      expect(g.keepouts.map((k) => k.name)).toEqual(["MH1 washer keep-out", "MH2 washer keep-out", "MH3 washer keep-out", "MH4 washer keep-out"])
      g.keepouts.forEach((k, i) => {
        const hole = g.boardOnlyFootprints[i]
        if (hole === undefined) throw new Error(`no hole for ${k.name}`)
        expect(k.layers).toEqual(["F.Cu", "B.Cu", "F.Courtyard", "B.Courtyard"])
        expect(k.forbids).toEqual(["copper", "vias", "footprints"])
        expect(k.aroundHoleOn).toBe("top")
        const first = k.polygon[0]
        const last = k.polygon[k.polygon.length - 1]
        expect(first).toEqual(last)
        // Every vertex at least 3.5 from the hole's centre (the polygon circumscribes the 7.0 circle), and none far past it.
        const radii = k.polygon.map((p) => Math.hypot(p.x - hole.x, p.y - hole.y))
        expect(Math.min(...radii)).toBeGreaterThanOrEqual(3.5 - 1e-4)
        expect(Math.max(...radii)).toBeLessThan(3.52)
        // The polygon's centroid of vertices is the hole.
        const ring = k.polygon.slice(0, -1)
        expect(ring.reduce((a, p) => a + p.x, 0) / ring.length).toBeCloseTo(hole.x, 4)
        expect(ring.reduce((a, p) => a + p.y, 0) / ring.length).toBeCloseTo(hole.y, 4)
        // Inside the outline.
        for (const p of k.polygon) expect(p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h).toBe(true)
      })
    }
  })
})

describe("the outline and its size", () => {
  test("the outline is a closed rectangle of OUTLINE_SIZE", () => {
    const { width: w, height: h } = OUTLINE_SIZE
    expect(h).toBe(EURORACK_PANEL_SIDE_MM)
    expect(BOARD_GEOMETRY_SOURCE.bench.outline).toEqual([{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }, { x: 0, y: 0 }])
    expect(BOARD_GEOMETRY_SOURCE.bench).toEqual(candidateInputs(w, h).geometry)
    expect(LAYOUT_DATA_SOURCE.bench).toEqual(candidateInputs(w, h).layoutData)
    expect(CANDIDATE_INPUTS_FOR_SIZE.bench).toBe(candidateInputs)
  })

  /**
   * The size search's first candidate: the first 5 mm step at or above the approved intent's first fit, computed the way
   * tools/pcb/size-search-cli.ts computes its lower bound (OUTLINE_SEARCH.bench.lowerBound).
   */
  const searchStart = (): { readonly depth: number; readonly step: number } => {
    const config = loadPcbBoardConfig(DIR)
    if (config.intent === undefined) throw new Error(`${DIR}/pcb-board.json declares no intent; the search starts at the intent's first fit`)
    const depth = OUTLINE_SEARCH.bench.lowerBound(boardPath(config), config.intent).area / EURORACK_PANEL_SIDE_MM
    return { depth, step: Math.ceil(depth / DEPTH_STEP_MM) * DEPTH_STEP_MM }
  }
  const RECORD = path.join(DIR, SIZE_SEARCH_FILE)

  test("OUTLINE_SIZE is provisional at the search's first step only while no size-search.json exists, and not provisional once one does (R37h, G345)", () => {
    // The record was emptied before the search on the criteria promoted under G345 (the old search's records are at
    // 094c8be4): a search replaces only the sizes it probes, so it starts from no file. Until one exists the size follows
    // the first fit (decisions.md R37h). Once one exists, the test below holds OUTLINE_SIZE to it instead.
    if (fs.existsSync(RECORD)) {
      expect(OUTLINE_SIZE.source.startsWith("provisional")).toBe(false)
      return
    }
    const { depth, step } = searchStart()
    expect(OUTLINE_SIZE.source.startsWith("provisional, for the size search on the compact criteria")).toBe(true)
    expect(OUTLINE_SIZE.width).toBe(step)
    expect(OUTLINE_SIZE.source).toContain(`at ${depth.toFixed(1)} deep`)
  }, 60000)

  test("a size-search.json present is one whole search on these criteria, bracketed, and OUTLINE_SIZE is its answer", () => {
    // Nothing to check while no search has run (the test above holds that state). A file present must be consistent:
    // a partial, stopped, mixed or stale record fails here by name rather than being read as an answer.
    if (!fs.existsSync(RECORD)) return
    const { step } = searchStart()
    const records = readSizeRecords(RECORD)
    if (records.length === 0) throw new Error(`${RECORD} exists and records no size; remove it until a search has run, or finish the search`)
    const passes = (r: SizeRecord): boolean => r.seeds.some((s) => s.verdict === "pass")
    for (const r of records) {
      // every size was judged on seeds 1-4, none refused, all at the panel side, none below the search's first candidate
      // (a record below it was made on other criteria)
      expect(r.height).toBe(EURORACK_PANEL_SIDE_MM)
      expect(r.seeds.map((s) => s.seed)).toEqual([1, 2, 3, 4])
      expect(r.seeds.every((s) => s.verdict !== "refused")).toBe(true)
      expect({ size: r.width, belowFirstCandidate: r.width < step }).toEqual({ size: r.width, belowFirstCandidate: false })
    }
    const passing = records.filter(passes).sort((a, b) => a.width - b.width)
    const answer = passing[0]
    if (answer === undefined) throw new Error(`${RECORD} records no passing size; OUTLINE_SIZE has no searched answer to be`)
    // Success is assumed monotone in depth: every recorded size below the answer fails on every seed, every one above passes on one.
    for (const r of records) expect({ size: r.width, passes: passes(r) }).toEqual({ size: r.width, passes: r.width >= answer.width })
    // The bracket: the next 5 mm step down was run and failed, or the answer is the search's first candidate, which the
    // first fit brackets (outline-bisect.ts ends at index 0; no smaller size is a candidate, review m-3).
    if (answer.width !== step) {
      const below = records.find((r) => r.width === answer.width - DEPTH_STEP_MM && r.height === answer.height)
      if (below === undefined) throw new Error(`${RECORD} has no record at ${answer.width - DEPTH_STEP_MM}, so ${answer.width} is not bracketed`)
      expect(passes(below)).toBe(false)
    }
    expect({ width: OUTLINE_SIZE.width, height: OUTLINE_SIZE.height }).toEqual({ width: answer.width, height: answer.height })
    expect(OUTLINE_SIZE.source.startsWith("provisional")).toBe(false)
    expect(OUTLINE_SIZE.source).toContain(`${answer.width}`)
  }, 60000)

  test("OUTLINE_SIZE's depth is at or above CR-BENCH-OUTLINE-SEARCH's courtyard-area bound, from the committed board's courtyards", () => {
    const parts = readBoardBodies(boardPath(loadPcbBoardConfig(DIR))).filter((b) => !b.boardOnly)
    expect(parts.length).toBe(229)
    const areas = lowerBoundAreas(parts)
    // Every part is a top-face part (spec ruling 6); the board codec's either-face footprints left with G343.
    expect(areas.top.length).toBe(229)
    expect(areas.topArea).toBeCloseTo(parts.reduce((sum, b) => sum + courtyardArea(b.courtyard), 0), 6)
    // The area bound is 80. The search started higher, where the approved intent's zones first fit, which
    // tests/circuits/h7-seed-bench-zone-fit.test.ts derives (R18, Task 9 fix round 2).
    expect(outlineLowerBound(areas)).toBe(80)
    expect(OUTLINE_SIZE.width).toBeGreaterThanOrEqual(outlineLowerBound(areas))
    expect(OUTLINE_SIZE.source).toContain(areas.topArea.toFixed(1))
  }, 60000)

  test("the lower bound is the top face's bound, rounded up to the next 5 mm, and refuses past 406.4", () => {
    const bound = (topArea: number): number => outlineLowerBound({ top: [], topArea })
    expect(bound(108 * 85)).toBe(85)
    expect(bound(108 * 85.01)).toBe(90)
    expect(courtyardArea([[{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 3 }, { x: 0, y: 3 }]])).toBeCloseTo(6, 9)
    expect(() => bound(108 * 410)).toThrow(/406\.4/)
  })

  test("a top-face part found on the bottom face is refused with the reason", () => {
    const ring = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]
    expect(() => lowerBoundAreas([{ ref: "R1", side: "bottom", boardOnly: false, courtyard: [ring], pads: [{ through: true }] }])).toThrow(/spec ruling 6/)
  })
})

describe("the committed board carries the geometry", () => {
  test("its Edge.Cuts is the outline at OUTLINE_SIZE, and it carries the four washer keep-outs", () => {
    const board = parseSexpr(fs.readFileSync(boardPath(loadPcbBoardConfig(DIR)), "utf8"))
    const edges = children(board, "gr_poly").filter((g) => child(g, "layer")?.atoms[0] === "Edge.Cuts")
    expect(edges.length).toBe(1)
    const pts = children(edges[0] ?? board, "pts").flatMap((p) => children(p, "xy")).map((xy) => ({ x: Number(xy.atoms[0]), y: Number(xy.atoms[1]) }))
    expect([...pts, pts[0]]).toEqual([...BOARD_GEOMETRY_SOURCE.bench.outline])
    const zones = children(board, "zone").map((z) => child(z, "name")?.atoms[0] ?? "")
    for (const k of BOARD_GEOMETRY_SOURCE.bench.keepouts) expect(zones.some((n) => n.includes(k.name))).toBe(true)
  })

  test("J1 and J2 are locked at OUTLINE_SIZE's pose, and MH1-MH4 are board-only at 5.0 in", () => {
    const bodies = readBoardBodies(boardPath(loadPcbBoardConfig(DIR)))
    const g = BOARD_GEOMETRY_SOURCE.bench
    for (const a of g.anchors) {
      const b = bodies.find((x) => x.ref === a.ref)
      if (b === undefined) throw new Error(`${a.ref} is not on the committed board`)
      expect({ ref: b.ref, locked: b.locked, side: b.side, rotation: b.rotation }).toEqual({ ref: a.ref, locked: true, side: a.side, rotation: a.rotation })
      expect(Math.abs(b.x - a.x)).toBeLessThan(TOL)
      expect(Math.abs(b.y - a.y)).toBeLessThan(TOL)
    }
    const holes = bodies.filter((b) => b.boardOnly).map((b) => ({ ref: b.ref, x: b.x, y: b.y }))
    expect(holes.sort((p, q) => p.ref.localeCompare(q.ref))).toEqual(g.boardOnlyFootprints.map((m) => ({ ref: m.ref, x: m.x, y: m.y })))
  }, 60000)
})
