import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { readFootprints, readForkBoard, type BoardFootprint } from "../../tools/cad/board.ts"
import { buildEnclosure, defaultEnclosureSpecPath, loadEnclosureSpec, materialAlong, placeHole, type Ray } from "../../tools/cad/enclosure.ts"
import { repoRoot } from "../../tools/cad/env.ts"
import { assertOnPads, pinMiss } from "../../tools/cad/fit-reach.ts"
import { runGeometry } from "../../tools/cad/geometry.ts"
import { applyPose, boardPose, faceHoleAt, facePlacement, innerHalfWidth, jackOnBoard, modelOriginOnBoard, mountingSide, PLACEMENTS, stackedPose, type BoardPose } from "../../tools/cad/place.ts"
import { parseTaydaTemplate, type TemplateHole } from "../../tools/cad/template.ts"
import { loadVendorManifest, vendorModelPath } from "../../tools/cad/vendor.ts"
import { tmpDir } from "./fixtures.ts"

const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
const holes = parseTaydaTemplate(fs.readFileSync(path.join(repoRoot(), "docs/soundsketch/drill/tayda-125B-soundsketch.txt"), "utf8"))
const SEATS = { F: 1.6, B: 0 }

function jackDatum(name: string): number {
  const d = loadVendorManifest().find((m) => m.name === "neutrik-nmj6hcd2")?.datums.find((x) => x.name === name)
  if (d === undefined) throw new Error(`neutrik-nmj6hcd2 has no datum "${name}" in cad/models/vendor.json`)
  return d.mm
}
const AXIS = jackDatum("axis_height")
const FRONT = jackDatum("front_face_from_pin_centre")

function jackFp(ref: string, x: number, y: number, angle: number): BoardFootprint {
  return { ref, footprint: "NMJ6HCD2:NEUTRIK_NMJ6HCD2", layer: "F", x, y, angle, pads: [], models: [], start: 0, end: 0 }
}

describe("mountingSide: a part takes its side from its hole, not its footprint's layer", () => {
  const faceHole: TemplateHole = { line: 11, side: "A", dia: 6.55, x: -10.719, y: 26.262 }
  const sideHole: TemplateHole = { line: 15, side: "C", dia: 12.5, x: -6.5, y: -27.5 }

  test("SW1: F.Cu footprint, hole in the face, face on B: sits on B, and differs", () => {
    expect(mountingSide("SW1", "F", faceHole, "B")).toEqual({ side: "B", differsFromLayer: true })
  })

  test("a pot on the face side, a jack in a side wall, and a part with no hole keep their layer", () => {
    expect(mountingSide("POT1", "B", faceHole, "B")).toEqual({ side: "B", differsFromLayer: false })
    expect(mountingSide("J5", "F", sideHole, "B")).toEqual({ side: "F", differsFromLayer: false })
    expect(mountingSide("R1", "F", null, "B")).toEqual({ side: "F", differsFromLayer: false })
  })

  test("a board with its controls on F.Cu takes F for a face part", () => {
    expect(mountingSide("SW1", "B", faceHole, "F")).toEqual({ side: "F", differsFromLayer: true })
  })
})

describe("boardPose: the jacks hang the board", () => {
  const ce = holes.filter((h) => h.side === "C" || h.side === "E")
  const atY = (side: "C" | "E", y: number): TemplateHole => {
    const h = ce.find((x) => x.side === side && x.y === y)
    if (h === undefined) throw new Error(`no ${side} hole at y ${y}`)
    return h
  }

  const twoJacks = (xa: number, xb: number, angleA = 180, angleB = 0) =>
    [jackOnBoard(jackFp("JA", xa, 50, angleA), FRONT, SEATS, AXIS), jackOnBoard(jackFp("JB", xb, 50, angleB), FRONT, SEATS, AXIS)]

  test("two side holes at a known height put the board's F face axis_height above that height, within 0.01", () => {
    const pair = [atY("C", 41.985), atY("E", 41.985)]
    const Z = placeHole(spec, pair[0]!).origin[2]
    const half = innerHalfWidth(spec, Z)
    // a board whose two jacks' fronts are exactly the cavity's width apart, facing -x and +x
    const pose = boardPose(spec, pair, twoJacks(100 - half + FRONT, 100 + half - FRONT), "B")
    const fSurface = applyPose(pose, [100, -50, SEATS.F])
    expect(Math.abs(fSurface[2] - (Z + AXIS))).toBeLessThanOrEqual(0.01)
    expect(Math.abs(fSurface[0])).toBeLessThan(1e-9)
    for (const f of pose.fits) for (const r of f.residual) expect(Math.abs(r)).toBeLessThan(1e-9)
    // facing board -x is facing enclosure +X (side E): the board is turned over
    expect(pose.fits.map((f) => [f.ref, f.side])).toEqual([["JB", "C"], ["JA", "E"]])
  })

  test("a wall_origin reading the spec does not have is refused", () => {
    const pair = [atY("C", 41.985), atY("E", 41.985)]
    expect(() => boardPose(spec, pair, twoJacks(120, 80), "B", "body-mid")).toThrow(/wall_origin/)
  })

  test("jacks that cannot all reach their walls are fitted by least squares, with each jack's residual, never one picked", () => {
    const pair = [atY("C", 41.985), atY("E", 41.985)]
    const pose = boardPose(spec, pair, twoJacks(120, 80), "B")
    const [ra, rb] = pose.fits.map((f) => f.residual[0])
    expect(Math.abs(ra!)).toBeGreaterThan(1)
    expect(ra! + rb!).toBeCloseTo(0, 9)
  })

  test("the face side on B turns the board over about its long axis: board +x is enclosure -X", () => {
    const pair = [atY("C", 41.985), atY("E", 41.985)]
    const pose = boardPose(spec, pair, twoJacks(120, 80), "B")
    expect(pose.rotation).toEqual([[-1, 0, 0], [0, 1, 0], [0, 0, -1]])
    expect(pose.fits.find((f) => f.ref === "JB")?.side).toBe("C")
  })

  test("refuses jacks that do not pair one to one with the holes on their wall", () => {
    const pair = [atY("C", 41.985), atY("E", 41.985)]
    expect(() => boardPose(spec, pair, twoJacks(120, 80, 0, 0), "B")).toThrow(/2 jacks face side C/)
  })

  test("innerHalfWidth is the built body's cavity: probed at each jack hole's height, the inner wall is there within 0.01", () => {
    const dir = tmpDir("cavity-")
    const built = buildEnclosure(spec, holes, dir)
    // rays from the centre along +X and -X at Y 0 (between the side holes), one stopping
    // 0.01 short of the computed inner wall (must meet no material) and one 0.01 past it
    const zs = [...new Set(holes.filter((h) => h.side === "C" || h.side === "E").map((h) => placeHole(spec, h).origin[2]))]
    const rays = zs.flatMap((Z) => [1, -1].flatMap((s) => [-0.01, 0.01].map((d): Ray => ({ origin: [0, 0, Z], dir: [s, 0, 0], length: innerHalfWidth(spec, Z) + d }))))
    const lengths = materialAlong(built.body, rays, dir)
    lengths.forEach((l, i) => {
      if (i % 2 === 0) expect(l).toBeLessThan(1e-6)
      else expect(l).toBeGreaterThan(1e-3)
    })
  }, 600_000)
})

describe("facePlacement: every part that goes through the face", () => {
  const fps = readFootprints(readForkBoard())
  // the board's real pose, as assemble fits it: turned over, centred on the face
  const pose: BoardPose = { rotation: [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], offset: [141.993, 98.481, 23.7], fits: [] }
  const parts = ["SW1", "POT1", "LED1"].map((ref) => {
    const f = fps.find((x) => x.ref === ref)
    if (f === undefined) throw new Error(`no ${ref}`)
    const model = ref.startsWith("SW") ? "dailywell-1ms3t2b1m1" : ref.startsWith("POT") ? "alpha-rv16af41-15r1" : "led-5mm-kingbright-wp7113id-standin"
    return { fp: f, placement: PLACEMENTS[model]! }
  })

  test("on the template as drawn, each finds its hole, and only the toggle is turned over", () => {
    const r = facePlacement(spec, holes, pose, parts, "B")
    expect(r.faceHoles).toEqual({ SW1: 11, POT1: 3, LED1: 9 })
    expect(r.missedHoles).toEqual([])
    expect(r.layerOverrides).toEqual(["SW1"])
  })

  test("a toggle whose hole has moved is listed with its nearest hole and distance, and still turned to the face side", () => {
    const shifted = holes.map((h) => (h.line === 11 ? { ...h, x: h.x + 5 } : h))
    const r = facePlacement(spec, shifted, pose, parts, "B")
    expect(r.faceHoles["SW1"]).toBeUndefined()
    expect(r.missedHoles.length).toBe(1)
    expect(r.missedHoles[0]?.ref).toBe("SW1")
    expect(r.missedHoles[0]?.nearestHole).toBe(11)
    expect(r.missedHoles[0]?.distanceMm).toBeGreaterThan(4.5)
    expect(r.layerOverrides).toEqual(["SW1"])
  })
})

describe("on the SoundSketch board", () => {
  const fps = readFootprints(readForkBoard())
  const fp = (ref: string): BoardFootprint => {
    const f = fps.find((x) => x.ref === ref)
    if (f === undefined) throw new Error(`no ${ref}`)
    return f
  }

  test("G353: each pot's shaft is 16 from its pad row (Alpha), local (0, 17.3), and the footprint's own shaft circle local (0, 16) is kept beside it", () => {
    const pl = PLACEMENTS["alpha-rv16af41-15r1"]!
    if (pl.onPads === undefined) throw new Error("the pot placement has no onPads record (G353)")
    expect(pl.onPads.decision).toBe("G353")
    for (const ref of ["POT1", "POT2", "POT3", "POT4", "POT5", "POT6"]) {
      const a = (fp(ref).angle * Math.PI) / 180
      // the pad row is at local y 1.3; the pins sit 16 from the shaft, so the shaft is at local 17.3
      const [x, y] = modelOriginOnBoard(fp(ref), pl.transform)
      expect(x).toBeCloseTo(fp(ref).x + 17.3 * Math.sin(a), 6)
      expect(y).toBeCloseTo(-(fp(ref).y + 17.3 * Math.cos(a)), 6)
      const [dx, dy] = modelOriginOnBoard(fp(ref), pl.onPads.footprintAxis)
      expect(dx).toBeCloseTo(fp(ref).x + 16 * Math.sin(a), 6)
      expect(dy).toBeCloseTo(-(fp(ref).y + 16 * Math.cos(a)), 6)
      expect(pinMiss({ ref, model: "alpha-rv16af41-15r1", fp: fp(ref) }).miss).toBeCloseTo(0, 9)
    }
  })

  test("G353: a footprint whose pads are not where the 17.3 offset assumes is refused, not moved by a stale offset", () => {
    const f = fp("POT1")
    const edited: BoardFootprint = { ...f, pads: f.pads.map((p) => ({ ...p, y: p.y - 1.3 })) }
    expect(() => assertOnPads({ ref: "POT1", model: "alpha-rv16af41-15r1", fp: edited })).toThrow(/POT1.*pads/)
    expect(() => assertOnPads({ ref: "POT1", model: "alpha-rv16af41-15r1", fp: f })).not.toThrow()
  })

  test("the stacked Seed sits between J6 and J7, USB-C toward J6 pad 1, above the sockets by insulator height plus the pins' excess over insertion depth", () => {
    const p = stackedPose([fp("J6"), fp("J7")], "sullins-pptc201lfbn", "daisy-seed3", { fp: fp("J6"), pad: "1" }, SEATS)
    expect(p.underside).toBeCloseTo(1.6 + 8.509 + (8.4 - 6), 9)
    expect(p.offset[0]).toBeCloseTo((fp("J6").x + fp("J7").x) / 2, 9)
    // model +Y (column 1) points toward board -x, where J6 pad 1 is (x 114.3)
    expect(p.rotation[0][1]).toBeCloseTo(-1, 9)
    expect(p.rotation[2][2]).toBe(1)
  })

  test("faceHoleAt finds a hole only within its radius", () => {
    const h = holes.find((x) => x.side === "A" && x.dia === 8)!
    const o = placeHole(spec, h).origin
    expect(faceHoleAt(spec, holes, o[0] + 3.9, o[1])?.line).toBe(h.line)
    expect(faceHoleAt(spec, holes, o[0] + 4.1, o[1])).toBeNull()
  })
})

describe("the NMJ6HCD2 placement, measured from Neutrik's STEP", () => {
  test("body front face at footprint x front_face_from_pin_centre and the pin rows on the footprint's pads", () => {
    const t = PLACEMENTS["neutrik-nmj6hcd2"]!.transform
    const g = runGeometry(vendorModelPath("neutrik-nmj6hcd2"), t)
    const body = g.levels.find((l) => l.broadFaces > 0 && l.z > 0.1 && l.z < 1)
    expect(body?.x1).toBeCloseTo(FRONT, 2)
    expect(t.offset[0]).toBe(FRONT)
    const xs = [...new Set(g.narrowFaces.filter((f) => f.z < -3.9).map((f) => (Math.abs(f.x) < 0.005 ? 0 : f.x).toFixed(2)))].map(Number).sort((a, b) => a - b)
    expect(xs).toEqual([-6.35, 0, 6.35])
    const tips = g.narrowFaces.filter((f) => f.z < -3.9)
    expect(tips.some((f) => f.y > 0) && tips.some((f) => f.y < 0)).toBe(true)
    // within the pad drill radius (1.4 / 2, Neutrik PCB layout) of the pad rows at y +/-8.115
    for (const f of tips) expect(Math.abs(Math.abs(f.y) - 8.115)).toBeLessThan(0.7)
  }, 600_000)
})
