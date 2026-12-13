import { describe, expect, test } from "bun:test"
import {
  CURVE_COORDINATES, CURVE_IDS, findSeries, validateFixture,
} from "../../circuits/cat22/reference/format.ts"
import type {
  CurveId, FixtureSeries, VariantId,
} from "../../circuits/cat22/reference/format.ts"
import {
  assertCleanTree, buildProvenance, DIRTY_CHECK_PATHSPEC, runtimeIdentity,
} from "../../circuits/cat22/reference/provenance.ts"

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

const FITTING_CLASS = "fitting data (not an acceptance curve)"

function fittingData(base: Record<string, unknown>): Record<string, unknown> {
  const provenance = structuredClone(PROVENANCE)
  provenance.validationClass = FITTING_CLASS
  return { ...base, provenance, tolerances: [] }
}

function gainStage(): Record<string, unknown> {
  const list = [series("stock", { band: 1, frequencyHz: 1000 })]
  return fittingData(skeleton("gain-stage", list))
}

describe("gain-stage fixtures", () => {
  test("gain-stage fixture with fitting-data class and no tolerances validates", () => {
    const fixture = validateFixture(gainStage())
    expect(fixture.curve).toBe("gain-stage")
    expect(fixture.provenance.validationClass).toBe(FITTING_CLASS)
    expect(fixture.tolerances).toEqual([])
  })

  test("gain-stage fixture with Reconstruction agreement class is refused", () => {
    const bad = { ...gainStage(), provenance: structuredClone(PROVENANCE) }
    expect(() => validateFixture(bad)).toThrow("fixture invalid at provenance.validationClass:")
  })

  test("C3 fixture with fitting-data class is refused", () => {
    const base = skeleton("C3", [series("stock", { frequencyHz: 1000 })])
    const bad = { ...base, provenance: { ...structuredClone(PROVENANCE), validationClass: FITTING_CLASS } }
    expect(() => validateFixture(bad)).toThrow("fixture invalid at provenance.validationClass:")
  })

  test("C3 fixture with empty tolerances is refused", () => {
    const bad = { ...skeleton("C3", [series("stock", { frequencyHz: 1000 })]), tolerances: [] }
    expect(() => validateFixture(bad)).toThrow("fixture invalid at tolerances:")
  })
})

const DIAGNOSTIC = "diagnostic (not fitting data, not an acceptance curve)"

function withClass(base: Record<string, unknown>, cls: string, tolerances: unknown[]): Record<string, unknown> {
  return { ...base, provenance: { ...structuredClone(PROVENANCE), validationClass: cls }, tolerances }
}

describe("control-voltage diagnostic fixtures", () => {
  const cv = (): Record<string, unknown> =>
    skeleton("control-voltage", [series("stock", { band: 1, frequencyHz: 1000 })])

  test("control-voltage fixture with the diagnostic class and no tolerances validates", () => {
    const fixture = validateFixture(withClass(cv(), DIAGNOSTIC, []))
    expect(fixture.curve).toBe("control-voltage")
    expect(fixture.provenance.validationClass).toBe(DIAGNOSTIC)
    expect(CURVE_COORDINATES["control-voltage"]).toEqual(["band", "frequencyHz"])
  })

  test("control-voltage fixture with the fitting-data class is refused", () => {
    const bad = withClass(cv(), FITTING_CLASS, [])
    expect(() => validateFixture(bad)).toThrow("fixture invalid at provenance.validationClass:")
  })

  test("gain-stage fixture with the diagnostic class is refused", () => {
    const bad = withClass(gainStage(), DIAGNOSTIC, [])
    expect(() => validateFixture(bad)).toThrow("fixture invalid at provenance.validationClass:")
  })

  test("C3 fixture with the diagnostic class is refused", () => {
    const base = skeleton("C3", [series("stock", { frequencyHz: 1000 })])
    const bad = withClass(base, DIAGNOSTIC, [])
    expect(() => validateFixture(bad)).toThrow("fixture invalid at provenance.validationClass:")
  })
})

describe("detector-stages diagnostic fixtures", () => {
  const ds = (): Record<string, unknown> =>
    skeleton("detector-stages", [series("stock", { band: 1, frequencyHz: 1000 })])

  test("detector-stages fixture with the diagnostic class and no tolerances validates", () => {
    const fixture = validateFixture(withClass(ds(), DIAGNOSTIC, []))
    expect(fixture.curve).toBe("detector-stages")
    expect(fixture.provenance.validationClass).toBe(DIAGNOSTIC)
    expect(CURVE_COORDINATES["detector-stages"]).toEqual(["band", "frequencyHz"])
  })

  test("detector-stages fixture with the fitting-data class is refused", () => {
    const bad = withClass(ds(), FITTING_CLASS, [])
    expect(() => validateFixture(bad)).toThrow("fixture invalid at provenance.validationClass:")
  })
})

describe("validateFixture", () => {
  test("accepts a minimal valid fixture and returns it deep-equal", () => {
    const input = minimal()
    const result: unknown = validateFixture(input)
    expect(result).toEqual(input)
  })

  test("rejects a wrong format", () => {
    expect(() => validateFixture({ ...minimal(), format: "x" })).toThrow('fixture invalid at format: expected "cat22-reference-curve", got "x"')
  })

  test("rejects an unknown curve", () => {
    expect(() => validateFixture({ ...minimal(), curve: "C9" })).toThrow("fixture invalid at curve:")
  })

  test("rejects a row of the wrong length", () => {
    const bad = { ...minimal(), series: [{ ...series("stock", {}), rows: [[20, 1], [40]] }] }
    expect(() => validateFixture(bad)).toThrow("fixture invalid at series[0].rows[1]:")
  })

  test("rejects NaN and Infinity cells", () => {
    for (const cell of [NaN, Infinity]) {
      const bad = { ...minimal(), series: [{ ...series("stock", {}), rows: [[20, cell]] }] }
      expect(() => validateFixture(bad)).toThrow("fixture invalid at series[0].rows[0][1]:")
    }
  })

  test("rejects a missing measurementCommit or writerCommit", () => {
    for (const key of ["measurementCommit", "writerCommit"]) {
      const bad = minimal()
      const prov: Record<string, unknown> = { ...PROVENANCE }
      delete prov[key]
      bad.provenance = prov
      expect(() => validateFixture(bad)).toThrow(`fixture invalid at provenance.${key}:`)
    }
  })

  test("rejects another validationClass", () => {
    const bad = minimal()
    bad.provenance = { ...PROVENANCE, validationClass: "Measured" }
    expect(() => validateFixture(bad)).toThrow("fixture invalid at provenance.validationClass:")
  })

  test("rejects empty series", () => {
    expect(() => validateFixture({ ...minimal(), series: [] })).toThrow("fixture invalid at series:")
  })

  test("rejects duplicate variant and coordinates", () => {
    const bad = skeleton("C1", [series("stock", {}), series("stock", {})])
    expect(() => validateFixture(bad)).toThrow("fixture invalid at series[1]:")
  })

  test("rejects coordinate keys that differ from the curve", () => {
    expect(() => validateFixture(skeleton("C3", [series("stock", {})]))).toThrow("fixture invalid at series[0].coordinates:")
    expect(() => validateFixture(skeleton("C1", [series("stock", { frequencyHz: 40 })])))
      .toThrow("fixture invalid at series[0].coordinates:")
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
    "gain-stage": [1, 2, 3, 4].map((b) => series("stock", { band: b, frequencyHz: 1000 })),
    "control-voltage": [1, 2, 3, 4].map((b) => series("stock", { band: b, frequencyHz: 1000 })),
    "detector-stages": [1, 2, 3, 4].map((b) => series("stock", { band: b, frequencyHz: 1000 })),
  }
  const counts: Record<CurveId, number> = {
    C1: 7, C2: 2, C3: 24, C4: 15, C5: 2, C6: 4, "gain-stage": 4, "control-voltage": 4,
    "detector-stages": 4,
  }

  for (const curve of CURVE_IDS) {
    test(`${curve} layout validates`, () => {
      const list = layouts[curve]
      expect(list.length).toBe(counts[curve])
      const base = skeleton(curve, list)
      const fixture = validateFixture(
        curve === "gain-stage" ? fittingData(base)
          : curve === "control-voltage" || curve === "detector-stages" ? withClass(base, DIAGNOSTIC, [])
            : base)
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

const INPUTS = {
  analysis: "derived",
  stimulus: "none",
  settling: null,
  measurementCommit: "abc",
  writerCommit: "def",
  runtime: { engine: "1.2.3", bun: "1.0.0" },
} as const

describe("buildProvenance", () => {
  test("lists the model inputs", () => {
    const p = buildProvenance(INPUTS)
    expect(p.modelInputs.map((m) => m.name)).toEqual([
      "fitted AOT values", "SPF321_SHUNT (fitted FET)", "SFD108", "U33 leakage additions", "R502", "?M9-1",
    ])
    for (const m of p.modelInputs) expect(m.evidenceClass).toBe("Estimated")
    expect(p.measurementCommit).toBe("abc")
    expect(p.writerCommit).toBe("def")
    expect(p.method.solver).toBe("ngspice (eecircuit-engine 1.2.3)")
  })

  test("carries the schematic, card state and level reference", () => {
    const p = buildProvenance(INPUTS)
    expect(p.schematic).toEqual({
      sourceId: "src-loc-cat22-schematic", title: "Dolby CAT22 schematic", revision: "AOC441/3 Issue 4",
    })
    expect(p.cardState).toContain("65 mV")
    expect(p.cardState).toContain("55-63 mV")
    expect(p.levelReference).toContain("pin 10")
    expect(p.levelReference).toContain("U37")
    expect(p.validationClass).toBe("Reconstruction agreement")
  })
})

describe("dirty-tree rule", () => {
  test("a porcelain line under circuits/cat22/reference/ throws", () => {
    expect(() => assertCleanTree("?? circuits/cat22/reference/x.ts\n")).toThrow("dirty tree")
  })

  test("empty porcelain output passes", () => {
    expect(() => assertCleanTree("")).not.toThrow()
  })

  test("the wrapper pathspec excludes the fixtures directory", () => {
    expect(DIRTY_CHECK_PATHSPEC).toContain(":!circuits/cat22/reference/fixtures")
  })
})

describe("runtimeIdentity", () => {
  test("reads the installed engine version", () => {
    expect(runtimeIdentity().engine).toMatch(/^\d/)
  })
})
