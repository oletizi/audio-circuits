import { describe, expect, test } from "bun:test"
import * as fs from "node:fs"
import * as path from "node:path"
import {
  CURVE_COORDINATES, CURVE_IDS, findSeries, validateFixture,
} from "../../circuits/cat22/reference/format.ts"
import type {
  CurveId, FixtureSeries, VariantId,
} from "../../circuits/cat22/reference/format.ts"
import { fixtureProvenance } from "../../circuits/cat22/reference/provenance.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const REFERENCE_DIR = path.join(ROOT, "circuits/cat22/reference")

const PROVENANCE = {
  measurementCommit: "abc1234",
  writerCommit: "def5678",
  runtime: { engine: "1.0.0", bun: "1.0.0" },
  schematic: {
    sourceId: "src-loc-cat22-schematic", title: "Dolby CAT22 schematic", revision: "AOC441/3 Issue 4",
  },
  method: {
    analysis: "small-signal AC", solver: "ngspice (eecircuit-engine 1.0.0)", stimulus: "1 V", settling: null,
  },
  modelInputs: [{ name: "R502", evidenceClass: "Estimated", provenance: "docs/cat22/unresolved.md U6" }],
  validationClass: "Reconstruction agreement",
  cardState: "65 mV",
  levelReference: "pin 10, U37",
}

function series(variant: VariantId, coordinates: Record<string, number>): FixtureSeries {
  return {
    variant, coordinates, label: variant, internalCorrectnessOnly: false,
    columns: ["frequencyHz", "gainDb"], rows: [[20, -1.5]],
  }
}

function minimal(): Record<string, unknown> {
  return {
    format: "cat22-reference-curve",
    curve: "C1",
    quantity: "gain",
    provenance: structuredClone(PROVENANCE),
    tolerances: [{
      quantity: "gain", plusMinus: 0.5, unit: "dB", appliesTo: "stock", status: "approved", note: "n",
    }],
    series: [{ ...series("stock", {}), rows: [[20, -1.5], [40, -1.25]] }],
    notes: [],
  }
}

function skeleton(curve: CurveId, list: readonly FixtureSeries[]): Record<string, unknown> {
  return { ...minimal(), curve, series: list }
}

describe("validateFixture", () => {
  test("accepts a minimal valid fixture and returns it deep-equal", () => {
    const input = minimal()
    const result: unknown = validateFixture(input)
    expect(result).toEqual(input)
  })

  test("rejects a wrong format", () => {
    expect(() => validateFixture({ ...minimal(), format: "x" })).toThrow("format")
  })

  test("rejects an unknown curve", () => {
    expect(() => validateFixture({ ...minimal(), curve: "C9" })).toThrow("curve")
  })

  test("rejects a row of the wrong length", () => {
    const bad = { ...minimal(), series: [{ ...series("stock", {}), rows: [[20, 1], [40]] }] }
    expect(() => validateFixture(bad)).toThrow("series[0].rows[1]")
  })

  test("rejects NaN and Infinity cells", () => {
    for (const cell of [NaN, Infinity]) {
      const bad = { ...minimal(), series: [{ ...series("stock", {}), rows: [[20, cell]] }] }
      expect(() => validateFixture(bad)).toThrow("series[0].rows[0][1]")
    }
  })

  test("rejects a missing measurementCommit or writerCommit", () => {
    for (const key of ["measurementCommit", "writerCommit"]) {
      const bad = minimal()
      const prov = structuredClone(PROVENANCE) as Record<string, unknown>
      delete prov[key]
      bad.provenance = prov
      expect(() => validateFixture(bad)).toThrow(`provenance.${key}`)
    }
  })

  test("rejects another validationClass", () => {
    const bad = minimal()
    bad.provenance = { ...PROVENANCE, validationClass: "Measured" }
    expect(() => validateFixture(bad)).toThrow("provenance.validationClass")
  })

  test("rejects empty series", () => {
    expect(() => validateFixture({ ...minimal(), series: [] })).toThrow("series")
  })

  test("rejects duplicate variant and coordinates", () => {
    const bad = skeleton("C1", [series("stock", {}), series("stock", {})])
    expect(() => validateFixture(bad)).toThrow("series[1]")
  })

  test("rejects coordinate keys that differ from the curve", () => {
    expect(() => validateFixture(skeleton("C3", [series("stock", {})]))).toThrow("series[0].coordinates")
    expect(() => validateFixture(skeleton("C1", [series("stock", { frequencyHz: 40 })])))
      .toThrow("series[0].coordinates")
  })
})

describe("complete layouts", () => {
  const FREQS = [40, 80, 200, 1000, 3000, 5000, 9000, 15000]
  const LEVELS = [-40, -30, -20, -10, 0]
  const THREE: readonly VariantId[] = ["stock", "studio-trick", "direct-path"]

  function product(
    variants: readonly VariantId[], key: string, values: readonly number[],
  ): FixtureSeries[] {
    return variants.flatMap((v) => values.map((x) => series(v, { [key]: x })))
  }

  const layouts: Record<CurveId, FixtureSeries[]> = {
    C1: (["stock", "studio-trick", "direct-path", "band-1", "band-2", "band-3", "band-4"] as const)
      .map((v) => series(v, {})),    C2: [series("stock", {}), series("studio-trick", {})],
    C3: product(THREE, "frequencyHz", FREQS),
    C4: product(THREE, "inputDbv", LEVELS),
    C5: [series("stock", {}), series("studio-trick", {})],
    C6: product(["stock", "studio-trick"], "frequencyHz", [1000, 5000]),
  }
  const counts: Record<CurveId, number> = { C1: 7, C2: 2, C3: 24, C4: 15, C5: 2, C6: 4 }

  for (const curve of CURVE_IDS) {
    test(`${curve} layout validates`, () => {
      const list = layouts[curve]
      expect(list.length).toBe(counts[curve])
      const fixture = validateFixture(skeleton(curve, list))
      expect(Object.keys(fixture.series[0].coordinates)).toEqual([...CURVE_COORDINATES[curve]])
    })
  }

  test("findSeries returns the one match and throws on none", () => {
    const fixture = validateFixture(skeleton("C3", layouts.C3))
    expect(findSeries(fixture, "stock", { frequencyHz: 1000 }).coordinates.frequencyHz).toBe(1000)
    expect(() => findSeries(fixture, "stock", { frequencyHz: 7 })).toThrow()
    expect(() => findSeries(fixture, "band-1", { frequencyHz: 1000 })).toThrow()
  })
})

describe("fixtureProvenance", () => {
  test("lists the model inputs", () => {
    const p = fixtureProvenance("small-signal AC", "1 mV", null, "abc")
    expect(p.modelInputs.map((m) => m.name)).toEqual([
      "fitted AOT values", "SPF321_SHUNT (fitted FET)", "SFD108", "U33 leakage additions", "R502", "?M9-1",
    ])
    for (const m of p.modelInputs) expect(m.evidenceClass).toBe("Estimated")
    expect(p.measurementCommit).toBe("abc")
    expect(p.method.solver).toMatch(/^ngspice \(eecircuit-engine \d/)
  })

  test("carries the schematic, card state and level reference", () => {
    const p = fixtureProvenance("derived", "none", null, "abc")
    expect(p.schematic).toEqual({
      sourceId: "src-loc-cat22-schematic", title: "Dolby CAT22 schematic", revision: "AOC441/3 Issue 4",
    })
    expect(p.cardState).toContain("65 mV")
    expect(p.cardState).toContain("55-63 mV")
    expect(p.levelReference).toContain("pin 10")
    expect(p.levelReference).toContain("U37")
    expect(p.validationClass).toBe("Reconstruction agreement")
  })

  test("refuses a dirty tree, ignoring the fixtures directory", () => {
    const dirty = path.join(REFERENCE_DIR, "zz-dirty-test.tmp")
    const fixturesDir = path.join(REFERENCE_DIR, "fixtures")
    const ok = path.join(fixturesDir, "zz-dirty-test.tmp")
    const madeDir = !fs.existsSync(fixturesDir)
    try {
      fs.writeFileSync(dirty, "x")
      expect(() => fixtureProvenance("derived", "none", null, "abc")).toThrow("dirty tree")
      fs.rmSync(dirty)
      fs.mkdirSync(fixturesDir, { recursive: true })
      fs.writeFileSync(ok, "x")
      expect(() => fixtureProvenance("derived", "none", null, "abc")).not.toThrow()
    } finally {
      fs.rmSync(dirty, { force: true })
      fs.rmSync(ok, { force: true })
      if (madeDir) fs.rmSync(fixturesDir, { recursive: true, force: true })
    }
  })
})
