// The refit selection artifact (circuits/cat22/fit/refit-selection.json) written by refit.ts
// --select and read, checked shape by shape, by --publish. It is not read by any card code.
import { existsSync, readFileSync } from "node:fs"
import type { Cat35Condition } from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import type { RefineStart } from "./evidence.ts"
import { REFINE_STARTS } from "./evidence.ts"

export const REFIT_IDSS_MA = 1.5
export type RefitRule = "cost" | "margin" | "margin-pass"

export const BANDS: readonly BandNumber[] = [1, 2, 3, 4]

export interface StartMeta {
  readonly file: string
  readonly sha256: string
  readonly converged: boolean
  readonly evaluations: number
  readonly bestViolation: number
  readonly x0: readonly number[] // options.x0 as the log's manifest recorded it
}

// One candidate of the margin-pass walk: its shipped form (3 s.f. values, the fitted FET, the
// committed fitted DC record) measured at the three conditions.
export interface TriedCandidate {
  readonly rank: number // 1-based position in the margin ranking (interior candidates only)
  readonly start: RefineStart
  readonly keyString: string
  readonly marginMv: number // the logged, unrounded worst-case AC margin
  readonly values: Readonly<Record<string, number>>
  readonly conditions: readonly { readonly condition: Cat35Condition; readonly outputAcRms: number; readonly outputDc: number; readonly pass: boolean }[]
  readonly pass: boolean
}

// The candidates that sat ahead of a margin-pass pick, measured again in shipped form under
// the DC record the card now ships (refit-pass.ts reproduceAhead).
export interface Reproduction {
  readonly ahead: readonly TriedCandidate[] // the same candidates, the figures measured again; empty when the pick is rank 1
  readonly stillFailing: boolean // true when every candidate ahead still fails (vacuously true for none)
}

export interface SelectionBand {
  readonly chosen: {
    readonly keyString: string
    readonly start: RefineStart
    readonly x: readonly number[]
    readonly cost: number
    readonly violation: number
    readonly feasible: boolean
    readonly marginMv?: number // the worst-case AC margin (refit-margin.ts); absent from the first artifact
    readonly measures: readonly Cat35Measure[]
  }
  readonly skipped: readonly { readonly start: RefineStart; readonly reason: string }[]
  readonly tried?: readonly TriedCandidate[] // rule margin-pass only
  readonly reproducedAtRegeneratedRecord?: Reproduction // rule margin-pass, after --reproduce
  readonly starts: Readonly<Record<RefineStart, StartMeta>>
}

export interface RefitSelection {
  readonly note: string
  readonly rule?: RefitRule // absent from the first artifact (8c6729ce), which picked by cost
  readonly previousCommit?: string // the commit of the artifact whose log digests anchored a re-selection
  readonly dcRecordCommit?: string // rule margin-pass: the commit whose CAT35_FITTED_DC the shipped forms in `tried` were measured at
  readonly digestCommit?: string // rule margin-pass: the commit of the artifact whose log digests anchored the run
  readonly fet: { readonly vto: number; readonly idss: number; readonly beta: number }
  readonly bands: Readonly<Record<string, SelectionBand>>
}

type Obj = { readonly [k: string]: unknown }
export const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v)

export function member(o: unknown, name: string, where: string): unknown {
  if (!isObj(o) || !(name in o)) throw new Error(`${where}: missing ${name}`)
  return o[name]
}

export function numberAt(o: unknown, name: string, where: string): number {
  const v = member(o, name, where)
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${where}: ${name} is not a finite number`)
  return v
}

export function boolAt(o: unknown, name: string, where: string): boolean {
  const v = member(o, name, where)
  if (typeof v !== "boolean") throw new Error(`${where}: ${name} is not a boolean`)
  return v
}

export function stringAt(o: unknown, name: string, where: string): string {
  const v = member(o, name, where)
  if (typeof v !== "string") throw new Error(`${where}: ${name} is not a string`)
  return v
}

export function numbersAt(o: unknown, name: string, where: string): readonly number[] {
  const v = member(o, name, where)
  if (!Array.isArray(v)) throw new Error(`${where}: ${name} is not an array`)
  return v.map((e: unknown, i: number) => {
    if (typeof e !== "number" || !Number.isFinite(e)) throw new Error(`${where}: ${name}[${i}] is not a finite number`)
    return e
  })
}

export function startAt(v: unknown, where: string): RefineStart {
  for (const s of REFINE_STARTS) if (v === s) return s
  throw new Error(`${where}: start ${String(v)} is not S1, S2 or S3`)
}

function ruleAt(v: unknown, where: string): RefitRule {
  if (v === "cost" || v === "margin" || v === "margin-pass") return v
  throw new Error(`${where}: rule ${String(v)} is not cost, margin or margin-pass`)
}

function conditionAt(v: unknown, where: string): Cat35Condition {
  if (v === "gain" || v === "law1" || v === "law2") return v
  throw new Error(`${where}: condition ${String(v)} is not gain, law1 or law2`)
}

function bandOf(v: string): BandNumber {
  for (const b of BANDS) if (String(b) === v) return b
  throw new Error(`selection: band ${v} is not 1-4`)
}

function measureAt(v: unknown, where: string): Cat35Measure {
  return {
    band: bandOf(String(numberAt(v, "band", where))), condition: conditionAt(member(v, "condition", where), where),
    inputRms: numberAt(v, "inputRms", where), outputAcRms: numberAt(v, "outputAcRms", where),
    outputDc: numberAt(v, "outputDc", where), controlDc: numberAt(v, "controlDc", where),
  }
}

function startMeta(v: unknown, where: string): StartMeta {
  return {
    file: stringAt(v, "file", where), sha256: stringAt(v, "sha256", where), converged: boolAt(v, "converged", where),
    evaluations: numberAt(v, "evaluations", where), bestViolation: numberAt(v, "bestViolation", where), x0: numbersAt(v, "x0", where),
  }
}

function triedAt(v: unknown, where: string): readonly TriedCandidate[] {
  if (!Array.isArray(v)) throw new Error(`${where}: not an array`)
  return v.map((t: unknown, i: number): TriedCandidate => {
    const w = `${where}[${i}]`
    const conditions = member(t, "conditions", w)
    const values = member(t, "values", w)
    if (!Array.isArray(conditions) || !isObj(values)) throw new Error(`${w}: conditions must be an array and values an object`)
    return {
      rank: numberAt(t, "rank", w), start: startAt(member(t, "start", w), w), keyString: stringAt(t, "keyString", w),
      marginMv: numberAt(t, "marginMv", w), pass: boolAt(t, "pass", w),
      values: Object.fromEntries(Object.keys(values).map((k) => [k, numberAt(values, k, `${w}.values`)])),
      conditions: conditions.map((c: unknown, j: number) => ({
        condition: conditionAt(member(c, "condition", `${w}.conditions[${j}]`), w), outputAcRms: numberAt(c, "outputAcRms", w),
        outputDc: numberAt(c, "outputDc", w), pass: boolAt(c, "pass", w),
      })),
    }
  })
}

function reproductionAt(v: unknown, where: string): Reproduction {
  return { ahead: triedAt(member(v, "ahead", where), `${where}.ahead`), stillFailing: boolAt(v, "stillFailing", where) }
}

function selectionBand(v: unknown, where: string): SelectionBand {
  const c = member(v, "chosen", where)
  const measures = member(c, "measures", `${where}.chosen`)
  const skipped = member(v, "skipped", where)
  if (!Array.isArray(measures) || !Array.isArray(skipped)) throw new Error(`${where}: measures and skipped must be arrays`)
  const starts = member(v, "starts", where)
  return {
    chosen: {
      keyString: stringAt(c, "keyString", `${where}.chosen`), start: startAt(member(c, "start", `${where}.chosen`), `${where}.chosen`),
      x: numbersAt(c, "x", `${where}.chosen`), cost: numberAt(c, "cost", `${where}.chosen`),
      violation: numberAt(c, "violation", `${where}.chosen`), feasible: boolAt(c, "feasible", `${where}.chosen`),
      ...(isObj(c) && "marginMv" in c ? { marginMv: numberAt(c, "marginMv", `${where}.chosen`) } : {}),
      measures: measures.map((m: unknown, i: number) => measureAt(m, `${where}.chosen.measures[${i}]`)),
    },
    ...(isObj(v) && "tried" in v ? { tried: triedAt(v.tried, `${where}.tried`) } : {}),
    ...(isObj(v) && "reproducedAtRegeneratedRecord" in v ? { reproducedAtRegeneratedRecord: reproductionAt(v.reproducedAtRegeneratedRecord, `${where}.reproducedAtRegeneratedRecord`) } : {}),
    skipped: skipped.map((s: unknown, i: number) => ({
      start: startAt(member(s, "start", `${where}.skipped[${i}]`), `${where}.skipped[${i}]`), reason: stringAt(s, "reason", `${where}.skipped[${i}]`),
    })),
    starts: {
      S1: startMeta(member(starts, "S1", `${where}.starts`), `${where}.starts.S1`),
      S2: startMeta(member(starts, "S2", `${where}.starts`), `${where}.starts.S2`),
      S3: startMeta(member(starts, "S3", `${where}.starts`), `${where}.starts.S3`),
    },
  }
}

export function readSelection(path: string): RefitSelection {
  const raw: unknown = JSON.parse(readFileSync(path, "utf-8"))
  const bands = member(raw, "bands", path)
  if (!isObj(bands)) throw new Error(`${path}: bands is not an object`)
  const fet = member(raw, "fet", path)
  const rule = isObj(raw) && "rule" in raw ? ruleAt(raw.rule, path) : undefined
  return {
    note: stringAt(raw, "note", path),
    ...(rule === undefined ? {} : { rule }),
    ...(isObj(raw) && "previousCommit" in raw ? { previousCommit: stringAt(raw, "previousCommit", path) } : {}),
    ...(isObj(raw) && "dcRecordCommit" in raw ? { dcRecordCommit: stringAt(raw, "dcRecordCommit", path) } : {}),
    ...(isObj(raw) && "digestCommit" in raw ? { digestCommit: stringAt(raw, "digestCommit", path) } : {}),
    fet: { vto: numberAt(fet, "vto", `${path}.fet`), idss: numberAt(fet, "idss", `${path}.fet`), beta: numberAt(fet, "beta", `${path}.fet`) },
    bands: Object.fromEntries(Object.entries(bands).map(([k, v]) => [k, selectionBand(v, `${path}.bands.${k}`)])),
  }
}

// extract.ts and convergence.ts rewrite the committed result from the original fit's logs; they
// must not overwrite a refit result.
export function assertNotRefit(path: string): void {
  if (!existsSync(path)) return
  const raw: unknown = JSON.parse(readFileSync(path, "utf-8"))
  if (isObj(raw) && "refit" in raw) throw new Error(`${path}: the committed result is the refit; it is not rewritten from the original fit's logs`)
}
