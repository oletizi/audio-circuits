// Selects the refitted card's values from the band 2 evidence run's refinement logs
// (docs/cat22/band2-evidence.md; the refit plan docs/superpowers/plans/2026-12-10-cat22-refit.md).
// Per band, the three starts' logs at VTO -3 V, IDSS 1.5 mA are read strictly (no repair), checked
// against the run's manifest and done record, and one record is chosen by the rule given:
//   cost (default): the best record by compareCandidates (decision 2). Reproduces only at 8c6729ce.
//   margin: the feasible record with the largest worst-case AC margin (decision 4). Needs --previous-selection
//     (the digest anchor) and --previous-commit.
//   margin-pass: walk the margin ranking and take the first whose shipped form passes the gate (decision 5).
//     Needs --previous-selection, --digest-commit, --previous-commit and --dc-record-commit; --reproduce re-measures
//     a margin-pass artifact's tried candidates.
//   bun tools/cat22-fit/refit.ts --select --dir build/cat22-fit/evidence --out circuits/cat22/fit/refit-selection.json
//   ... --select --rule margin --previous-selection <selection.json> --previous-commit <sha> (see selectAll)
//   ... --select --rule margin-pass --previous-selection <anchor.json> --digest-commit <sha> --previous-commit <sha> --dc-record-commit <sha>
//   bun tools/cat22-fit/refit.ts --reproduce --selection <selection.json> --out <file>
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
import { acMarginMv } from "./refit-margin.ts"
import { BANDS, boolAt, member, numberAt, numbersAt, readSelection, REFIT_IDSS_MA, startAt } from "./refit-artifact.ts"
import type { RefitRule, RefitSelection, SelectionBand, StartMeta, TriedCandidate } from "./refit-artifact.ts"
import { reproduceAhead, selectAllPass } from "./refit-pass.ts"
import { shippedMeasures } from "./refit-shipped.ts"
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

// Rule "cost" (the default): the best record over all starts by compareCandidates (the first
// logged wins a tie; starts in S1, S2, S3 order). Rule "margin": among the feasible records,
// the largest worst-case AC margin (refit-margin.ts), ties by compareCandidates. A record with
// a value within 1% of a bound is skipped, naming its start; the next in the ranking is taken.
// Throws when no record is interior (margin: no feasible record is interior).
export interface Ranked { readonly start: RefineStart; readonly record: LogRecord }

// The ranking of rules "cost" and "margin" (and "margin-pass", which walks the margin ranking).
export function rankCandidates(byStart: Readonly<Record<RefineStart, readonly LogRecord[]>>, rule: RefitRule): readonly Ranked[] {
  const all = REFINE_STARTS.flatMap((start) => byStart[start].map((record) => ({ start, record })))
  const byMargin = rule !== "cost"
  const candidates = byMargin ? all.filter((c) => c.record.feasible) : all
  const margin = (r: LogRecord): number => (byMargin ? acMarginMv(r.measures) : 0)
  return [...candidates].sort((a, b) => margin(b.record) - margin(a.record) || compareCandidates(a.record, b.record))
}

export function selectRefit(byStart: Readonly<Record<RefineStart, readonly LogRecord[]>>, band: BandNumber, rule: RefitRule = "cost"): RefitPick {
  const ranked = rankCandidates(byStart, rule)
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
  const what = rule === "margin" ? "no feasible record" : "no record"
  throw new Error(`band ${band}: ${what} is strictly inside the bounds and more than 1% from them (${skipped.length} skipped)`)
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
  if (!Array.isArray(x0) || x0.length !== c.initialStep.length) throw new Error(`${where}: manifest mismatch in options.x0`)
  const numbers: number[] = []
  for (const v of x0) {
    if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${where}: manifest mismatch in options.x0`)
    numbers.push(v)
  }
  return numbers
}

// anchored: the code-hash comparison of the manifest's files is dropped (the code has changed
// since the run); the log's sha256 against the previous artifact replaces it.
function checkManifest(logged: Manifest, expected: Manifest, band: BandNumber, start: RefineStart, where: string, anchored: boolean): readonly number[] {
  const diff = manifestDifferences({ ...logged, options: null }, expected).filter((name) => !(anchored && name.startsWith("files.")))
  if (diff.length > 0) throw new Error(`${where}: manifest mismatch in ${diff.join(", ")}`)
  return checkOptions(logged.options, band, start, where)
}

interface DoneRecord { readonly converged: boolean; readonly evaluations: number; readonly bestViolation: number }

function checkDone(path: string, band: BandNumber, start: RefineStart, records: readonly LogRecord[]): DoneRecord {
  const donePath = `${path}.done.json`
  let done: unknown
  try {
    done = JSON.parse(readFileSync(donePath, "utf-8"))
  } catch (e) {
    throw new Error(`${donePath}: cannot read the done record (${e instanceof Error ? e.message : String(e)})`)
  }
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

function checkDigest(path: string, file: string, sha256: string, anchor: RefitSelection, band: BandNumber, start: RefineStart): void {
  const want = anchor.bands[String(band)]?.starts[start]
  if (want === undefined) throw new Error(`${path}: the previous artifact has no band ${band} ${start}`)
  if (want.file !== file || want.sha256 !== sha256) throw new Error(`${path}: log digest mismatch (${sha256} is not the previous artifact's ${want.sha256} for ${want.file})`)
}

function loadStart(dir: string, band: BandNumber, start: RefineStart, expected: Manifest, anchor: RefitSelection | undefined): { records: readonly LogRecord[]; meta: StartMeta } {
  const file = logName(band, start)
  const path = join(dir, file)
  if (!existsSync(path)) throw new Error(`${path}: no such log`)
  if (!existsSync(`${path}.done.json`)) throw new Error(`${path}: no .done.json (the refinement did not finish)`)
  const bytes = readFileSync(path)
  const sha256 = createHash("sha256").update(bytes).digest("hex")
  if (anchor !== undefined) checkDigest(path, file, sha256, anchor, band, start)
  const loaded = readLogStrict(path)
  if (loaded.manifest === undefined) throw new Error(`${path}: no manifest`)
  const x0 = checkManifest(loaded.manifest, expected, band, start, path, anchor !== undefined)
  const fet = refineFet(REFIT_IDSS_MA)
  loaded.records.forEach((r, i) => {
    if (r.key.stage !== "r" || r.key.band !== band || !sameFet(r.key.fet, fet)) {
      throw new Error(`${path}: foreign record at line ${i + 2} (stage ${r.key.stage}, band ${r.key.band}, vto ${r.key.fet.vto}, beta ${r.key.fet.beta})`)
    }
  })
  const done = checkDone(path, band, start, loaded.records)
  return { records: loaded.records, meta: { file, sha256, ...done, x0 } }
}

export function loadRefitBand(dir: string, band: BandNumber, anchor?: RefitSelection): BandPool {
  const expected = evidenceManifest(band, null)
  const loaded = REFINE_STARTS.map((s) => loadStart(dir, band, s, expected, anchor))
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

export function selectionBand(pool: BandPool, band: BandNumber, rule: RefitRule = "cost"): SelectionBand {
  return bandFromPick(pool, selectRefit(pool.byStart, band, rule))
}

export function bandFromPick(pool: BandPool, pick: RefitPick, tried?: readonly TriedCandidate[]): SelectionBand {
  const c = pick.chosen
  return {
    chosen: { keyString: keyString(c.key), start: pick.start, x: [...c.key.x], cost: c.cost, violation: c.violation, feasible: c.feasible, marginMv: acMarginMv(finiteMeasures(c)), measures: [...finiteMeasures(c)] },
    skipped: pick.skipped, ...(tried === undefined ? {} : { tried }), starts: pool.meta,
  }
}

// rule "margin" re-selects from logs whose manifests no longer match the code: each log's
// sha256 must equal the previous artifact's (anchor), made under the full manifest check at
// anchorCommit.
export interface SelectOptions { readonly rule: RefitRule; readonly anchor?: RefitSelection; readonly anchorCommit?: string }

// The header fields of a selection artifact.
export function selectionHeader(rule: RefitRule, how: string, extra: { readonly previousCommit?: string; readonly digestCommit?: string; readonly dcRecordCommit?: string }): Omit<RefitSelection, "bands"> {
  const fet = refineFet(REFIT_IDSS_MA)
  return {
    note: `Selected from the band 2 evidence run's refinement logs at VTO -3 V, IDSS 1.5 mA (tools/cat22-fit/refit.ts --select; ${how}). Not read by any card code.`,
    rule, ...(extra.previousCommit === undefined ? {} : { previousCommit: extra.previousCommit }),
    ...(extra.digestCommit === undefined ? {} : { digestCommit: extra.digestCommit }),
    ...(extra.dcRecordCommit === undefined ? {} : { dcRecordCommit: extra.dcRecordCommit }),
    fet: { vto: fet.vto, idss: REFIT_IDSS_MA / 1000, beta: fet.beta },
  }
}

export function selectAll(dir: string, options: SelectOptions = { rule: "cost" }): RefitSelection {
  const { rule, anchor, anchorCommit } = options
  if (rule === "margin-pass") throw new Error("refit: rule margin-pass is asynchronous (selectAllPass, refit-pass.ts)")
  if (rule === "margin" && (anchor === undefined || anchorCommit === undefined)) {
    throw new Error("refit: rule margin needs the previous artifact (--previous-selection) and its commit (--previous-commit)")
  }
  const bands: Record<string, SelectionBand> = {}
  for (const band of BANDS) bands[String(band)] = selectionBand(loadRefitBand(dir, band, rule === "margin" ? anchor : undefined), band, rule)
  const how = rule === "margin"
    ? `rule margin: among the feasible records whose 3 s.f. values are interior, the largest worst-case AC margin; log digests checked against the artifact at ${anchorCommit}`
    : "rule cost: the best record by compareCandidates"
  return { ...selectionHeader(rule, how, anchorCommit === undefined ? {} : { previousCommit: anchorCommit }), bands }
}

const argv = process.argv.slice(2)
const at = (name: string): string => {
  const i = argv.indexOf(`--${name}`)
  const v = i >= 0 ? argv[i + 1] : undefined
  if (v === undefined) throw new Error(`refit.ts: --${name} is required`)
  return v
}

function ruleArg(v: string): RefitRule {
  if (v === "cost" || v === "margin" || v === "margin-pass") return v
  throw new Error(`refit.ts: --rule ${v} is not cost, margin or margin-pass`)
}

async function main(): Promise<void> {
  if (argv.includes("--select")) {
    const rule = argv.includes("--rule") ? ruleArg(at("rule")) : "cost"
    const selection = rule === "margin-pass"
      ? await selectAllPass(at("dir"), {
        anchor: readSelection(at("previous-selection")), digestCommit: at("digest-commit"), previousCommit: at("previous-commit"),
        dcRecordCommit: at("dc-record-commit"),
      }, shippedMeasures)
      : selectAll(at("dir"), rule === "margin"
        ? { rule, anchor: readSelection(at("previous-selection")), anchorCommit: at("previous-commit") }
        : { rule })
    writeFileSync(at("out"), JSON.stringify(selection, null, 2) + "\n")
    for (const [b, s] of Object.entries(selection.bands)) {
      console.log(`band ${b}: ${s.chosen.start} cost ${s.chosen.cost} margin ${s.chosen.marginMv} mV violation ${s.chosen.violation} feasible ${s.chosen.feasible}; skipped ${s.skipped.length}`)
    }
    console.log(`wrote ${at("out")}`)
  } else if (argv.includes("--reproduce")) {
    const out = await reproduceAhead(readSelection(at("selection")), shippedMeasures)
    writeFileSync(at("out"), JSON.stringify(out, null, 2) + "\n")
    for (const [b, s] of Object.entries(out.bands)) {
      const r = s.reproducedAtRegeneratedRecord
      console.log(`band ${b}: ${r?.ahead.length ?? 0} ahead of the pick, still failing ${r?.stillFailing}`)
      for (const t of r?.ahead ?? []) console.log(`  rank ${t.rank}: ${t.conditions.map((c) => `${c.condition} ${(c.outputAcRms * 1000).toFixed(3)} mV DC ${c.outputDc.toFixed(4)} V ${c.pass ? "pass" : "FAIL"}`).join(", ")}`)
    }
    console.log(`wrote ${at("out")}`)
  } else if (argv.includes("--publish")) {
    publishRefit(at("selection"), at("previous"), at("out"))
    console.log(`wrote ${at("out")}`)
  } else {
    throw new Error("usage: refit.ts --select --dir <dir> --out <file> [--rule margin --previous-selection <file> --previous-commit <sha>] [--rule margin-pass --previous-selection <digest anchor> --digest-commit <sha> --previous-commit <sha> --dc-record-commit <sha>] | --reproduce --selection <file> --out <file> | --publish --selection <file> --previous <file> --out <file>")
  }
}

if (import.meta.main) await main()
