import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { compareModel, loadExpectations, readFootprint } from "../../tools/cad/check-model.ts"
import { buildGenerated, checkGenerated, generatedStepPath, GENERATED, measureStep, type GeneratedModel } from "../../tools/cad/generated.ts"
import { runGeometry, type Transform } from "../../tools/cad/geometry.ts"
import { repoRoot } from "../../tools/cad/env.ts"
import { footprintFile, tmpDir } from "./fixtures.ts"

const T = 300_000

describe("datasheet-built models", () => {
  test.each(GENERATED.map((m) => [m.name, m] as const))("%s agrees with its own cited dimensions", (_n, m) => {
    expect(checkGenerated(m)).toEqual([])
    expect(m.checks.length).toBeGreaterThan(0)
    for (const c of m.checks) expect(c.cite.trim()).not.toBe("")
    for (const d of m.datums) expect(d.cite.trim()).not.toBe("")
  }, T)

  test.each(GENERATED.map((m) => [m.name, m] as const))("%s lists what it draws exactly, approximately and not at all", (_n, m) => {
    expect(m.exact.length).toBeGreaterThan(0)
    expect(Array.isArray(m.approximate)).toBe(true)
    expect(Array.isArray(m.omitted)).toBe(true)
    expect(m.datums.length).toBeGreaterThan(0)
    for (const d of m.datums) expect(d.name).toMatch(/^[a-z0-9_]+$/)
    expect(fs.readFileSync(path.join(repoRoot(), m.generator), "utf8")).toContain("OMITTED")
  })

  test("exactly the two LEDs and the knob are stand-ins, each with a sentence saying for what and from which document", () => {
    const standIns = GENERATED.filter((m) => m.standIn !== null).map((m) => m.name).sort()
    expect(standIns).toEqual(["led-3mm-kingbright-wp710a10id-standin", "led-5mm-kingbright-wp7113id-standin", "tayda-a7156-knob"])
    for (const m of GENERATED) if (m.standIn !== null) expect(m.standIn.trim().length).toBeGreaterThan(20)
  })

  test("a stand-in's datums cite only documents that were read: no cite names a Tayda page for an LED", () => {
    for (const m of GENERATED.filter((g) => g.name.startsWith("led-"))) {
      for (const d of m.datums) {
        expect(d.cite).toContain("Kingbright")
        expect(d.cite).not.toContain("Tayda")
      }
    }
  })

  test.each(GENERATED.map((m) => [m.name, m] as const))("%s: the committed STEP is what its generator builds (bbox 0.01 mm, volume 0.1%)", (_n, m) => {
    const dir = tmpDir("cad-gen-")
    const fresh = path.join(dir, "fresh.step")
    buildGenerated(m, fresh)
    const a = measureStep(fresh)
    const b = measureStep(generatedStepPath(m))
    a.bbox.forEach((v, i) => expect(Math.abs(v - (b.bbox[i] ?? NaN))).toBeLessThanOrEqual(0.01))
    expect(Math.abs(a.volume - b.volume) / b.volume).toBeLessThanOrEqual(0.001)
  }, T)
})

function model(name: string): GeneratedModel {
  const m = GENERATED.find((g) => g.name === name)
  if (m === undefined) throw new Error(`no generated model "${name}"`)
  return m
}

function against(name: string, fp: string, t: Transform, expectName?: string) {
  const expect_ = expectName === undefined ? undefined : loadExpectations()[expectName]
  return compareModel(readFootprint(fp), runGeometry(generatedStepPath(model(name)), t), expect_)
}

const NO_TURN = { offset: [0, 0, 0], rotate: [0, 0, 0], scale: [1, 1, 1] } as const
const POT_FP = path.join(import.meta.dir, "fixtures", "Pot_RightAngle_LongPin_16mm.kicad_mod")
// The pot's pins are at model Y = -16; the footprint has its terminal row on the other side of the axis.
const POT_ON_FORK_AXIS: Transform = { offset: [0, -16, 0], rotate: [0, 0, 180], scale: [1, 1, 1] }

describe("models against the SoundSketch footprints", () => {
  const dir = tmpDir("cad-gen-fp-")

  test("pot: seated on the fork footprint's own shaft axis, its pins land 1.3 mm from the pads (datasheet row 16 mm, fork footprint 14.7 mm)", () => {
    const r = against("alpha-rv16af41-15r1", POT_FP, POT_ON_FORK_AXIS, "Pot_RightAngle_LongPin_16mm")
    expect(r.failures.filter((f) => f.startsWith("pad "))).toHaveLength(3)
    for (const f of r.failures.filter((x) => x.startsWith("pad "))) expect(f).toContain("nearest 1.3 mm")
    expect(r.failures.filter((f) => !f.startsWith("pad ") && !f.startsWith("model pin"))).toEqual([])
  }, T)

  test("pot: on pads at the datasheet's 16 mm row it passes, seat 1.6 and mounting face 10.7 included", () => {
    const fp = footprintFile(path.join(dir, "PotDatasheet.kicad_mod"), "Pot_RightAngle_LongPin_16mm", [[-5, 0], [0, 0], [5, 0]], 1.2)
    expect(against("alpha-rv16af41-15r1", fp, POT_ON_FORK_AXIS, "Pot_RightAngle_LongPin_16mm")).toEqual({ ok: true, failures: [] })
  }, T)

  test("toggle: on the footprint's pad centres (round drill at the slot's 1 mm width) it passes", () => {
    const fp = footprintFile(path.join(dir, "Toggle.kicad_mod"), "SW_Toggle_SPDT_lugs", [[-4.6736, 0], [0, 0], [4.7244, 0]], 1)
    expect(against("dailywell-1ms3t2b1m1", fp, NO_TURN)).toEqual({ ok: true, failures: [] })
  }, T)

  test("toggle: each lug blade's 2.03 width runs ACROSS the terminal row and its thickness along it (Dailywell 1M p.3 bottom view; the footprint's oval slots are 1.0 along the row, 2.3 across)", () => {
    const g = runGeometry(generatedStepPath(model("dailywell-1ms3t2b1m1")), NO_TURN)
    const ends = g.levels.find((l) => Math.abs(l.z + 3.96) < 0.01)
    if (ends === undefined) throw new Error("the toggle model has no lug-end level at z -3.96")
    // three blades 4.70 apart along X: the row spans 2 x 4.70 plus one blade thickness (0.5, approximate)
    expect(ends.x1 - ends.x0).toBeCloseTo(2 * 4.7 + 0.5, 2)
    expect(ends.y1 - ends.y0).toBeCloseTo(2.03, 2)
  }, T)

  test("led: both pads pass for each size, pad 1 under the cathode", () => {
    const fp = footprintFile(path.join(dir, "Led.kicad_mod"), "PinHeader_1x02_P2.54mm_Vertical", [[0, 0], [0, 2.54]], 0.9)
    const t: Transform = { offset: [0, -1.27, 0], rotate: [0, 0, 0], scale: [1, 1, 1] }
    for (const n of ["led-5mm-kingbright-wp7113id-standin", "led-3mm-kingbright-wp710a10id-standin"]) expect(against(n, fp, t)).toEqual({ ok: true, failures: [] })
  }, T)

  test("sockets: every pin of the fork's 1x20 footprint is matched; the only complaint is that a 2.54 mm wide insulator has no 3 mm wide seat face (check-model's feature rule, not a pin mismatch)", () => {
    const fp = path.join(repoRoot(), ".tools", "soundsketch", "hardware", "pcb", "CustomFootprints.pretty", "PinSocket1x20_P2.54mm_Vertical_JLCPCB.kicad_mod")
    if (!fs.existsSync(fp)) throw new Error(`${fp} is missing: run 'make soundsketch'`)
    expect(against("sullins-pptc201lfbn", fp, NO_TURN).failures).toEqual(["the model has no broad horizontal face to seat on"])
  }, T)

  test("seed3: its 40 pins fall on the datasheet's landing pattern", () => {
    const pads: (readonly [number, number])[] = []
    for (const x of [-7.62, 7.62]) for (let i = 0; i < 20; i++) pads.push([x, (i - 9.5) * 2.54])
    const fp = footprintFile(path.join(dir, "Seed.kicad_mod"), "Seed3_landing", pads, 1.0)
    expect(against("daisy-seed3", fp, NO_TURN)).toEqual({ ok: true, failures: [] })
  }, T)
})
