import { describe, expect, test } from "bun:test"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import * as path from "node:path"
import { findSeries } from "../../circuits/cat22/reference/format.ts"
import type { Cell, FixtureSeries, VariantId } from "../../circuits/cat22/reference/format.ts"
import { buildProvenance } from "../../circuits/cat22/reference/provenance.ts"
import type { Analysis } from "../../circuits/cat22/reference/format.ts"
import { measurementManifest } from "../../tools/cat22-reference/job-log.ts"
import type { JobManifest } from "../../tools/cat22-reference/job-log.ts"
import { jobLevels, logPath, planJobs } from "../../tools/cat22-reference/jobs.ts"
import type { Job } from "../../tools/cat22-reference/jobs.ts"
import type { SettledPoint } from "../../tools/cat22-reference/settled.ts"
import { buildTransientFixture } from "../../tools/cat22-reference/transient-curves.ts"

const MANIFEST = measurementManifest()
const RUNTIME = MANIFEST.runtime

function provenance(analysis: Analysis, stimulus: string, settling: string | null, commit: string) {
  return buildProvenance({ analysis, stimulus, settling, measurementCommit: commit, writerCommit: "writer", runtime: RUNTIME })
}

type PointFn = (job: Job, level: number) => Partial<SettledPoint>

function pointOf(job: Job, level: number, over: Partial<SettledPoint>): SettledPoint {
  const inputRms = 10 ** (level / 20)
  const gain = job.variant === "direct-path" ? 1.5 : job.variant === "studio-trick" ? 2 : 3
  return {
    inputRms, outputRms: inputRms * gain, outputMean: 0, settled: true, relativeChange: 0.0005,
    stopSeconds: 0.5, wallSeconds: 0, ...over,
  }
}

interface LogOptions {
  readonly commit?: (job: Job) => string
  readonly manifest?: (job: Job) => JobManifest
  readonly drop?: (job: Job) => number | undefined // a level to leave out
  readonly point?: PointFn
}

function writeLogs(kind: "c3" | "c4", opts: LogOptions = {}): string {
  const dir = mkdtempSync(path.join(tmpdir(), "cat22-transient-"))
  for (const job of planJobs().filter((j) => j.kind === kind)) {
    const header = { launchCommit: opts.commit?.(job) ?? "commitA", manifest: opts.manifest?.(job) ?? MANIFEST, job }
    const dropped = opts.drop?.(job)
    let text = `${JSON.stringify(header)}\n`
    for (const level of jobLevels(job)) {
      if (level === dropped) continue
      text += `${JSON.stringify({ level, point: pointOf(job, level, opts.point?.(job, level) ?? {}) })}\n`
    }
    writeFileSync(path.join(dir, path.basename(logPath(job))), text)
  }
  return dir
}

function column(series: FixtureSeries, name: string): number {
  const i = series.columns.indexOf(name)
  if (i < 0) throw new Error(`no column ${name}`)
  return i
}

function rowAt(series: FixtureSeries, level: number): readonly Cell[] {
  const row = series.rows.find((r) => r[column(series, "inputDbv")] === level)
  if (row === undefined) throw new Error(`no row at ${level}`)
  return row
}

describe("C3 writer", () => {
  test("one series per variant and frequency, with the brief's columns and labels", () => {
    const dir = writeLogs("c3")
    const fixture = buildTransientFixture("C3", dir, MANIFEST, provenance)
    expect(fixture.curve).toBe("C3")
    expect(fixture.series.length).toBe(24)
    const s = findSeries(fixture, "stock", { frequencyHz: 1000 })
    expect(s.label).toBe("Stock, 1000 Hz")
    expect(s.columns).toEqual(["inputDbv", "inputRms", "outputRms", "gainDb", "settled", "relativeChange",
      "boostDb", "directSettled", "boostValid"])
    expect(s.rows.length).toBe(71)
    expect(fixture.provenance.measurementCommit).toBe("commitA")
    expect(fixture.provenance.method.analysis).toBe("transient, settled")
    expect(fixture.provenance.method.settling).toMatch(/0\.2%/)
    expect(fixture.provenance.method.settling).toMatch(/stop/i)
    expect(fixture.tolerances.every((t) => t.plusMinus === 0.5 && t.status === "approved")).toBe(true)
    expect(fixture.notes.join(" ")).toMatch(/boostValid/)
  })

  test("boostDb is 20 log10 of stock over direct-path output at the same level; direct path carries nulls", () => {
    const fixture = buildTransientFixture("C3", writeLogs("c3"), MANIFEST, provenance)
    const stock = rowAt(findSeries(fixture, "stock", { frequencyHz: 40 }), -20)
    const s = findSeries(fixture, "stock", { frequencyHz: 40 })
    expect(stock[column(s, "boostDb")]).toBeCloseTo(20 * Math.log10(3 / 1.5), 12)
    expect(stock[column(s, "gainDb")]).toBeCloseTo(20 * Math.log10(3), 12)
    expect(stock[column(s, "boostValid")]).toBe(true)
    const d = findSeries(fixture, "direct-path", { frequencyHz: 40 })
    const row = rowAt(d, -20)
    for (const name of ["boostDb", "directSettled", "boostValid"]) expect(row[column(d, name)]).toBeNull()
  })

  test("an unsettled point is written with settled false and its relative change", () => {
    const dir = writeLogs("c3", {
      point: (job, level) => job.variant === "stock" && job.frequencyHz === 40 && level === -10
        ? { settled: false, relativeChange: 0.013 } : {},
    })
    const s = findSeries(buildTransientFixture("C3", dir, MANIFEST, provenance), "stock", { frequencyHz: 40 })
    const row = rowAt(s, -10)
    expect(row[column(s, "settled")]).toBe(false)
    expect(row[column(s, "relativeChange")]).toBe(0.013)
    expect(row[column(s, "boostValid")]).toBe(false)
  })

  test("settled numerator over unsettled denominator keeps boostDb but is not valid", () => {
    const dir = writeLogs("c3", {
      point: (job, level) => job.variant === "direct-path" && job.frequencyHz === 1000 && level === 0
        ? { settled: false, relativeChange: 0.02 } : {},
    })
    const s = findSeries(buildTransientFixture("C3", dir, MANIFEST, provenance), "stock", { frequencyHz: 1000 })
    const row = rowAt(s, 0)
    expect(row[column(s, "settled")]).toBe(true)
    expect(row[column(s, "directSettled")]).toBe(false)
    expect(row[column(s, "boostValid")]).toBe(false)
    expect(row[column(s, "boostDb")]).toBeCloseTo(20 * Math.log10(2), 12)
  })

  test("a log missing a level is refused, naming the job and the level", () => {
    const dir = writeLogs("c3", { drop: (job) => job.variant === "studio-trick" && job.frequencyHz === 200 ? -37 : undefined })
    expect(() => buildTransientFixture("C3", dir, MANIFEST, provenance)).toThrow(/studio-trick.*200.*-37|-37.*studio-trick.*200/s)
  })

  test("logs with different launch commits are refused, naming both", () => {
    const dir = writeLogs("c3", { commit: (job) => job.frequencyHz === 9000 ? "commitB" : "commitA" })
    expect(() => buildTransientFixture("C3", dir, MANIFEST, provenance)).toThrow(/commitA.*commitB|commitB.*commitA/s)
  })

  test("a log whose manifest differs from the current one is refused, naming the file", () => {
    const stale: JobManifest = { ...MANIFEST, files: { ...MANIFEST.files, "bun.lock": "0".repeat(64) } }
    const target: Job = { kind: "c3", variant: "stock", perturbation: "nominal", frequencyHz: 80 }
    const dir = writeLogs("c3", { manifest: (job) => job.variant === target.variant && job.frequencyHz === 80 ? stale : MANIFEST })
    expect(() => buildTransientFixture("C3", dir, MANIFEST, provenance)).toThrow(/c3-stock-nominal-80\.jsonl.*bun\.lock/s)
  })
})

describe("C4 writer", () => {
  test("one series per variant and level, rows by frequency", () => {
    const fixture = buildTransientFixture("C4", writeLogs("c4"), MANIFEST, provenance)
    expect(fixture.curve).toBe("C4")
    expect(fixture.series.length).toBe(15)
    const s = findSeries(fixture, "studio-trick", { inputDbv: -30 })
    expect(s.label).toBe("Studio trick (estimated), -30 dBV")
    expect(s.columns).toEqual(["hz", "gainDb", "settled", "relativeChange"])
    expect(s.rows.length).toBe(31)
    expect(s.rows[0][0]).toBeCloseTo(20, 9)
    expect(s.rows[30][0]).toBeCloseTo(20000, 6)
    expect(s.rows[5][1]).toBeCloseTo(20 * Math.log10(2), 12)
  })

  test("an unsettled point is written with settled false", () => {
    const dir = writeLogs("c4", {
      point: (job, level) => job.variant === "stock" && level === -50 && job.frequencyHz === 20 ? { settled: false, relativeChange: 0.05 } : {},
    })
    const s = findSeries(buildTransientFixture("C4", dir, MANIFEST, provenance), "stock", { inputDbv: -50 })
    expect(s.rows[0][2]).toBe(false)
    expect(s.rows[0][3]).toBe(0.05)
  })

  test("a missing level and mixed commits are refused", () => {
    const missing = writeLogs("c4", { drop: (job) => job.variant === "direct-path" && job.frequencyHz === 20 ? -10 : undefined })
    expect(() => buildTransientFixture("C4", missing, MANIFEST, provenance)).toThrow(/direct-path.*-10|-10.*direct-path/s)
    const mixed = writeLogs("c4", { commit: (job) => job.variant === "stock" ? "commitB" : "commitA" })
    expect(() => buildTransientFixture("C4", mixed, MANIFEST, provenance)).toThrow(/commitA.*commitB|commitB.*commitA/s)
  })

  test("a stale manifest is refused", () => {
    const stale: JobManifest = { ...MANIFEST, runtime: { ...RUNTIME, bun: "0.0.0-other" } }
    const dir = writeLogs("c4", { manifest: (job) => job.frequencyHz === 20 && job.variant === "stock" ? stale : MANIFEST })
    expect(() => buildTransientFixture("C4", dir, MANIFEST, provenance)).toThrow(/c4-stock-nominal-20\.jsonl.*bun/s)
  })
})

describe("variant typing", () => {
  test("the variants written are the three reference ones", () => {
    const variants: VariantId[] = ["stock", "studio-trick", "direct-path"]
    const fixture = buildTransientFixture("C4", writeLogs("c4"), MANIFEST, provenance)
    expect([...new Set(fixture.series.map((s) => s.variant))].sort()).toEqual([...variants].sort())
  })
})
