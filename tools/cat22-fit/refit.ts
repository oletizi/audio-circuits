// Selects the refitted card's values from the band 2 evidence run's refinement logs
// (docs/cat22/band2-evidence.md; the refit plan docs/superpowers/plans/2026-12-10-cat22-refit.md).
// Per band, the three starts' logs at VTO -3 V, IDSS 1.5 mA are read strictly (no repair), checked
// against the run's manifest and done record, and the best record that is not within 1% of a
// bound is chosen.
//   bun tools/cat22-fit/refit.ts --select --dir build/cat22-fit/evidence --out circuits/cat22/fit/refit-selection.json
//   bun tools/cat22-fit/refit.ts --publish --selection <selection.json> --previous <result.json> --out <result.json>
import { createHash } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { compareCandidates } from "../../circuits/cat22/fit/objective.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { refineFet, REFINE_STARTS } from "./evidence.ts"
import type { RefineStart } from "./evidence.ts"
import { keyString, manifestDifferences, readLogStrict } from "./log.ts"
import type { JsonValue, LogRecord, Manifest } from "./log.ts"
import { BANDS, boolAt, member, numberAt, numbersAt, REFIT_IDSS_MA, startAt } from "./refit-artifact.ts"
import type { RefitSelection, SelectionBand, StartMeta } from "./refit-artifact.ts"
import { publishRefit } from "./refit-publish.ts"
import { bestRecord, commitAot, sameFet } from "./select.ts"
import { evidenceManifest, STAGE_OPTIONS } from "./stage-config.ts"

export { REFIT_IDSS_MA }

export interface RefitPick {
  readonly band: BandNumber
  readonly chosen: LogRecord
  readonly start: RefineStart
  readonly skipped: readonly { readonly start: RefineStart; readonly reason: string }[]
}

// The best record over all starts by compareCandidates (the first logged wins a tie; starts in
// S1, S2, S3 order). A record with a value within 1% of a bound is skipped, naming its start;
// the next record by compareCandidates is taken. Throws when no record is interior.
export function selectRefit(byStart: Readonly<Record<RefineStart, readonly LogRecord[]>>, band: BandNumber): RefitPick {
  const all = REFINE_STARTS.flatMap((start) => byStart[start].map((record) => ({ start, record })))
  const ranked = [...all].sort((a, b) => compareCandidates(a.record, b.record))
  const skipped: { start: RefineStart; reason: string }[] = []
  for (const { start, record } of ranked) {
    try {
      commitAot(band, record.key.x)
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e)
      skipped.push({ start, reason: `${keyString(record.key)}: ${why}` })
      continue
    }
    return { band, chosen: record, start, skipped }
  }
  throw new Error(`band ${band}: no record is strictly inside the bounds and more than 1% from them (${skipped.length} skipped)`)
}

// ---- reading the three logs of a band

export const logName = (band: BandNumber, start: RefineStart): string => `refine-band${band}-idss${REFIT_IDSS_MA}-${start}.jsonl`

const isJsonArray = (v: JsonValue): v is readonly JsonValue[] => Array.isArray(v)

function optionField(options: JsonValue, name: string, where: string): JsonValue {
  if (options === null || typeof options !== "object" || isJsonArray(options)) throw new Error(`${where}: manifest mismatch in options (not an object)`)
  const v = options[name]
  if (v === undefined) throw new Error(`${where}: manifest mismatch in options.${name} (missing)`)
  return v
}

// The manifest's options must be the refinement's: kind, band, IDSS, start, FET and the stage-c
// Nelder-Mead settings. options.x0 is not re-derived (it comes from the stage-b logs); it is
// returned for the selection artifact.
function checkOptions(options: JsonValue, band: BandNumber, start: RefineStart, where: string): readonly number[] {
  const fet = refineFet(REFIT_IDSS_MA)
  const c = STAGE_OPTIONS.c
  const expected: Readonly<Record<string, JsonValue>> = {
    kind: "refine", band, idssMa: REFIT_IDSS_MA, start, fet: { vto: fet.vto, beta: fet.beta },
    initialStep: [...c.initialStep], maxEvaluations: c.maxEvaluations, tolerance: c.tolerance, lower: [...c.lower], upper: [...c.upper],
  }
  for (const [name, want] of Object.entries(expected)) {
    if (JSON.stringify(optionField(options, name, where)) !== JSON.stringify(want)) throw new Error(`${where}: manifest mismatch in options.${name}`)
  }
  const x0 = optionField(options, "x0", where)
  if (!Array.isArray(x0) || x0.length !== c.initialStep.length || !x0.every((v) => typeof v === "number" && Number.isFinite(v))) {
    throw new Error(`${where}: manifest mismatch in options.x0`)
  }
  return x0.map((v) => (typeof v === "number" ? v : NaN))
}

function checkManifest(logged: Manifest, expected: Manifest, band: BandNumber, start: RefineStart, where: string): readonly number[] {
  const diff = manifestDifferences({ ...logged, options: null }, expected)
  if (diff.length > 0) throw new Error(`${where}: manifest mismatch in ${diff.join(", ")}`)
  return checkOptions(logged.options, band, start, where)
}

interface DoneRecord { readonly converged: boolean; readonly evaluations: number; readonly bestViolation: number }

function checkDone(path: string, band: BandNumber, start: RefineStart, records: readonly LogRecord[]): DoneRecord {
  const donePath = `${path}.done.json`
  const done: unknown = JSON.parse(readFileSync(donePath, "utf-8"))
  const best = bestRecord(records)
  if (best === undefined) throw new Error(`${path}: no records`)
  const disagree = (what: string): Error => new Error(`${donePath}: done record disagrees with the log (${what})`)
  if (numberAt(done, "band", donePath) !== band) throw disagree("band")
  if (numberAt(done, "idssMa", donePath) !== REFIT_IDSS_MA) throw disagree("idssMa")
  if (startAt(member(done, "start", donePath), donePath) !== start) throw disagree("start")
  const b = member(done, "best", donePath)
  const x = numbersAt(b, "x", `${donePath}.best`)
  if (x.length !== best.key.x.length || x.some((v, i) => v !== best.key.x[i])) throw disagree("best.x")
  const violation = numberAt(b, "violation", `${donePath}.best`)
  if (violation !== best.violation) throw disagree("best.violation")
  if (boolAt(b, "feasible", `${donePath}.best`) !== best.feasible) throw disagree("best.feasible")
  const evaluations = numberAt(done, "evaluations", donePath)
  if (records.length > evaluations) throw disagree(`${records.length} candidates logged, ${evaluations} evaluations`)
  return { converged: boolAt(done, "converged", donePath), evaluations, bestViolation: violation }
}

export interface BandPool {
  readonly byStart: Readonly<Record<RefineStart, readonly LogRecord[]>>
  readonly meta: Readonly<Record<RefineStart, StartMeta>>
}

function loadStart(dir: string, band: BandNumber, start: RefineStart, expected: Manifest): { records: readonly LogRecord[]; meta: StartMeta } {
  const file = logName(band, start)
  const path = join(dir, file)
  if (!existsSync(path)) throw new Error(`${path}: no such log`)
  if (!existsSync(`${path}.done.json`)) throw new Error(`${path}: no .done.json (the refinement did not finish)`)
  const bytes = readFileSync(path)
  const loaded = readLogStrict(path)
  if (loaded.manifest === undefined) throw new Error(`${path}: no manifest`)
  const x0 = checkManifest(loaded.manifest, expected, band, start, path)
  const fet = refineFet(REFIT_IDSS_MA)
  loaded.records.forEach((r, i) => {
    if (r.key.stage !== "r" || r.key.band !== band || !sameFet(r.key.fet, fet)) {
      throw new Error(`${path}: foreign record at line ${i + 2} (stage ${r.key.stage}, band ${r.key.band}, vto ${r.key.fet.vto}, beta ${r.key.fet.beta})`)
    }
  })
  const done = checkDone(path, band, start, loaded.records)
  return { records: loaded.records, meta: { file, sha256: createHash("sha256").update(bytes).digest("hex"), ...done, x0 } }
}

export function loadRefitBand(dir: string, band: BandNumber): BandPool {
  const expected = evidenceManifest(band, null)
  const loaded = REFINE_STARTS.map((s) => loadStart(dir, band, s, expected))
  const [s1, s2, s3] = loaded
  if (s1 === undefined || s2 === undefined || s3 === undefined) throw new Error("refit: three starts expected")
  return {
    byStart: { S1: s1.records, S2: s2.records, S3: s3.records },
    meta: { S1: s1.meta, S2: s2.meta, S3: s3.meta },
  }
}

export function loadRefitPool(dir: string, band: BandNumber): Readonly<Record<RefineStart, readonly LogRecord[]>> {
  return loadRefitBand(dir, band).byStart
}

// ---- --select

function finiteMeasures(chosen: LogRecord): LogRecord["measures"] {
  for (const m of chosen.measures) {
    if (![m.inputRms, m.outputAcRms, m.outputDc, m.controlDc].every(Number.isFinite)) throw new Error(`band ${chosen.key.band}: the chosen record has a non-finite measure`)
  }
  return chosen.measures
}

export function selectionBand(pool: BandPool, band: BandNumber): SelectionBand {
  const pick = selectRefit(pool.byStart, band)
  const c = pick.chosen
  return {
    chosen: { keyString: keyString(c.key), start: pick.start, x: [...c.key.x], cost: c.cost, violation: c.violation, feasible: c.feasible, measures: [...finiteMeasures(c)] },
    skipped: pick.skipped, starts: pool.meta,
  }
}

export function selectAll(dir: string): RefitSelection {
  const fet = refineFet(REFIT_IDSS_MA)
  const bands: Record<string, SelectionBand> = {}
  for (const band of BANDS) bands[String(band)] = selectionBand(loadRefitBand(dir, band), band)
  return {
    note: "Selected from the band 2 evidence run's refinement logs at VTO -3 V, IDSS 1.5 mA (tools/cat22-fit/refit.ts --select). Not read by any card code.",
    fet: { vto: fet.vto, idss: REFIT_IDSS_MA / 1000, beta: fet.beta }, bands,
  }
}

const argv = process.argv.slice(2)
const at = (name: string): string => {
  const i = argv.indexOf(`--${name}`)
  const v = i >= 0 ? argv[i + 1] : undefined
  if (v === undefined) throw new Error(`refit.ts: --${name} is required`)
  return v
}

function main(): void {
  if (argv.includes("--select")) {
    const selection = selectAll(at("dir"))
    writeFileSync(at("out"), JSON.stringify(selection, null, 2) + "\n")
    for (const [b, s] of Object.entries(selection.bands)) {
      console.log(`band ${b}: ${s.chosen.start} cost ${s.chosen.cost} violation ${s.chosen.violation} feasible ${s.chosen.feasible}; skipped ${s.skipped.length}`)
    }
    console.log(`wrote ${at("out")}`)
  } else if (argv.includes("--publish")) {
    publishRefit(at("selection"), at("previous"), at("out"))
    console.log(`wrote ${at("out")}`)
  } else {
    throw new Error("usage: refit.ts --select --dir <dir> --out <file> | --publish --selection <file> --previous <file> --out <file>")
  }
}

if (import.meta.main) main()
