import { describe, expect, test } from "bun:test"
import * as fs from "node:fs"
import * as path from "node:path"
import { CURVE_IDS, validateFixture } from "../../circuits/cat22/reference/format.ts"
import { validateDetectorStagesTraces } from "../../tools/cat22-reference/detector-stages-traces.ts"

// C1-C6 are the reference curves; the gain-stage fixtures are fitting data, checked below;
// control-voltage and detector-stages are diagnostic data, with no acceptance role, each checked
// below by its own test (the reference-curve tests require "Reconstruction agreement").
const REFERENCE_CURVES = CURVE_IDS.filter(
  (c) => c !== "gain-stage" && c !== "control-voltage" && c !== "detector-stages",
)

const DIR = path.resolve(import.meta.dir, "../../circuits/cat22/reference/fixtures")

describe("written fixtures", () => {
  for (const curve of REFERENCE_CURVES) {
    test(`${curve}.json validates as a ${curve} fixture`, () => {
      const fixture = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, `${curve}.json`), "utf8")))
      expect(fixture.curve).toBe(curve)
      expect(fixture.provenance.validationClass).toBe("Reconstruction agreement")
    })
  }

  for (const name of ["gain-stage.json", "gain-stage-range.json"]) {
    test(`${name} validates as gain-stage fitting data with no tolerance`, () => {
      const fixture = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, name), "utf8")))
      expect(fixture.curve).toBe("gain-stage")
      expect(fixture.provenance.validationClass).toBe("fitting data (not an acceptance curve)")
      expect(fixture.tolerances).toEqual([])
    })
  }

  test("control-voltage.json validates as diagnostic data with no tolerance", () => {
    const fixture = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, "control-voltage.json"), "utf8")))
    expect(fixture.curve).toBe("control-voltage")
    expect(fixture.provenance.validationClass).toBe("diagnostic (not fitting data, not an acceptance curve)")
    expect(fixture.tolerances).toEqual([])
    expect(fixture.series.map((s) => [s.variant, s.coordinates.band, s.coordinates.frequencyHz, s.rows.length]))
      .toEqual([1, 2, 3, 4].map((b) => ["stock", b, 1000, 4]))
  })

  test("detector-stages.json validates as diagnostic data with no tolerance", () => {
    const fixture = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, "detector-stages.json"), "utf8")))
    expect(fixture.curve).toBe("detector-stages")
    expect(fixture.provenance.validationClass).toBe("diagnostic (not fitting data, not an acceptance curve)")
    expect(fixture.tolerances).toEqual([])
    expect(fixture.series.map((s) => [s.variant, s.coordinates.band, s.coordinates.frequencyHz, s.rows.length]))
      .toEqual([1, 2, 3, 4].map((b) => ["stock", b, 1000, 4]))
  })

  test("detector-stages-traces.json validates and carries the fixture's provenance", () => {
    const fixture = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, "detector-stages.json"), "utf8")))
    const traces = validateDetectorStagesTraces(JSON.parse(fs.readFileSync(path.join(DIR, "detector-stages-traces.json"), "utf8")))
    expect(traces.provenance).toEqual(fixture.provenance)
    expect(traces.traces).toHaveLength(16)
  })

  test("C5 carries its C3 check, not the pending note", () => {
    const fixture = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, "C5.json"), "utf8")))
    expect(fixture.notes).not.toContain("C3 check pending")
    expect(fixture.notes.filter((n) => n.startsWith("C5 against C3 boost"))).toHaveLength(2)
  })

  test("C4's approved tolerance names stock and studio trick only", () => {
    const fixture = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, "C4.json"), "utf8")))
    expect(fixture.tolerances.map((t) => t.appliesTo)).toEqual(["all grid points, 20 Hz to the 20 kHz grid point inclusive; stock and studio trick"])
  })

  test("provenance level reference and card state carry the corrected text", () => {
    for (const curve of REFERENCE_CURVES) {
      const { provenance } = validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, `${curve}.json`), "utf8")))
      expect(provenance.levelReference).toContain("dBV")
      expect(provenance.levelReference).toContain("Dolby Level")
      expect(provenance.levelReference).not.toContain("U37 output")
      expect(provenance.cardState).toContain("All four bands are inside the Cat. 35 ranges")
    }
  })

  test("written tolerance values match the approved literals", () => {
    const tolerances = (curve: string) =>
      validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, `${curve}.json`), "utf8"))).tolerances
    const approved = (curve: string) => tolerances(curve).filter((t) => t.plusMinus !== null)
    expect(approved("C1").map((t) => [t.plusMinus, t.unit, t.status])).toEqual([[0.5, "dB", "approved"]])
    const c2 = approved("C2")
    expect(c2.map((t) => [t.plusMinus, t.unit, t.status])).toEqual([[3, "deg", "approved"], [2, "deg", "approved"]])
    expect(c2[0]?.appliesTo.startsWith("stock")).toBe(true)
    expect(c2[1]?.appliesTo.startsWith("studio trick")).toBe(true)
    for (const curve of ["C3", "C4", "C5"]) {
      expect(approved(curve).map((t) => [t.plusMinus, t.unit, t.status])).toEqual([[0.5, "dB", "approved"]])
    }
    expect(approved("C6").map((t) => [t.plusMinus, t.unit, t.status, t.appliesTo])).toEqual([
      [10, "percent", "approved", "valid afterDrive t10/t90 times (non-null cells), stock and studio trick"],
    ])
  })
})
