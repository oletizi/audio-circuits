import { describe, expect, test } from "bun:test"
import * as fs from "node:fs"
import * as os from "node:os"
import * as path from "node:path"
import { abs } from "../../circuits/cat22/reference/ac.ts"
import { findSeries, validateFixture, writeFixture, VARIANT_IDS } from "../../circuits/cat22/reference/format.ts"
import type { Cell, Fixture, FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { acSamples, NOMINAL, referenceNetwork } from "../../circuits/cat22/reference/network.ts"
import { buildProvenance } from "../../circuits/cat22/reference/provenance.ts"
import {
  C1_TOLERANCES, c1Series, c2Series, c5CheckNote, c5Series, readC3Fixture, unwrapDeg,
} from "../../tools/cat22-reference/ac-curves.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const TIMEOUT_MS = 900_000

function col(series: FixtureSeries, name: string): readonly number[] {
  const i = series.columns.indexOf(name)
  if (i < 0) throw new Error(`no column ${name}`)
  return series.rows.map((r) => {
    const v = r[i]
    if (typeof v !== "number") throw new Error(`column ${name} holds a non-number`)
    return v
  })
}

// The refit phase tables of docs/cat22/refit.md, one per configuration: Hz, rel, pin 8 (dB),
// pin 4 phase, pin 4 (dB), N / T (dB), arg(N / D), delta.
function refitTable(heading: string): readonly (readonly number[])[] {
  const lines = fs.readFileSync(path.join(ROOT, "docs/cat22/refit.md"), "utf8").split("\n")
  const start = lines.findIndex((l) => l.startsWith(heading))
  if (start < 0) throw new Error(`refit.md has no heading ${heading}`)
  const rows: (readonly number[])[] = []
  for (const line of lines.slice(start + 1)) {
    if (rows.length > 0 && !line.startsWith("|")) break
    const m = /^\| (\d[\d.]*) \|/.exec(line)
    if (m === null) continue
    rows.push(line.split("|").slice(1, -1).map((c) => Number(c.trim())))
  }
  if (rows.length !== 31) throw new Error(`refit.md table ${heading} has ${rows.length} rows`)
  return rows
}

describe("unwrapDeg", () => {
  test("removes 360-degree steps and keeps the first value", () => {
    expect(unwrapDeg([170, -170, -150, 179])).toEqual([170, 190, 210, 179])
  })
})

describe("C1", () => {
  test("31 rows per variant, for all seven variants", async () => {
    for (const v of VARIANT_IDS) {
      const s = await c1Series(v)
      expect(s.variant).toBe(v)
      expect(s.rows).toHaveLength(31)
      expect(s.columns).toEqual(["hz", "magnitudeDb", "phaseDeg"])
      expect(s.rows.flat().every((c) => typeof c === "number" && Number.isFinite(c))).toBe(true)
    }
  }, TIMEOUT_MS)

  test("stock pin 4 matches the refit table", async () => {
    const s = await c1Series("stock")
    const table = refitTable("**Stock (")
    const mag = col(s, "magnitudeDb")
    const ph = col(s, "phaseDeg")
    table.forEach((t, i) => {
      expect(Math.abs(mag[i] - t[4])).toBeLessThan(0.01)
      expect(Math.abs(ph[i] - t[3])).toBeLessThan(0.01)
    })
  }, TIMEOUT_MS)
})

describe("C2 against the phase record", () => {
  for (const [variant, heading] of [["stock", "**Stock ("], ["studio-trick", "**Studio trick ("]] as const) {
    test(variant, async () => {
      const s = await c2Series(variant, NOMINAL)
      expect(s.rows).toHaveLength(31)
      const table = refitTable(heading)
      const rel = col(s, "relDeg")
      const arg = col(s, "argNOverDDeg")
      const nt = col(s, "nOverTDb")
      table.forEach((t, i) => {
        expect(Math.abs(rel[i] - t[1])).toBeLessThan(0.01)
        expect(Math.abs(arg[i] - t[6])).toBeLessThan(0.01)
        expect(Math.abs(nt[i] - t[5])).toBeLessThan(0.01)
      })
      if (variant === "studio-trick") expect(Math.max(...rel)).toBeGreaterThan(180)
    }, TIMEOUT_MS)
  }
})

describe("C5", () => {
  test("exact 1000 Hz boost is within 0.05 dB of the refit's G4 B0 (9.707 dB)", async () => {
    const stock = referenceNetwork("stock", NOMINAL).ports.pin_4
    const direct = referenceNetwork("direct-path", NOMINAL).ports.pin_4
    if (stock === undefined || direct === undefined) throw new Error("no pin_4")
    const [a] = await acSamples("stock", NOMINAL, [stock], [1000])
    const [d] = await acSamples("direct-path", NOMINAL, [direct], [1000])
    const boost = 20 * Math.log10(abs(a.at(stock)) / abs(d.at(direct)))
    expect(Math.abs(boost - 9.707)).toBeLessThan(0.05)
  }, TIMEOUT_MS)

  test("grid index 17 equals 20 log10 of stock over direct path pin 4", async () => {
    const stock = referenceNetwork("stock", NOMINAL).ports.pin_4
    const direct = referenceNetwork("direct-path", NOMINAL).ports.pin_4
    if (stock === undefined || direct === undefined) throw new Error("no pin_4")
    const a = await acSamples("stock", NOMINAL, [stock])
    const d = await acSamples("direct-path", NOMINAL, [direct])
    const s = await c5Series("stock")
    expect(s.rows).toHaveLength(31)
    expect(s.columns).toEqual(["hz", "boostDb"])
    const expected = 20 * Math.log10(abs(a[17].at(stock)) / abs(d[17].at(direct)))
    expect(Math.abs(col(s, "boostDb")[17] - expected)).toBeLessThan(1e-9)
  }, TIMEOUT_MS)
})

describe("c5CheckNote", () => {
  const c5: FixtureSeries = {
    variant: "stock", coordinates: {}, label: "Stock", internalCorrectnessOnly: false,
    columns: ["hz", "boostDb"], rows: [[20, 0], [20_000, 30]],
  }
  const C3_COLUMNS = [
    "inputDbv", "inputRms", "outputRms", "gainDb", "settled", "relativeChange", "boostDb",
    "directSettled", "boostValid",
  ]

  // C5 is linear in log frequency (10 dB per decade from 20 Hz), so 200 Hz is exactly 10 dB.
  function c3Row(dbv: number, boost: number, valid: boolean): Cell[] {
    return [dbv, 0.001, 0.003, 9, true, 0, boost, true, valid]
  }

  function c3Fixture(): Fixture {
    const s = (hz: number, rows: Cell[][]): FixtureSeries => ({
      variant: "stock", coordinates: { frequencyHz: hz }, label: "Stock",
      internalCorrectnessOnly: false, columns: C3_COLUMNS, rows,
    })
    return {
      format: "cat22-reference-curve", curve: "C3", quantity: "gain", notes: [],
      tolerances: [{
        quantity: "gain", plusMinus: 0.5, unit: "dB", appliesTo: "stock", status: "provisional", note: "n",
      }],
      provenance: buildProvenance({
        analysis: "transient, settled", stimulus: "sine", settling: "20 cycles",
        measurementCommit: "abc1234", writerCommit: "def5678",
        runtime: { engine: "1.0.0", bun: "1.0.0" },
      }),
      series: [
        s(200, [c3Row(-60, 10.3, true), c3Row(-55, 10.1, true), c3Row(-50, 10.0, true), c3Row(-49, 99, true)]),
        s(2000, [c3Row(-60, 20.0, true), c3Row(-55, 25, false), c3Row(-50, 19.9, true)]),
      ],
    }
  }

  test("reads a written C3 fixture; compares valid rows in the lowest 10 dB, lists invalid ones", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "c5-check-"))
    const file = path.join(dir, "C3.json")
    writeFixture(file, c3Fixture())
    const c3 = readC3Fixture(file, fs.readFileSync(file, "utf8"))
    expect(findSeries(c3, "stock", { frequencyHz: 200 }).rows).toHaveLength(4)
    const note = c5CheckNote(c5, c3)
    expect(note).toContain("largest difference 0.300 dB")
    expect(note).toContain("5 rows compared")
    expect(note).toContain("1 rows skipped as invalid")
    expect(note).toContain("2000 Hz at -55 dBV")
    fs.rmSync(dir, { recursive: true })
  })

  test("throws when no valid row can be compared", () => {
    const f = c3Fixture()
    const bad: Fixture = { ...f, series: f.series.map((s) => ({ ...s, rows: [c3Row(-60, 1, false)] })) }
    expect(() => c5CheckNote(c5, bad)).toThrow("no valid C3 rows")
  })
})

describe("written fixtures", () => {
  test("C1.json validates and carries exactly the approved C1 tolerances", () => {
    const file = path.join(ROOT, "circuits/cat22/reference/fixtures/C1.json")
    const fixture = validateFixture(JSON.parse(fs.readFileSync(file, "utf8")))
    expect(fixture.curve).toBe("C1")
    expect(fixture.tolerances).toEqual([...C1_TOLERANCES])
    expect(fixture.series).toHaveLength(7)
  })
})
