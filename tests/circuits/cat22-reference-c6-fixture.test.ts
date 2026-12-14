import { describe, expect, test } from "bun:test"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import * as path from "node:path"
import { findSeries, validateFixture } from "../../circuits/cat22/reference/format.ts"
import type { Analysis, Cell, FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { buildProvenance } from "../../circuits/cat22/reference/provenance.ts"
import {
  buildC6Fixture, C6_COLUMNS, c6Row, PARTNER_UNRESOLVED_REASON, RESOLUTION_CYCLES, writerValidTime,
} from "../../tools/cat22-reference/c6-curve.ts"
import { measurementManifest } from "../../tools/cat22-reference/job-log.ts"
import type { JobManifest } from "../../tools/cat22-reference/job-log.ts"
import { logPath, planJobs } from "../../tools/cat22-reference/jobs.ts"
import type { Job } from "../../tools/cat22-reference/jobs.ts"
import { C6_STEP_AT_SECONDS, C6_STOP_SECONDS, c6Steps, validTime } from "../../tools/cat22-reference/timing.ts"
import type { C6Record, C6Step, Crossing, Measure } from "../../tools/cat22-reference/timing.ts"

const MANIFEST = measurementManifest()

function provenance(analysis: Analysis, stimulus: string, settling: string | null, commit: string) {
  return buildProvenance({ analysis, stimulus, settling, measurementCommit: commit, writerCommit: "writer", runtime: MANIFEST.runtime })
}

const resolved = (seconds: number): Crossing => ({ status: "resolved", seconds })
const instantaneous: Crossing = { status: "instantaneous", seconds: null }

function measure(t10: Crossing, t90: Crossing, resolutionLimited = false): Measure {
  return { t10, t90, resolutionLimited }
}

function c6Record(step: C6Step, frequencyHz: number, over: Partial<C6Record> = {}): C6Record {
  const period = 1 / frequencyHz
  const cycles = 40 + Math.round((C6_STOP_SECONDS - C6_STEP_AT_SECONDS) * frequencyHz)
  return {
    ...step,
    raw: measure(instantaneous, instantaneous),
    afterDrive: measure(resolved(0.002), resolved(0.02)),
    peakProgress: 1.5, preSettled: true, preRelativeChange: 1e-6, settled: true, relativeChange: 1e-7,
    finalRms: 0.01,
    envelope: { firstSeconds: (Math.round(C6_STEP_AT_SECONDS * frequencyHz) - 40 + 0.5) * period, periodSeconds: period, rms: new Array<number>(cycles).fill(0.01) },
    wallSeconds: 1,
    ...over,
  }
}

function cell(series: FixtureSeries, row: readonly Cell[], name: string): Cell {
  const i = series.columns.indexOf(name)
  if (i < 0) throw new Error(`no column ${name}`)
  return row[i] ?? null
}

interface LogOptions {
  readonly commit?: (job: Job) => string
  readonly manifest?: (job: Job) => JobManifest
  readonly skip?: (job: Job, step: C6Step) => boolean
  readonly record?: (job: Job, step: C6Step) => Partial<C6Record>
}

function writeLogs(opts: LogOptions = {}): string {
  const dir = mkdtempSync(path.join(tmpdir(), "cat22-c6-"))
  for (const job of planJobs().filter((j) => j.kind === "c6" && j.perturbation === "nominal")) {
    let text = `${JSON.stringify({ launchCommit: opts.commit?.(job) ?? "commitA", manifest: opts.manifest?.(job) ?? MANIFEST, job })}\n`
    for (const step of c6Steps()) {
      if (opts.skip?.(job, step) === true) continue
      text += `${JSON.stringify(c6Record(step, job.frequencyHz, opts.record?.(job, step) ?? {}))}\n`
    }
    writeFileSync(path.join(dir, path.basename(logPath(job))), text)
  }
  return dir
}

describe("C6 row", () => {
  const step = c6Steps()[0]
  test("an instantaneous raw time is null with its status; a valid afterDrive time is written", () => {
    const row = c6Row(c6Record(step, 1000), 1000)
    const s: FixtureSeries = { variant: "stock", coordinates: { frequencyHz: 1000 }, label: "x", internalCorrectnessOnly: false, columns: C6_COLUMNS, rows: [row] }
    expect(row.length).toBe(C6_COLUMNS.length)
    expect(cell(s, row, "rawT10Seconds")).toBeNull()
    expect(cell(s, row, "rawT10Status")).toBe("instantaneous")
    expect(cell(s, row, "afterDriveT10Seconds")).toBe(0.002)
    expect(cell(s, row, "afterDriveT90Seconds")).toBe(0.02)
    expect(cell(s, row, "sequence")).toBe("up10")
    expect(cell(s, row, "step")).toBe("away")
  })

  test("a resolved time is null where the record did not settle, or the measure is resolution-limited", () => {
    const unsettled = c6Row(c6Record(step, 1000, { raw: measure(resolved(0.001), resolved(0.01)), settled: false }), 1000)
    const i10 = C6_COLUMNS.indexOf("rawT10Seconds")
    expect(unsettled[i10]).toBeNull()
    expect(unsettled[C6_COLUMNS.indexOf("rawT10Status")]).toBe("resolved")
    expect(unsettled[C6_COLUMNS.indexOf("settled")]).toBe(false)
    const limited = c6Row(c6Record(step, 1000, { afterDrive: measure(resolved(0.0006), resolved(0.0014), true) }), 1000)
    expect(limited[C6_COLUMNS.indexOf("afterDriveT10Seconds")]).toBeNull()
    expect(limited[C6_COLUMNS.indexOf("afterDriveResolutionLimited")]).toBe(true)
    const multiple = c6Row(c6Record(step, 1000, { afterDrive: measure(resolved(0.001), { status: "multiple", seconds: 0.01 }) }), 1000)
    expect(multiple[C6_COLUMNS.indexOf("afterDriveT90Seconds")]).toBeNull()
    expect(multiple[C6_COLUMNS.indexOf("afterDriveT90Status")]).toBe("multiple")
  })

  test("a raw t90 under 3 cycles with an instantaneous t10 is null and flagged resolution-limited", () => {
    const row = c6Row(c6Record(step, 5000, { raw: measure(instantaneous, resolved(0.0002)) }), 5000)
    expect(row[C6_COLUMNS.indexOf("rawT90Seconds")]).toBeNull()
    expect(row[C6_COLUMNS.indexOf("rawT90Status")]).toBe("resolved")
    expect(row[C6_COLUMNS.indexOf("rawResolutionLimited")]).toBe(true)
    const late = c6Row(c6Record(step, 1000, { raw: measure(instantaneous, resolved(0.004)) }), 1000)
    expect(late[C6_COLUMNS.indexOf("rawT90Seconds")]).toBe(0.004)
    expect(late[C6_COLUMNS.indexOf("rawResolutionLimited")]).toBe(false)
  })
})

describe("writer timing validity", () => {
  const step = c6Steps()[0]
  test("t10 instantaneous, t90 at 1 cycle: invalid, partner not resolved", () => {
    const r = c6Record(step, 1000, { raw: measure(instantaneous, resolved(0.001)) })
    expect(writerValidTime(r, "raw", "t90", 1000)).toEqual({ valid: false, reason: `raw t90: ${PARTNER_UNRESOLVED_REASON}` })
    expect(PARTNER_UNRESOLVED_REASON).toBe("resolution-limited: partner crossing not resolved and time under 3 cycles after the step")
    expect(RESOLUTION_CYCLES).toBe(3)
  })

  test("t10 instantaneous, t90 at 4 cycles: valid", () => {
    const r = c6Record(step, 1000, { raw: measure(instantaneous, resolved(0.004)) })
    expect(writerValidTime(r, "raw", "t90", 1000)).toEqual({ valid: true, seconds: 0.004 })
  })

  test("both resolved: as timing.ts's validTime", () => {
    const ok = c6Record(step, 1000, { afterDrive: measure(resolved(0.001), resolved(0.02)) })
    expect(writerValidTime(ok, "afterDrive", "t10", 1000)).toEqual(validTime(ok, "afterDrive", "t10"))
    expect(writerValidTime(ok, "afterDrive", "t10", 1000)).toEqual({ valid: true, seconds: 0.001 })
    const limited = c6Record(step, 1000, { afterDrive: measure(resolved(0.0006), resolved(0.0014), true) })
    expect(writerValidTime(limited, "afterDrive", "t90", 1000)).toEqual(validTime(limited, "afterDrive", "t90"))
  })
})

describe("C6 fixture", () => {
  test("one series per variant and frequency at nominal, eight rows each, approved 10% model agreement", () => {
    const fixture = buildC6Fixture(writeLogs(), MANIFEST, provenance)
    expect(validateFixture(JSON.parse(JSON.stringify(fixture))).curve).toBe("C6")
    expect(fixture.series.length).toBe(4)
    const s = findSeries(fixture, "studio-trick", { frequencyHz: 5000 })
    expect(s.label).toBe("Studio trick (estimated), 5000 Hz")
    expect(s.rows.length).toBe(8)
    expect(s.rows.map((r) => `${r[0]}/${r[1]}`)).toEqual(c6Steps().map((x) => `${x.sequence}/${x.step}`))
    expect(fixture.tolerances).toHaveLength(1)
    expect(fixture.tolerances[0]).toMatchObject({ plusMinus: 10, unit: "percent", status: "approved" })
    expect(fixture.provenance.method.analysis).toBe("transient, level step")
    expect(fixture.provenance.method.stimulus).toMatch(/its own run/)
    expect(fixture.provenance.method.stimulus).toMatch(/settled away level/)
    expect(fixture.notes.join(" ")).toMatch(/afterDrive is the primary timing measure/)
    expect(fixture.notes.join(" ")).toMatch(/raw is a reference measurement/)
    expect(fixture.tolerances[0]?.appliesTo).toBe("valid afterDrive t10/t90 times (non-null cells), stock and studio trick")
    expect(fixture.tolerances[0]?.note).toMatch(/^Model agreement against the nominal model, approved by the operator on 2026-12-11/)
    expect(fixture.tolerances[0]?.note).toContain("Timing sensitivity and the C6 tolerance")
    expect(fixture.notes.join(" ")).toMatch(/a C6 pass means the timing matches the nominal model, not a real CAT22/)
    expect(JSON.stringify({ t: fixture.tolerances, n: fixture.notes, m: fixture.provenance.method })).not.toMatch(/provisional|for operator approval/)
    expect(fixture.provenance.method.stimulus).toMatch(/afterDrive \(C6's timing basis/)
    expect(fixture.provenance.measurementCommit).toBe("commitA")
  })

  test("a log missing a step is refused, naming the job and the step", () => {
    const dir = writeLogs({ skip: (job, step) => job.variant === "stock" && job.frequencyHz === 5000 && step.sequence === "down20" && step.step === "back" })
    expect(() => buildC6Fixture(dir, MANIFEST, provenance)).toThrow(/stock nominal 5000 Hz.*down20\/back/s)
  })

  test("mixed launch commits and a stale manifest are refused", () => {
    const mixed = writeLogs({ commit: (job) => job.variant === "stock" ? "commitB" : "commitA" })
    expect(() => buildC6Fixture(mixed, MANIFEST, provenance)).toThrow(/commitA.*commitB|commitB.*commitA/s)
    const stale: JobManifest = { ...MANIFEST, runtime: { ...MANIFEST.runtime, bun: "0.0.0-other" } }
    const dir = writeLogs({ manifest: (job) => job.variant === "studio-trick" && job.frequencyHz === 1000 ? stale : MANIFEST })
    expect(() => buildC6Fixture(dir, MANIFEST, provenance)).toThrow(/c6-studio-trick-nominal-1000\.jsonl.*bun/s)
  })

  test("an unsettled pre-step level is written with its flag and no raw time", () => {
    const dir = writeLogs({
      record: (job, step) => job.variant === "stock" && job.frequencyHz === 1000 && step.sequence === "up20" && step.step === "away"
        ? { preSettled: false, raw: measure(resolved(0.001), resolved(0.01)) } : {},
    })
    const s = findSeries(buildC6Fixture(dir, MANIFEST, provenance), "stock", { frequencyHz: 1000 })
    const row = s.rows[2]
    expect(cell(s, row, "preSettled")).toBe(false)
    expect(cell(s, row, "rawT10Seconds")).toBeNull()
    expect(cell(s, row, "rawT10Status")).toBe("resolved")
  })
})
