// Fixture format for the CAT22 reference curves (C1-C6): the types every writer and reader
// shares, a validator that throws naming the path to a defect, and the JSON writer.
import * as fs from "node:fs"

export const CURVE_IDS = ["C1", "C2", "C3", "C4", "C5", "C6", "gain-stage", "control-voltage", "detector-stages"] as const
export type CurveId = typeof CURVE_IDS[number]

export const VARIANT_IDS = [
  "stock", "studio-trick", "direct-path", "band-1", "band-2", "band-3", "band-4",
] as const
export type VariantId = typeof VARIANT_IDS[number]

export type Cell = number | boolean | string | null

export interface FixtureSeries {
  readonly variant: VariantId
  readonly coordinates: Readonly<Record<string, number>>
  readonly label: string
  readonly internalCorrectnessOnly: boolean
  readonly columns: readonly string[]
  readonly rows: readonly (readonly Cell[])[]
}

// The fixed coordinates a series of each curve carries, as typed numbers.
export const CURVE_COORDINATES: Readonly<Record<CurveId, readonly string[]>> = {
  C1: [],
  C2: [],
  C3: ["frequencyHz"],
  C4: ["inputDbv"],
  C5: [],
  C6: ["frequencyHz"],
  "gain-stage": ["band", "frequencyHz"],
  "control-voltage": ["band", "frequencyHz"],
  "detector-stages": ["band", "frequencyHz"],
}

export interface Tolerance {
  readonly quantity: string
  readonly plusMinus: number | null
  readonly unit: "dB" | "deg" | "percent"
  readonly appliesTo: string
  readonly status: "approved" | "provisional"
  readonly note: string
}

export type Analysis = "small-signal AC" | "transient, settled" | "transient, level step" | "derived"
export type EvidenceClass = "Documented" | "Derived" | "Estimated"

export const VALIDATION_CLASSES = [
  "Reconstruction agreement", "fitting data (not an acceptance curve)",
  "diagnostic (not fitting data, not an acceptance curve)",
] as const
export type ValidationClass = typeof VALIDATION_CLASSES[number]

export const FITTING_DATA_CLASS: ValidationClass = "fitting data (not an acceptance curve)"
export const DIAGNOSTIC_CLASS: ValidationClass = "diagnostic (not fitting data, not an acceptance curve)"

// A curve listed here requires its class and may have no tolerances; any other curve
// requires "Reconstruction agreement" and at least one tolerance.
export const CURVE_CLASSES: Readonly<Partial<Record<CurveId, ValidationClass>>> = {
  "gain-stage": FITTING_DATA_CLASS,
  "control-voltage": DIAGNOSTIC_CLASS,
  "detector-stages": DIAGNOSTIC_CLASS,
}

const CLASSED_CLASSES: readonly ValidationClass[] = [FITTING_DATA_CLASS, DIAGNOSTIC_CLASS]

export interface ModelInput {
  readonly name: string
  readonly evidenceClass: EvidenceClass
  readonly provenance: string
}

export interface Provenance {
  readonly measurementCommit: string
  readonly writerCommit: string
  readonly runtime: { readonly engine: string; readonly bun: string }
  readonly schematic: { readonly sourceId: string; readonly title: string; readonly revision: string }
  readonly method: {
    readonly analysis: Analysis
    readonly solver: string
    readonly stimulus: string
    readonly settling: string | null
  }
  readonly modelInputs: readonly ModelInput[]
  readonly validationClass: ValidationClass
  readonly cardState: string
  readonly levelReference: string
}

export interface Fixture {
  readonly format: "cat22-reference-curve"
  readonly curve: CurveId
  readonly quantity: string
  readonly provenance: Provenance
  readonly tolerances: readonly Tolerance[]
  readonly series: readonly FixtureSeries[]
  readonly notes: readonly string[]
}

type Obj = Record<string, unknown>

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function fail(at: string, what: string): never {
  throw new Error(`fixture invalid at ${at}: ${what}`)
}

function obj(v: unknown, at: string): Obj {
  if (!isObj(v)) fail(at, "expected an object")
  return v
}

function str(v: unknown, at: string): string {
  if (typeof v !== "string" || v.length === 0) fail(at, "expected a non-empty string")
  return v
}

function bool(v: unknown, at: string): boolean {
  if (typeof v !== "boolean") fail(at, "expected a boolean")
  return v
}

function arr(v: unknown, at: string): readonly unknown[] {
  if (!Array.isArray(v)) fail(at, "expected an array")
  return v
}

function oneOf<T extends string>(v: unknown, allowed: readonly T[], at: string): T {
  for (const a of allowed) if (v === a) return a
  return fail(at, `expected one of ${allowed.join(", ")}, got ${JSON.stringify(v)}`)
}

function finite(v: unknown, at: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) fail(at, "expected a finite number")
  return v
}

export function validateProvenance(v: unknown, at: string): Provenance {
  const p = obj(v, at)
  const runtime = obj(p.runtime, `${at}.runtime`)
  const schematic = obj(p.schematic, `${at}.schematic`)
  const method = obj(p.method, `${at}.method`)
  const settling = method.settling
  if (settling !== null) str(settling, `${at}.method.settling`)
  const inputs = arr(p.modelInputs, `${at}.modelInputs`)
  if (inputs.length === 0) fail(`${at}.modelInputs`, "expected at least one model input")
  return {
    measurementCommit: str(p.measurementCommit, `${at}.measurementCommit`),
    writerCommit: str(p.writerCommit, `${at}.writerCommit`),
    runtime: {
      engine: str(runtime.engine, `${at}.runtime.engine`),
      bun: str(runtime.bun, `${at}.runtime.bun`),
    },
    schematic: {
      sourceId: str(schematic.sourceId, `${at}.schematic.sourceId`),
      title: str(schematic.title, `${at}.schematic.title`),
      revision: str(schematic.revision, `${at}.schematic.revision`),
    },
    method: {
      analysis: oneOf(method.analysis,
        ["small-signal AC", "transient, settled", "transient, level step", "derived"],
        `${at}.method.analysis`),
      solver: str(method.solver, `${at}.method.solver`),
      stimulus: str(method.stimulus, `${at}.method.stimulus`),
      settling: settling === null ? null : str(settling, `${at}.method.settling`),
    },
    modelInputs: inputs.map((m, i) => {
      const mi = obj(m, `${at}.modelInputs[${i}]`)
      return {
        name: str(mi.name, `${at}.modelInputs[${i}].name`),
        evidenceClass: oneOf(mi.evidenceClass, ["Documented", "Derived", "Estimated"],
          `${at}.modelInputs[${i}].evidenceClass`),
        provenance: str(mi.provenance, `${at}.modelInputs[${i}].provenance`),
      }
    }),
    validationClass: oneOf(p.validationClass, VALIDATION_CLASSES, `${at}.validationClass`),
    cardState: str(p.cardState, `${at}.cardState`),
    levelReference: str(p.levelReference, `${at}.levelReference`),
  }
}

function validateTolerance(v: unknown, at: string): Tolerance {
  const t = obj(v, at)
  const pm = t.plusMinus
  return {
    quantity: str(t.quantity, `${at}.quantity`),
    plusMinus: pm === null ? null : finite(pm, `${at}.plusMinus`),
    unit: oneOf(t.unit, ["dB", "deg", "percent"], `${at}.unit`),
    appliesTo: str(t.appliesTo, `${at}.appliesTo`),
    status: oneOf(t.status, ["approved", "provisional"], `${at}.status`),
    note: typeof t.note === "string" ? t.note : fail(`${at}.note`, "expected a string"),
  }
}

function validateCell(v: unknown, at: string): Cell {
  if (v === null || typeof v === "boolean" || typeof v === "string") return v
  return finite(v, at)
}

function validateSeries(v: unknown, at: string, curve: CurveId): FixtureSeries {
  const s = obj(v, at)
  const rawCoords = obj(s.coordinates, `${at}.coordinates`)
  const keys = Object.keys(rawCoords)
  const wanted = CURVE_COORDINATES[curve]
  if (keys.length !== wanted.length || !wanted.every((k) => keys.includes(k))) {
    fail(`${at}.coordinates`,
      `curve ${curve} needs exactly [${wanted.join(", ")}], got [${keys.join(", ")}]`)
  }
  const coordinates: Record<string, number> = {}
  for (const k of keys) coordinates[k] = finite(rawCoords[k], `${at}.coordinates.${k}`)
  const columns = arr(s.columns, `${at}.columns`).map((c, i) => str(c, `${at}.columns[${i}]`))
  if (columns.length === 0) fail(`${at}.columns`, "expected at least one column")
  const rows = arr(s.rows, `${at}.rows`).map((r, i) => {
    const row = arr(r, `${at}.rows[${i}]`)
    if (row.length !== columns.length) {
      fail(`${at}.rows[${i}]`, `length ${row.length} differs from columns.length ${columns.length}`)
    }
    return row.map((c, j) => validateCell(c, `${at}.rows[${i}][${j}]`))
  })
  return {
    variant: oneOf(s.variant, VARIANT_IDS, `${at}.variant`),
    coordinates,
    label: str(s.label, `${at}.label`),
    internalCorrectnessOnly: bool(s.internalCorrectnessOnly, `${at}.internalCorrectnessOnly`),
    columns,
    rows,
  }
}

function coordinateKey(s: FixtureSeries): string {
  const parts = Object.keys(s.coordinates).sort().map((k) => `${k}=${s.coordinates[k]}`)
  return `${s.variant}|${parts.join(",")}`
}

export function validateFixture(value: unknown): Fixture {
  const f = obj(value, "fixture")
  if (f.format !== "cat22-reference-curve") {
    fail("format", `expected "cat22-reference-curve", got ${JSON.stringify(f.format)}`)
  }
  const curve = oneOf(f.curve, CURVE_IDS, "curve")
  const rawSeries = arr(f.series, "series")
  if (rawSeries.length === 0) fail("series", "expected at least one series")
  const series = rawSeries.map((s, i) => validateSeries(s, `series[${i}]`, curve))
  const seen = new Set<string>()
  series.forEach((s, i) => {
    const key = coordinateKey(s)
    if (seen.has(key)) fail(`series[${i}]`, `duplicate variant and coordinates (${key})`)
    seen.add(key)
  })
  const provenance = validateProvenance(f.provenance, "provenance")
  const required = CURVE_CLASSES[curve]
  if (required !== undefined && provenance.validationClass !== required) {
    fail("provenance.validationClass", `curve ${curve} requires "${required}", got "${provenance.validationClass}"`)
  }
  if (required === undefined && CLASSED_CLASSES.includes(provenance.validationClass)) {
    fail("provenance.validationClass", `"${provenance.validationClass}" is not for curve ${curve}; it requires "Reconstruction agreement"`)
  }
  const tolerances = arr(f.tolerances, "tolerances").map((t, i) => validateTolerance(t, `tolerances[${i}]`))
  if (tolerances.length === 0 && required === undefined) {
    fail("tolerances", `curve ${curve} requires at least one tolerance; only curves with a class in CURVE_CLASSES may have none`)
  }
  return {
    format: "cat22-reference-curve",
    curve,
    quantity: str(f.quantity, "quantity"),
    provenance,
    tolerances,
    series,
    notes: arr(f.notes, "notes").map((n, i) => str(n, `notes[${i}]`)),
  }
}

// The one series with this variant and exactly these coordinates; throws on none.
export function findSeries(
  fixture: Fixture, variant: VariantId, coordinates: Readonly<Record<string, number>>,
): FixtureSeries {
  const wantKeys = Object.keys(coordinates)
  const hit = fixture.series.filter((s) =>
    s.variant === variant
    && Object.keys(s.coordinates).length === wantKeys.length
    && wantKeys.every((k) => s.coordinates[k] === coordinates[k]))
  if (hit.length !== 1) {
    throw new Error(`findSeries: ${hit.length} series match ${variant} ${JSON.stringify(coordinates)} in ${fixture.curve}`)
  }
  return hit[0]
}

export function writeFixture(path: string, fixture: Fixture): void {
  const valid = validateFixture(fixture)
  fs.writeFileSync(path, `${JSON.stringify(valid, null, 2)}\n`)
}
