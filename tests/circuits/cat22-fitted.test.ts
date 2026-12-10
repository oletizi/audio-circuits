import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { BAND_AOT, CAT35_P57, CAT35_P68_CHECK } from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Condition } from "../../circuits/cat22/fit/cat35.ts"
import { CAT35_FITTED_DC, measureCat35At } from "../../circuits/cat22/fit/cat35-harness.ts"
import { modelFileFet } from "../../circuits/cat22/fit/fet-candidate.ts"
import { assertInterior, withinPrintedRanges } from "../../circuits/cat22/fit/objective.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"
import { CAT22_FITTED_FET, CAT22_FITTED_VALUES, CAT22_SUPPLIED, fittedValue } from "../../circuits/cat22/fitted-values.ts"
import type { CompressorAotDesignator } from "../../circuits/cat22/fitted-values.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { SUPPLIED_DESIGNATORS } from "../../circuits/cat22/sheet/exclusions.ts"
import type { SuppliedDesignator } from "../../circuits/cat22/sheet/exclusions.ts"
import { workingValue } from "../../circuits/cat22/supplied-basis.ts"
import { parseValue } from "../../lib/model/units.ts"

// The fitted card against the Cat. 35 printed ranges (operator decision 4), with the values
// that ship: CAT22_FITTED_VALUES (3 significant figures) and the rounded fitted FET, which
// SPF321_SHUNT.spice carries. docs/cat22/fitting.md records the figures these tests log.
// The harness's drive offset and Rn09 returns are the fitted card's own DC record
// (CAT35_FITTED_DC), since Task 4's 1% re-check of the R5 record failed at the fitted values;
// fitting.md, "Task 4", records the gate at both records.

const BANDS: readonly BandNumber[] = [1, 2, 3, 4]
const CONDITIONS: readonly Cat35Condition[] = ["gain", "law1", "law2"]
const SIM_TIMEOUT_MS = 120_000

function bandAot(band: BandNumber): Readonly<Record<string, string>> {
  return Object.fromEntries(BAND_AOT[band].map((d) => [d, fittedValue(d).value]))
}

const measure = (band: BandNumber, condition: Cat35Condition, inputRms: number): Promise<Cat35Measure> =>
  measureCat35At(band, condition, inputRms, { aot: bandAot(band), fet: CAT22_FITTED_FET }, CAT35_FITTED_DC)

const p57 = new Map<string, Promise<Cat35Measure>>()
function atP57(band: BandNumber, condition: Cat35Condition): Promise<Cat35Measure> {
  const k = `${band}-${condition}`
  const cached = p57.get(k)
  if (cached !== undefined) return cached
  const p = measure(band, condition, CAT35_P57[condition].inputRms)
  p57.set(k, p)
  return p
}

const mv = (v: number): string => (v * 1000).toFixed(3)

// cat35-fit-result.json's bands[band].values[designator], checked as it is read.
function recordedValue(result: unknown, band: BandNumber, designator: string): number {
  const step = (v: unknown, k: string): unknown => (typeof v === "object" && v !== null && k in v ? Object.entries(v).find(([key]) => key === k)?.[1] : undefined)
  const v = step(step(step(step(result, "bands"), String(band)), "values"), designator)
  if (typeof v !== "number") throw new Error(`cat35-fit-result.json has no bands.${band}.values.${designator}`)
  return v
}

const WORKING: readonly SuppliedDesignator[] = ["R502", "R583", "?M9-1"]

describe("the fitted values", () => {
  test("are the 20 compressor AOT parts, Estimated, interior, matching cat35-fit-result.json", () => {
    const result: unknown = JSON.parse(readFileSync(join(import.meta.dir, "../../circuits/cat22/fit/cat35-fit-result.json"), "utf-8"))
    const designators = BANDS.flatMap((b) => [...BAND_AOT[b]])
    expect(Object.keys(CAT22_FITTED_VALUES).sort()).toEqual([...designators].sort())
    const ohms: Record<string, number> = {}
    for (const d of designators) {
      const v = fittedValue(d)
      expect(v.evidence).toBe("Estimated")
      ohms[d] = parseValue(v.value)
    }
    assertInterior(ohms, 100, 1e7)
    for (const b of BANDS) for (const d of BAND_AOT[b]) expect(ohms[d]).toBe(recordedValue(result, b, d))
  })

  test("CAT22_SUPPLIED is the fitted AOT values plus the working values of R502, R583 and ?M9-1", () => {
    expect(Object.keys(CAT22_SUPPLIED).sort()).toEqual([...SUPPLIED_DESIGNATORS].sort())
    for (const d of WORKING) expect(CAT22_SUPPLIED[d]).toBe(workingValue(d))
    const r101: CompressorAotDesignator = "R101"
    expect(CAT22_SUPPLIED[r101]).toBe(CAT22_FITTED_VALUES[r101].value)
  })

  test("SPF321_SHUNT.spice carries the fitted FET", () => {
    expect(modelFileFet()).toEqual(CAT22_FITTED_FET)
  })
})

describe("gate (operator decision 4): AC output and output DC within the printed ranges", () => {
  for (const band of BANDS) {
    for (const condition of CONDITIONS) {
      test(`band ${band} ${condition}`, async () => {
        const m = await atP57(band, condition)
        const t = CAT35_P57[condition]
        console.log(`gate band ${band} ${condition}: AC ${mv(m.outputAcRms)} mV [${mv(t.outputAcRms.low)}-${mv(t.outputAcRms.high)}], ` +
          `output DC ${m.outputDc.toFixed(4)} V [${t.outputDc.low}-${t.outputDc.high}]`)
        expect({ outputAcRms: m.outputAcRms, outputDc: m.outputDc, within: withinPrintedRanges(m, t) })
          .toEqual({ outputAcRms: m.outputAcRms, outputDc: m.outputDc, within: true })
      }, SIM_TIMEOUT_MS)
    }
  }
})

describe("records (logged, not asserted)", () => {
  test("control DC against 3.1, 3.5 and 3.7 V", async () => {
    const figures: number[] = []
    for (const band of BANDS) {
      for (const condition of CONDITIONS) {
        const m = await atP57(band, condition)
        figures.push(m.controlDc)
        console.log(`control band ${band} ${condition}: ${m.controlDc.toFixed(4)} V (target ${CAT35_P57[condition].controlDc})`)
      }
    }
    expect(figures.length).toBe(12)
    expect(figures.every(Number.isFinite)).toBe(true)
  }, SIM_TIMEOUT_MS * 4)

  test("p. 68 check: Law 2 at 40 mV, and Law 1's output against 55-63 mV", async () => {
    const figures: number[] = []
    for (const band of BANDS) {
      const law2 = await measure(band, "law2", CAT35_P68_CHECK.law2InputRms)
      const law1 = await atP57(band, "law1")
      const r = CAT35_P68_CHECK.law1OutputAcRms
      figures.push(law2.outputAcRms, law2.outputDc, law1.outputAcRms)
      console.log(`p68 band ${band}: Law 2 at 40 mV -> AC ${mv(law2.outputAcRms)} mV, output DC ${law2.outputDc.toFixed(4)} V, ` +
        `control ${law2.controlDc.toFixed(4)} V; Law 1 AC ${mv(law1.outputAcRms)} mV against ${mv(r.low)}-${mv(r.high)} ` +
        `(${law1.outputAcRms >= r.low && law1.outputAcRms <= r.high ? "inside" : "outside"})`)
    }
    expect(figures.length).toBe(12)
    expect(figures.every(Number.isFinite)).toBe(true)
  }, SIM_TIMEOUT_MS * 4)
})

describe("hand-off", () => {
  const G4 = ["pc-10", "src-ew-1969-eargle", "G4"]
  const G1_G3 = ["pc-01", "pc-04", "pc-07", "pc-03", "pc-06", "pc-09", "Fig. 4.3 (a)", "Fig. 4.3 (c)", "G1", "G3"]
  const G2 = ["pc-02", "pc-05", "pc-08", "Fig. 4.3 (b)", "G2"]
  const all = Object.values(CAT22_FITTED_VALUES).flatMap((v) => v.informedBy)

  test("no informedBy names G4 (pc-10, src-ew-1969-eargle) or a G2 source", () => {
    for (const s of all) for (const banned of [...G4, ...G2]) expect(s).not.toContain(banned)
  })

  test("a G1/G3 source appears only where fitting.md records a shape-check influence (none recorded)", () => {
    const doc = readFileSync(join(import.meta.dir, "../../docs/cat22/fitting.md"), "utf-8")
    expect(doc.includes("The shape check influenced no fitted value")).toBe(true)
    for (const s of all) for (const g of G1_G3) expect(s).not.toContain(g)
  })

  test("every value is informed by the Cat. 35 pages of src-360-manual", () => {
    for (const v of Object.values(CAT22_FITTED_VALUES)) {
      expect(v.informedBy).toEqual(["src-360-manual pp. 42, 57-58, 61 (Cat. 35, p. 57 procedure)"])
    }
  })
})
