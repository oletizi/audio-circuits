import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { buildEnclosure, defaultEnclosureSpecPath, loadEnclosureSpec, materialAlong, placeHole } from "../../tools/cad/enclosure.ts"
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
      expect([side, ...cross.map((n) => n + 0)]).toEqual([side, ...f.outward.map((n) => n + 0)])
    }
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
    expect(near(b.origin[1], L / 2)).toBe(true) // the +y end wall, the one the pots are nearest
    expect(b.outward).toEqual([0, 1, 0])
    expect(near(b.origin[2], spec.sides.B.origin[2] - 7)).toBe(true)
    expect(b.origin[2]).toBeLessThan(spec.sides.B.origin[2]) // toward the lid (z = 0)
  })

  test("C and E holes: pot end at y 41.985, jack rows at one depth, nearer the lid than the face", () => {
    const ce = placed.filter((p) => p.side === "C" || p.side === "E")
    expect(ce.length).toBe(4)
    const zs = new Set(ce.map((p) => p.origin[2].toFixed(6)))
    expect(zs.size).toBe(1)
    const z = ce[0].origin[2]
    expect(near(z, spec.sides.C.origin[2] - 6.5)).toBe(true) // 6.5 mm from the panel centre, toward the lid
    expect(z).toBeLessThan(spec.sides.C.origin[2])
    for (const p of ce) {
      expect([41.985, -27.5]).toContain(p.origin[1])
      expect(near(Math.abs(p.origin[0]), W / 2)).toBe(true)
      expect(p.origin[0] < 0).toBe(p.side === "C")
    }
    expect(ce.filter((p) => p.origin[1] === 41.985).length).toBe(2)
  })

  test("face frame reproduces drill-check.py's mapping: board right is +X and board up (KiCad -y) is +Y", () => {
    const a = spec.sides.A
    expect(a.xAxis).toEqual([1, 0, 0]) // template x = board x - centroid x
    expect(a.yAxis).toEqual([0, 1, 0]) // template y = -(board y - centroid y)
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
