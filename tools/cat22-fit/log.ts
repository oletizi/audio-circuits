// The fit's append-only JSONL log (task 3 brief, "The log").
// - Line 1 is the run manifest: file hashes, fixture, engine, run options and stage options.
//   Reopening a log whose manifest differs throws "manifest mismatch" naming each differing
//   field; a new configuration takes a new log.
// - Every other line is one candidate: `evaluated` or `candidate-failed`, keyed by the exact
//   candidate (stage, band, the full-precision ln-ohm vector, the FET), as JSON numbers.
//   Doubles round-trip through JSON exactly, so no rounding is applied to keys.
// - Non-finite numbers (a failed candidate's +Infinity cost) are written as the strings
//   "Infinity", "-Infinity", "NaN", in the numeric fields only.
// - A last line that does not parse is discarded with a warning (the file is truncated to the
//   last whole record), and that candidate is evaluated again. A malformed line anywhere else
//   throws.
import { createHash } from "node:crypto"
import { appendFileSync, existsSync, readFileSync, truncateSync } from "node:fs"
import { join } from "node:path"
import type { Cat35Condition } from "../../circuits/cat22/fit/cat35.ts"
import type { FetCandidate } from "../../circuits/cat22/fit/fet-candidate.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"

export type JsonValue = null | boolean | number | string | readonly JsonValue[] | { readonly [k: string]: JsonValue }
export type Stage = "a" | "b" | "c"
// A log's stage: a fit stage, or the band 2 evidence run's refinement ("r") or map ("m")
// (docs/cat22/band2-evidence.md, evidence.ts).
export type LogStage = Stage | "r" | "m"

export interface Manifest {
  readonly files: Readonly<Record<string, string>> // repo-relative path -> sha256
  readonly fixture: string
  readonly engine: string
  readonly run: Readonly<Record<string, number>>
  readonly options: JsonValue
}

export interface CandidateKey { readonly stage: LogStage;readonly band: BandNumber; readonly x: readonly number[]; readonly fet: FetCandidate }

export type LogRecord =
  | { readonly kind: "evaluated"; readonly key: CandidateKey; readonly cost: number; readonly violation: number;
      readonly feasible: boolean; readonly measures: readonly Cat35Measure[] }
  | { readonly kind: "candidate-failed"; readonly key: CandidateKey; readonly error: string; readonly cost: number;
      readonly violation: number; readonly feasible: false; readonly measures: readonly Cat35Measure[] }

export interface LoadedLog { readonly manifest: Manifest | undefined; readonly records: readonly LogRecord[] }

// The key's identity: its fields in a fixed order, numbers as JSON gives them.
export function keyString(key: CandidateKey): string {
  return JSON.stringify([key.stage, key.band, key.x, key.fet.vto, key.fet.beta])
}

export function hashFiles(paths: readonly string[], root: string): Readonly<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const p of [...paths].sort()) {
    const full = join(root, p)
    if (!existsSync(full)) throw new Error(`manifest: file ${p} does not exist under ${root}`)
    out[p] = createHash("sha256").update(readFileSync(full)).digest("hex")
  }
  return out
}

// ---- encoding

function encodeNumber(v: number): number | string {
  return Number.isFinite(v) ? v : String(v)
}

function encodeMeasure(m: Cat35Measure): JsonValue {
  return {
    band: m.band, condition: m.condition, inputRms: encodeNumber(m.inputRms), outputAcRms: encodeNumber(m.outputAcRms),
    outputDc: encodeNumber(m.outputDc), controlDc: encodeNumber(m.controlDc),
  }
}

function encodeKey(k: CandidateKey): JsonValue {
  return { stage: k.stage, band: k.band, x: [...k.x], fet: { vto: k.fet.vto, beta: k.fet.beta } }
}

export function encodeRecord(r: LogRecord): string {
  const common = { key: encodeKey(r.key), cost: encodeNumber(r.cost), violation: encodeNumber(r.violation), feasible: r.feasible,
    measures: r.measures.map(encodeMeasure) }
  return JSON.stringify(r.kind === "evaluated" ? { kind: r.kind, ...common } : { kind: r.kind, error: r.error, ...common })
}

function encodeManifest(m: Manifest): string {
  return JSON.stringify({ kind: "manifest", manifest: { files: m.files, fixture: m.fixture, engine: m.engine, run: m.run, options: m.options } })
}

// ---- decoding (every shape checked; a mismatch throws with the field)

type Obj = { readonly [k: string]: unknown }
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v)

function field(o: Obj, name: string): unknown {
  if (!(name in o)) throw new Error(`missing field ${name}`)
  return o[name]
}

function str(v: unknown, name: string): string {
  if (typeof v !== "string") throw new Error(`${name} is not a string`)
  return v
}

function num(v: unknown, name: string): number {
  if (typeof v === "number") return v
  if (v === "Infinity") return Infinity
  if (v === "-Infinity") return -Infinity
  if (v === "NaN") return NaN
  throw new Error(`${name} is not a number`)
}

function finiteNum(v: unknown, name: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${name} is not a finite number`)
  return v
}

function obj(v: unknown, name: string): Obj {
  if (!isObj(v)) throw new Error(`${name} is not an object`)
  return v
}

function band(v: unknown): BandNumber {
  if (v === 1 || v === 2 || v === 3 || v === 4) return v
  throw new Error(`band ${String(v)} is not 1-4`)
}

function stage(v: unknown): LogStage {
  if (v === "a" || v === "b" || v === "c" || v === "r" || v === "m") return v
  throw new Error(`stage ${String(v)} is not a, b, c, r or m`)
}

function condition(v: unknown): Cat35Condition {
  if (v === "gain" || v === "law1" || v === "law2") return v
  throw new Error(`condition ${String(v)} is not gain, law1 or law2`)
}

function json(v: unknown, name: string): JsonValue {
  if (v === null || typeof v === "boolean" || typeof v === "number" || typeof v === "string") return v
  if (Array.isArray(v)) return v.map((e, i) => json(e, `${name}[${i}]`))
  if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, json(e, `${name}.${k}`)]))
  throw new Error(`${name} is not JSON`)
}

function decodeKey(v: unknown): CandidateKey {
  const o = obj(v, "key")
  const x = field(o, "x")
  if (!Array.isArray(x)) throw new Error("key.x is not an array")
  const fet = obj(field(o, "fet"), "key.fet")
  return {
    stage: stage(field(o, "stage")), band: band(field(o, "band")),
    x: x.map((e, i) => finiteNum(e, `key.x[${i}]`)),
    fet: { vto: finiteNum(field(fet, "vto"), "key.fet.vto"), beta: finiteNum(field(fet, "beta"), "key.fet.beta") },
  }
}

function decodeMeasure(v: unknown, i: number): Cat35Measure {
  const o = obj(v, `measures[${i}]`)
  return {
    band: band(field(o, "band")), condition: condition(field(o, "condition")),
    inputRms: num(field(o, "inputRms"), "inputRms"), outputAcRms: num(field(o, "outputAcRms"), "outputAcRms"),
    outputDc: num(field(o, "outputDc"), "outputDc"), controlDc: num(field(o, "controlDc"), "controlDc"),
  }
}

function decodeRecord(o: Obj): LogRecord {
  const kind = field(o, "kind")
  const measuresRaw = field(o, "measures")
  if (!Array.isArray(measuresRaw)) throw new Error("measures is not an array")
  const common = {
    key: decodeKey(field(o, "key")), cost: num(field(o, "cost"), "cost"), violation: num(field(o, "violation"), "violation"),
    measures: measuresRaw.map(decodeMeasure),
  }
  const feasible = field(o, "feasible")
  if (typeof feasible !== "boolean") throw new Error("feasible is not a boolean")
  if (kind === "evaluated") return { kind, ...common, feasible }
  if (kind === "candidate-failed") {
    if (feasible) throw new Error("a candidate-failed record cannot be feasible")
    return { kind, ...common, feasible, error: str(field(o, "error"), "error") }
  }
  throw new Error(`unknown record kind ${String(kind)}`)
}

function decodeManifest(o: Obj): Manifest {
  const m = obj(field(o, "manifest"), "manifest")
  const files = obj(field(m, "files"), "manifest.files")
  const run = obj(field(m, "run"), "manifest.run")
  return {
    files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, str(v, `files.${k}`)])),
    fixture: str(field(m, "fixture"), "fixture"), engine: str(field(m, "engine"), "engine"),
    run: Object.fromEntries(Object.entries(run).map(([k, v]) => [k, finiteNum(v, `run.${k}`)])),
    options: json(field(m, "options"), "options"),
  }
}

// ---- comparing manifests

function flatten(v: JsonValue, prefix: string, out: Map<string, string>): void {
  if (v !== null && typeof v === "object" && !Array.isArray(v)) {
    for (const [k, e] of Object.entries(v)) flatten(e, prefix === "" ? k : `${prefix}.${k}`, out)
    return
  }
  out.set(prefix, JSON.stringify(v))
}

function manifestJson(m: Manifest): JsonValue {
  return { files: m.files, fixture: m.fixture, engine: m.engine, run: m.run, options: m.options }
}

export function manifestDifferences(logged: Manifest, current: Manifest): readonly string[] {
  const a = new Map<string, string>()
  const b = new Map<string, string>()
  flatten(manifestJson(logged), "", a)
  flatten(manifestJson(current), "", b)
  const names = [...new Set([...a.keys(), ...b.keys()])].sort()
  return names.filter((n) => a.get(n) !== b.get(n))
}

// ---- reading and appending

function decodeLines(path: string, lines: readonly string[]): LoadedLog {
  let manifest: Manifest | undefined
  const records: LogRecord[] = []
  const seen = new Set<string>()
  for (let i = 0; i < lines.length; i++) {
    try {
      const o = obj(JSON.parse(lines[i] ?? ""), "line")
      if (i === 0) {
        if (field(o, "kind") !== "manifest") throw new Error("the first line is not the manifest")
        manifest = decodeManifest(o)
      } else {
        const r = decodeRecord(o)
        const k = keyString(r.key)
        if (seen.has(k)) throw new Error(`duplicate candidate key ${k}`)
        seen.add(k)
        records.push(r)
      }
    } catch (e) {
      throw new Error(`${path}: malformed line ${i + 1}: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  return { manifest, records }
}

const logLines = (text: string): readonly string[] => {
  const parts = text.split("\n")
  return text.endsWith("\n") ? parts.slice(0, -1) : parts
}

export function readLog(path: string, warn: (message: string) => void): LoadedLog {
  if (!existsSync(path)) return { manifest: undefined, records: [] }
  const text = readFileSync(path, "utf-8")
  if (text.length === 0) return { manifest: undefined, records: [] }
  const lines = logLines(text)
  const last = lines[lines.length - 1] ?? ""
  let lastParses = true
  try { JSON.parse(last) } catch { lastParses = false }
  if (lastParses) {
    const loaded = decodeLines(path, lines)
    if (!text.endsWith("\n")) appendFileSync(path, "\n") // a whole record that lost only its newline
    return loaded
  }
  const loaded = decodeLines(path, lines.slice(0, -1)) // an earlier malformed line throws
  warn(`${path}: last line ${lines.length} does not parse (a cut record); discarded, its candidate will be evaluated again`)
  truncateSync(path, Buffer.byteLength(lines.slice(0, -1).map((l) => l + "\n").join("")))
  return loaded
}

// Reads a finished log without repairing it: a missing or empty file, a malformed line (the
// last included) or a missing manifest throws, and the file is never written.
export function readLogStrict(path: string): LoadedLog {
  if (!existsSync(path)) throw new Error(`${path}: no such log`)
  const text = readFileSync(path, "utf-8")
  if (text.length === 0) throw new Error(`${path}: empty log`)
  const loaded = decodeLines(path, logLines(text))
  if (loaded.manifest === undefined) throw new Error(`${path}: no manifest`)
  return loaded
}

// Opens `path` for `manifest`: writes the manifest to a new or empty log, or checks it against
// the logged one. Returns the logged records.
export function openLog(path: string, manifest: Manifest, warn: (message: string) => void): readonly LogRecord[] {
  const loaded = readLog(path, warn)
  if (loaded.manifest === undefined) {
    appendFileSync(path, encodeManifest(manifest) + "\n")
    return []
  }
  const diff = manifestDifferences(loaded.manifest, manifest)
  if (diff.length > 0) throw new Error(`${path}: manifest mismatch in ${diff.join(", ")}; a new configuration takes a new log`)
  return loaded.records
}

export function appendRecord(path: string, record: LogRecord): void {
  appendFileSync(path, encodeRecord(record) + "\n")
}
