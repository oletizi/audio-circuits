import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { readFootprints, readForkBoard, type BoardFootprint } from "../../tools/cad/board.ts"
import { defaultEnclosureSpecPath, loadEnclosureSpec, placeHole } from "../../tools/cad/enclosure.ts"
import { repoRoot } from "../../tools/cad/env.ts"
import { runGeometry } from "../../tools/cad/geometry.ts"
import { applyPose, boardPose, faceHoleAt, innerHalfWidth, jackOnBoard, modelOriginOnBoard, mountingSide, PLACEMENTS, stackedPose } from "../../tools/cad/place.ts"
import { parseTaydaTemplate, type TemplateHole } from "../../tools/cad/template.ts"
import { vendorModelPath } from "../../tools/cad/vendor.ts"

const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
const holes = parseTaydaTemplate(fs.readFileSync(path.join(repoRoot(), "docs/soundsketch/drill/tayda-125B-soundsketch.txt"), "utf8"))
const SEATS = { F: 1.6, B: 0 }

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

  test("two side holes at a known height put the board's F face 8.14 above that height, within 0.01", () => {
    const pair = [atY("C", 41.985), atY("E", 41.985)]
    const Z = placeHole(spec, pair[0]!).origin[2]
    const half = innerHalfWidth(spec, Z)
    const front = 10.35
    // a board whose two jacks' fronts are exactly the cavity's width apart, facing -x and +x
    const jacks = [jackOnBoard(jackFp("JA", 100 - half + front, 50, 180), front, SEATS, 8.14), jackOnBoard(jackFp("JB", 100 + half - front, 50, 0), front, SEATS, 8.14)]
    const pose = boardPose(spec, pair, jacks, "B")
    const fSurface = applyPose(pose, [100, -50, SEATS.F])
    expect(Math.abs(fSurface[2] - (Z + 8.14))).toBeLessThanOrEqual(0.01)
    expect(Math.abs(fSurface[0])).toBeLessThan(1e-9)
    for (const f of pose.fits) for (const r of f.residual) expect(Math.abs(r)).toBeLessThan(1e-9)
    // facing board -x is facing enclosure +X (side E): the board is turned over
    expect(pose.fits.map((f) => [f.ref, f.side])).toEqual([["JB", "C"], ["JA", "E"]])
  })

  test("the wall_origin reading moves the board with the holes", () => {
    const pair = [atY("C", 41.985), atY("E", 41.985)]
    const jacks = [jackOnBoard(jackFp("JA", 120, 50, 180), 10.35, SEATS, 8.14), jackOnBoard(jackFp("JB", 80, 50, 0), 10.35, SEATS, 8.14)]
    const a = boardPose(spec, pair, jacks, "B", "body-mid").offset[2]
    const b = boardPose(spec, pair, jacks, "B", "shared-edge").offset[2]
    expect(b - a).toBeCloseTo(21.85 - 20.5, 9)
  })

  test("jacks that cannot all reach their walls are fitted by least squares, with each jack's residual, never one picked", () => {
    const pair = [atY("C", 41.985), atY("E", 41.985)]
    const jacks = [jackOnBoard(jackFp("JA", 120, 50, 180), 10.35, SEATS, 8.14), jackOnBoard(jackFp("JB", 80, 50, 0), 10.35, SEATS, 8.14)]
    const pose = boardPose(spec, pair, jacks, "B")
    const [ra, rb] = pose.fits.map((f) => f.residual[0])
    expect(Math.abs(ra!)).toBeGreaterThan(1)
    expect(ra! + rb!).toBeCloseTo(0, 9)
  })

  test("the face side on B turns the board over about its long axis: board +x is enclosure -X", () => {
    const pair = [atY("C", 41.985), atY("E", 41.985)]
    const jacks = [jackOnBoard(jackFp("JA", 120, 50, 180), 10.35, SEATS, 8.14), jackOnBoard(jackFp("JB", 80, 50, 0), 10.35, SEATS, 8.14)]
    const pose = boardPose(spec, pair, jacks, "B")
    expect(pose.rotation).toEqual([[-1, 0, 0], [0, 1, 0], [0, 0, -1]])
    expect(pose.fits.find((f) => f.ref === "JB")?.side).toBe("C")
  })

  test("refuses jacks that do not pair one to one with the holes on their wall", () => {
    const pair = [atY("C", 41.985), atY("E", 41.985)]
    const jacks = [jackOnBoard(jackFp("JA", 120, 50, 0), 10.35, SEATS, 8.14), jackOnBoard(jackFp("JB", 80, 50, 0), 10.35, SEATS, 8.14)]
    expect(() => boardPose(spec, pair, jacks, "B")).toThrow(/2 jacks face side C/)
  })
})

describe("on the SoundSketch board", () => {
  const fps = readFootprints(readForkBoard())
  const fp = (ref: string): BoardFootprint => {
    const f = fps.find((x) => x.ref === ref)
    if (f === undefined) throw new Error(`no ${ref}`)
    return f
  }

  test("each pot model's origin (its shaft axis) is the footprint's stored shaft circle, local (0, 16), on the board", () => {
    const t = PLACEMENTS["alpha-rv16af41-15r1"]!.transform
    for (const ref of ["POT1", "POT2", "POT3", "POT4", "POT5", "POT6"]) {
      const [x, y] = modelOriginOnBoard(fp(ref), t)
      // the stored shaft circle is at local (0, 16); rotated by the footprint
      const a = (fp(ref).angle * Math.PI) / 180
      expect(x).toBeCloseTo(fp(ref).x + 16 * Math.sin(a), 6)
      expect(y).toBeCloseTo(-(fp(ref).y + 16 * Math.cos(a)), 6)
    }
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
  test("body front face at footprint x 10.35 and the pin rows on the footprint's pads", () => {
    const g = runGeometry(vendorModelPath("neutrik-nmj6hcd2"), PLACEMENTS["neutrik-nmj6hcd2"]!.transform)
    const body = g.levels.find((l) => l.broadFaces > 0 && l.z > 0.1 && l.z < 1)
    expect(body?.x1).toBeCloseTo(10.35, 2)
    const xs = [...new Set(g.narrowFaces.filter((f) => f.z < -3.9).map((f) => (Math.abs(f.x) < 0.005 ? 0 : f.x).toFixed(2)))].map(Number).sort((a, b) => a - b)
    expect(xs).toEqual([-6.35, 0, 6.35])
    const tips = g.narrowFaces.filter((f) => f.z < -3.9)
    expect(tips.some((f) => f.y > 0) && tips.some((f) => f.y < 0)).toBe(true)
    // within the pad drill radius (1.4 / 2, Neutrik PCB layout) of the pad rows at y +/-8.115
    for (const f of tips) expect(Math.abs(Math.abs(f.y) - 8.115)).toBeLessThan(0.7)
  }, 600_000)
})
