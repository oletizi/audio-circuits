import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { buildEnclosure, wallOriginZ, defaultEnclosureSpecPath, loadEnclosureSpec, materialAlong, placeHole } from "../../tools/cad/enclosure.ts"
import type { Ray } from "../../tools/cad/enclosure.ts"
import { parseTaydaTemplate } from "../../tools/cad/template.ts"
import { runGeometry } from "../../tools/cad/geometry.ts"
import { repoRoot } from "../../tools/cad/env.ts"
import { tmpDir } from "./fixtures.ts"

const T = 600_000
const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
const holes = parseTaydaTemplate(fs.readFileSync(path.join(repoRoot(), "docs/soundsketch/drill/tayda-125B-soundsketch.txt"), "utf8"))
const [W, L, H] = spec.outer
const placed = holes.map((h) => placeHole(spec, h))
const near = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol

describe("side frames, folded from Tayda's Box Tool net", () => {
  test("every frame is right-handed with the outward normal toward the viewer, and outward = x cross y", () => {
    for (const [side, f] of Object.entries(spec.sides)) {
      const [a, b] = [f.xAxis, f.yAxis]
      const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
      cross.forEach((n, i) => expect(Math.abs(n - f.outward[i]!)).toBeLessThan(1e-12))
      expect(Math.hypot(...f.outward)).toBeCloseTo(1, 12)
    }
  })

  test("the walls' outer faces are drafted 2 deg like the inner: B, C, D, E normals tilt 2 deg toward the face; side A is square", () => {
    const d = (spec.draft_deg * Math.PI) / 180
    expect(spec.sides.A.outward).toEqual([0, 0, 1])
    for (const side of ["B", "C", "D", "E"] as const) {
      const f = spec.sides[side]
      expect(f.outward[2]).toBeCloseTo(Math.sin(d), 12) // tilted toward +z, the face
      expect(Math.hypot(f.outward[0], f.outward[1])).toBeCloseTo(Math.cos(d), 12)
    }
  })

  test("the built body's outer width at the face is J and K less the draft over the 35.3 body height", () => {
    const t = Math.tan((spec.draft_deg * Math.PI) / 180)
    expect(L - 2 * 35.3 * t).toBeCloseTo(119.635, 2)
    expect(spec.sides.B.origin[1]).toBeCloseTo(L / 2 - 17.65 * t, 9) // face centre at mid-height, inboard of J/2
    expect(spec.sides.C.origin[0]).toBeCloseTo(-(W / 2 - 17.65 * t), 9)
  })

  test("face holes land on the front panel, pots toward B (+y), footswitches toward D", () => {
    const face = placed.filter((p) => p.side === "A")
    for (const p of face) expect(near(p.origin[2], H)).toBe(true)
    const pot = placed[0]
    expect([pot.origin[0], pot.origin[1]]).toEqual([-21.438, 9.378])
    const fs1 = placed.filter((p) => p.dia === 13)
    for (const p of fs1) expect(p.origin[1]).toBe(-45.3)
  })

  test("side B's hole is on the end wall nearest the pots, 7 mm from the panel centre toward the lid", () => {
    const b = placed.find((p) => p.side === "B")
    if (b === undefined) throw new Error("no B hole")
    expect(b.origin[1]).toBeGreaterThan(L / 2 - 2) // the +y end wall, the one the pots are nearest
    expect(b.outward).toEqual(spec.sides.B.outward)
    expect(near(b.origin[2], spec.sides.B.origin[2] - 7 * Math.cos((spec.draft_deg * Math.PI) / 180))).toBe(true)
    expect(b.origin[2]).toBeLessThan(spec.sides.B.origin[2]) // toward the lid (z = 0)
  })

  test("C and E holes: pot end at y 41.985, jack rows at one depth, nearer the lid than the face", () => {
    const ce = placed.filter((p) => p.side === "C" || p.side === "E")
    expect(ce.length).toBe(4)
    const zs = new Set(ce.map((p) => p.origin[2].toFixed(6)))
    expect(zs.size).toBe(1)
    const z = ce[0].origin[2]
    expect(near(z, spec.sides.C.origin[2] - 6.5 * Math.cos((spec.draft_deg * Math.PI) / 180))).toBe(true) // 6.5 mm from the panel centre, toward the lid
    expect(z).toBeLessThan(spec.sides.C.origin[2])
    for (const p of ce) {
      expect([41.985, -27.5]).toContain(p.origin[1])
      expect(Math.abs(p.origin[0])).toBeGreaterThan(W / 2 - 2)
      expect(p.origin[0] < 0).toBe(p.side === "C")
    }
    expect(ce.filter((p) => p.origin[1] === 41.985).length).toBe(2)
  })

  test("face frame reproduces drill-check.py's mapping: template x and y are enclosure X and Y, seen from outside the face", () => {
    const a = spec.sides.A
    // drill-check.py: template x = -(KiCad x - centroid x) with the pots on B.Cu (the board turned over), +(...) on F.Cu
    expect(a.xAxis).toEqual([1, 0, 0])
    expect(a.yAxis).toEqual([0, 1, 0]) // template y = -(KiCad y - centroid y)
    expect(a.outward).toEqual([0, 0, 1])
  })

  test("drill-check.py on the fork's board puts every pot within 0.09 mm of a template hole", () => {
    const pcb = path.join(repoRoot(), ".tools/soundsketch/hardware/pcb/Soundsketch.kicad_pcb")
    if (!fs.existsSync(pcb)) throw new Error(`${pcb} is missing: run 'make soundsketch'`)
    const r = spawnSync("python3", ["-I", path.join(repoRoot(), "docs/soundsketch/scripts/drill-check.py"), pcb, path.join(repoRoot(), "docs/soundsketch/drill/tayda-125B-soundsketch.txt")], { encoding: "utf8" })
    expect(r.status).toBe(0)
    const pots = r.stdout.split("\n").filter((l) => l.startsWith("POT"))
    expect(pots.length).toBe(6)
    for (const l of pots) expect(Number(l.trim().split(/\s+/).pop())).toBeLessThanOrEqual(0.09)
    // the board is turned over (pots on B.Cu): each part of a left/right pair is on its own hole,
    // the one the 3D assembly puts it in (POT1 in hole 3, SW1 in 11, LED1 in 9), not its partner's
    const holeOf = (ref: string): string | undefined => r.stdout.split("\n").find((l) => l.startsWith(`${ref} `))?.match(/hole\s+(\d+)/)?.[1]
    expect([holeOf("POT1"), holeOf("POT3"), holeOf("SW1"), holeOf("SW2"), holeOf("LED1"), holeOf("LED2")]).toEqual(["3", "4", "11", "12", "9", "10"])
  })
})

describe("every dimension traces to a letter on Tayda's datasheet TAYDA-A-5165", () => {
  const raw: Record<string, unknown> = JSON.parse(fs.readFileSync(defaultEnclosureSpecPath(), "utf8"))
  const tan = Math.tan((spec.draft_deg * Math.PI) / 180)

  test("outer J 122.1 x K 67, overall 39.3, body height L 35.3, lid 4 above the rim", () => {
    expect(spec.outer).toEqual([67, 122.1, 39.3])
    expect(spec.lid_mm).toBe(4)
    expect(spec.outer[2] - spec.lid_mm).toBeCloseTo(35.3, 9) // L
  })

  test("wall N 2.2, floor M 2.3, inside depth I 33, wall angle 92 deg = 2 deg draft", () => {
    expect(spec.wall_mm).toBe(2.2)
    expect(spec.floor_mm).toBe(2.3)
    expect(spec.outer[2] - spec.lid_mm - spec.floor_mm).toBeCloseTo(33, 9) // I = L - M
    expect(spec.draft_deg).toBe(2)
  })

  test("the drafted cavity reproduces E 117.7 x G 62.6 at the open end and F 115.4 x H 60.3 at the floor", () => {
    const [W, L] = spec.outer
    const open = [L - 2 * spec.wall_mm, W - 2 * spec.wall_mm]
    expect(open[0]).toBeCloseTo(117.7, 9) // E
    expect(open[1]).toBeCloseTo(62.6, 9) // G
    const floor = open.map((v) => v - 2 * 33 * tan)
    expect(Math.abs(floor[0] - 115.4)).toBeLessThanOrEqual(0.1) // F, sheet tolerance 0.0 = +/-0.10
    expect(Math.abs(floor[1] - 60.3)).toBeLessThanOrEqual(0.1) // H
  })

  test("the general tolerance block, the drilling tolerance, and what is not modelled are stored with cites", () => {
    expect(spec.tolerance.general_mm).toEqual({ "0": 0.5, "0.0": 0.1, "0.00": 0.02 })
    expect(spec.tolerance.angle_deg).toBe(1)
    expect(spec.drill_tolerance_mm).toEqual({ face: 0.5, side: 1 })
    expect(spec.not_modelled.join(" ")).toMatch(/corner radius/)
    expect(spec.not_dimensioned.join(" ")).toMatch(/outer wall.*parallel to the inner/)
    expect(spec.cite["outer_draft"]).toContain("owner asked to confirm")
    expect(raw["inner_radius_mm"]).toBeUndefined()
    expect(raw["outer_radius_mm"]).toBeUndefined()
    expect(spec.cite["tolerance"]).toContain("TAYDA-A-5165")
    expect(spec.cite["drill_tolerance_mm"]).toContain("+/-0.5")
  })

  test("the datasheet is cited by URL and sha256, and the Hammond outline is a comparison only", () => {
    for (const k of ["outer", "wall_mm", "floor_mm", "lid_mm", "draft_deg"]) {
      expect(spec.cite[k]).toContain("TAYDA-A-5165")
    }
    expect(spec.cite["outer"]).toContain("6beb2d3c62948f409496f5c1b998456bc2286569225c27d71c72a45479a1192b")
    expect(JSON.stringify(spec.cite)).not.toContain("Hammond")
  })
})

describe("wall_origin: half the body height from the face edge, confirmed by Tayda's guide and datasheet L", () => {
  const wallHoles = holes.filter((h) => h.side !== "A")

  test("one confirmed reading, 35.3 / 2 = 17.65 below the face; the loader refuses a spec without it", () => {
    expect(spec.wall_origin.status).toBe("confirmed")
    expect(spec.wall_origin.readings.length).toBe(1)
    expect(spec.wall_origin.readings[0]!.z_mm).toBeCloseTo(39.3 - 17.65, 9)
    expect(wallOriginZ(spec)).toBeCloseTo(21.65, 9)
    const raw: Record<string, unknown> = JSON.parse(fs.readFileSync(defaultEnclosureSpecPath(), "utf8"))
    delete raw["wall_origin"]
    const file = path.join(tmpDir("cad-nowall-"), "spec.json")
    fs.writeFileSync(file, JSON.stringify(raw))
    expect(() => loadEnclosureSpec(file)).toThrow(/wall_origin/)
  })

  test("wall-hole heights are pinned: B 7 mm, C and E 6.5 mm from the panel centre toward the lid", () => {
    const zOf = (side: "B" | "C" | "E") => {
      const h = wallHoles.find((w) => w.side === side)
      if (h === undefined) throw new Error(`no ${side} hole`)
      return placeHole(spec, h).origin[2]
    }
    const c = Math.cos((spec.draft_deg * Math.PI) / 180)
    expect(zOf("B")).toBeCloseTo(21.65 - 7 * c, 9)
    expect(zOf("C")).toBeCloseTo(21.65 - 6.5 * c, 9)
    expect(zOf("E")).toBeCloseTo(21.65 - 6.5 * c, 9)
  })

  test("a reading that is not in the spec is refused, and the default is the chosen one", () => {
    const h = wallHoles[0]!
    expect(() => placeHole(spec, h, "nope")).toThrow(/wall_origin/)
    expect(placeHole(spec, h).origin).toEqual(placeHole(spec, h, spec.wall_origin.chosen).origin)
  })

  test("the wall panels are centred on the tilted outer face's full extent, mid-height: 17.65 * tan 2 deg inboard of J/2 and K/2", () => {
    const t = Math.tan((spec.draft_deg * Math.PI) / 180)
    expect(spec.sides.B.origin[1]).toBeCloseTo(61.05 - 17.65 * t, 9)
    expect(spec.sides.D.origin[1]).toBeCloseTo(-(61.05 - 17.65 * t), 9)
    expect(spec.sides.C.origin[0]).toBeCloseTo(-(33.5 - 17.65 * t), 9)
    expect(spec.sides.E.origin[0]).toBeCloseTo(33.5 - 17.65 * t, 9)
  })
})

describe("the built enclosure", () => {
  const dir = tmpDir("cad-enclosure-")
  const built = buildEnclosure(spec, holes, dir)

  test("the body and lid together match the spec's outer size within 0.1 mm", () => {
    const body = runGeometry(built.body).bbox
    const lid = runGeometry(built.lid).bbox
    const lo = [0, 1, 2].map((i) => Math.min(body[i], lid[i]))
    const hi = [3, 4, 5].map((i) => Math.max(body[i], lid[i]))
    // runGeometry reports footprint coordinates (Y negated); sizes are unaffected.
    expect(Math.abs(hi[0] - lo[0] - W)).toBeLessThanOrEqual(0.1)
    expect(Math.abs(hi[1] - lo[1] - L)).toBeLessThanOrEqual(0.1)
    expect(Math.abs(hi[2] - lo[2] - H)).toBeLessThanOrEqual(0.1)
  }, T)

  test("the built body's outer end wall is drafted: its outer face 1 mm below the front panel is J/2 less the draft", () => {
    const t = Math.tan((spec.draft_deg * Math.PI) / 180)
    const z = H - 1
    const [along] = materialAlong(built.body, [{ origin: [14.5, 0, z], dir: [0, 1, 0], length: 70 }], dir)
    expect(Math.abs(along! - (L / 2 - (z - spec.lid_mm) * t))).toBeLessThan(0.05)
    const [across] = materialAlong(built.body, [{ origin: [0, 5, z], dir: [1, 0, 0], length: 40 }], dir)
    expect(Math.abs(across! - (W / 2 - (z - spec.lid_mm) * t))).toBeLessThan(0.05)
  }, T)

  test("a ray along outward through each hole centre meets no material; one beside the holes does", () => {
    const rays: Ray[] = placed.map((p) => ({
      origin: [p.origin[0] + 5 * p.outward[0], p.origin[1] + 5 * p.outward[1], p.origin[2] + 5 * p.outward[2]],
      dir: [-p.outward[0], -p.outward[1], -p.outward[2]],
      length: 10,
    }))
    // control: the front panel at (0, 0), which no template hole touches
    rays.push({ origin: [0, 0, H + 5], dir: [0, 0, -1], length: 10 })
    const lengths = materialAlong(built.body, rays, dir)
    placed.forEach((p, i) => expect([p.line, p.side, lengths[i]]).toEqual([p.line, p.side, 0]))
    expect(lengths[lengths.length - 1]).toBeGreaterThan(spec.floor_mm - 0.01)
  }, T)
})
