import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { assemble, TEMPLATE } from "../../tools/cad/assemble.ts"
import { readFootprints, readForkBoard } from "../../tools/cad/board.ts"
import { defaultEnclosureSpecPath, loadEnclosureSpec } from "../../tools/cad/enclosure.ts"
import { repoRoot } from "../../tools/cad/env.ts"
import { judge, loadEnclosureRules, measureOverlaps, type EnclosureRules, type FitMeasurement, type FitResult } from "../../tools/cad/fit.ts"
import { measureFit, resultsTable } from "../../tools/cad/fit-run.ts"
import { loadPartSet } from "../../tools/cad/part-set.ts"
import { parseTaydaTemplate } from "../../tools/cad/template.ts"
import { overlapStep, tmpDir } from "./fixtures.ts"

const NO_RULES: EnclosureRules = { status: "unconfirmed", allowed_overlaps: [] }

function clearance(measured: number, stack: string[], value: number | null = 0): FitMeasurement {
  return {
    check: 7,
    subject: "test clearance",
    measured_mm: measured,
    unit: "mm",
    note: "",
    limit: { kind: "at least", value_mm: value, valueSource: value === null ? "" : "zero: a clearance", ...(value === null ? { valueMissing: "test part has no datum \"x\"" } : {}), stack },
  }
}

function overlap(a: string, b: string, volume: number): FitMeasurement {
  return { check: 1, subject: `${a} x ${b}`, measured_mm: volume, unit: "mm3", note: "", overlap: { a, b, volume_mm3: volume } }
}

describe("judge: limits are published tolerance stack-ups or owner-set values, never chosen here", () => {
  test("a clearance of 0.3 with a 0.4 stack fails", () => {
    const stack = ["a5165-general-0.0", "iso2768m:10", "iso2768m:3"]
    const [r] = judge([clearance(0.3, stack)], NO_RULES)
    expect(r?.limit_mm).toBeCloseTo(0.4, 9)
    expect(r?.verdict).toBe("fail")
    expect(r?.limitSource).toContain("iso2768m:10")
    const [ok] = judge([clearance(0.5, stack)], NO_RULES)
    expect(ok?.verdict).toBe("pass")
  })

  test("a stack with a missing contributor judges not run", () => {
    const [r] = judge([clearance(2, ["pcbway-hole-position", "tayda-drill-diameter"])], NO_RULES)
    expect(r?.verdict).toBe("not run")
    expect(r?.limitSource).toContain("tayda-drill-diameter")
  })

  test("a missing contributor cannot rescue a fit that fails on the known ones: it only adds to the stack", () => {
    const [r] = judge([clearance(-1.7, ["pcbway-hole-position", "tayda-drill-diameter"])], NO_RULES)
    expect(r?.verdict).toBe("fail")
    expect(r?.limitSource).toContain("tayda-drill-diameter")
  })

  test("a missing limit value judges not run unless the measurement fails for any non-negative minimum", () => {
    const [notRun] = judge([clearance(2, ["pcbway-hole-position"], null)], NO_RULES)
    expect(notRun?.verdict).toBe("not run")
    expect(notRun?.limitSource).toContain("no datum")
    const [fail] = judge([clearance(-0.01, ["pcbway-hole-position"], null)], NO_RULES)
    expect(fail?.verdict).toBe("fail")
  })

  test("an overlap not in allowed_overlaps fails, naming both bodies", () => {
    const [r] = judge([overlap("POT1", "enclosure-body", 3)], NO_RULES)
    expect(r?.verdict).toBe("fail")
    expect(`${r?.subject} ${r?.limitSource}`).toContain("POT1")
    expect(`${r?.subject} ${r?.limitSource}`).toContain("enclosure-body")
  })

  test("an allowed overlap over its max_mm3 fails, and the verdict is provisional until the owner confirms the list", () => {
    const rules: EnclosureRules = { status: "unconfirmed", allowed_overlaps: [{ ref: "daisy-seed", other: "J6", feature: "header pins in the socket", max_mm3: 10, note: "test" }] }
    const [over] = judge([overlap("J6", "daisy-seed", 12)], rules)
    expect(over?.verdict).toBe("fail")
    const [under] = judge([overlap("J6", "daisy-seed", 8)], rules)
    expect(under?.verdict).toBe("pass")
    expect(under?.limitSource).toMatch(/PROVISIONAL/)
  })

  test('a check with no limit judges "no limit"', () => {
    const m: FitMeasurement = { check: 5, subject: "J4 axis to hole axis", measured_mm: 2, unit: "deg", note: "", limit: null }
    expect(judge([m], NO_RULES)[0]?.verdict).toBe("no limit")
  })

  test('a measurement that could not be taken judges "not run", naming why', () => {
    const m: FitMeasurement = { check: 4, subject: "FS1 bushing reach", measured_mm: null, unit: "mm", note: "", notRun: "A-7904 has no datum \"bushing_len\"", hole: 6 }
    const [r] = judge([m], NO_RULES)
    expect(r?.verdict).toBe("not run")
    expect(r?.limitSource).toContain("bushing_len")
    expect(r?.hole).toBe(6)
  })
})

describe("the fit checks on the Digi-Key part set", () => {
  test(
    "every check measures; the template's known misfits fail with their cites; nothing missing passes",
    () => {
      const fps = readFootprints(readForkBoard())
      const holes = parseTaydaTemplate(fs.readFileSync(path.join(repoRoot(), TEMPLATE), "utf8"))
      const set = loadPartSet(path.join(repoRoot(), "docs/soundsketch/enclosure/parts-digikey.json"), fps.map((f) => f.ref), holes)
      const a = assemble(set, tmpDir("fit-digikey-"))
      const results = judge(measureFit(a, set), loadEnclosureRules())
      for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) expect(results.some((r) => r.check === n)).toBe(true)
      const row = (s: string): FitResult => {
        const r = results.find((x) => x.subject.startsWith(s))
        if (r === undefined) throw new Error(`no row "${s}"`)
        return r
      }
      // LED bezel A-660 needs 7.7 against the 6.0 drilled; A-2237 needs a 12 cut-out against 8.1
      for (const s of ["LED1 bezel", "LED2 bezel"]) {
        const r = row(s)
        expect(r.check === 3 && r.verdict === "fail" && r.measured_mm === -1.7).toBe(true)
        expect(r.limitSource).toContain("A-660")
      }
      const dc = results.find((r) => r.check === 3 && r.hole === 14)
      expect(dc?.verdict).toBe("fail")
      expect(dc?.measured_mm).toBe(-3.9)
      // finding F1: every pot's pins miss their pads by 1.3
      for (const p of ["POT1", "POT2", "POT3", "POT4", "POT5", "POT6"]) {
        const r = row(`${p} pins to pads`)
        expect(r.verdict).toBe("fail")
        expect(r.measured_mm).toBeCloseTo(1.3, 2)
        expect(r.hole).toBe(a.faceHoles[p])
      }
      const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
      for (const f of a.pose.fits) {
        const angle = results.find((r) => r.check === 5 && r.unit === "deg" && r.hole === f.hole)
        expect(angle?.verdict).toBe("no limit")
        expect(angle?.measured_mm).toBeCloseTo(spec.draft_deg, 3)
      }
      expect(row("J6 x daisy-seed").verdict).toBe("pass")
      expect(row("J6 x daisy-seed").limitSource).toMatch(/PROVISIONAL/)
      expect(results.some((r) => r.check === 1 && r.subject.includes("POT1") && r.subject.includes("pcb") && r.verdict === "fail")).toBe(true)
      expect(row("daisy-seed to the lid").measured_mm).toBeGreaterThan(0)
      // every row other than overlaps and the lid bears on a template line
      for (const r of results.filter((x) => x.check >= 2 && x.check <= 7)) expect(r.hole).toBeDefined()
      // a missing datum is never a pass
      for (const r of results.filter((x) => x.limitSource.includes("MISSING") || x.notRun !== undefined)) expect(r.verdict === "pass").toBe(false)
      const table = resultsTable(results)
      const passes = results.filter((r) => r.verdict === "pass").length
      expect(table).toContain(`${results.length} rows: ${passes} pass,`)
    },
    { timeout: 600_000 },
  )
})

describe("measureOverlaps reads the bodies of an assembly STEP", () => {
  test(
    "on a two-body fixture with a known 1 mm overlap, measureFit reports it",
    () => {
      const step = overlapStep(path.join(tmpDir("fit-"), "overlap.step"))
      const m = measureOverlaps(step)
      const hits = m.filter((x) => x.overlap !== undefined)
      expect(hits.length).toBe(1)
      const o = hits[0]?.overlap
      expect([o?.a, o?.b].sort()).toEqual(["a", "b"])
      // two 5 mm cubes overlapping by 1 mm along X: 1 x 5 x 5
      expect(o?.volume_mm3).toBeCloseTo(25, 3)
    },
    { timeout: 180_000 },
  )
})
